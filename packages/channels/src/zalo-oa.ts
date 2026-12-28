import { createHash, timingSafeEqual } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import { basename, extname } from "node:path";
import { logger } from "@penai/shared";
import type { InboxAccount, InboxCapabilities, InboxChannel, InboxSendSource } from "./inbox-channel.js";
import { stripToPlain } from "./format.js";
import { chunkMetaText } from "./meta-page.js";
import { VOICE_UNSUPPORTED_NOTE, audioFormatOf } from "./types.js";
import type { ChannelDeps, ChannelMessageLog, InboundMedia, OutboundMessage } from "./types.js";

/**
 * Kênh Zalo Official Account (kind "zalo") qua OA OpenAPI.
 *
 * - Token: Access Token sống 25 giờ, Refresh Token 3 tháng và CHỈ DÙNG MỘT LẦN. Kênh tự gia hạn và
 *   lưu cặp token mới (mã hóa) trước khi dùng — mất refresh token là phải kết nối lại bằng tay.
 * - Webhook: một địa chỉ chung /webhooks/zalo cho cả máy chủ, server tìm kênh theo app_id + mã OA;
 *   chữ ký X-ZEvent-Signature = sha256(appId + body gốc + timestamp + OA Secret Key).
 * - chatKey = threadId = user_id của khách theo OA.
 *
 * Tài liệu: docs/zalo-oa.md.
 */

const API = "https://openapi.zalo.me";
const TOKEN_URL = "https://oauth.zaloapp.com/v4/oa/access_token";

const TEXT_MAX = 2000;
const IMAGE_MAX = 1024 * 1024;
const FILE_MAX = 5 * 1024 * 1024;
const DOWNLOAD_MAX = 25 * 1024 * 1024;
const VISION_MAX = 8 * 1024 * 1024;
/** Zalo chỉ nhận các loại tệp này; loại khác gửi bằng link tải. */
const FILE_MIME: Record<string, string> = {
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".csv": "text/csv",
};
const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".gif", ".webp", ".avif", ".bmp", ".tiff"]);
/** Chỉ tải đính kèm từ các tên miền của Zalo. */
const ZALO_CDN = /(^|\.)(zdn\.vn|zadn\.vn|zalo\.me|zaloapp\.com)$/i;

/** Gia hạn khi token còn dưới mức này (token sống 25 giờ). */
const REFRESH_BEFORE_MS = 6 * 3600_000;
const TICK_MS = 10 * 60_000;
/** Zalo đã từ chối refresh token: thử lại thưa ra, không gọi dồn. */
const REJECT_RETRY_MS = 3600_000;

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" ? (v as Obj) : {});
const str = (v: unknown): string => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");

// ===== Khóa của kênh =====

export interface ZaloOaCredentials {
  appId: string;
  /** Khóa bí mật của ứng dụng — dùng khi gia hạn token */
  secretKey: string;
  /** OA Secret Key (trang Webhook của ứng dụng) — dùng kiểm chữ ký */
  oaSecretKey: string;
  accessToken: string;
  refreshToken: string;
  /** Hạn của access token (mili giây); 0 = không rõ */
  expiresAt: number;
}

/** Kênh tạo trước bản 1.33.0 chỉ lưu chuỗi access token trần → các khóa khác rỗng, phải kết nối lại. */
export function parseZaloOaCredentials(token: string): ZaloOaCredentials {
  const empty = { appId: "", secretKey: "", oaSecretKey: "", accessToken: "", refreshToken: "", expiresAt: 0 };
  if (!token.trim().startsWith("{")) return { ...empty, accessToken: token.trim() };
  try {
    const j = obj(JSON.parse(token));
    return {
      appId: str(j.appId),
      secretKey: str(j.secretKey),
      oaSecretKey: str(j.oaSecretKey),
      accessToken: str(j.accessToken),
      refreshToken: str(j.refreshToken),
      expiresAt: Number(j.expiresAt) || 0,
    };
  } catch {
    return empty;
  }
}

export function serializeZaloOaCredentials(c: ZaloOaCredentials): string {
  return JSON.stringify(c);
}

// ===== Lỗi + gọi API =====

const ERROR_HINT: Record<string, string> = {
  "-32": "vượt giới hạn tốc độ gọi API của Zalo, thử lại sau ít phút",
  "-209": "ứng dụng Zalo chưa kích hoạt (Quản lý ứng dụng → Cài đặt → Đang hoạt động)",
  "-211": "đã hết hạn mức của Zalo",
  "-212": "ứng dụng chưa đăng ký API này (Quản lý ứng dụng → Official Account API)",
  "-213": "khách chưa quan tâm OA",
  "-216": "Access Token không hợp lệ — kết nối lại OA",
  "-217": "khách đã chặn OA",
  "-218": "đã quá giới hạn số tin gửi tới khách này",
  "-219": "ứng dụng Zalo đã bị gỡ hoặc vô hiệu hóa",
  "-220": "Access Token đã hết hạn — kết nối lại OA",
  "-221": "OA chưa xác thực",
  "-223": "OA chưa cấp quyền này cho ứng dụng",
  "-224": "gói dịch vụ của OA không gồm OpenAPI — cần nâng cấp gói OA",
  "-227": "tài khoản khách bị khóa hoặc không hoạt động hơn 45 ngày",
  "-230": "khách không tương tác với OA trong 7 ngày qua, Zalo không cho gửi",
  "-232": "khách chưa tương tác hoặc lần tương tác cuối đã quá hạn, Zalo không cho gửi",
  "-244": "khách đã hạn chế nhận loại tin này từ OA",
  "-320": "ứng dụng cần liên kết Zalo Cloud Account để gửi tin tính phí",
  "-321": "Zalo Cloud Account hết tiền",
};

