import { logger } from "@penai/shared";

/** Cạnh dài tối đa khi phải đổi định dạng: đủ nét cho thị giác, không phình yêu cầu. */
const MAX_EDGE = 2048;
const DATA_URL = /^data:([^;,]*)(?:;[^,]*)?,/;

/** Định dạng theo nội dung thật (đuôi file và mime do trình duyệt khai hay sai). */
export function sniffImageFormat(buf: Buffer): { mime: string; supported: boolean } | null {
  const ascii = (from: number, to: number) => buf.toString("latin1", from, to);
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: "image/jpeg", supported: true };
  if (buf.readUInt32BE(0) === 0x89504e47) return { mime: "image/png", supported: true };
  if (ascii(0, 4) === "GIF8") return { mime: "image/gif", supported: true };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { mime: "image/webp", supported: true };
  if (ascii(4, 8) === "ftyp") {
    const brands = ascii(8, Math.min(buf.length, 40));
    if (/avi[fs]/.test(brands)) return { mime: "image/avif", supported: false };
    if (/hei[cxms]|hev[cxms]|mif1|msf1/.test(brands)) return { mime: "image/heic", supported: false };
    return null;
  }
  if (ascii(0, 2) === "BM") return { mime: "image/bmp", supported: false };
  if (ascii(0, 4) === "II*\0" || ascii(0, 4) === "MM\0*") return { mime: "image/tiff", supported: false };
  if (/^\s*(<\?xml|<svg)/i.test(ascii(0, 200))) return { mime: "image/svg+xml", supported: false };
  return null;
}

/**
 * Mọi nhà cung cấp AI chỉ nhận JPEG / PNG / WebP / GIF; gửi AVIF, HEIC, BMP… là hỏng cả lượt chat.
 * Trả data URL dùng được (đổi sang JPEG, hoặc PNG nếu có nền trong suốt), hoặc null khi không đổi được.
 * Link http(s) giữ nguyên.
 */
export async function toModelImage(url: string): Promise<{ url: string } | { url: null; format: string }> {
  const m = DATA_URL.exec(url.slice(0, 200));
  if (!m) return { url };
  const buf = Buffer.from(url.slice(m[0].length), "base64");
  const kind = sniffImageFormat(buf);
  if (kind?.supported) return { url: kind.mime === m[1] ? url : `data:${kind.mime};base64,${buf.toString("base64")}` };
  const format = (kind?.mime ?? m[1] ?? "").replace(/^image\//, "").toUpperCase() || "không rõ";
  try {
    const { default: sharp } = await import("sharp");
    const img = sharp(buf).rotate().resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true });
    const { hasAlpha } = await sharp(buf).metadata();
    const out = hasAlpha ? await img.png().toBuffer() : await img.jpeg({ quality: 90 }).toBuffer();
    return { url: `data:${hasAlpha ? "image/png" : "image/jpeg"};base64,${out.toString("base64")}` };
  } catch (err) {
    logger.warn(`image.normalize: không đổi được ảnh ${format} — ${(err as Error).message.slice(0, 200)}`);
    return { url: null, format };
  }
}

/** Nén ảnh về JPEG không quá maxBytes (nền trong suốt → trắng): giảm chất lượng trước, rồi mới giảm kích thước. */
export async function shrinkToJpeg(buf: Buffer, maxBytes: number): Promise<Buffer | null> {
  try {
    const { default: sharp } = await import("sharp");
    for (const edge of [MAX_EDGE, 1600, 1200, 800]) {
      for (const quality of [88, 75, 60]) {
        const out = await sharp(buf).rotate().resize({ width: edge, height: edge, fit: "inside", withoutEnlargement: true }).flatten({ background: "#ffffff" }).jpeg({ quality }).toBuffer();
        if (out.length <= maxBytes) return out;
      }
    }
  } catch (err) {
    logger.warn(`image.shrink: ${(err as Error).message.slice(0, 200)}`);
  }
  return null;
}

/** Đổi cả danh sách; `skipped` = định dạng của những ảnh phải bỏ ra (để nói cho model và người dùng biết). */
export async function toModelImages(urls: string[]): Promise<{ images: string[]; skipped: string[] }> {
  const images: string[] = [];
  const skipped: string[] = [];
  for (const r of await Promise.all(urls.map(toModelImage))) {
    if (r.url !== null) images.push(r.url);
    else skipped.push(r.format);
  }
  return { images, skipped };
}

export function skippedImagesNote(skipped: string[]): string {
  return skipped.length
    ? `\n\n[${skipped.length} ảnh đính kèm bạn KHÔNG xem được vì định dạng ${[...new Set(skipped)].join(", ")} không hỗ trợ. File gốc vẫn còn; nói người dùng gửi lại dạng JPG hoặc PNG nếu cần xem nội dung ảnh.]`
    : "";
}
