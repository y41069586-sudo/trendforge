import { rates, maxOutput } from "./forecast.ts";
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
  prices?: ReturnType<typeof rates>;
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

/** Bytes a conversation may grow to and tokens of one answer. Writing code needs both. */
export function sizeOf(turn: Turn) {
  const first = turn.messages[0]?.content;
  const agent =
    typeof first === "string" ? /^\{"agent":"([\w-]+)"/.exec(first)?.[1] : "";
  if (agent === "inventor") return { context: 480000, output: 24000 };
  // Three whole concepts are a long answer.
  if (agent === "concept-designer") return { context: 200000, output: 16000 };
  // A blueprint and a map with its own models are longer than one role's fields.
  if (agent === "lead") return { context: 240000, output: 16000 };
  if (agent === "level-builder" && /"draw":/.test(String(first).slice(0, 4000)))
    return { context: 240000, output: 24000 };
  return { context: 120000, output: maxOutput };
}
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
  const prices = rates();
  const { input: base, output: out, write, read, cache } = prices;
  const body = (text: string) => {
    const turn = JSON.parse(text) as Turn;
    return JSON.stringify({
      ...turn,
      model: name,
      max_tokens: sizeOf(turn).output,
      ...(cache ? { cache_control: { type: "ephemeral" } } : {}),
    });
  };
  return {
    name,
    protocol: "messages",
    prices,
    reserve(text) {
      const input = Buffer.byteLength(body(text)) + 4096;
      const { context, output } = sizeOf(JSON.parse(text) as Turn);
      if (input > context) throw Error("Context limit");
      return {
        tokens: input + output,
        usd: (input * Math.max(base, write, read) + output * out) / 1e6,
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