export class ZaloOaError extends Error {
  constructor(
    message: string,
    /** Mã lỗi của Zalo; 0 = lỗi mạng / máy chủ, chưa rõ Zalo đã xử lý hay chưa */
    readonly code: number,
    /** Zalo trả lời rõ là từ chối */
    readonly platformRejected: boolean,
  ) {
    super(message);
    this.name = "ZaloOaError";
  }
}

async function readJson(res: Response, what: string): Promise<Obj> {
  const raw = await res.text();
  try {
    return obj(JSON.parse(raw));
  } catch {
    throw new ZaloOaError(`${what}: Zalo trả về HTTP ${res.status}, không phải JSON`, 0, false);
  }
}

/** Zalo trả HTTP 200 kèm `error` khác 0 khi thất bại → phải xem trường này, không xem mã HTTP. */
async function callZalo(token: string, path: string, init: { method?: "GET" | "POST"; json?: unknown; form?: FormData; timeoutMs?: number } = {}): Promise<Obj> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      method: init.method ?? "GET",
      headers: { access_token: token, ...(init.json !== undefined ? { "content-type": "application/json" } : {}) },
      ...(init.json !== undefined ? { body: JSON.stringify(init.json) } : init.form ? { body: init.form } : {}),
      signal: AbortSignal.timeout(init.timeoutMs ?? 20_000),
    });
  } catch (err) {
    throw new ZaloOaError(`Không gọi được Zalo: ${(err as Error).message}`, 0, false);
  }
  const j = await readJson(res, "Gọi API");
  const code = Number(j.error ?? 0);
  if (code !== 0) throw new ZaloOaError(`${ERROR_HINT[String(code)] ?? (str(j.message) || "lỗi không rõ")} (mã ${code})`, code, true);
  if (!res.ok) throw new ZaloOaError(`HTTP ${res.status}`, 0, false);
  return obj(j.data);
}

/** Đổi Refresh Token lấy cặp token mới. Thành công = refresh token cũ mất hiệu lực ngay. */
export async function refreshZaloOaToken(input: { appId: string; secretKey: string; refreshToken: string }): Promise<{ accessToken: string; refreshToken: string; expiresAt: number }> {
  let res: Response;
  try {
    res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", secret_key: input.secretKey },
      body: new URLSearchParams({ refresh_token: input.refreshToken, app_id: input.appId, grant_type: "refresh_token" }).toString(),
      signal: AbortSignal.timeout(30_000),
    });
  } catch (err) {
    throw new ZaloOaError(`Không gọi được Zalo để gia hạn token: ${(err as Error).message}`, 0, false);
  }
  const j = await readJson(res, "Gia hạn token");
  const accessToken = str(j.access_token), refreshToken = str(j.refresh_token);
  if (!accessToken || !refreshToken) {
    const detail = str(j.error_description) || str(j.error_name) || str(j.message) || `HTTP ${res.status}`;
    throw new ZaloOaError(`Zalo không cấp token mới: ${detail}${j.error ? ` (mã ${str(j.error)})` : ""}`, Number(j.error) || 0, j.error !== undefined && res.status < 500);
  }
  return { accessToken, refreshToken, expiresAt: Date.now() + (Number(j.expires_in) || 90_000) * 1000 };
}

export interface ZaloOaInfo {
  oaId: string;
  name: string;
  avatar: string;
  packageName: string;
}

export async function fetchZaloOaInfo(accessToken: string): Promise<ZaloOaInfo> {
  const d = await callZalo(accessToken, "/v2.0/oa/getoa");
  return { oaId: str(d.oaid) || str(d.oa_id), name: str(d.name), avatar: str(d.avatar), packageName: str(d.package_name) };
}

/** Gói theo bảng giá Zalo từ 06/2026 không kèm OpenAPI. Tên gói lạ → null (không đoán, chờ Zalo trả -224). */
export function zaloOaPlanWarning(packageName: string): string | null {
  return /^(gói\s+)?(oa\s+)?(cơ bản|tiêu chuẩn|miễn phí)$/i.test(packageName.trim().normalize("NFC")) ? planText(packageName.trim()) : null;
}

const planText = (name: string) =>
  `Gói OA hiện tại${name ? ` (${name})` : ""} không có OpenAPI: PenAI chỉ nhận được tin, không gửi trả lời và không đọc được tên khách. Nâng lên gói Tăng trưởng trở lên tại zalo.solutions/oa/pricing.`;

// ===== Webhook =====

export function verifyZaloOaSignature(rawBody: string, header: string | undefined, input: { appId: string; timestamp: string; oaSecretKey: string }): boolean {
  if (!header || !input.oaSecretKey || !input.appId) return false;
  const got = Buffer.from(header.trim().replace(/^mac\s*=\s*/i, "").toLowerCase());
  const want = Buffer.from(createHash("sha256").update(input.appId + rawBody + input.timestamp + input.oaSecretKey, "utf8").digest("hex"));
  return got.length === want.length && timingSafeEqual(got, want);
}

