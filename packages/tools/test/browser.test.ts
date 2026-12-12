import { mkdtemp, readdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { WorkspaceContext } from "@penai/shared";
import {
  cookieInDomains,
  cookieMeta,
  createDefaultToolRegistry,
  isPrivateAddress,
  isUrlAllowed,
  loadCookieJson,
  mergeSessionCookies,
  parseCookieInput,
  type BrowserAction,
  type BrowserCookie,
} from "../src/index.js";

const future = Math.floor(Date.now() / 1000) + 30 * 86400;

// Dạng Cookie-Editor → Export → JSON (giá trị giả)
const COOKIE_EDITOR = JSON.stringify([
  { domain: ".shopee.vn", expirationDate: future, hostOnly: false, httpOnly: true, name: "SPC_EC", path: "/", sameSite: "no_restriction", secure: true, session: false, storeId: "0", value: "abc" },
  { domain: "shopee.vn", expirationDate: future, hostOnly: true, httpOnly: false, name: "SPC_SI", path: "/", sameSite: "lax", secure: true, session: false, value: "def" },
  { domain: ".shopee.vn", hostOnly: false, httpOnly: false, name: "_hj", path: "/", sameSite: "unspecified", secure: false, session: true, value: "x" },
  { domain: ".shopee.vn", expirationDate: future, name: "BAD NAME", path: "/", value: "1" },
]);

describe("parseCookieInput", () => {
  it("đọc JSON Cookie-Editor: tên miền, host-only, sameSite, cookie phiên; bỏ cookie hỏng", () => {
    const c = parseCookieInput(COOKIE_EDITOR);
    expect(c.map((x) => x.name)).toEqual(["SPC_EC", "SPC_SI", "_hj"]);
    expect(c[0]).toMatchObject({ domain: ".shopee.vn", sameSite: "None", secure: true, httpOnly: true, expires: future });
    expect(c[1]).toMatchObject({ domain: "shopee.vn", sameSite: "Lax" });
    expect(c[2]).toMatchObject({ expires: -1, sameSite: "Lax" });
  });
});

describe("gộp / lọc cookie", () => {
  const ck = (name: string, domain: string, value = "v", expires = future): BrowserCookie => ({
    name, value, domain, path: "/", expires, httpOnly: false, secure: true, sameSite: "Lax",
  });

  it("mergeSessionCookies chỉ nhận cookie thuộc tên miền hồ sơ đã có (không gom cookie quảng cáo)", () => {
    const profile = [ck("SPC_EC", ".shopee.vn", "old")];
    const session = [ck("SPC_EC", ".shopee.vn", "new"), ck("x", "cf.shopee.vn"), ck("ads", ".doubleclick.net")];
    const out = mergeSessionCookies(profile, session);
    expect(out.map((c) => `${c.name}@${c.domain}=${c.value}`).sort()).toEqual(["SPC_EC@.shopee.vn=new", "x@cf.shopee.vn=v"]);
    expect(cookieInDomains({ domain: "evilshopee.vn" }, ["shopee.vn"])).toBe(false);
  });

  it("cookieMeta không chứa giá trị; loadCookieJson bỏ phần tử hỏng", () => {
    const meta = cookieMeta([ck("a", ".x.vn", "bi-mat")]);
    expect(JSON.stringify(meta)).not.toContain("bi-mat");
    expect(meta[0]!.valueLength).toBe(6);
    expect(loadCookieJson(JSON.stringify([ck("a", ".x.vn"), { name: "", domain: "x" }]))).toHaveLength(1);
    expect(loadCookieJson("không phải json")).toEqual([]);
  });
});

describe("chặn mạng nội bộ (SSRF)", () => {
  it("isPrivateAddress", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1"]) {
      expect(isPrivateAddress(ip), ip).toBe(true);
    }
    for (const ip of ["8.8.8.8", "160.30.161.46", "2606:4700:4700::1111"]) expect(isPrivateAddress(ip), ip).toBe(false);
  });

  it("isUrlAllowed chặn localhost, IP riêng, giao thức lạ; cho data:/about:", async () => {
    expect(await isUrlAllowed("http://127.0.0.1:18800/healthz", false)).toBe(false);
    expect(await isUrlAllowed("http://localhost/", false)).toBe(false);
    expect(await isUrlAllowed("http://[::1]/", false)).toBe(false);
    expect(await isUrlAllowed("http://192.168.1.1/admin", false)).toBe(false);
    expect(await isUrlAllowed("http://intranet/", false)).toBe(false);
    expect(await isUrlAllowed("file:///etc/passwd", false)).toBe(false);
    expect(await isUrlAllowed("ftp://example.com/", false)).toBe(false);
    expect(await isUrlAllowed("data:text/html,hi", false)).toBe(true);
    expect(await isUrlAllowed("about:blank", false)).toBe(true);
    expect(await isUrlAllowed("http://8.8.8.8/", false)).toBe(true);
    expect(await isUrlAllowed("http://127.0.0.1/", true)).toBe(true);
  });
});

