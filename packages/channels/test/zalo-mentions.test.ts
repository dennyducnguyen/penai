import { describe, expect, it } from "vitest";
import { planZaloTags, zaloMentionsIn } from "../src/zalo-mentions.js";

const M = [{ uid: "1", name: "Heineken Việt Nam" }, { uid: "2", name: "Lan" }, { uid: "3", name: "Lan Anh" }, { uid: "4", name: "Hải Giang" }];

describe("gắn thẻ Zalo khi gửi qua API", () => {
  it("gắn vào đúng chỗ đã viết @tên, không phân biệt hoa thường và dấu", () => {
    const p = planZaloTags("Chào @heineken viet nam nhé", ["heineken viet nam"], M);
    expect(p).toMatchObject({ text: "Chào @Heineken Việt Nam nhé", mentions: [M[0]], missing: [], ambiguous: [] });
    expect(zaloMentionsIn(p.text, p.mentions)).toEqual([{ pos: 5, uid: "1", len: 18 }]);
  });
  it("chưa có @tên thì thêm ở đầu tin; nhận cả uid; không gắn trùng", () => {
    expect(planZaloTags("17h xe tới", ["Heineken", "1"], M).text).toBe("@Heineken Việt Nam 17h xe tới");
  });
  it("trùng đúng tên ngắn thì lấy người đó; không rõ là ai hoặc không có thì báo lại", () => {
    expect(planZaloTags("x", ["Lan"], M).mentions).toEqual([M[1]]);
    expect(planZaloTags("x", ["la"], M).ambiguous[0]!.matches).toEqual(["Lan", "Lan Anh"]);
    expect(planZaloTags("x", ["Nam Định"], M).missing).toEqual(["Nam Định"]);
  });
  it("tên này nằm trong tên kia thì hai thẻ không chồng nhau", () => {
    expect(zaloMentionsIn("@Lan Anh và @Lan", [M[1]!, M[2]!])).toEqual([{ pos: 0, uid: "3", len: 8 }, { pos: 12, uid: "2", len: 4 }]);
  });
});