export interface ZaloOaAttachment {
  type: string;
  url?: string;
  thumb?: string;
  name?: string;
  description?: string;
  size?: number;
  lat?: string;
  lng?: string;
}

export interface ZaloOaEvent {
  type: "message" | "echo";
  appId: string;
  oaId: string;
  userId: string;
  msgId: string;
  text: string;
  attachments: ZaloOaAttachment[];
  quoteMsgId?: string;
  /** echo: mã người trực trả lời trên trang Chat của OA (tin do ứng dụng / tự động gửi thì không có) */
  adminId?: string;
  timestamp: number;
}

const USER_EVENTS = new Set(["text", "image", "gif", "link", "audio", "video", "sticker", "location", "business_card", "file"].map((x) => `user_send_${x}`));
const OA_EVENTS = new Set(["text", "image", "gif", "list", "file", "sticker"].map((x) => `oa_send_${x}`));

/** Mã ứng dụng, mã OA, thời điểm trong một sự kiện bất kỳ — để tìm đúng kênh trước khi kiểm chữ ký. */
export function zaloOaEventKeys(payload: unknown): { appId: string; event: string; ids: string[]; timestamp: string } {
  const p = obj(payload);
  return {
    appId: str(p.app_id),
    event: str(p.event_name),
    ids: [str(obj(p.recipient).id), str(obj(p.sender).id), str(p.oa_id)].filter(Boolean),
    timestamp: str(p.timestamp),
  };
}

/** Tin khách gửi / tin OA gửi đi. Sự kiện khác (đã xem, quan tâm, nhóm GMF, khách ẩn danh) → null. */
export function parseZaloOaEvent(payload: unknown): ZaloOaEvent | null {
  const p = obj(payload);
  const name = str(p.event_name);
  const inbound = USER_EVENTS.has(name);
  if (!inbound && !OA_EVENTS.has(name)) return null;
  const sender = obj(p.sender), recipient = obj(p.recipient), m = obj(p.message);
  const userId = str(inbound ? sender.id : recipient.id);
  if (!/^\d{1,30}$/.test(userId)) return null;
  const attachments = (Array.isArray(m.attachments) ? m.attachments : []).map((raw): ZaloOaAttachment => {
    const a = obj(raw), pl = obj(a.payload), co = obj(pl.coordinates);
    return {
      type: str(a.type) || name.replace(/^(user|oa)_send_/, ""),
      ...(str(pl.url) ? { url: str(pl.url) } : {}),
      ...(str(pl.thumbnail) ? { thumb: str(pl.thumbnail) } : {}),
      ...(str(pl.name) ? { name: str(pl.name) } : {}),
      ...(str(pl.description) ? { description: str(pl.description) } : {}),
      ...(Number(pl.size) ? { size: Number(pl.size) } : {}),
      ...(str(co.latitude) ? { lat: str(co.latitude), lng: str(co.longitude) } : {}),
    };
  });
  return {
    type: inbound ? "message" : "echo",
    appId: str(p.app_id),
    oaId: str(inbound ? recipient.id : sender.id),
    userId,
    msgId: str(m.msg_id),
    text: str(m.text),
    attachments,
    ...(str(m.quote_msg_id) ? { quoteMsgId: str(m.quote_msg_id) } : {}),
    ...(str(sender.admin_id) ? { adminId: str(sender.admin_id) } : {}),
    timestamp: Number(p.timestamp) || Date.now(),
  };
}

type LogContent = Pick<ChannelMessageLog, "contentType" | "text" | "media">;

function describe(a: ZaloOaAttachment): LogContent {
  const media = { ...(a.url ? { url: a.url } : {}), ...(a.thumb ? { thumb: a.thumb } : {}), ...(a.name ? { name: a.name } : {}), ...(a.size ? { size: a.size } : {}) };
  switch (a.type) {
    case "image":
    case "gif":
      return { contentType: "photo", text: "", media };
    case "sticker":
      return { contentType: "sticker", text: "", media };
    case "audio":
      return { contentType: "voice", text: "", media };
    case "video":
      return { contentType: "video", text: "", media };
    case "file":
      return { contentType: "file", text: "", media };
    case "link":
      return { contentType: "link", text: a.description ?? "", media };
    case "location":
      return { contentType: "other", text: `📍 Vị trí: https://www.google.com/maps?q=${a.lat ?? ""},${a.lng ?? ""}` };
    default:
      return { contentType: "other", text: a.description || a.url || "[Nội dung chưa hỗ trợ hiển thị]" };
  }
}

// ===== Kênh =====

export interface ZaloOaStatus {
  running: boolean;
  connected: boolean;
  account: InboxAccount | null;
  /** Lỗi phải kết nối lại mới hết */
  authError: string | null;
  /** Gói OA không có OpenAPI: nhận được tin nhưng không gửi, không đọc được tên khách */
  planWarning: string | null;
  packageName: string;
  refreshError: string | null;
  tokenExpiresAt: string | null;
  lastWebhookAt: string | null;
  webhookError: string | null;
  lastSendError: string | null;
}

