/**
 * Nhúng YouTube / Vimeo / bản đồ trong landing page công khai.
 *
 * Landing nằm CÙNG tên miền với Dashboard nên mặc định chạy trong CSP sandbox (không allow-same-origin). Nhưng
 * cờ sandbox truyền xuống cả iframe con: trình phát YouTube mất origin → khung đen; thiếu Referer → "lỗi 153"
 * (đo 20/12/2026: phải gỡ CẢ HAI mới phát). Cho allow-same-origin khi trang còn chạy được JS là mở đường cho mã
 * trong trang đọc Dashboard → chỉ gỡ sandbox khi trang không có JS/form, và CSP cấm hẳn hai thứ đó.
 */
const EMBED_HOSTS = [
  "www.youtube.com", "www.youtube-nocookie.com", "player.vimeo.com", "www.tiktok.com", "www.facebook.com",
  "www.google.com", "maps.google.com", "docs.google.com", "drive.google.com",
];

export type LandingEmbed = "none" | "static" | "needs-static";

/** none = không nhúng trình phát; static = nhúng được; needs-static = có nhúng nhưng trang còn JS/form. */
export function landingEmbedMode(html: string): LandingEmbed {
  const doc = html.replace(/<!--[\s\S]*?-->/g, "");
  const embeds = [...doc.matchAll(/<iframe\b[^>]*?\ssrc\s*=\s*["']?\s*(?:https?:)?\/\/([^/"'\s>?#]+)/gi)];
  if (!embeds.some((m) => EMBED_HOSTS.includes(m[1]!.toLowerCase()))) return "none";
  const active =
    [...doc.matchAll(/<script\b([^>]*)>/gi)].some((m) => !/type\s*=\s*["']?application\/ld\+json/i.test(m[1]!)) ||
    /<form\b/i.test(doc) ||
    /<[a-z][^>]*\son[a-z]+\s*=/i.test(doc);
  return active ? "needs-static" : "static";
}

/** Header cho trang landing. Nhánh static an toàn nhờ CSP cấm script + form, không nhờ phép dò HTML ở trên. */
export function landingHeaders(html: string): { "content-security-policy": string; "referrer-policy": string } {
  const common = "default-src 'none'; style-src 'unsafe-inline' https:; img-src https: data: blob:; font-src https: data:; media-src https: data: blob:; base-uri 'none'; object-src 'none'; ";
  if (landingEmbedMode(html) === "static") {
    return {
      "content-security-policy":
        common + `script-src 'none'; connect-src 'none'; form-action 'none'; frame-src ${EMBED_HOSTS.map((h) => `https://${h}`).join(" ")}`,
      "referrer-policy": "strict-origin-when-cross-origin",
    };
  }
  return {
    "content-security-policy":
      "sandbox allow-scripts allow-forms allow-popups allow-modals allow-downloads; " +
      common + "script-src 'unsafe-inline'; connect-src https:; frame-src https:; form-action https:",
    "referrer-policy": "no-referrer",
  };
}

export const LANDING_EMBED_NOTE =
  "\n\nCHÚ Ý: video/bản đồ nhúng trong trang này CHƯA phát được (khung đen) vì trang còn JavaScript hoặc form. " +
  "Bỏ mọi <script>, thuộc tính on… (onclick, onload…) và <form>: thay bằng HTML/CSS thuần (details/summary, :target, checkbox ẩn, " +
  "scroll-behavior, animation CSS), nút Gọi/Zalo hoặc link Google Forms; rồi gọi landing_page_save lại.";
