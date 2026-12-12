import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import type { OAuthClientProvider } from "@modelcontextprotocol/sdk/client/auth.js";
import { UnauthorizedError } from "@modelcontextprotocol/sdk/client/auth.js";
import type { Transport } from "@modelcontextprotocol/sdk/shared/transport.js";

export { UnauthorizedError };

/** Timeout mặc định mỗi lần gọi tool — server treo không được làm treo agent. */
const DEFAULT_CALL_TIMEOUT_MS = 60_000;

export interface McpTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

/** Kết quả gọi tool giữ đủ loại content (text + ảnh + link resource). */
export interface McpRichResult {
  text: string;
  images: Array<{ data: Buffer; mime: string }>;
  links: string[];
}

/** URL có đoạn cuối "/sse" (vd https://x.com/mcp/sse?token=…) → server SSE. */
export function looksLikeSseUrl(url: string): boolean {
  try {
    return /\/sse\/?$/i.test(new URL(url).pathname);
  } catch {
    return false;
  }
}

/**
 * Đổi lỗi kết nối MCP (thường là tiếng Anh, kèm cả trang HTML) thành câu tiếng Việt
 * người dùng hiểu được + việc cần làm. Giữ một đoạn chi tiết gốc ngắn để tra cứu.
 */
export function explainMcpError(message: string): string {
  const raw = (message ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  const detail = raw.length > 160 ? raw.slice(0, 160) + "…" : raw;
  const tail = detail ? ` (Chi tiết: ${detail})` : "";
  if (/Invalid OAuth error response|invalid_token|\b401\b|Unauthorized|invalid or missing token/i.test(raw)) {
    return (
      "Máy chủ MCP từ chối truy cập (401 — chưa xác thực): token/khóa trong địa chỉ hoặc trong header sai, " +
      "đã hết hạn hoặc đã bị thu hồi. Lấy token mới từ nơi cấp MCP này rồi bấm «Sửa» để thay." + tail
    );
  }
  if (/\b403\b|Forbidden/i.test(raw)) {
    return "Máy chủ MCP từ chối (403 — không đủ quyền): tài khoản/token này không được dùng MCP đó." + tail;
  }
  if (/\b404\b|Not Found/i.test(raw)) {
    return (
      "Không tìm thấy MCP ở địa chỉ này (404): kiểm tra lại URL (thường kết thúc bằng /mcp hoặc /sse), " +
      "hoặc thử transport «sse»." + tail
    );
  }
  if (/ENOTFOUND|EAI_AGAIN/i.test(raw)) return "Không tìm thấy tên miền của máy chủ MCP — kiểm tra lại URL." + tail;
  if (/ECONNREFUSED|ECONNRESET|fetch failed|socket hang up|ETIMEDOUT|timed? ?out/i.test(raw)) {
    return "Không kết nối được tới máy chủ MCP (máy chủ tắt, sai cổng hoặc mạng chặn) — thử lại sau hoặc kiểm tra URL." + tail;
  }
  if (/ENOENT|spawn/i.test(raw)) {
    return "Không chạy được lệnh của MCP (stdio): lệnh không có trên máy chủ — kiểm tra lại command." + tail;
  }
  return raw || "Lỗi không rõ khi kết nối MCP";
}

/**
 * Bọc 1 kết nối MCP client. Kết nối tới server (stdio), liệt kê tool, gọi tool.
 * Dùng để đưa tool của MCP server vào ToolRegistry của agent.
 */
export class McpConnection {
  private client: Client;
  private connected = false;

  constructor(readonly serverName: string) {
    this.client = new Client(
      { name: "penai", version: "0.1.0" },
      { capabilities: {} },
    );
  }

  /** Kết nối qua transport tùy ý (stdio thực tế, hoặc in-memory khi test). */
  async connectTransport(transport: Transport): Promise<void> {
    await this.client.connect(transport);
    this.connected = true;
  }

  /** Kết nối tới MCP server chạy dạng subprocess (stdio). */
  async connectStdio(command: string, args: string[], env?: Record<string, string>): Promise<void> {
    const transport = new StdioClientTransport({
      command,
      args,
      ...(env ? { env: { ...process.env as Record<string, string>, ...env } } : {}),
    });
    await this.connectTransport(transport);
  }

  /** Kết nối MCP server qua HTTP streamable (chuẩn mới, ưu tiên). */
  async connectHttp(
    url: string,
    headers?: Record<string, string>,
    authProvider?: OAuthClientProvider,
  ): Promise<void> {
    const transport = new StreamableHTTPClientTransport(new URL(url), {
      ...(headers ? { requestInit: { headers } } : {}),
      ...(authProvider ? { authProvider } : {}),
    });
    await this.connectTransport(transport);
  }

  /** Kết nối MCP server qua SSE (chuẩn cũ, nhiều server vẫn dùng). */
  async connectSse(
    url: string,
    headers?: Record<string, string>,
    authProvider?: OAuthClientProvider,
  ): Promise<void> {
    const transport = new SSEClientTransport(new URL(url), {
      ...(headers ? { requestInit: { headers } } : {}),
      ...(authProvider ? { authProvider } : {}),
    });
    await this.connectTransport(transport);
  }

  /** Kết nối theo cấu hình transport trong DB. */
  async connect(cfg: {
    transport: string;
    command?: string | null;
    args?: string[];
    url?: string | null;
    env?: Record<string, string>;
    headers?: Record<string, string>;
    authProvider?: OAuthClientProvider;
  }): Promise<void> {
    if (cfg.transport === "stdio") {
      if (!cfg.command) throw new Error("stdio cần command");
      await this.connectStdio(cfg.command, cfg.args ?? [], cfg.env);
      return;
    }
    if (!cfg.url) throw new Error(`${cfg.transport} cần url`);
    if (cfg.transport === "http") {
      // Địa chỉ kiểu ".../sse" là server SSE (chuẩn cũ) — người dùng hay chọn nhầm
      // "http"; nối thẳng bằng SSE thay vì báo lỗi khó hiểu.
      if (looksLikeSseUrl(cfg.url)) {
        await this.connectSse(cfg.url, cfg.headers, cfg.authProvider);
        return;
      }
      try {
        await this.connectHttp(cfg.url, cfg.headers, cfg.authProvider);
      } catch (err) {
        // Server chỉ có SSE trả 404/405 cho POST streamable → thử lại bằng SSE
        if (err instanceof UnauthorizedError || !/\b(404|405)\b/.test((err as Error).message ?? "")) throw err;
        if (/OAuth/i.test((err as Error).message ?? "")) throw err;
        await this.client.close().catch(() => {});
        this.client = new Client({ name: "penai", version: "0.1.0" }, { capabilities: {} });
        try {
          await this.connectSse(cfg.url, cfg.headers, cfg.authProvider);
        } catch {
          throw err; // SSE cũng hỏng → báo lỗi gốc của http
        }
      }
      return;
    }
    if (cfg.transport === "sse") {
      await this.connectSse(cfg.url, cfg.headers, cfg.authProvider);
      return;
    }
    throw new Error(`Transport chưa hỗ trợ: ${cfg.transport}`);
  }

  /** Chỉ dẫn sử dụng server tự gửi về lúc kết nối (nếu có). */
  instructions(): string {
    return this.client.getInstructions() ?? "";
  }

  async listTools(): Promise<McpTool[]> {
    // Server nhiều tool trả danh sách theo trang (nextCursor) — đọc hết mọi trang.
    const all: Awaited<ReturnType<Client["listTools"]>>["tools"] = [];
    let cursor: string | undefined;
    const seen = new Set<string>();
    do {
      const res = await this.client.listTools(cursor ? { cursor } : undefined);
      all.push(...res.tools);
      cursor = res.nextCursor;
      if (cursor && seen.has(cursor)) break; // server lỗi trả lặp trang
      if (cursor) seen.add(cursor);
    } while (cursor);
    return all.map((t) => ({
      name: t.name,
      description: t.description ?? "",
      inputSchema: (t.inputSchema as Record<string, unknown>) ?? { type: "object", properties: {} },
    }));
  }

  async callTool(
    name: string,
    args: Record<string, unknown>,
    timeoutMs = DEFAULT_CALL_TIMEOUT_MS,
  ): Promise<string> {
    const rich = await this.callToolRich(name, args, timeoutMs);
    return rich.text;
  }

  /**
   * Gọi tool và trả đủ các loại content — text ghép lại, ảnh (base64 → Buffer)
   * và link resource tách riêng để caller lưu file / đưa vào transcript.
   * (Trước đây ảnh/resource bị thay bằng "[image]"/"[resource]" và mất nội dung.)
   */
  async callToolRich(
    name: string,
    args: Record<string, unknown>,
    timeoutMs = DEFAULT_CALL_TIMEOUT_MS,
  ): Promise<McpRichResult> {
    // SDK hỗ trợ timeout ở tầng request — server treo sẽ không treo cả lượt chat
    const res = await this.client.callTool({ name, arguments: args }, undefined, {
      timeout: timeoutMs,
    });
    const content = res.content as
      | Array<{
          type: string;
          text?: string;
          data?: string;
          mimeType?: string;
          uri?: string;
          name?: string;
          resource?: { uri?: string; text?: string; mimeType?: string };
        }>
      | undefined;
    const texts: string[] = [];
    const images: McpRichResult["images"] = [];
    const links: string[] = [];
    for (const c of content ?? []) {
      if (c.type === "text") {
        texts.push(c.text ?? "");
      } else if (c.type === "image" && c.data) {
        images.push({ data: Buffer.from(c.data, "base64"), mime: c.mimeType ?? "image/png" });
      } else if (c.type === "resource_link" && c.uri) {
        links.push(c.uri);
        texts.push(`[resource: ${c.name ? `${c.name} — ` : ""}${c.uri}]`);
      } else if (c.type === "resource" && c.resource) {
        if (c.resource.uri) links.push(c.resource.uri);
        if (c.resource.text) texts.push(c.resource.text);
        else texts.push(`[resource: ${c.resource.uri ?? "?"}]`);
      } else {
        texts.push(`[${c.type}]`);
      }
    }
    return { text: texts.join("\n"), images, links };
  }

  /** Ping kiểm tra sống (health check). */
  async ping(): Promise<boolean> {
    try {
      await this.client.ping();
      return true;
    } catch (err) {
      // server không hỗ trợ ping vẫn coi là sống
      return /method not found|not supported/i.test((err as Error).message ?? "");
    }
  }

  isConnected(): boolean {
    return this.connected;
  }

  async close(): Promise<void> {
    if (this.connected) {
      await this.client.close();
      this.connected = false;
    }
  }
}

/**
 * Đổi authorization code lấy token sau khi người dùng đồng ý trên trang OAuth.
 * Tạo transport đúng loại rồi gọi finishAuth — token được lưu qua provider.saveTokens.
 */
export async function finishMcpAuth(
  cfg: { transport: string; url: string },
  authProvider: OAuthClientProvider,
  code: string,
): Promise<void> {
  const url = new URL(cfg.url);
  const transport =
    cfg.transport === "sse"
      ? new SSEClientTransport(url, { authProvider })
      : new StreamableHTTPClientTransport(url, { authProvider });
  await transport.finishAuth(code);
  await transport.close().catch(() => {});
}