export class ZaloOaChannel implements InboxChannel {
  readonly kind = "zalo";
  readonly id: string;
  readonly name: string;
  private creds: ZaloOaCredentials;
  private readonly oa: InboxAccount;
  private running = false;
  private timer: ReturnType<typeof setInterval> | null = null;
  private refreshing: Promise<void> | null = null;
  private rejectedAt = 0;
  /** Token mới chưa ghi được vào database */
  private unsaved = false;
  private authError: string | null = null;
  private refreshError: string | null = null;
  private lastSendError: string | null = null;
  private lastWebhookAt: Date | null = null;
  private webhookError: string | null = null;
  private packageName: string;
  /** Zalo có cho dùng OpenAPI không: null = chưa biết (đoán theo tên gói) */
  private apiAllowed: boolean | null = null;
  private checking: Promise<void> | null = null;
  private seen = new Map<string, number>();
  private sent = new Map<string, number>();
  private profiles = new Map<string, { name: string; at: number }>();
  private chains = new Map<string, Promise<void>>();
  /** Chờ trước khi coi tin OA gửi đi là do nơi khác gửi — test chỉnh nhỏ lại. */
  echoGraceMs = 2500;

  constructor(private readonly deps: ChannelDeps) {
    this.id = deps.id;
    this.name = deps.name;
    this.creds = parseZaloOaCredentials(deps.token);
    const avatar = str(deps.config["oaAvatar"]);
    this.packageName = str(deps.config["oaPackage"]);
    this.oa = { id: str(deps.config["oaId"]), name: str(deps.config["oaName"]) || deps.name, ...(avatar ? { avatar } : {}) };
  }

  // ----- vòng đời + token -----

  async start(): Promise<void> {
    this.running = true;
    if (!this.creds.refreshToken || !this.creds.secretKey || !this.creds.oaSecretKey) {
      this.authError = "Kênh thiếu khóa của ứng dụng Zalo (kênh tạo từ bản cũ) — vào Channels → Kết nối OA để nhập lại.";
      logger.error(`zalo_oa.start (${this.name}): ${this.authError}`);
      return;
    }
    this.timer = setInterval(() => void this.tick(), TICK_MS);
    this.timer.unref?.();
    void this.tick().then(() => this.recheck());
  }

  /** Chờ lượt gia hạn đang chạy ghi xong token — bản kênh mới phải đọc được token mới nhất. */
  async stop(): Promise<void> {
    this.running = false;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    await this.refreshing?.catch(() => {});
    if (this.unsaved) await this.saveCreds().catch(() => {});
  }

  isRunning(): boolean {
    return this.running;
  }

  isConnected(): boolean {
    return this.running && !!this.creds.accessToken && !this.authError;
  }

  /** Kiểm tra định kỳ: ghi lại token chưa lưu được, gia hạn khi sắp hết hạn. */
  async tick(): Promise<void> {
    if (!this.running) return;
    if (this.unsaved) await this.saveCreds().catch(() => {});
    if (this.planWarning()) void this.recheck();
    if (this.creds.expiresAt - Date.now() > REFRESH_BEFORE_MS) return;
    if (Date.now() - this.rejectedAt < REJECT_RETRY_MS) return;
    await this.refresh().catch(() => {}); // lỗi đã ghi trong refresh()
  }

  /** Đọc lại gói OA rồi tên của những khách còn hiện mã số (khởi động, đang vướng gói, người dùng bấm kiểm tra). */
  recheck(): Promise<void> {
    this.checking ??= this.doRecheck()
      .catch((err: unknown) => logger.warn(`zalo_oa.recheck (${this.name}): ${(err as Error).message}`))
      .finally(() => {
        this.checking = null;
      });
    return this.checking;
  }

  private async doRecheck(): Promise<void> {
    if (!this.isConnected()) return;
    const d = await this.api("/v2.0/oa/getoa", { timeoutMs: 10_000 }).catch(() => null);
    const name = str(d?.package_name);
    if (name && name !== this.packageName) {
      logger.info(`zalo_oa.package (${this.name}): ${this.packageName || "?"} → ${name}`);
      this.packageName = name;
      // Vừa đổi gói: bỏ kết luận cũ, lần gọi tới sẽ cho biết
      this.apiAllowed = null;
    }
    for (const threadId of (await this.deps.listUnnamedThreads?.()) ?? []) {
      if (!this.running) return;
      this.profiles.delete(threadId);
      await this.profile(threadId);
      if (this.apiAllowed === false) return; // gói chưa mở API, hỏi tiếp cũng vậy
    }
  }

  private planWarning(): string | null {
    if (this.apiAllowed === true) return null;
    return this.apiAllowed === false ? planText(this.packageName) : zaloOaPlanWarning(this.packageName);
  }

  /** Điều quản trị viên cần biết ngay ở danh sách kênh + Inbox. */
  warning(): string | null {
    return this.authError ?? this.planWarning();
  }

  /** Ghi nhận Zalo có cho dùng OpenAPI không. Vừa được mở lại → đọc lại tên khách. */
  private noteApi(allowed: boolean): void {
    const reopened = allowed && this.apiAllowed === false;
    this.apiAllowed = allowed;
    if (reopened) {
      logger.info(`zalo_oa.api (${this.name}): OpenAPI dùng được trở lại`);
      void this.recheck();
    }
  }

  private refresh(): Promise<void> {
    this.refreshing ??= this.doRefresh().finally(() => {
      this.refreshing = null;
    });
    return this.refreshing;
  }

