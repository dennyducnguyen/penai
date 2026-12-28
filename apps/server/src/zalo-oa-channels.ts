/**
 * Kênh Zalo Official Account (kind "zalo").
 *
 * - GET  /v1/channels/zalo-oa/info: link webhook của bản PenAI này + link hướng dẫn (hộp thêm kênh hiển thị).
 * - POST /v1/channels/zalo-oa/connect: tạo kênh / kết nối lại — đổi Refresh Token lấy token mới ngay để biết khóa đúng.
 * - GET  /v1/channels/:id/zalo-oa: trạng thái token, webhook, lỗi gửi gần nhất.
 * - POST /webhooks/zalo: một địa chỉ chung cho mọi OA, tìm kênh theo mã ứng dụng + mã OA rồi kiểm chữ ký.
 *
 * Tài liệu: docs/zalo-oa.md.
 */
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { decryptSecret, encryptSecret, hasRole, logger } from "@penai/shared";
import { createChannel, getAgentByKey, getChannelById, listChannels, recordAudit, updateChannel, type ChannelRow, type Db } from "@penai/db";
import {
  ZaloOaChannel,
  fetchZaloOaInfo,
  parseZaloOaCredentials,
  refreshZaloOaToken,
  serializeZaloOaCredentials,
  zaloOaEventKeys,
  type ZaloOaCredentials,
  type ZaloOaError,
  type ZaloOaInfo,
} from "@penai/channels";
import { applyChannelChange, channelHandlers } from "./channels-runtime.js";

export const ZALO_OA_GUIDE_URL = "https://help.penai.vn/zalo-oa/";

function webhookUrl(): string | null {
  const base = (process.env.PENAI_PUBLIC_URL ?? "").trim().replace(/\/+$/, "");
  return base ? `${base}/webhooks/zalo` : null;
}

const key = (max: number) => z.string().trim().max(max).optional();
const ConnectBody = z.object({
  /** Kết nối lại kênh này; ô khóa để trống = giữ khóa cũ */
  channelId: z.string().uuid().optional(),
  appId: key(40),
  secretKey: key(200),
  oaSecretKey: key(200),
  refreshToken: key(4000),
  agentKey: z.string().max(100).optional(),
  name: z.string().trim().max(200).optional(),
  requirePairing: z.boolean().optional(),
  agentReply: z.boolean().optional(),
});

const configOf = (c: ChannelRow): Record<string, unknown> => (c.config as Record<string, unknown>) ?? {};

function credsOf(row: ChannelRow | undefined): ZaloOaCredentials {
  try {
    return parseZaloOaCredentials(row?.tokenEncrypted ? decryptSecret(row.tokenEncrypted) : "");
  } catch {
    return parseZaloOaCredentials("");
  }
}

function toEnabledChannel(c: ChannelRow) {
  return { id: c.id, workspaceId: c.workspaceId, kind: c.kind, name: c.name, agentId: c.agentId, tokenEncrypted: c.tokenEncrypted, config: configOf(c), requirePairing: c.requirePairing };
}

