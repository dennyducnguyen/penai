import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CodexProvider, codexHttpError, createProviderRegistry, type CodexAuth } from "../src/index.js";

// Lỗi thật ChatGPT trả khi hết hạn mức (18/12/2026, gói Plus, phiên 5 giờ)
function limitBody(resetsInSec: number, windowMin = 300): string {
  return JSON.stringify({
    error: {
      type: "usage_limit_reached",
      message: "The usage limit has been reached",
      plan_type: "plus",
      resets_at: Math.floor(Date.now() / 1000) + resetsInSec,
      eligible_promo: null,
      limit_window_minutes: windowMin,
      resets_in_seconds: resetsInSec,
    },
  });
}

function fakeAuth(id: string): CodexAuth {
  return { accessToken: "at-" + id, refreshToken: "rt-" + id, idToken: "id-" + id, accountId: id, email: `${id}@x.com`, expiresAt: Date.now() + 3600_000 };
}

describe("codexHttpError — hết hạn mức ChatGPT", () => {
  it("câu tiếng Việt: phiên 5 giờ, gói, giờ mở lại, link hướng dẫn; nghỉ tới lúc mở lại", () => {
    const e = codexHttpError(429, limitBody(15167), null);
    expect(e.status).toBe(429);
    expect(e.message).toMatch(/^Codex API lỗi 429: tài khoản ChatGPT đã đạt giới hạn sử dụng \(giới hạn theo phiên 5 giờ, gói plus\)/);
    expect(e.message).toMatch(/ChatGPT mở lại lúc \d\d:\d\d \d\d\/\d\d \(khoảng 4 giờ 13 phút nữa\)/);
    expect(e.message).toContain("thêm tài khoản ChatGPT khác ở Providers");
    expect(e.message).toContain("https://help.penai.vn/provider/#het-han-muc-chatgpt");
    expect(e.message).not.toContain("{");
    expect(e.retryAfterMs).toBeGreaterThan(15_000_000);
    expect(e.usageLimit?.window).toBe("giới hạn theo phiên 5 giờ");
  });

  it("giới hạn tuần", () => {
    expect(codexHttpError(429, limitBody(3 * 86400, 10080), null).message).toContain("giới hạn theo tuần");
  });

  it("lỗi khác giữ nguyên nội dung gốc", () => {
    const e = codexHttpError(429, "rate limited", "30");
    expect(e.message).toBe("Codex API lỗi 429: rate limited");
    expect(e.retryAfterMs).toBe(30_000);
    expect(e.usageLimit).toBeUndefined();
  });
});