  private async doRefresh(): Promise<void> {
    try {
      const t = await refreshZaloOaToken(this.creds);
      this.creds = { ...this.creds, ...t };
      this.authError = null;
      this.refreshError = null;
      this.rejectedAt = 0;
      this.unsaved = true;
    } catch (err) {
      const e = err as ZaloOaError;
      this.refreshError = e.message;
      if (e.platformRejected) {
        this.rejectedAt = Date.now();
        if (this.creds.expiresAt <= Date.now()) this.authError = `${e.message}. Vào Channels → Kết nối OA, dán Refresh Token mới.`;
      }
      logger.error(`zalo_oa.refresh (${this.name}): ${e.message}`);
      throw err;
    }
    await this.saveCreds().catch(() => {});
    logger.info(`zalo_oa.refresh (${this.name}): đã gia hạn token tới ${new Date(this.creds.expiresAt).toISOString()}`);
  }

  private async saveCreds(): Promise<void> {
    for (let i = 0; ; i++) {
      try {
        await this.deps.onSecretChanged?.(serializeZaloOaCredentials(this.creds));
        this.unsaved = false;
        return;
      } catch (err) {
        if (i >= 2) {
          logger.error(`zalo_oa.save_token (${this.name}): chưa lưu được token mới — ${(err as Error).message}`);
          throw err;
        }
        await new Promise((r) => setTimeout(r, 500 * (i + 1)));
      }
    }
  }

  /** Gọi API; token bị từ chối thì gia hạn rồi thử lại đúng một lần. */
  private async api(path: string, init: Parameters<typeof callZalo>[2] = {}): Promise<Obj> {
    if (this.refreshing) await this.refreshing.catch(() => {});
    const token = this.creds.accessToken;
    try {
      return await callZalo(token, path, init);
    } catch (err) {
      if (!(err instanceof ZaloOaError) || (err.code !== -216 && err.code !== -220)) throw err;
      if (token === this.creds.accessToken) {
        if (!this.creds.refreshToken || Date.now() - this.rejectedAt < REJECT_RETRY_MS) throw err;
        // Zalo không nhận token này nữa, dù theo đồng hồ vẫn còn hạn
        this.creds.expiresAt = 0;
        await this.refresh();
      }
      return callZalo(this.creds.accessToken, path, init);
    }
  }

  accountInfo(): InboxAccount | null {
    return this.oa;
  }

  inboxCapabilities(): InboxCapabilities {
    return ZALO_OA_CAPS;
  }

  status(): ZaloOaStatus {
    return {
      running: this.running,
      connected: this.isConnected(),
      account: this.accountInfo(),
      authError: this.authError,
      planWarning: this.planWarning(),
      packageName: this.packageName,
      refreshError: this.refreshError,
      tokenExpiresAt: this.creds.expiresAt ? new Date(this.creds.expiresAt).toISOString() : null,
      lastWebhookAt: this.lastWebhookAt?.toISOString() ?? null,
      webhookError: this.webhookError,
      lastSendError: this.lastSendError,
    };
  }

  // ----- webhook -----

  /** Sự kiện này có thuộc kênh không (theo mã ứng dụng + mã OA). Chưa kiểm chữ ký. */
  matches(keys: { appId: string; ids: string[] }): boolean {
    return !!this.creds.appId && this.creds.appId === keys.appId && (!this.oa.id || keys.ids.includes(this.oa.id));
  }

  /** Kiểm chữ ký rồi xử lý chạy nền (Zalo cần phản hồi trong 2 giây). false = sai chữ ký, đã bỏ qua. */
  handleWebhook(rawBody: string, payload: unknown, signature: string | undefined): boolean {
    if (!this.running) return false;
    const { timestamp } = zaloOaEventKeys(payload);
    if (!verifyZaloOaSignature(rawBody, signature, { appId: this.creds.appId, timestamp, oaSecretKey: this.creds.oaSecretKey })) {
      if (!this.webhookError) logger.warn(`zalo_oa.webhook (${this.name}): sai chữ ký, bỏ qua — kiểm tra OA Secret Key`);
      this.webhookError = "Có tin gửi tới nhưng sai chữ ký, PenAI đã bỏ qua. Kiểm tra lại OA Secret Key.";
      return false;
    }
    this.webhookError = null;
    this.lastWebhookAt = new Date();
    const ev = parseZaloOaEvent(payload);
    if (!ev) return true;
    // Zalo gửi lại sự kiện khi lần trước không tới được
    const dedupe = `${ev.type}:${ev.msgId}`;
    if (ev.msgId) {
      if (this.seen.has(dedupe)) return true;
      this.remember(this.seen, dedupe);
    }
    const prev = this.chains.get(ev.userId) ?? Promise.resolve();
    const next = prev
      .then(() => (ev.type === "echo" ? this.onEcho(ev) : this.onCustomer(ev)))
      .catch((err: unknown) => this.deps.onError?.(err as Error))
      .finally(() => {
        if (this.chains.get(ev.userId) === next) this.chains.delete(ev.userId);
      });
    this.chains.set(ev.userId, next);
    return true;
  }

  /** Chờ mọi tin đang xử lý xong (test). */
  async idle(): Promise<void> {
    while (this.chains.size) await Promise.all([...this.chains.values()]);
  }

  private remember(map: Map<string, number>, key: string): void {
    map.set(key, Date.now());
    if (map.size > 3000) map.delete(map.keys().next().value!);
  }

