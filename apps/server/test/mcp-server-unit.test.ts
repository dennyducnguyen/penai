import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { isMcpPublicPath, pkceMatches, validRedirectUri } from "../src/mcp-server.js";
import { isPlatformRejected, loadImageInput } from "../src/inbox.js";


describe("MCP server — OAuth helpers", () => {
  it("PKCE S256", () => {
    const verifier = "a".repeat(43) + "-._~";
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    expect(pkceMatches(verifier, challenge)).toBe(true);
    expect(pkceMatches(verifier + "x", challenge)).toBe(false);
    expect(pkceMatches("ngan", challenge)).toBe(false);
  });

  it("callback: https hoặc http loopback", () => {
    expect(validRedirectUri("https://claude.ai/api/mcp/auth_callback")).toBe(true);
    expect(validRedirectUri("http://localhost:6274/oauth/callback")).toBe(true);
    expect(validRedirectUri("http://127.0.0.1:33418/callback")).toBe(true);
    expect(validRedirectUri("http://evil.example/cb")).toBe(false);
    expect(validRedirectUri("https://user:pw@x.example/cb")).toBe(false);
    expect(validRedirectUri("https://x.example/cb#frag")).toBe(false);
    expect(validRedirectUri("javascript:alert(1)")).toBe(false);
  });

  it("đường dẫn công khai (tự xác thực)", () => {
    expect(isMcpPublicPath("/mcp")).toBe(true);
    expect(isMcpPublicPath("/.well-known/oauth-protected-resource/mcp")).toBe(true);
    expect(isMcpPublicPath("/oauth/token")).toBe(true);
    expect(isMcpPublicPath("/oauth/mcp/callback")).toBe(false);
    expect(isMcpPublicPath("/v1/mcp-server")).toBe(false);
  });
});

describe("Inbox — cấu hình + ảnh gửi đi", () => {

  it("phân biệt lỗi Zalo từ chối (chắc chắn chưa gửi) với lỗi mạng", () => {
    const zalo = Object.assign(new Error("Tham số không hợp lệ"), { name: "ZcaApiError" });
    expect(isPlatformRejected(zalo)).toBe(true);
    expect(isPlatformRejected(Object.assign(new Error("x"), { zaloRejected: true }))).toBe(true);
    expect(isPlatformRejected(new Error("ETIMEDOUT"))).toBe(false);
  });

  it("chặn URL trỏ vào mạng nội bộ (SSRF)", async () => {
    await expect(loadImageInput("http://127.0.0.1:18800/healthz")).rejects.toThrow(/mạng nội bộ/);
    await expect(loadImageInput("http://[::1]/a.png")).rejects.toThrow(/mạng nội bộ/);
    await expect(loadImageInput("http://169.254.169.254/latest")).rejects.toThrow(/mạng nội bộ/);
    await expect(loadImageInput("file:///etc/passwd")).rejects.toThrow(/http/);
  });
});
