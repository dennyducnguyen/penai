import { describe, expect, it } from "vitest";
import { ProviderGate, QueueRejectedError } from "../src/provider-gate.js";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("ProviderGate", () => {
  it("giới hạn đồng thời theo provider", async () => {
    const gate = new ProviderGate({ concurrency: { "claude-code": 1 } });
    let running = 0;
    let peak = 0;
    const job = async () => {
      running++;
      peak = Math.max(peak, running);
      await sleep(20);
      running--;
    };
    await Promise.all(
      Array.from({ length: 5 }, () => gate.run("claude-code", job)),
    );
    expect(peak).toBe(1);
  });

  it("cliTotal là trần CHUNG giữa các provider CLI", async () => {
    const gate = new ProviderGate({
      concurrency: { "claude-code": 2, antigravity: 2 },
      cliTotal: 2,
      cliProviders: ["claude-code", "antigravity"],
    });
    let running = 0;
    let peak = 0;
    const job = async () => {
      running++;
      peak = Math.max(peak, running);
      await sleep(20);
      running--;
    };
    await Promise.all([
      ...Array.from({ length: 3 }, () => gate.run("claude-code", job)),
      ...Array.from({ length: 3 }, () => gate.run("antigravity", job)),
    ]);
    expect(peak).toBe(2);
  });

  it("hàng đợi đầy → QueueRejectedError(full), không xếp hàng vô hạn", async () => {
    const gate = new ProviderGate({ concurrency: { x: 1 }, max: 2 });
    const long = () => gate.run("x", () => sleep(60));
    const inflight = [long(), long(), long()]; // 1 chạy + 2 chờ = đầy
    await sleep(5);
    await expect(long()).rejects.toBeInstanceOf(QueueRejectedError);
    await Promise.all(inflight);
  });

  it("client ngắt lúc đang chờ → KHÔNG chạy fn", async () => {
    const gate = new ProviderGate({ concurrency: { x: 1 } });
    const first = gate.run("x", () => sleep(80));
    await sleep(5);
    const ac = new AbortController();
    let ran = false;
    const second = gate
      .run(
        "x",
        async () => {
          ran = true;
        },
        { signal: ac.signal },
      )
      .catch((e) => e);
    ac.abort();
    const err = await second;
    expect(err).toBeInstanceOf(QueueRejectedError);
    expect((err as QueueRejectedError).reason).toBe("aborted");
    await first;
    await sleep(20);
    expect(ran).toBe(false);
  });

  it("ưu tiên: kênh chat (0) chen trước API (1)", async () => {
    const gate = new ProviderGate({ concurrency: { x: 1 } });
    const order: string[] = [];
    const first = gate.run("x", () => sleep(40));
    await sleep(5);
    const api = gate.run("x", async () => void order.push("api"), { priority: 1 });
    const chan = gate.run("x", async () => void order.push("channel"), { priority: 0 });
    await Promise.all([first, api, chan]);
    expect(order).toEqual(["channel", "api"]);
  });
});
