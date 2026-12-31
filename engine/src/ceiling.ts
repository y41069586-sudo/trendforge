/**
 * A guard between the engine and the paid service, for a run with a fixed limit.
 * It is the only one that has the key and the only way out: the engine, and
 * whatever a game starts, get an address on this machine and a password that is
 * worth nothing anywhere else.
 *
 * It trusts nobody's bill but its own. Before a request leaves, the most it can
 * cost is written to disk and taken from the limit. What it really cost replaces
 * that afterwards. If nobody knows, the most stays taken. So the limit also holds
 * when the engine counts wrong, is started twice or goes down half way.
 */
import { randomBytes, timingSafeEqual } from "node:crypto";
import {
  closeSync,
  existsSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readFileSync,
  rmSync,
  writeFileSync,
  writeSync,
} from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import type { Price } from "./routing.ts";

/** No run of ours is ever allowed more, whatever somebody sets. */
export const mostUsd = 10;

type Usage = {
  input_tokens?: number;
  output_tokens?: number;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
  cache_creation?: { ephemeral_1h_input_tokens?: number | null } | null;
  inference_geo?: string | null;
};
export type Line = {
  n: number;
  at: string;
  state: "open" | "settled" | "unclear" | "refused";
  role?: string;
  model?: string;
  /** Dollars. open and unclear: the most it can cost. */
  usd: number;
  tokens?: number;
  usage?: Usage;
  status?: number;
  why?: string;
};
type Body = {
  model?: string;
  max_tokens?: number;
  messages?: { content?: unknown }[];
  tools?: { type?: string }[];
};

/** What a finished answer costs, rounded up to a millionth of a dollar. */
export function costOf(p: Price, u: Usage): number {
  const read = u.cache_read_input_tokens ?? 0;
  const written = u.cache_creation_input_tokens ?? 0;
  const hour = Math.min(
    written,
    u.cache_creation?.ephemeral_1h_input_tokens ?? 0,
  );
  const plain = u.input_tokens ?? 0;
  const by = p.long && plain + read + written > p.long.over ? p.long : p;
  const micro =
    plain * by.input +
    read * by.read +
    (written - hour) * by.write +
    hour * p.writeHour +
    (u.output_tokens ?? 0) * by.output;
  // Only answers from the USA cost a tenth more.
  return Math.ceil(micro * (u.inference_geo === "us" ? 1.1 : 1) - 1e-6) / 1e6;
}
/** Pictures count by what they show. The rest never has more tokens than bytes. */
const bytesOf = (body: Body) =>
  Buffer.byteLength(
    JSON.stringify(body, (k, v: unknown) =>
      k === "data" && typeof v === "string" && v.length > 4000
        ? "p".repeat(5000)
        : v,
    ),
  );
const roleOf = (body: Body) => {
  const text = JSON.stringify(body.messages?.[0]?.content ?? "");
  return /\\?"agent\\?":\\?"([\w-]+)\\?"/.exec(text)?.[1];
};