describe("CodexProvider — nhiều tài khoản khi hết hạn mức", () => {
  let accountsDir: string;
  let legacyFile: string;
  beforeEach(async () => {
    const dir = await mkdtemp(join(tmpdir(), "penai-codex-limit-"));
    legacyFile = join(dir, "codex-auth.json");
    accountsDir = join(dir, "accounts");
    await mkdir(accountsDir, { recursive: true });
    for (const id of ["a1", "a2"]) await writeFile(join(accountsDir, `${id}.json`), JSON.stringify(fakeAuth(id)));
  });
  afterEach(() => vi.unstubAllGlobals());

  const enc = new TextEncoder();
  const ok = () => ({
    ok: true,
    status: 200,
    headers: new Headers(),
    body: (async function* () {
      yield enc.encode(`data: ${JSON.stringify({ type: "response.output_text.delta", delta: "chào" })}\n\n`);
      yield enc.encode(`data: ${JSON.stringify({ type: "response.completed", response: { output: [], usage: { input_tokens: 1, output_tokens: 1 } } })}\n\n`);
    })(),
  });
  const limited = (sec: number) => ({ ok: false, status: 429, body: null, headers: new Headers(), text: async () => limitBody(sec) });

  it("tài khoản hết hạn mức → chuyển ngay sang tài khoản kia, tài khoản hết hạn mức nghỉ tới giờ mở lại", async () => {
    const p = new CodexProvider("codex", { authFile: legacyFile, accountsDir });
    const called: string[] = [];
    vi.stubGlobal("fetch", async (_u: unknown, init: { headers: Record<string, string> }) => {
      const a = init.headers["chatgpt-account-id"]!;
      called.push(a);
      return a === "a1" ? limited(7200) : ok();
    });
    for (let i = 0; i < 4; i++) {
      const r = await p.chat({ model: "gpt-5.5", messages: [{ role: "user", content: "hi" }] });
      expect(r.content).toBe("chào");
    }
    // a1 chỉ bị thử đúng 1 lần, sau đó nghỉ ~2 giờ; mọi lượt sau đi thẳng a2
    expect(called.filter((a) => a === "a1").length).toBe(1);
    const a1 = p.listAccounts().find((a) => a.accountId === "a1")!;
    expect(a1.status).toBe("cooldown");
    expect(a1.cooldownSeconds).toBeGreaterThan(7000);
  });

  it("xoay vòng đều giữa các tài khoản còn hạn mức", async () => {
    const p = new CodexProvider("codex", { authFile: legacyFile, accountsDir });
    const called: string[] = [];
    vi.stubGlobal("fetch", async (_u: unknown, init: { headers: Record<string, string> }) => {
      called.push(init.headers["chatgpt-account-id"]!);
      return ok();
    });
    for (let i = 0; i < 6; i++) await p.chat({ model: "gpt-5.5", messages: [{ role: "user", content: "hi" }] });
    expect(called.filter((a) => a === "a1").length).toBe(3);
    expect(called.filter((a) => a === "a2").length).toBe(3);
  });

  it("cả 2 tài khoản đều hết hạn mức → một câu gộp kèm giờ mở lại sớm nhất", async () => {
    const p = new CodexProvider("codex", { authFile: legacyFile, accountsDir });
    vi.stubGlobal("fetch", async (_u: unknown, init: { headers: Record<string, string> }) =>
      limited(init.headers["chatgpt-account-id"] === "a1" ? 9000 : 1800),
    );
    const err = await p.chat({ model: "gpt-5.5", messages: [{ role: "user", content: "hi" }] }).catch((e: Error) => e);
    expect((err as Error).message).toMatch(/cả 2 tài khoản ChatGPT đều đã đạt giới hạn sử dụng/);
    expect((err as Error).message).toMatch(/sớm nhất lúc .* \(khoảng 30 phút nữa\)/);
    expect((err as Error).message).toContain("help.penai.vn");
  });

  it("một tài khoản hết hạn mức → không thử lại 3 lần, báo ngay", async () => {
    const one = await mkdtemp(join(tmpdir(), "penai-codex-one-"));
    await writeFile(join(one, "auth.json"), JSON.stringify(fakeAuth("solo")));
    const p = new CodexProvider("codex", { authFile: join(one, "auth.json"), accountsDir: join(one, "acc") });
    let calls = 0;
    vi.stubGlobal("fetch", async () => {
      calls++;
      return limited(600);
    });
    const err = await p.chat({ model: "gpt-5.5", messages: [{ role: "user", content: "hi" }] }).catch((e: Error) => e);
    expect(calls).toBe(1);
    expect((err as Error).message).toMatch(/đã đạt giới hạn sử dụng/);
  });
});

describe("model không dùng được / chưa chọn", () => {
  it("model ChatGPT đã gỡ: câu tiếng Việt, API công khai vẫn nhận ra để thử ứng viên kế", () => {
    const e = codexHttpError(400, `{"detail":"The 'gpt-5.5' model is not supported when using Codex with a ChatGPT account."}`, null);
    expect(e.message).toContain('không dùng được model "gpt-5.5"');
    expect(e.message).toContain("Agents → Cấu hình");
    expect(e.message).toContain("model_not_found");
  });

  it("trợ lý chưa chọn provider: nhắc vào Providers và Agents", () => {
    expect(() => createProviderRegistry({}).get("")).toThrow(/chưa chọn model AI.*Providers.*Agents/);
  });
});