export function registerZaloOaRoutes(app: FastifyInstance, deps: { db: Db }): void {
  const { db } = deps;

  function admin(req: FastifyRequest, reply: FastifyReply): boolean {
    if (hasRole(req.authCtx.role, "ws_admin")) return true;
    void reply.code(403).send({ error: "Cần quyền quản trị workspace" });
    return false;
  }

  app.get("/v1/channels/zalo-oa/info", async (req, reply) => {
    if (!admin(req, reply)) return;
    return { webhookUrl: webhookUrl(), guideUrl: ZALO_OA_GUIDE_URL };
  });

  app.post("/v1/channels/zalo-oa/connect", async (req, reply) => {
    if (!admin(req, reply)) return;
    const parsed = ConnectBody.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" });
    const b = parsed.data;

    let existing = b.channelId ? await getChannelById(db, req.authCtx, b.channelId) : undefined;
    if (b.channelId && existing?.kind !== "zalo") return reply.code(404).send({ error: "Không có kênh Zalo OA này" });

    // Kiểm mọi thứ kiểm được TRƯỚC khi đổi token: Refresh Token chỉ dùng được một lần
    const old = credsOf(existing ?? undefined);
    const appId = b.appId || old.appId;
    const missing = [
      appId ? "" : "App ID",
      b.secretKey || old.secretKey ? "" : "Khóa bí mật của ứng dụng",
      b.oaSecretKey || old.oaSecretKey ? "" : "OA Secret Key",
      b.refreshToken || old.refreshToken ? "" : "Refresh Token",
    ].filter(Boolean);
    if (missing.length) return reply.code(400).send({ error: `Còn thiếu: ${missing.join(", ")}` });
    if (!/^\d{5,30}$/.test(appId)) return reply.code(400).send({ error: "App ID của Zalo chỉ gồm chữ số" });
    if (old.appId && appId !== old.appId && !b.refreshToken) return reply.code(400).send({ error: "Đổi sang ứng dụng khác thì phải dán Refresh Token mới của ứng dụng đó" });
    let agentId: string | undefined;
    if (b.agentKey) {
      const agent = await getAgentByKey(db, req.authCtx, b.agentKey);
      if (!agent) return reply.code(404).send({ error: `Agent "${b.agentKey}" không tồn tại` });
      agentId = agent.id;
    } else if (!existing) {
      return reply.code(400).send({ error: "Chọn agent trả lời cho OA này" });
    }

    /** Dừng kênh đang chạy (chờ nó ghi xong token nếu đang gia hạn) rồi đọc lại dòng mới nhất. */
    const pause = async (id: string) => {
      await channelHandlers.get(id)?.channel.stop();
      return getChannelById(db, req.authCtx, id);
    };
    const resume = async (row: ChannelRow | null | undefined) => {
      if (row) await applyChannelChange(row.id, row.enabled ? toEnabledChannel(row) : null);
    };

    if (existing) {
      existing = await pause(existing.id);
      if (!existing) return reply.code(404).send({ error: "Kênh không tồn tại" });
    }
    const latest = credsOf(existing ?? undefined);
    let creds: ZaloOaCredentials = { ...latest, appId, secretKey: b.secretKey || latest.secretKey, oaSecretKey: b.oaSecretKey || latest.oaSecretKey };
    let info: ZaloOaInfo | null = null;
    const warnings: string[] = [];
    try {
      if (b.refreshToken) creds = { ...creds, ...(await refreshZaloOaToken({ appId, secretKey: creds.secretKey, refreshToken: b.refreshToken })) };
    } catch (err) {
      await resume(existing);
      const e = err as ZaloOaError;
      return reply.code(e.platformRejected ? 400 : 502).send({
        error: `${e.message}. Kiểm tra App ID, khóa bí mật; Refresh Token chỉ dùng được một lần — lấy cái mới ở API Explorer rồi thử lại.`,
      });
    }
    try {
      info = await fetchZaloOaInfo(creds.accessToken);
    } catch (err) {
      logger.warn(`zalo_oa.connect: không đọc được thông tin OA — ${(err as Error).message}`);
      warnings.push(`Chưa đọc được thông tin OA: ${(err as Error).message}`);
    }

    if (existing && info?.oaId) {
      const cur = String(configOf(existing)["oaId"] ?? "");
      if (cur && cur !== info.oaId) {
        await resume(existing);
        return reply.code(400).send({ error: `Token này của OA khác ("${info.name}"). Tạo kênh mới cho OA đó, đừng kết nối lại kênh này (nhớ lấy Refresh Token mới).` });
      }
    }
    // OA này đã có kênh → cập nhật kênh đó, không tạo kênh thứ hai tranh nhau gia hạn token
    if (!existing && info?.oaId) {
      const dup = (await listChannels(db, req.authCtx)).find((c) => c.kind === "zalo" && configOf(c)["oaId"] === info!.oaId && configOf(c)["appId"] === appId);
      if (dup) existing = await pause(dup.id);
    }

    const tokenEncrypted = encryptSecret(serializeZaloOaCredentials(creds));
    const config = {
      ...(existing ? configOf(existing) : {}),
      appId,
      ...(info ? { oaId: info.oaId, oaName: info.name, oaAvatar: info.avatar, oaPackage: info.packageName } : {}),
      ...(b.agentReply !== undefined ? { agent_reply: b.agentReply } : {}),
    };
    const created = !existing;
    const row = existing
      ? await updateChannel(db, req.authCtx, existing.id, {
          tokenEncrypted,
          config,
          ...(agentId ? { agentId } : {}),
          ...(b.name ? { name: b.name } : {}),
          ...(b.requirePairing !== undefined ? { requirePairing: b.requirePairing } : {}),
        })
      : await createChannel(db, req.authCtx, {
          kind: "zalo",
          name: b.name || info?.name || "Zalo OA",
          agentId: agentId!,
          tokenEncrypted,
          // OA là kênh khách lạ nhắn tới → mặc định không bắt duyệt mã
          requirePairing: b.requirePairing ?? false,
          config: { ...config, agent_reply: b.agentReply ?? true },
        });
    if (!row) return reply.code(404).send({ error: "Kênh không tồn tại" });
    const note = await applyChannelChange(row.id, row.enabled ? toEnabledChannel(row) : null);
    await recordAudit(db, req.authCtx, created ? "channel.zalo_oa_connect" : "channel.zalo_oa_reconnect", { channelId: row.id, appId, oaId: info?.oaId ?? "" });
    return reply.code(created ? 201 : 200).send({
      channel: { id: row.id, kind: row.kind, name: row.name },
      created,
      oa: info ? { id: info.oaId, name: info.name, packageName: info.packageName } : null,
      webhookUrl: webhookUrl(),
      note,
      warnings,
    });
  });

  app.get("/v1/channels/:id/zalo-oa", async (req, reply) => {
    if (!admin(req, reply)) return;
    const row = await getChannelById(db, req.authCtx, (req.params as { id: string }).id);
    if (!row || row.kind !== "zalo") return reply.code(404).send({ error: "Không có kênh Zalo OA này" });
    const rt = channelHandlers.get(row.id)?.channel;
    const cfg = configOf(row);
    return {
      oa: { id: cfg["oaId"] ?? "", name: cfg["oaName"] ?? "", packageName: cfg["oaPackage"] ?? "" },
      appId: cfg["appId"] ?? "",
      webhookUrl: webhookUrl(),
      guideUrl: ZALO_OA_GUIDE_URL,
      status: rt instanceof ZaloOaChannel ? rt.status() : null,
    };
  });

  // Cần body GỐC để kiểm chữ ký → bộ đọc body riêng cho nhóm route này
  void app.register(async (scoped) => {
    scoped.addContentTypeParser("application/json", { parseAs: "string", bodyLimit: 2 * 1024 * 1024 }, (_req, body, done) => done(null, body));
    scoped.addContentTypeParser("*", { parseAs: "string", bodyLimit: 2 * 1024 * 1024 }, (_req, body, done) => done(null, body));
    let lastUnknownLog = 0;
    /**
     * Luôn trả 200: Zalo tắt webhook của cả ứng dụng nếu nhận mã khác (vd lúc nhập sai khóa, hoặc
     * khai địa chỉ trước khi tạo kênh). Tin sai chữ ký bị bỏ và hiện ở Channels → Kết nối OA.
     */
    const receive = async (req: FastifyRequest, reply: FastifyReply) => {
      const raw = typeof req.body === "string" ? req.body : "";
      let payload: unknown = null;
      try {
        payload = JSON.parse(raw);
      } catch {
        return reply.send({ ok: true, accepted: 0 });
      }
      const keys = zaloOaEventKeys(payload);
      const header = req.headers["x-zevent-signature"];
      const signature = Array.isArray(header) ? header[0] : header;
      let matched = 0, accepted = 0;
      for (const { channel } of channelHandlers.values()) {
        if (!(channel instanceof ZaloOaChannel) || !channel.matches(keys)) continue;
        matched++;
        if (channel.handleWebhook(raw, payload, signature)) accepted++;
      }
      if (!matched && Date.now() - lastUnknownLog > 60_000) {
        lastUnknownLog = Date.now();
        logger.warn(`zalo_oa.webhook: chưa có kênh nào khớp ứng dụng ${keys.appId.slice(0, 30) || "?"} (sự kiện ${keys.event.slice(0, 40) || "?"})`);
      }
      return reply.send({ ok: true, accepted });
    };
    // Zalo hoặc người dùng mở thử địa chỉ bằng GET
    scoped.get("/webhooks/zalo", async () => ({ ok: true }));
    scoped.post("/webhooks/zalo", receive);
    // Địa chỉ của bản cũ (kèm mã kênh) — vẫn nhận, tìm kênh như trên
    scoped.post("/webhooks/zalo/:channelId", receive);
  });
}
