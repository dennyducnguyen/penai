/**
 * Dashboard → Nâng cấp: xem phiên bản đang chạy, kiểm bản mới trên kho mã, bấm cập nhật.
 *
 * Ứng dụng chạy bằng user thường nên KHÔNG tự chạy lệnh cập nhật (cần root). Nó chỉ
 * tạo file yêu cầu rỗng trong PENAI_UPDATE_REQUEST_DIR (thư mục nhà của dịch vụ);
 * đơn vị systemd <bản-cài>-dashboard-update (root) thấy file thì chạy
 * `penai dashboard-request` — lệnh cập nhật thường lệ: sao lưu, cài, migration, khởi
 * động lại, lỗi thì quay về bản cũ — rồi ghi JSON vào PENAI_UPDATE_STATUS_DIR
 * (ứng dụng chỉ đọc). Hai biến môi trường do deploy/templates/penai.service đặt;
 * thiếu (máy dev, cài không bằng script) thì trang chỉ hiện phiên bản.
 */
import { open, readFile, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { hasRole } from "@penai/shared";
import { recordAudit, type Db } from "@penai/db";
import { RELEASE } from "./version.js";

const REQ_CHECK = ".penai-update-check";
const REQ_RUN = ".penai-update-run";
/** Dashboard → Providers → Cài / Cập nhật CLI: claude (Claude Code), agy (Antigravity). */
const CLI_NAMES = ["claude", "agy"] as const;
type CliName = (typeof CLI_NAMES)[number];
const reqCli = (name: CliName) => `.penai-install-${name}`;
/** Lượt cài Claude "đang cài" quá lâu thì coi như đã dừng. */
const CLI_STALE_MS = 30 * 60 * 1000;
/** Lượt cập nhật "đang chạy" quá lâu (máy tắt giữa chừng…) thì coi như đã dừng. */
const RUN_STALE_MS = 3 * 60 * 60 * 1000;
/** Vừa kiểm xong trong khoảng này thì không kiểm lại (tránh bấm liên tục gọi kho mã). */
const CHECK_FRESH_MS = 20 * 1000;

type Json = Record<string, unknown>;

function dirs(): { req: string; st: string } | null {
  const req = process.env.PENAI_UPDATE_REQUEST_DIR;
  const st = process.env.PENAI_UPDATE_STATUS_DIR;
  return req && st ? { req, st } : null;
}

async function readStatus(dir: string, name: string): Promise<Json | null> {
  try {
    return JSON.parse(await readFile(join(dir, name), "utf8")) as Json;
  } catch {
    return null;
  }
}

async function exists(p: string): Promise<boolean> {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

/** Vài dòng cuối nhật ký lượt cập nhật đang chạy (chỉ file do lệnh penai tạo). */
async function logTail(dir: string, name: unknown, lines = 12): Promise<string[]> {
  if (typeof name !== "string" || !/^dashboard-update-[0-9A-Z]+\.log$/.test(name)) return [];
  let fh;
  try {
    fh = await open(join(dir, name), "r");
    const { size } = await fh.stat();
    const len = Math.min(size, 64 * 1024);
    const buf = Buffer.alloc(len);
    await fh.read(buf, 0, len, size - len);
    return buf
      .toString("utf8")
      .split("\n")
      .filter((l) => l.trim())
      .slice(-lines);
  } catch {
    return [];
  } finally {
    await fh?.close();
  }
}

/**
 * Trạng thái CLI do `penai install-cli <claude|agy>` ghi (cli-<tên>.json): cách chạy
 * (native | emu = qua giả lập CPU | legacy = Claude 2.1.112 | none), phiên bản, lượt cài gần nhất.
 */
export async function readCliStatus(name: "claude" | "agy"): Promise<Json | null> {
  const d = dirs();
  return d ? readStatus(d.st, `cli-${name}.json`) : null;
}

function isRunning(run: Json | null): boolean {
  if (!run || run.state !== "running") return false;
  const t = Date.parse(String(run.startedAt ?? ""));
  return Number.isFinite(t) && Date.now() - t < RUN_STALE_MS;
}

export function registerSystemUpdateRoutes(app: FastifyInstance, deps: { db: Db }): void {
  const guard = (req: FastifyRequest, reply: FastifyReply): boolean => {
    if (!hasRole(req.authCtx.role, "ws_admin")) {
      void reply.code(403).send({ error: "Chỉ tài khoản Quản trị xem và cập nhật phiên bản" });
      return false;
    }
    return true;
  };

  async function state() {
    const d = dirs();
    if (!d) return { supported: false as const };
    const [ready, check, run, pendingCheck, pendingRun] = await Promise.all([
      readStatus(d.st, "update-ready.json"),
      readStatus(d.st, "update-check.json"),
      readStatus(d.st, "update-run.json"),
      exists(join(d.req, REQ_CHECK)),
      exists(join(d.req, REQ_RUN)),
    ]);
    return { supported: true as const, d, ready, check, run, pendingCheck, pendingRun };
  }

  app.get("/v1/system/update", async (req, reply) => {
    if (!guard(req, reply)) return;
    const s = await state();
    if (!s.supported) return { supported: false, current: RELEASE };
    const running = isRunning(s.run);
    return {
      supported: true,
      ready: !!s.ready,
      allowed: s.ready?.allowed !== false,
      // Bấm cập nhật: chỉ người đăng nhập Dashboard (không nhận khóa API)
      canRun: s.ready?.allowed !== false && req.authInfo?.kind === "web",
      current: RELEASE,
      check: s.check,
      run: s.run ? { ...s.run, state: s.run.state === "running" && !running ? "stale" : s.run.state } : null,
      running,
      pending: { check: s.pendingCheck, run: s.pendingRun },
      progress: running && s.run ? await logTail(s.d.st, s.run.log) : [],
    };
  });

  app.post("/v1/system/update/check", async (req, reply) => {
    if (!guard(req, reply)) return;
    const s = await state();
    if (!s.supported || !s.ready) {
      return reply.code(409).send({ error: "Máy chủ chưa sẵn sàng cập nhật từ Dashboard — chạy một lần: sudo penai update" });
    }
    if (s.pendingCheck || s.pendingRun || isRunning(s.run)) return { queued: true };
    const last = Date.parse(String(s.check?.checkedAt ?? ""));
    if (Number.isFinite(last) && Date.now() - last < CHECK_FRESH_MS) return { queued: false, fresh: true };
    await writeFile(join(s.d.req, REQ_CHECK), "");
    return { queued: true };
  });

  // Dashboard → Providers → Cài / Cập nhật Claude hoặc Antigravity: máy chủ chọn cách chạy hợp
  // CPU (chạy thẳng, qua giả lập CPU, Claude còn bản 2.1.112) — xem install_*_cli trong deploy/penai.
  const cliName = (req: FastifyRequest): CliName | null => {
    const n = (req.params as { name?: string }).name;
    return (CLI_NAMES as readonly string[]).includes(n ?? "") ? (n as CliName) : null;
  };

  app.get("/v1/system/cli/:name", async (req, reply) => {
    if (!guard(req, reply)) return;
    const name = cliName(req);
    if (!name) return reply.code(404).send({ error: "Chỉ có claude hoặc agy" });
    const s = await state();
    if (!s.supported) return { supported: false };
    const st = await readStatus(s.d.st, `cli-${name}.json`);
    const at = Date.parse(String(st?.at ?? ""));
    const installing = st?.state === "installing" && Number.isFinite(at) && Date.now() - at < CLI_STALE_MS;
    return {
      supported: true,
      ready: !!s.ready,
      canInstall: !!s.ready && req.authInfo?.kind === "web",
      pending: await exists(join(s.d.req, reqCli(name))),
      installing,
      status: st,
    };
  });

  app.post("/v1/system/cli/:name/install", async (req, reply) => {
    if (!guard(req, reply)) return;
    const name = cliName(req);
    if (!name) return reply.code(404).send({ error: "Chỉ có claude hoặc agy" });
    if (req.authInfo?.kind !== "web") {
      return reply.code(403).send({ error: "Cài phải bấm từ Dashboard (đăng nhập bằng tài khoản Quản trị)" });
    }
    const s = await state();
    if (!s.supported || !s.ready) {
      return reply.code(409).send({ error: `Máy chủ chưa sẵn sàng cài từ Dashboard — chạy trên máy chủ: sudo penai install-cli ${name}` });
    }
    if (await exists(join(s.d.req, reqCli(name)))) return { queued: true };
    await writeFile(join(s.d.req, reqCli(name)), "");
    await recordAudit(deps.db, req.authCtx, "system.cli_install", { cli: name });
    return { queued: true };
  });

  app.post("/v1/system/update/run", async (req, reply) => {
    if (!guard(req, reply)) return;
    if (req.authInfo?.kind !== "web") {
      return reply.code(403).send({ error: "Cập nhật phải bấm từ Dashboard (đăng nhập bằng tài khoản Quản trị)" });
    }
    const s = await state();
    if (!s.supported || !s.ready) {
      return reply.code(409).send({ error: "Máy chủ chưa sẵn sàng cập nhật từ Dashboard — chạy một lần: sudo penai update" });
    }
    if (s.ready.allowed === false) {
      return reply.code(403).send({ error: "Người quản lý máy chủ đã tắt cập nhật từ Dashboard" });
    }
    if (s.pendingRun || isRunning(s.run)) return reply.code(409).send({ error: "Đang có một lượt cập nhật" });
    await writeFile(join(s.d.req, REQ_RUN), "");
    const latest = (s.check?.latest ?? {}) as Json;
    await recordAudit(deps.db, req.authCtx, "system.update", {
      from: RELEASE.ref ?? RELEASE.version,
      to: latest.name ?? null,
      version: latest.version ?? null,
    });
    return { queued: true };
  });
}