  private async onCustomer(ev: ZaloOaEvent): Promise<void> {
    const threadId = ev.userId;
    const known = await this.profile(threadId);
    const senderName = known || threadId;
    const media: InboundMedia[] = [];
    const base = { threadId, peerKind: "direct" as const, direction: "in" as const, source: "peer" as const, senderId: threadId, senderName, sentAt: new Date(ev.timestamp), ...(known ? { threadName: known } : {}) };
    const meta = ev.quoteMsgId ? { replyToMid: ev.quoteMsgId } : {};
    const parts: LogContent[] = [];
    for (const a of ev.attachments) {
      const d = describe(a);
      const localPath = await this.collect(a, media);
      if (localPath && d.media) d.media.localPath = localPath;
      if (ev.attachments.length > 1 && d.media) Object.assign(d.media, { albumSize: ev.attachments.length, albumIndex: parts.length });
      parts.push(d);
    }
    if (!parts.length) parts.push({ contentType: "text", text: "" });
    // Chữ đi kèm nằm ở mục đầu tiên
    if (ev.text) parts[0]!.text = ev.text;
    parts.forEach((p, i) => this.deps.onMessageLog?.({ ...base, ...p, msgId: i ? `${ev.msgId}#${i}` : ev.msgId, ...(Object.keys(meta).length ? { meta } : {}) }));

    if (!ev.text.trim() && !media.length) return;
    let result: Awaited<ReturnType<ChannelDeps["onInbound"]>>;
    try {
      result = await this.deps.onInbound(
        { channelId: this.id, channelKind: this.kind, chatKey: threadId, senderId: threadId, senderName, text: ev.text, peerKind: "direct", ...(media.length ? { media } : {}) },
        {
          onBlockReply: (block) => {
            if (block.trim()) void this.sendText(threadId, block, "agent").catch((e: unknown) => this.deps.onError?.(e as Error));
          },
        },
      );
    } catch (err) {
      this.deps.onError?.(err as Error);
      await this.sendText(threadId, "Xin lỗi, hệ thống đang bận. Bạn vui lòng nhắn lại sau ít phút nhé.", "agent").catch(() => {});
      return;
    }
    if (result.kind === "ignore") return;
    try {
      if (result.text.trim()) await this.sendText(threadId, result.text, "agent");
      if (result.kind === "reply" && result.media?.length) await this.sendFiles(threadId, result.media, "agent");
    } catch (err) {
      this.deps.onError?.(new Error(`Gửi trả lời cho khách ${threadId} lỗi: ${(err as Error).message}`));
    }
  }

  /** Tin OA vừa gửi đi. Không phải PenAI gửi: người trực trên trang Chat của OA, hoặc tin tự động / ứng dụng khác. */
  private async onEcho(ev: ZaloOaEvent): Promise<void> {
    if (!ev.msgId || this.sent.has(ev.msgId)) return;
    await new Promise((r) => setTimeout(r, this.echoGraceMs));
    if (this.sent.has(ev.msgId)) return;
    const parts = ev.attachments.length ? ev.attachments.map(describe) : [{ contentType: "text", text: "" } as LogContent];
    if (ev.text) parts[0]!.text = ev.text;
    parts.forEach((p, i) =>
      this.deps.onMessageLog?.({
        threadId: ev.userId,
        peerKind: "direct",
        msgId: i ? `${ev.msgId}#${i}` : ev.msgId,
        direction: "out",
        // "app" = người thật trả lời → AI tạm im. Lời chào tự động của OA không được làm AI im.
        source: ev.adminId ? "app" : "api",
        senderId: this.oa.id,
        senderName: this.oa.name,
        ...p,
        meta: ev.adminId ? { via: "trang Chat của Zalo OA", adminId: ev.adminId } : { via: "tin tự động / ứng dụng khác của OA" },
        sentAt: new Date(ev.timestamp),
      }),
    );
  }

  /** Tải đính kèm của khách cho AI + Inbox. Trả đường dẫn file đã lưu. */
  private async collect(a: ZaloOaAttachment, media: InboundMedia[]): Promise<string | undefined> {
    if (a.type === "sticker") return undefined;
    if (a.type === "link") {
      media.push({ kind: "document", note: `[Khách gửi link${a.url ? `: ${a.url}` : ""}${a.description ? ` — ${a.description}` : ""}]` });
      return undefined;
    }
    if (a.type === "location") {
      media.push({ kind: "document", note: `[Khách gửi vị trí: ${a.lat ?? "?"}, ${a.lng ?? "?"}]` });
      return undefined;
    }
    if (!["image", "gif", "audio", "video", "file"].includes(a.type)) {
      media.push({ kind: "document", note: `[Khách gửi nội dung chưa hỗ trợ đọc${a.description ? `: ${a.description}` : ""}]` });
      return undefined;
    }
    const got = a.url ? await this.download(a.url, a.name).catch(() => null) : null;
    const label = a.type === "file" ? `tệp ${a.name ?? ""}`.trim() : a.type === "audio" ? "tin nhắn thoại" : a.type === "video" ? "video" : "ảnh";
    if (a.type === "video") media.push({ kind: "video", note: "[Khách gửi một video — AI chưa xem được video, hãy hỏi khách cần gì]" });
    else if (a.type === "audio") {
      const format = audioFormatOf(got?.mime, `x.${got?.ext ?? ""}`);
      media.push({ kind: "voice", note: VOICE_UNSUPPORTED_NOTE, ...(got && format !== "amr" && format !== "bin" ? { audio: { data: got.buf.toString("base64"), format } } : {}) });
    } else if (!got) media.push({ kind: a.type === "file" ? "document" : "photo", note: `[Khách gửi ${label} nhưng tải về không được]` });
    else if (a.type === "file") media.push({ kind: "document", dataB64: got.buf.toString("base64"), name: a.name || `tep.${got.ext}` });
    else if (got.mime.startsWith("image/") && got.buf.length <= VISION_MAX) media.push({ kind: "photo", dataUrl: `data:${got.mime};base64,${got.buf.toString("base64")}`, name: `anh.${got.ext}` });
    else media.push({ kind: "photo", note: "[Khách gửi một ảnh AI không xem được (quá lớn hoặc sai định dạng)]" });
    return got && this.deps.saveInboxFile ? this.deps.saveInboxFile(got.buf, got.ext).catch(() => undefined) : undefined;
  }