describe("tool browser", () => {
  const ctx: WorkspaceContext = {
    workspaceId: "00000000-0000-0000-0000-000000000001",
    userId: "00000000-0000-0000-0000-000000000002",
    role: "operator",
  };
  const reg = createDefaultToolRegistry();
  let dir = "";
  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), "penai-browser-"));
  });

  it("không có trình duyệt trong ngữ cảnh → báo chưa bật (không lỗi)", async () => {
    const r = await reg.execute("browser", { action: "open", url: "https://tiki.vn" }, { ctx, workspaceDataDir: dir });
    expect(r.isError).toBe(false);
    expect(r.result).toMatch(/chưa bật/);
  });
});

describe("tool browser — tải file", () => {
  const ctx: WorkspaceContext = {
    workspaceId: "00000000-0000-0000-0000-000000000001",
    userId: "00000000-0000-0000-0000-000000000002",
    role: "operator",
  };
  const reg = createDefaultToolRegistry();

  it("click kèm saveTo/fileName: báo trình duyệt chờ tải, lưu tên không dấu, trùng thì thêm -1", async () => {
    const dir = await mkdtemp(join(tmpdir(), "penai-dl-"));
    const seen: BrowserAction[] = [];
    const browser = {
      act: async (a: BrowserAction) => {
        seen.push(a);
        return {
          text: "Trang sau khi tải",
          download: { suggestedFilename: "ND 15.docx", saveAs: (p: string) => writeFile(p, "noi dung") },
        };
      },
    };
    const args = { action: "click", ref: "e5", saveTo: "van-ban", fileName: "Nghị định 15/2026/NĐ-CP về Đất đai" };
    const r1 = await reg.execute("browser", args, { ctx, workspaceDataDir: dir, workDir: dir, browser });
    const r2 = await reg.execute("browser", args, { ctx, workspaceDataDir: dir, workDir: dir, browser });
    expect(seen[0]).toEqual({ action: "click", ref: "e5", expectDownload: true });
    expect(r1.result).toMatch(/Đã tải và lưu file thành công: van-ban\/nghi-dinh-15-2026-nd-cp-ve-dat-dai\.docx/);
    expect(r2.result).toMatch(/nghi-dinh-15-2026-nd-cp-ve-dat-dai-1\.docx/);
    expect((await readdir(join(dir, "van-ban"))).sort()).toEqual(["nghi-dinh-15-2026-nd-cp-ve-dat-dai-1.docx", "nghi-dinh-15-2026-nd-cp-ve-dat-dai.docx"]);
  });

  it("không được ghi thư viện của agent → từ chối lưu vào thu-vien", async () => {
    const dir = await mkdtemp(join(tmpdir(), "penai-dl-"));
    const lib = await mkdtemp(join(tmpdir(), "penai-lib-"));
    const browser = { act: async () => ({ text: "ok", download: { suggestedFilename: "a.pdf", saveAs: (p: string) => writeFile(p, "x") } }) };
    const r = await reg.execute(
      "browser",
      { action: "click", ref: "e1", saveTo: "thu-vien", fileName: "a" },
      { ctx, workspaceDataDir: dir, workDir: dir, libraryDir: lib, canWriteLibrary: false, browser },
    );
    expect(r.isError).toBe(true);
  });
});
