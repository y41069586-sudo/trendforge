import { z } from "zod";

export type Completion = {
  text: string;
  input: number;
  output: number;
  usd: number;
  content?: Block[];
  stop?: string;
  cacheRead?: number;
  cacheWrite?: number;
};
export interface Model {
  name: string;
  protocol?: "messages";
  fixture?: boolean;
  reserve: (text: string) => { tokens: number; usd: number };
  complete: (text: string, signal: AbortSignal) => Promise<Completion>;
}
const tokens = z.int().nonnegative();
const block = z.discriminatedUnion("type", [
  z.object({ type: z.literal("text"), text: z.string() }),
  z.object({
    type: z.literal("tool_use"),
    id: z.string().min(1),
    name: z.string(),
    input: z.unknown(),
  }),
]);
export type Block = z.infer<typeof block>;
export type Message = {
  role: "user" | "assistant";
  content:
    | string
    | Block[]
    | {
        type: "tool_result";
        tool_use_id: string;
        content: string;
        is_error: boolean;
      }[];
};
export type Turn = { system: string; messages: Message[]; tools: unknown[] };

export class Rejected extends Error {
  delay: number;
  constructor(status: number, delay: number) {
    super("HTTP " + status);
    this.delay = delay;
  }
}

// Messages API, client tools and 5-minute prefix caching. No implicit network fallback.
export function anthropic(): Model {
  const {
    ANTHROPIC_API_KEY: key,
    RISEBRICK_MODEL: name,
    RISEBRICK_PAID: permission,
  } = process.env;
  if (!key || !name || permission !== "approved")
    throw Error("Paid model disabled");
  const price = z.coerce.number().positive();
  const base = price.parse(process.env.RISEBRICK_INPUT_USD);
  const out = price.parse(process.env.RISEBRICK_OUTPUT_USD);
  const cache = process.env.RISEBRICK_CACHE === "1";
  const write = cache
    ? price.parse(process.env.RISEBRICK_CACHE_WRITE_USD)
    : base;
  const read = cache ? price.parse(process.env.RISEBRICK_CACHE_READ_USD) : base;
  const maxOutput = 8192;
  const body = (text: string) =>
    JSON.stringify({
      ...(JSON.parse(text) as Turn),
      model: name,
      max_tokens: maxOutput,
      ...(cache ? { cache_control: { type: "ephemeral" } } : {}),
    });
  return {
    name,
    protocol: "messages",
    reserve(text) {
      const input = Buffer.byteLength(body(text)) + 4096;
      if (input > 120000) throw Error("Context limit");
      return {
        tokens: input + maxOutput,
        usd: (input * Math.max(base, write, read) + maxOutput * out) / 1e6,
      };
    },
    async complete(text, signal) {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        signal,
        redirect: "error",
        headers: {
          "x-api-key": key,
          "anthropic-version": "2023-06-01",
          "content-type": "application/json",
        },
        body: body(text),
      });
      if (!res.ok) {
        if (
          [429, 529].includes(res.status) &&
          res.headers.get("x-should-retry") !== "false"
        ) {
          const delay = Number(res.headers.get("retry-after") ?? 0) * 1000;
          if (Number.isFinite(delay) && delay >= 0 && delay <= 60000)
            throw new Rejected(res.status, delay);
        }
        throw Error("Model unavailable");
      }
      const data = z
        .object({
          stop_reason: z.string(),
          content: z.array(block),
          usage: z.object({
            input_tokens: tokens,
            output_tokens: tokens,
            cache_creation_input_tokens: tokens.nullish(),
            cache_read_input_tokens: tokens.nullish(),
          }),
        })
        .parse(await res.json());
      const { input_tokens: input, output_tokens: output } = data.usage;
      const cacheRead = data.usage.cache_read_input_tokens ?? 0,
        cacheWrite = data.usage.cache_creation_input_tokens ?? 0;
      return {
        text: data.content
          .map((b) => (b.type === "text" ? b.text : ""))
          .join(""),
        content: data.content,
        stop: data.stop_reason,
        input: input + cacheRead + cacheWrite,
        output,
        cacheRead,
        cacheWrite,
        usd:
          (input * base +
            cacheRead * read +
            cacheWrite * write +
            output * out) /
          1e6,
      };
    },
  };
}
