import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import AdmZip from "adm-zip";
import * as XLSX from "xlsx";
import { readDocumentTool } from "../src/builtin/read-document.js";
import type { ToolContext } from "../src/registry.js";

async function makeCtx(): Promise<{ toolCtx: ToolContext; dir: string }> {
  const dir = await mkdtemp(join(tmpdir(), "penai-readdoc-"));
  return {
    dir,
    toolCtx: { ctx: { workspaceId: "ws", userId: "u", role: "ws_admin" }, workspaceDataDir: dir },
  };
}


/** DOCX tối giản (zip OOXML) chứa 2 đoạn văn. */
function buildDocx(paragraphs: string[]): Buffer {
  const zip = new AdmZip();
  zip.addFile(
    "[Content_Types].xml",
    Buffer.from(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
        "</Types>",
    ),
  );
  zip.addFile(
    "_rels/.rels",
    Buffer.from(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
        "</Relationships>",
    ),
  );
  const body = paragraphs.map((p) => `<w:p><w:r><w:t>${p}</w:t></w:r></w:p>`).join("");
  zip.addFile(
    "word/document.xml",
    Buffer.from(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
        `<w:body>${body}</w:body></w:document>`,
    ),
  );
  return zip.toBuffer();
}

describe("read_document (JS thuần: pdf-parse / mammoth / xlsx)", () => {

  it("DOCX → trích text", async () => {
    const { toolCtx, dir } = await makeCtx();
    await writeFile(
      join(dir, "hop-dong.docx"),
      buildDocx(["Điều 1: Bên A thuê bên B", "Điều 2: Giá trị 500 triệu đồng"]),
    );
    const out = await readDocumentTool.execute(
      { path: "hop-dong.docx", offset: 0, maxChars: 15_000 },
      toolCtx,
    );
    expect(out).toContain("Điều 1: Bên A thuê bên B");
    expect(out).toContain("500 triệu");
  });

  it("XLSX → CSV từng sheet", async () => {
    const { toolCtx, dir } = await makeCtx();
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.aoa_to_sheet([
        ["Tháng", "Doanh thu"],
        ["7", 120],
        ["8", 150],
      ]),
      "DoanhThu",
    );
    await writeFile(join(dir, "so-lieu.xlsx"), XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
    const out = await readDocumentTool.execute(
      { path: "so-lieu.xlsx", offset: 0, maxChars: 15_000 },
      toolCtx,
    );
    expect(out).toContain("## Sheet: DoanhThu");
    expect(out).toContain("Tháng,Doanh thu");
    expect(out).toContain("8,150");
  });

  it("file nhị phân lạ → lỗi rõ; thoát jail → từ chối", async () => {
    const { toolCtx, dir } = await makeCtx();
    await writeFile(join(dir, "la.bin"), Buffer.alloc(100, 0));
    await expect(
      readDocumentTool.execute({ path: "la.bin", offset: 0, maxChars: 1000 }, toolCtx),
    ).rejects.toThrow(/nhị phân/);
    await expect(
      readDocumentTool.execute({ path: "../../etc/passwd", offset: 0, maxChars: 1000 }, toolCtx),
    ).rejects.toThrow(/ngoài/);
  });
});