export async function ceiling(o: {
  key: string;
  /** Where the money book and every request and answer are kept. */
  dir: string;
  usd: number;
  /** Models that may be asked, with their official prices. */
  prices: Map<string, Price>;
  /** Only for a trial without a bill. */
  upstream?: string;
}) {
  if (!(o.usd > 0 && o.usd <= mostUsd))
    throw Error(`The limit has to be between 0 and ${mostUsd} USD`);
  const upstream = o.upstream ?? "https://api.anthropic.com";
  mkdirSync(join(o.dir, "requests"), { recursive: true, mode: 0o700 });
  // Two guards with one book would both spend the same money.
  const lock = join(o.dir, "lock");
  if (existsSync(lock)) {
    const pid = Number(readFileSync(lock, "utf8"));
    let alive = true;
    try {
      process.kill(pid, 0);
    } catch {
      alive = false;
    }
    if (alive) throw Error("Another run is using this limit");
    rmSync(lock);
  }
  writeFileSync(lock, String(process.pid), { flag: "wx" });

  const file = join(o.dir, "ledger.jsonl");
  const lines = new Map<number, Line>();
  if (existsSync(file))
    for (const l of readFileSync(file, "utf8").split("\n").filter(Boolean)) {
      const line = JSON.parse(l) as Line;
      lines.set(line.n, line);
    }
  const book = openSync(file, "a", 0o600);
  /** On the disk before anything goes on. */
  const write = (line: Line) => {
    lines.set(line.n, line);
    writeSync(book, JSON.stringify(line) + "\n");
    fsyncSync(book);
  };
  const sum = (...states: Line["state"][]) =>
    [...lines.values()]
      .filter((l) => states.includes(l.state))
      .reduce((s, l) => s + Math.round(l.usd * 1e6), 0) / 1e6;
  /** Everything that is gone or may be gone. */
  const taken = () => sum("open", "settled", "unclear");

  const headers = {
    "x-api-key": o.key,
    "anthropic-version": "2023-06-01",
    "content-type": "application/json",
  };
  /** Counting is free at the service. Without an answer, bytes are the most. */
  const count = async (body: Body) => {
    const known = Object.fromEntries(
      Object.entries(body).filter(
        ([k]) => !["max_tokens", "stream", "metadata"].includes(k),
      ),
    );
    try {
      const res = await fetch(upstream + "/v1/messages/count_tokens", {
        method: "POST",
        redirect: "error",
        headers,
        body: JSON.stringify(known),
        signal: AbortSignal.timeout(20_000),
      });
      const { input_tokens: n } = (await res.json()) as {
        input_tokens?: number;
      };
      // It says itself that it may be slightly off.
      if (res.ok && n && n > 0) return Math.ceil(n * 1.05) + 500;
    } catch {
      // Then the other way.
    }
    return bytesOf(body);
  };
  /** The most a request can cost, or why it may not leave at all. */
  const most = async (body: Body) => {
    const price = o.prices.get(String(body.model));
    if (!price) return `${body.model} has no price here`;
    const { max_tokens: longest } = body;
    if (!(Number.isInteger(longest) && longest! > 0)) return "no max_tokens";
    // Searching or running code at the service has its own price.
    if (body.tools?.some((t) => t.type && t.type !== "custom"))
      return "a tool of the service";
    const tokens = await count(body);
    const by = price.long && tokens > price.long.over ? price.long : price;
    const hour = JSON.stringify(body).includes('"ttl":"1h"');
    const dearest = Math.max(by.input, by.write, hour ? price.writeHour : 0);
    return {
      tokens,
      usd: Math.ceil(tokens * dearest + longest! * by.output) / 1e6,
    };
  };

  const password = "guard-" + randomBytes(32).toString("hex");
  const knows = (given: unknown) => {
    const a = Buffer.from(String(given ?? "")),
      b = Buffer.from(password);
    return a.length === b.length && timingSafeEqual(a, b);
  };
  let n = Math.max(0, ...lines.keys());
  const server = createServer((req, res) => {
    const say = (status: number, type: string, message: string) =>
      res
        .writeHead(status, {
          "content-type": "application/json",
          "x-should-retry": "false",
        })
        .end(JSON.stringify({ type: "error", error: { type, message } }));
    void (async () => {
      if (!knows(req.headers["x-api-key"]))
        return say(401, "authentication_error", "Who are you?");
      if (req.method !== "POST" || req.url !== "/v1/messages")
        return say(404, "not_found_error", "Only messages leave here");
      const chunks: Buffer[] = [];
      for await (const c of req) chunks.push(c as Buffer);
      const raw = Buffer.concat(chunks);
      const body = JSON.parse(raw.toString()) as Body;
      const worst = await most(body);
      const line = {
        n: ++n,
        role: roleOf(body),
        model: body.model,
      };
      const now = () => new Date().toISOString();
      if (typeof worst === "string") {
        write({ ...line, at: now(), state: "refused", usd: 0, why: worst });
        return say(400, "invalid_request_error", worst);
      }
      if (taken() + worst.usd > o.usd + 1e-9) {
        write({
          ...line,
          at: now(),
          state: "refused",
          usd: 0,
          tokens: worst.tokens,
          why: `could cost ${worst.usd}, ${taken()} of ${o.usd} are taken`,
        });
        return say(402, "billing_error", "The limit of this run is reached");
      }
      write({ ...line, at: now(), state: "open", ...worst });
      const parts: Buffer[] = [];
      const keep = (status: number) =>
        writeFileSync(
          join(o.dir, "requests", String(line.n).padStart(5, "0") + ".json.gz"),
          gzipSync(
            JSON.stringify({
              ...line,
              status,
              request: body,
              answer: Buffer.concat(parts).toString(),
            }),
          ),
          { mode: 0o600 },
        );
      const end = (more: Partial<Line> & Pick<Line, "state" | "usd">) =>
        write({ ...line, at: now(), tokens: worst.tokens, ...more });
      const stop = new AbortController();
      res.once("close", () => res.writableFinished || stop.abort());
      let status = 0;
      try {
        const got = await fetch(upstream + "/v1/messages", {
          method: "POST",
          redirect: "error",
          headers,
          body: raw,
          signal: stop.signal,
        });
        status = got.status;
        res.writeHead(status, {
          ...Object.fromEntries(
            ["content-type", "retry-after", "x-should-retry", "request-id"]
              .map((h) => [h, got.headers.get(h)])
              .filter(([, v]) => v),
          ),
        });
        for await (const c of got.body ?? []) {
          parts.push(Buffer.from(c));
          res.write(c);
        }
        const text = Buffer.concat(parts).toString();
        const usage = usageIn(text, got.headers.get("content-type") ?? "");
        // On the disk before the engine hears the end and asks for more.
        if (got.ok && usage)
          end({
            state: "settled",
            usd: costOf(o.prices.get(body.model!)!, usage),
            usage,
            status,
          });
        else if (!got.ok && /"type"\s*:\s*"error"/.test(text))
          // The service itself said no, and a no has no price.
          end({ state: "settled", usd: 0, status, why: text.slice(0, 300) });
        else end({ state: "unclear", usd: worst.usd, status, why: "no bill" });
        keep(status);
        res.end();
      } catch (error) {
        end({
          state: "unclear",
          usd: worst.usd,
          status,
          why: (error as Error).message,
        });
        keep(status);
        res.destroy();
      }
    })().catch((error: Error) => {
      if (!res.headersSent) say(400, "invalid_request_error", error.message);
      else res.destroy();
    });
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address() as { port: number };
  return {
    url: `http://127.0.0.1:${port}`,
    password,
    /** What the book says right now, in dollars. */
    state: () => ({
      limit: o.usd,
      spent: sum("settled"),
      unclear: sum("open", "unclear"),
      left: Math.max(0, Math.round((o.usd - taken()) * 1e6) / 1e6),
    }),
    lines: () => [...lines.values()],
    async close() {
      server.closeAllConnections();
      await new Promise((done) => server.close(done));
      closeSync(book);
      rmSync(lock, { force: true });
    },
  };
}

/** The bill inside of an answer, whole or in a stream. Nothing if it broke off. */
export function usageIn(text: string, type: string): Usage | undefined {
  try {
    if (!type.includes("text/event-stream"))
      return (JSON.parse(text) as { usage?: Usage }).usage;
    let usage: Usage | undefined;
    let whole = false;
    for (const l of text.split("\n")) {
      if (!l.startsWith("data:")) continue;
      const e = JSON.parse(l.slice(5)) as {
        type: string;
        message?: { usage?: Usage };
        usage?: Usage;
      };
      if (e.type === "message_start") usage = e.message?.usage;
      // The numbers in here are sums and replace the ones from the beginning.
      if (e.type === "message_delta" && e.usage)
        usage = {
          ...usage,
          ...Object.fromEntries(
            Object.entries(e.usage).filter(([, v]) => v !== null),
          ),
        };
      if (e.type === "message_stop") whole = true;
    }
    return whole ? usage : undefined;
  } catch {
    return undefined;
  }
}
