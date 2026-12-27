import { readFileSync } from "node:fs";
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
    | (
        | { type: "text"; text: string }
        | {
            type: "image";
            source: { type: "base64"; media_type: "image/png"; data: string };
          }
      )[]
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
  // A thing worked out in every part is a long recipe, and it comes twice.
  if (agent === "sculptor") return { context: 240000, output: 24000 };
  // Every picture and every rule gets an answer.
  // Six games with their sources, and as many reports.
  if (agent === "researcher") return { context: 400000, output: 24000 };
  if (agent === "director") return { context: 320000, output: 16000 };
  if (agent === "critic") return { context: 160000, output: 12000 };
  if (agent === "changer") return { context: 240000, output: 16000 };
  // A blueprint and a map with its own models are longer than one role's fields.
  if (agent === "lead") return { context: 240000, output: 16000 };
  if (agent === "level-builder" && /"draw":/.test(String(first).slice(0, 4000)))
    return { context: 240000, output: 24000 };
  return { context: 120000, output: maxOutput };
}
/** Upper bound for one picture of 900 by 506 points, with its caption. */
const pictureTokens = 1200;
type Shown = { name: string; file: string };
/**
 * Pictures the engine took or gathered itself. The critic and the director see the game, the
 * level builder only what good games of the kind look like, the sculptor photos
 * of the real thing and what they made so far. Nobody else may name files.
 */
export function picturesOf(turn: Turn): Shown[] {
  const first = turn.messages[0]?.content;
  if (typeof first !== "string") return [];
  const critic =
    /^\{"agent":"(critic|artist|sculptor|director|researcher)"/.test(first);
  if (!critic && !first.startsWith('{"agent":"level-builder"')) return [];
  const { data } = JSON.parse(first) as {
    data: {
      hits?: Shown[];
      photos?: (Shown & { of?: string })[];
      pictures?: Shown[];
      before?: { pictures?: Shown[] };
    };
  };
  return [
    ...(data.hits ?? []),
    ...(critic
      ? [
          ...(data.photos ?? []).map((p) => ({
            name: `photo for ${p.of}, ${p.name}`,
            file: p.file,
          })),
          ...ownOf(data),
        ]
      : []),
  ];
}
const ownOf = (data: {
  pictures?: Shown[];
  before?: { pictures?: Shown[] };
}) => [
  ...(data.pictures ?? []),
  ...(data.before?.pictures ?? []).map((p) => ({
    ...p,
    name: "before: " + p.name,
  })),
];
/** Puts the pictures themselves behind the words that name them. */
export function showPictures(turn: Turn): Turn {
  const shown = picturesOf(turn);
  if (!shown.length) return turn;
  const [first, ...rest] = turn.messages;
  return {
    ...turn,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: String(first.content) },
          ...shown.flatMap(({ name, file }) => [
            { type: "text" as const, text: `Picture ${name}:` },
            {
              type: "image" as const,
              source: {
                type: "base64" as const,
                media_type: "image/png" as const,
                data: readFileSync(file, "base64"),
              },
            },
          ]),
        ],
      },
      ...rest,
    ],
  };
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
    const turn = showPictures(JSON.parse(text) as Turn);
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
      const turn = JSON.parse(text) as Turn;
      // A picture costs by its size on the screen, not by the length of its file.
      const input =
        Buffer.byteLength(text) +
        4096 +
        picturesOf(turn).length * pictureTokens;
      const { context, output } = sizeOf(turn);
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
