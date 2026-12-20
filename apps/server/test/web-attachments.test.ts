import { describe, expect, it } from "vitest";
import { jsonbSafe } from "@penai/db";
import { toInboundMedia } from "../src/web-chat.js";

const file = (name: string, mime: string, b: Buffer) => ({ name, mime, contentB64: b.toString("base64") });

describe("file đính kèm trong Chat", () => {
  it("Excel/Word nhỏ là tài liệu, không nhét dữ liệu nhị phân vào tin nhắn; file chữ vẫn đọc thẳng", () => {
    const zip = Buffer.from("PK\u0003\u0004\u0014\u0000\u0000\u0000docProps/app.xml", "latin1");
    const out = toInboundMedia([
      file("bao-gia.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", zip),
      file("hop-dong.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", zip),
      file("gia-mao.csv", "text/csv", zip),
      file("ds.csv", "text/csv", Buffer.from("tên,giá\nBàn,5")),
      file("unicode.txt", "text/plain", Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from("Giá bàn", "utf16le")])),
    ]);
    expect(out.map((m) => m.text)).toEqual([undefined, undefined, undefined, "tên,giá\nBàn,5", "Giá bàn"]);
    expect(out.every((m) => m.kind === "document" && m.dataB64)).toBe(true);
  });

  it("ký tự PostgreSQL không lưu được bị loại, chữ thường và emoji giữ nguyên", () => {
    expect(jsonbSafe({ text: "a\0b\ud800c 😀", n: [1] })).toEqual({ text: "ab\ufffdc 😀", n: [1] });
  });
});
