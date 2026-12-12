import { describe, expect, it } from "vitest";
import {
  minIntervalMs,
  nextRun,
  normalizeSchedule,
} from "../src/cron.js";

const VN = "Asia/Ho_Chi_Minh";
// 15:29:16 Chủ nhật 27/09/2026 giờ Việt Nam
const now = new Date("2026-09-27T08:29:16Z");

describe("lịch theo múi giờ (không phụ thuộc giờ máy chủ)", () => {
  it('"at" không ghi múi giờ → hiểu theo múi giờ của job', () => {
    expect(nextRun("at 2026-09-28 08:00", now, VN)).toEqual(new Date("2026-09-28T01:00:00Z"));
    expect(nextRun("at 2026-09-28 08:00", now, "UTC")).toEqual(new Date("2026-09-28T08:00:00Z"));
  });

  it("cron theo múi giờ của job", () => {
    // 8:00 hằng ngày giờ VN = 01:00 UTC
    expect(nextRun("0 8 * * *", now, VN)).toEqual(new Date("2026-09-28T01:00:00Z"));
    expect(nextRun("0 8 * * *", now, "UTC")).toEqual(new Date("2026-09-28T08:00:00Z"));
    // 17:30 thứ Hai–thứ Sáu: hôm nay Chủ nhật → thứ Hai 28/09
    expect(nextRun("30 17 * * 1-5", now, VN)).toEqual(new Date("2026-09-28T10:30:00Z"));
  });
});

describe("normalizeSchedule", () => {
  it('"in 30m" → thời điểm cụ thể theo giờ địa phương', () => {
    expect(normalizeSchedule("in 30m", now, VN)).toBe("at 2026-09-27 15:59:16");
    expect(normalizeSchedule("in 2 giờ", now, VN)).toBe("at 2026-09-27 17:29:16");
    expect(normalizeSchedule("in 1d", now, VN)).toBe("at 2026-09-28 15:29:16");
  });

  it("báo lỗi dễ hiểu", () => {
    expect(() => normalizeSchedule("at 2026-09-28", now, VN)).toThrow(/Thiếu giờ/);
    expect(() => normalizeSchedule("at 30/02/2026 08:00", now, VN)).toThrow(/Không có thời điểm/);
    expect(() => normalizeSchedule("at 2026-09-28 25:00", now, VN)).toThrow(/không hợp lệ/);
    expect(() => normalizeSchedule("every 0m", now, VN)).toThrow(/lớn hơn 0/);
    expect(() => normalizeSchedule("mai 8h", now, VN)).toThrow(/Lịch không hợp lệ/);
    expect(() => normalizeSchedule("99 99 * * *", now, VN)).toThrow(/Lịch không hợp lệ/);
  });
});

describe("minIntervalMs", () => {
  it("chu kỳ ngắn nhất", () => {
    expect(minIntervalMs("every 5m", now, VN)).toBe(300_000);
    expect(minIntervalMs("*/2 * * * *", now, VN)).toBe(120_000);
    expect(minIntervalMs("0 8 * * *", now, VN)).toBe(86_400_000);
    expect(minIntervalMs("at 2026-09-28 08:00", now, VN)).toBe(Infinity);
  });
});