  private async download(raw: string, name?: string): Promise<{ buf: Buffer; mime: string; ext: string } | null> {
    let u = new URL(raw);
    // Tự theo chuyển hướng để kiểm tên miền ở từng bước (không để dẫn vào mạng nội bộ)
    for (let hop = 0; hop < 4; hop++) {
      if (!/^https?:$/.test(u.protocol) || !ZALO_CDN.test(u.hostname) || (u.port && u.port !== "443" && u.port !== "80")) {
        logger.warn(`zalo_oa.media (${this.name}): bỏ qua đính kèm từ ${u.hostname}`);
        return null;
      }
      const res = await fetch(u, { redirect: "manual", signal: AbortSignal.timeout(30_000) });
      const to = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && to) {
        u = new URL(to, u);
        continue;
      }
      if (!res.ok || Number(res.headers.get("content-length") ?? 0) > DOWNLOAD_MAX) return null;
      const buf = Buffer.from(await res.arrayBuffer());
      if (!buf.length || buf.length > DOWNLOAD_MAX) return null;
      const image = imageTypeOf(buf);
      const mime = image?.mime ?? (res.headers.get("content-type") ?? "application/octet-stream").split(";")[0]!.trim().toLowerCase();
      const guess = extname(name || u.pathname).slice(1).toLowerCase();
      return { buf, mime, ext: image?.ext ?? (/^[a-z0-9]{1,5}$/.test(guess) ? guess : "bin") };
    }
    return null;
  }

  /** Tên khách (lưu tạm 6 giờ). Khách chưa quan tâm OA có thể không đọc được tên → "" (Inbox hiện mã). */
  private async profile(userId: string): Promise<string> {
    const hit = this.profiles.get(userId);
    if (hit && Date.now() - hit.at < 6 * 3600_000) return hit.name;
    let name = "";
    let at = Date.now();
    try {
      const d = await this.api(`/v3.0/oa/user/detail?data=${encodeURIComponent(JSON.stringify({ user_id: userId }))}`, { timeoutMs: 6_000 });
      this.noteApi(true);
      name = str(d.display_name) || str(d.user_alias);
      const avatar = str(obj(d.avatars)["240"]) || str(d.avatar);
      if (name) this.deps.onPeerProfile?.({ threadId: userId, name, ...(avatar ? { avatar } : {}) });
    } catch (err) {
      // Tin vẫn gửi được thì không kết luận theo lỗi của riêng API đọc tên
      if ((err as ZaloOaError).code === -224 && this.apiAllowed !== true) this.noteApi(false);
      name = hit?.name ?? "";
      at -= 5 * 3600_000; // thử lại sau 1 giờ
      logger.warn(`zalo_oa.profile (${this.name}): ${(err as Error).message}`);
    }
    this.profiles.set(userId, { name, at });
    if (this.profiles.size > 5000) this.profiles.delete(this.profiles.keys().next().value!);
    return name;
  }

  // ----- gửi -----

  /** Runtime gửi chủ động (lịch hẹn, quy trình, duyệt pairing…). */
  async send(msg: OutboundMessage): Promise<void> {
    if (msg.text.trim()) await this.sendText(msg.chatKey, msg.text, "agent");
    if (msg.media?.length) await this.sendFiles(msg.chatKey, msg.media, "agent");
  }

  async sendManual(input: Parameters<InboxChannel["sendManual"]>[0]): Promise<string[]> {
    if (!this.isConnected()) throw Object.assign(new Error(this.authError ?? "Kênh chưa kết nối"), { code: "NOT_CONNECTED" });
    const ids: string[] = [];
    if (input.filePaths?.length) ids.push(...(await this.sendFiles(input.threadId, input.filePaths, input.source, input.webUserId)));
    if (input.text?.trim()) ids.push(...(await this.sendText(input.threadId, input.text, input.source, input.webUserId)));
    return ids;
  }

  private async sendText(threadId: string, text: string, source: InboxSendSource, webUserId?: string): Promise<string[]> {
    const ids: string[] = [];
    // Zalo không hiển thị Markdown
    for (const chunk of chunkMetaText(source === "agent" ? stripToPlain(text) : text, TEXT_MAX)) {
      ids.push(await this.deliver(threadId, { text: chunk }, source, webUserId, { contentType: "text", text: chunk }));
    }
    return ids;
  }

  private async sendFiles(threadId: string, paths: string[], source: InboxSendSource, webUserId?: string): Promise<string[]> {
    const ids: string[] = [];
    for (const [index, path] of paths.entries()) {
      const name = basename(path), ext = extname(path).toLowerCase();
      const size = await stat(path).then((s) => s.size).catch(() => -1);
      if (size < 0) throw new Error(`Không tìm thấy file ${name}`);
      const isImage = IMAGE_EXT.has(ext);
      const media = { name, localPath: path, size, ...(paths.length > 1 ? { albumSize: paths.length, albumIndex: index } : {}) };
      const message = (isImage ? await this.imageMessage(path) : null) ?? (FILE_MIME[ext] && size <= FILE_MAX ? await this.fileMessage(path, ext) : null);
      if (message) {
        ids.push(await this.deliver(threadId, message, source, webUserId, { contentType: isImage ? "photo" : "file", text: "", media }));
        continue;
      }
      // Loại tệp / dung lượng Zalo không nhận → gửi link tải có hạn 7 ngày
      const url = await this.deps.publishFile?.(path, name, 7 * 24 * 3600).catch(() => null);
      const text = url ? `📎 ${name}: ${url}` : `(Không gửi được tệp ${name}: Zalo chỉ nhận PDF, DOC, DOCX, CSV tối đa 5 MB và máy chủ thiếu PENAI_PUBLIC_URL để tạo link tải)`;
      ids.push(await this.deliver(threadId, { text }, source, webUserId, url ? { contentType: "file", text: "", media } : { contentType: "text", text }));
    }
    return ids;
  }

  /** Zalo chỉ nhận JPG/PNG tối đa 1 MB → ảnh khác được nén về JPG. null = không làm được, gửi link. */
  private async imageMessage(path: string): Promise<Obj | null> {
    let buf: Buffer = await readFile(path);
    let type = imageTypeOf(buf);
    if (!type || !["jpg", "png"].includes(type.ext) || buf.length > IMAGE_MAX) {
      const small = await this.deps.shrinkImage?.(buf, IMAGE_MAX).catch(() => null);
      if (!small) return null;
      buf = small;
      type = { mime: "image/jpeg", ext: "jpg" };
    }
    const d = await this.upload("image", buf, `anh.${type.ext}`, type.mime);
    const id = str(d.attachment_id);
    if (!id) throw new Error("Zalo không trả mã ảnh sau khi tải lên");
    return { attachment: { type: "template", payload: { template_type: "media", elements: [{ media_type: "image", attachment_id: id }] } } };
  }

  private async fileMessage(path: string, ext: string): Promise<Obj> {
    const d = await this.upload("file", await readFile(path), basename(path), FILE_MIME[ext]!);
    const token = str(d.token);
    if (!token) throw new Error("Zalo không trả mã tệp sau khi tải lên");
    return { attachment: { type: "file", payload: { token } } };
  }

  private async upload(kind: "image" | "file", buf: Buffer, name: string, mime: string): Promise<Obj> {
    const form = new FormData();
    form.append("file", new Blob([new Uint8Array(buf)], { type: mime }), name);
    try {
      return await this.api(`/v2.0/oa/upload/${kind}`, { method: "POST", form, timeoutMs: 120_000 });
    } catch (err) {
      this.noteSendError(err);
      throw err;
    }
  }

  private async deliver(threadId: string, message: Obj, source: InboxSendSource, webUserId: string | undefined, content: LogContent): Promise<string> {
    let mid: string;
    try {
      const d = await this.api("/v3.0/oa/message/cs", { method: "POST", json: { recipient: { user_id: threadId }, message } });
      mid = str(d.message_id);
    } catch (err) {
      this.noteSendError(err);
      throw err;
    }
    this.lastSendError = null;
    this.noteApi(true);
    if (mid) this.remember(this.sent, mid);
    this.deps.onMessageLog?.({
      threadId,
      peerKind: "direct",
      msgId: mid,
      direction: "out",
      source,
      senderId: this.oa.id,
      senderName: this.oa.name,
      ...(webUserId ? { webUserId } : {}),
      ...content,
      sentAt: new Date(),
    });
    return mid;
  }

  private noteSendError(err: unknown): void {
    if ((err as ZaloOaError).code === -224) this.noteApi(false);
    this.lastSendError = `${new Date().toISOString()} — ${(err as Error).message}`;
    logger.error(`zalo_oa.send (${this.name}): ${(err as Error).message}`);
  }
}

export const ZALO_OA_CAPS: InboxCapabilities = {
  groups: false,
  phoneLookup: false,
  syncContacts: false,
  reactions: false,
  newConversation: false,
  mcp: false,
  files: true,
  photoAi: true,
};

/** Loại ảnh theo nội dung thật (CDN của Zalo hay trả link không có đuôi file). */
function imageTypeOf(buf: Buffer): { mime: string; ext: string } | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (buf.readUInt32BE(0) === 0x89504e47) return { mime: "image/png", ext: "png" };
  if (buf.toString("latin1", 0, 4) === "GIF8") return { mime: "image/gif", ext: "gif" };
  if (buf.toString("latin1", 0, 4) === "RIFF" && buf.toString("latin1", 8, 12) === "WEBP") return { mime: "image/webp", ext: "webp" };
  return null;
}
