import { describe, expect, it } from "vitest";
import { parseSkillFrontmatter } from "../src/skill-frontmatter.js";

describe("parseSkillFrontmatter", () => {
  it("đọc name/description/slug + tags dạng [a, b]", () => {
    const fm = parseSkillFrontmatter(
      "---\nname: Viết email\ndescription: Soạn email bán hàng\nslug: viet-email\ntags: [email, sales]\n---\n# Hướng dẫn\nBước 1...",
    );
    expect(fm.fields.name).toBe("Viết email");
    expect(fm.fields.description).toBe("Soạn email bán hàng");
    expect(fm.fields.slug).toBe("viet-email");
    expect(fm.tags).toEqual(["email", "sales"]);
    expect(fm.body.startsWith("# Hướng dẫn")).toBe(true);
  });
});

describe("parseSkillFrontmatter — khối nhiều dòng", () => {
  it("description: > gộp các dòng thụt lề thành một dòng", () => {
    const fm = parseSkillFrontmatter(
      "---\nname: Báo cáo\ndescription: >\n  Dùng khi cần lập báo cáo\n  doanh thu tuần.\nlicense: MIT\n---\nnội dung",
    );
    expect(fm.fields.description).toBe("Dùng khi cần lập báo cáo doanh thu tuần.");
    expect(fm.fields.license).toBe("MIT");
    expect(fm.body).toBe("nội dung");
  });
});
