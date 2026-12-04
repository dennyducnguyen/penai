import { describe, expect, it } from "vitest";
import AdmZip from "adm-zip";
import { readSkillZip } from "../src/skills-fs.js";

describe("readSkillZip size limits", () => {
  it("accepts a template over 2 MB", () => {
    const zip = new AdmZip();
    zip.addFile("SKILL.md", Buffer.from("---\nname: test\ndescription: test\n---\n"));
    zip.addFile("assets/template.pdf", Buffer.alloc(3 * 1024 * 1024, 65));
    expect(readSkillZip(zip.toBuffer()).files).toHaveLength(1);
  });

  it("rejects a file over 100 MB before decompressing it", () => {
    const zip = new AdmZip();
    zip.addFile("SKILL.md", Buffer.from("---\nname: test\ndescription: test\n---\n"));
    zip.addFile("assets/template.pdf", Buffer.alloc(101 * 1024 * 1024, 65));
    expect(() => readSkillZip(zip.toBuffer())).toThrow(/quá 100MB/);
  });
});

describe("readSkillZip vị trí SKILL.md", () => {
  const md = Buffer.from("---\nname: A\ndescription: B\n---\nx");
  it("thư mục lồng nhiều cấp + tên skill.md chữ thường + rác macOS", () => {
    const zip = new AdmZip();
    zip.addFile("skills/ban-hang/skill.md", md);
    zip.addFile("skills/ban-hang/references/gia.md", Buffer.from("giá"));
    zip.addFile("__MACOSX/skills/ban-hang/._skill.md", Buffer.from("rac"));
    zip.addFile("skills/ban-hang/.DS_Store", Buffer.from("rac"));
    const r = readSkillZip(zip.toBuffer());
    expect(r.skillMd).toContain("name: A");
    expect(r.files.map((f) => f.path)).toEqual(["references/gia.md"]);
  });
  it("không có SKILL.md thì báo lỗi rõ", () => {
    const zip = new AdmZip();
    zip.addFile("README.md", md);
    expect(() => readSkillZip(zip.toBuffer())).toThrow(/SKILL\.md/);
  });
});
