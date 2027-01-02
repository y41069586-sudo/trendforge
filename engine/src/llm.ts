import { lean } from "./lean.ts";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { AsyncLocalStorage } from "node:async_hooks";
import { waiting } from "./batch.ts";
import { rates, maxOutput, type Prices } from "./forecast.ts";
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
  /** Part of cacheWrite: kept for an hour, which costs more. */
  cacheWriteHour?: number;
  /** Searches of the service, and what they cost, part of usd. */
  searches?: number;
  toolsUsd?: number;
  /** What it would have cost without the store of the service. */
  uncachedUsd?: number;
  /** Which model it was, where roles have different ones. */
  model?: string;
};
/**
 * How often the answer to the same question was refused already. Whoever checks
 * answers says it here (until in research.ts), whoever sends them may then ask
 * a stronger model.
 */
export const refusals = new AsyncLocalStorage<number>();
/** What one search of the service costs, in millionths of a dollar. */
const searchMicro = 10_000;
/** What was used of one request, every kind counted once. */
export type Usage = {
  input: number;
  write: number;
  writeHour: number;
  read: number;
  output: number;
  /** Searches the service made itself, 10 dollars for a thousand. */
  searches?: number;
  /** Computed inside one region only, which costs a tenth more. */
  region?: boolean;
};
/**
 * The bill in whole millionths of a dollar. A price in dollars for a million
 * tokens is the same number in millionths for one, so nothing is divided and
 * only the end is rounded, always up.
 */
export function billOf(p: Prices, u: Usage) {
  const whole = u.input + u.write + u.writeHour + u.read;
  const long = p.long && whole > p.long.over ? p.long : undefined;
  const { input, output, write, read } = long ?? p;
  const up = (n: number) =>
    Math.ceil(
      n * (u.region ? 1.1 : 1) + (u.searches ?? 0) * searchMicro - 1e-6,
    );
  const hour = p.writeHour ? (p.writeHour / p.write) * write : write;
  return {
    micro: up(
      u.input * input +
        u.write * write +
        u.writeHour * hour +
        u.read * read +
        u.output * output,
    ),
    uncachedMicro: up(whole * input + u.output * output),
  };
}
export interface Model {
  name: string;
  prices?: Prices;
  /** Who takes over from the model of this role when it does not manage. */
  routedName?: (text: string) => string;
  strong?: (agent: string) => Model | undefined;
  protocol?: "messages";
  fixture?: boolean;
  /**
   * known: what the same conversation was billed for when it was last sent.
   * room: dollars that are left. An answer may then become shorter than usual,
   * output says how long, because most answers are far from the longest one.
   */
  reserve: (
    text: string,
    known?: { bytes: number; tokens: number },
    room?: number,
  ) => { tokens: number; usd: number; output?: number };
  complete: (
    text: string,
    signal: AbortSignal,
    output?: number,
  ) => Promise<Completion>;
  /** The same model at half the price, for work nobody waits for (batch.ts). */
  patient?: (dir: string) => Model;
}
const tokens = z.int().nonnegative();
/**
 * What a model answers with. Current models always think, and what they thought
 * has to go back exactly as it came, otherwise the next request is refused. So
 * nothing of a block is dropped and nothing is rewritten.
 */
const block = z.discriminatedUnion("type", [
  z.looseObject({ type: z.literal("text"), text: z.string() }),
  z.looseObject({
    type: z.literal("tool_use"),
    id: z.string().min(1),
    name: z.string(),
    input: z.unknown(),
  }),
  z.looseObject({ type: z.literal(["thinking", "redacted_thinking"]) }),
]);
export type Block =
  | { type: "text"; text: string }
  | { type: "tool_use"; id: string; name: string; input?: unknown }
  | { type: "thinking" | "redacted_thinking"; [more: string]: unknown };
/** A picture the engine took. Kept as a file name until the request leaves. */
export type Seen = { type: "picture"; name: string; file: string };
export type Message = {
  role: "user" | "assistant";
  content:
    | string
    | Block[]
    | (
        | { type: "text"; text: string }
        | {
            type: "image";
            source: {
              type: "base64";
              media_type: string;
              data: string;
            };
          }
      )[]
    | {
        type: "tool_result";
        tool_use_id: string;
        content:
          | string
          | (
              | { type: "text"; text: string }
              | Seen
              /** The service puts the definition of a tool here (openTools). */
              | { type: "tool_reference"; tool_name: string }
            )[];
        is_error: boolean;
      }[];
};
export type Turn = {
  system: string;
  messages: Message[];
  tools: unknown[];
  /** So many fields of the first message are the same for several people. */
  shared?: number;
};
const common = new WeakMap<object, number>();
/**
 * Material several people read, and what only one of them is asked. The service
 * then reads the material once and finds it again for the others. For whoever
 * looks at the data it is one object like any other.
 */
export function apart<T extends object, U extends object>(all: T, own: U) {
  const data = { ...all, ...own };
  common.set(data, Object.keys(all).length);
  return data;
}
export const sharedIn = (data: unknown) =>
  data && typeof data === "object" ? common.get(data) : undefined;

/** Bytes a conversation may grow to and tokens of one answer. Writing code needs both. */
export function sizeOf(turn: Turn) {
  const first = turn.messages[0]?.content;
  const agent =
    typeof first === "string" ? /^\{"agent":"([\w-]+)"/.exec(first)?.[1] : "";
  // One conversation in which a whole game grows. Bytes, about a quarter of the window.
  // Everything in it is paid again with every step, so the thrifty one starts afresh
  // from its notebook much sooner.
  if (agent === "developer")
    return { context: lean() ? 380000 : 900000, output: 32000 };
  if (agent === "reviewer") return { context: 200000, output: 12000 };
  // Those who find ideas and hold the build against them.
  if (agent === "creative-director") return { context: 240000, output: 20000 };
  if (agent === "skeptic" || agent === "one-head")
    return { context: 120000, output: 10000 };
  if (agent === "learner") return { context: 80000, output: 4000 };
  if (agent === "muse") return { context: 80000, output: 8000 };
  // Whoever listens to the customer, walks the plan or looks for what is missing.
  if (/^(?:listener|producer|specialist|walker|advocate)$/.test(agent!))
    return { context: 200000, output: 10000 };
  if (agent === "journey-designer") return { context: 240000, output: 24000 };
  if (agent === "part-critic") return { context: 120000, output: 5000 };
  if (agent === "stranger" || agent === "judge")
    return { context: 80000, output: 4000 };
  if (agent === "inventor") return { context: 480000, output: 24000 };
  // Three whole concepts are a long answer.
  if (agent === "concept-designer") return { context: 200000, output: 16000 };
  // A thing worked out in every part is a long recipe, and it comes twice.
  if (agent === "sculptor") return { context: 240000, output: 24000 };
  // Six games with their sources, and as many reports.
  if (agent === "researcher") return { context: 400000, output: 24000 };
  if (agent === "director") return { context: 320000, output: 16000 };
  // Every picture and every rule gets an answer.
  if (agent === "critic") return { context: 160000, output: 12000 };
  if (agent === "changer") return { context: 240000, output: 16000 };
  // A blueprint and a map with its own models are longer than one role's fields.
  if (agent === "lead") return { context: 240000, output: 16000 };
  if (agent === "level-builder" && /"draw":/.test(String(first).slice(0, 4000)))
    return { context: 240000, output: 24000 };
  // A level builder that reads one of its drafts again was over half of this already.
  return { context: 240000, output: maxOutput };
}
const agentOf = (turn: Turn) => {
  const first = turn.messages[0]?.content;
  return typeof first === "string"
    ? (/^\{"agent":"([\w-]+)"/.exec(first)?.[1] ?? "")
    : "";
};
const levels = ["low", "medium", "high", "xhigh", "max"] as const;
/** Who decides what a game becomes thinks longer than who fills in a form. */
const deep =
  /^(?:developer|reviewer|muse|skeptic|creative-director|listener|journey-designer|specialist|advocate|one-head|thinker|concept-designer|lead|inventor|director|level-builder|sculptor)$/;
/**
 * How hard a role thinks. RISEBRICK_EFFORT sets one level for all of them, "off"
 * leaves it out for models that do not know it.
 */
export function effortOf(turn: Turn): (typeof levels)[number] | undefined {
  const set = process.env.RISEBRICK_EFFORT;
  if (set === "off") return undefined;
  if (set) return z.enum(levels).parse(set);
  // One decides what the game is and thinks long, everybody else has its plan.
  if (lean())
    return agentOf(turn) === "creative-director"
      ? "high"
      : /^(?:researcher|walker|stranger|learner|judge)$/.test(agentOf(turn))
        ? "low"
        : "medium";
  if (process.env.RISEBRICK_COMPACT_PLAN === "1") {
    const role = agentOf(turn);
    if (role === "researcher") return "low";
    if (/^(listener|muse|skeptic|creative-director)$/.test(role)) return "medium";
  }
  return deep.test(agentOf(turn)) ? "high" : "medium";
}
/** Thinking counts as output, an answer needs room behind it. */
const thought = {
  low: 4000,
  medium: 8000,
  high: 16000,
  xhigh: 32000,
  max: 48000,
};
const answerSize = (turn: Turn) => {
  const effort = effortOf(turn);
  return sizeOf(turn).output + (effort ? thought[effort] : 0);
};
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
    /^\{"agent":"(critic|reviewer|stranger|creative-director|part-critic|specialist|advocate|artist|sculptor|director|researcher)"/.test(
      first,
    );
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
const seenIn = (turn: Turn) =>
  turn.messages.flatMap((m) =>
    m.role === "user" && Array.isArray(m.content)
      ? m.content.flatMap((b) =>
          b.type === "tool_result" && Array.isArray(b.content)
            ? b.content.filter((x) => x.type === "picture")
            : [],
        )
      : [],
  );
const imageOf = (file: string) => ({
  type: "image" as const,
  source: {
    type: "base64" as const,
    media_type: file.endsWith(".jpg") ? "image/jpeg" : "image/png",
    data: readFileSync(file, "base64"),
  },
});
/** Pictures inside tool results. Only the engine writes those, never a model. */
const openSeen = (turn: Turn) => ({
  ...turn,
  messages: turn.messages.map((m) =>
    m.role === "user" && Array.isArray(m.content)
      ? {
          ...m,
          content: m.content.map((b) =>
            b.type === "tool_result" && Array.isArray(b.content)
              ? {
                  ...b,
                  content: b.content.map((x) =>
                    x.type === "picture" ? imageOf(x.file) : x,
                  ),
                }
              : b,
          ),
        }
      : m,
  ),
});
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
            imageOf(file),
          ]),
        ],
      },
      ...rest,
    ],
  };
}
export class Rejected extends Error {
  delay: number;
  readonly status: number;
  /** Whether the same request may be taken a moment later. */
  readonly again: boolean;
  constructor(status: number, delay: number, again = true, why = "") {
    super("HTTP " + status + (why && ": " + why));
    this.status = status;
    this.delay = delay;
    this.again = again;
  }
}

type Raw = Record<string, unknown>;
/**
 * Puts a streamed answer together again. Long answers have to be streamed, a
 * connection on which nothing arrives for minutes is cut.
 */
export async function received(res: Response): Promise<unknown> {
  if (!res.headers.get("content-type")?.includes("text/event-stream"))
    return res.json();
  let message: Raw | undefined;
  const blocks: Raw[] = [];
  const typed: string[] = [];
  const take = (event: Raw) => {
    const at = Number(event.index);
    if (event.type === "message_start") message = event.message as Raw;
    else if (event.type === "content_block_start") {
      blocks[at] = { ...(event.content_block as Raw) };
      typed[at] = "";
    } else if (event.type === "content_block_delta") {
      const d = event.delta as Raw;
      const b = blocks[at];
      const more = (key: string) =>
        (b[key] = String(b[key] ?? "") + String(d[key]));
      if (d.type === "text_delta") more("text");
      else if (d.type === "thinking_delta") more("thinking");
      else if (d.type === "signature_delta") more("signature");
      else if (d.type === "input_json_delta") typed[at] += d.partial_json;
    } else if (event.type === "content_block_stop" && typed[at]) {
      try {
        blocks[at].input = JSON.parse(typed[at]);
      } catch {
        // Cut off in the middle. The reason for stopping says so.
        blocks[at].input = {};
      }
    } else if (event.type === "message_delta") {
      const usage = { ...(message?.usage as Raw), ...(event.usage as Raw) };
      message = { ...message, ...(event.delta as Raw), usage };
    } else if (event.type === "error")
      throw Error("The answer broke off: " + JSON.stringify(event.error));
  };
  let rest = "";
  const text = new TextDecoder();
  for await (const piece of res.body!) {
    rest += text.decode(piece, { stream: true });
    const lines = rest.split("\n");
    rest = lines.pop()!;
    for (const line of lines)
      if (line.startsWith("data:")) take(JSON.parse(line.slice(5)) as Raw);
  }
  if (!message?.stop_reason) throw Error("The answer broke off");
  return { ...message, content: blocks };
}

// Messages API, client tools and 5-minute prefix caching. No implicit network fallback.
/**
 * RISEBRICK_API_KEY is read first: a name only this engine knows, so that no
 * other program on the machine spends from it by accident.
 */
export const keyNames = ["RISEBRICK_API_KEY", "ANTHROPIC_API_KEY"] as const;
let kept: string | undefined;
export const apiKey = () =>
  keyNames.map((n) => process.env[n]?.trim()).find(Boolean) ?? kept;
export function anthropic(): Model {
  const key = apiKey();
  const { RISEBRICK_MODEL: name, RISEBRICK_PAID: permission } = process.env;
  if (!key || !name || permission !== "approved")
    throw Error("Paid model disabled");
  // From here on only this process knows it. Whatever it starts (Lune with the
  // code of a game, Blender, a browser) inherits an environment without a key.
  kept = key;
  for (const n of keyNames) delete process.env[n];
  const base = rates();
  const main = service(key, name, base);
  const others = routes();
  if (!others.size) return main;
  const made = new Map(
    [...new Set(others.values())].map((r) => {
      if (base.hour && !r.writeHour)
        throw Error(`RISEBRICK_MODELS: writeHour is missing for ${r.model}`);
      return [
        r,
        service(key, r.model, { ...r, cache: base.cache, hour: base.hour }),
      ];
    }),
  );
  // One conversation belongs to one role, so it never changes its model half way.
  const who = (text: string) => {
    const other = others.get(agentOf(JSON.parse(text) as Turn));
    return other ? made.get(other)! : main;
  };
  return {
    ...main,
    routedName: (text) => who(text).name,
    strong: (agent) => (others.has(agent) ? main : undefined),
    reserve: (text, known, room) => who(text).reserve(text, known, room),
    complete: (text, signal, output) =>
      who(text).complete(text, signal, output),
    patient: (dir) => {
      const slow = new Map<Model, Model>();
      const of = (text: string) => {
        const m = who(text);
        return slow.get(m) ?? slow.set(m, m.patient!(dir)).get(m)!;
      };
      return {
        ...main.patient!(dir),
        reserve: (text, known, room) => of(text).reserve(text, known, room),
        complete: (text, signal, output) =>
          of(text).complete(text, signal, output),
      };
    },
  };
}
const Route = z.strictObject({
  model: z.string().min(3),
  /** Dollars for a million tokens, each has to be given. */
  input: z.number().positive(),
  output: z.number().positive(),
  write: z.number().positive(),
  read: z.number().positive(),
  writeHour: z.number().positive().optional(),
  /** Other prices for the whole request when its prompt is longer than this. */
  long: z
    .strictObject({
      over: z.int().positive(),
      input: z.number().positive(),
      output: z.number().positive(),
      write: z.number().positive(),
      read: z.number().positive(),
    })
    .optional(),
});
/**
 * RISEBRICK_MODELS gives single roles another model:
 *   {"walker,listener": {"model": "…", "input": 2, "output": 10, "write": 2.5, "read": 0.1}}
 * Without it everybody has the same one. Nothing here is chosen for being cheap:
 * whoever sets it has compared the results first (src/trial.ts), and every bill
 * says which model it was. When the answers of such a role are refused, the main
 * model takes over (ask in meter.ts).
 */
export function routes(): Map<string, z.infer<typeof Route>> {
  const set = process.env.RISEBRICK_MODELS;
  if (!set) return new Map();
  return new Map(
    Object.entries(z.record(z.string(), Route).parse(JSON.parse(set))).flatMap(
      ([roles, route]) =>
        roles.split(",").map((r) => [r.trim(), route] as const),
    ),
  );
}
/** Less than this is not worth a place in the store, the service needs 512 tokens. */
const worthKeeping = 2500;
/**
 * The request as it leaves. What stays the same stands in front: tools, rules,
 * then the conversation, which only ever grows. Writing into the store costs a
 * quarter more than plain input, so only what is read again is marked: a
 * conversation with tools, and material several people get. Somebody who is
 * asked once pays the plain price.
 */
export function requestOf(
  text: string,
  name: string,
  { cache, hour }: Pick<Prices, "cache" | "hour">,
  output?: number,
) {
  const { shared, ...asked } = JSON.parse(text) as Turn;
  const effort = effortOf(asked);
  const kept = {
    cache_control: { type: "ephemeral", ...(hour ? { ttl: "1h" } : {}) },
  };
  const { tools, ...sent } = openSeen(showPictures(asked));
  const goesOn = cache && tools.length > 0;
  const messages: unknown[] = sent.messages;
  if (cache && shared) {
    const { agent, data } = JSON.parse(String(asked.messages[0].content)) as {
      agent: string;
      data: Record<string, unknown>;
    };
    const fields = Object.entries(data);
    const all = JSON.stringify({
      material: Object.fromEntries(fields.slice(0, shared)),
    });
    if (all.length >= worthKeeping) {
      const first = sent.messages[0].content;
      const pictures = Array.isArray(first) ? first.slice(1) : [];
      messages[0] = {
        role: "user",
        content: [
          { type: "text", text: all, ...kept },
          ...pictures.map((p, i) =>
            i === pictures.length - 1 ? { ...p, ...kept } : p,
          ),
          {
            type: "text",
            text: JSON.stringify({
              agent,
              data: Object.fromEntries(fields.slice(shared)),
            }),
          },
        ],
      };
    }
  }
  return {
    ...sent,
    messages,
    ...(tools.length ? { tools } : {}),
    // Tools and rules stay the same from one conversation to the next.
    ...(goesOn
      ? { system: [{ type: "text", text: asked.system, ...kept }] }
      : {}),
    model: name,
    max_tokens: output ?? answerSize(asked),
    stream: true,
    ...(effort ? { output_config: { effort } } : {}),
    ...(goesOn ? kept : {}),
  };
}
/** What shared material a request begins with, by its first mark. */
const materialOf = (body: ReturnType<typeof requestOf>) => {
  const { content } = body.messages[0] as { content: unknown };
  const first = Array.isArray(content)
    ? (content[0] as { text?: string; cache_control?: unknown })
    : undefined;
  return first?.cache_control
    ? createHash("sha256")
        .update(JSON.stringify([body.model, body.output_config, first.text]))
        .digest("hex")
    : undefined;
};
const Answer = z.object({
  stop_reason: z.string(),
  content: z.array(block),
  usage: z.object({
    input_tokens: tokens,
    output_tokens: tokens,
    cache_creation_input_tokens: tokens.nullish(),
    cache_read_input_tokens: tokens.nullish(),
    cache_creation: z
      .object({ ephemeral_1h_input_tokens: tokens.nullish() })
      .nullish(),
    server_tool_use: z
      .object({ web_search_requests: tokens.nullish() })
      .nullish(),
    inference_geo: z.string().nullish(),
  }),
});
/** What came back, with its bill. */
export function answered(raw: unknown, name: string, prices: Prices) {
  const data = Answer.parse(raw);
  const { input_tokens: input, output_tokens: output } = data.usage;
  const cacheRead = data.usage.cache_read_input_tokens ?? 0,
    cacheWrite = data.usage.cache_creation_input_tokens ?? 0;
  const writeHour = data.usage.cache_creation?.ephemeral_1h_input_tokens;
  const searches = data.usage.server_tool_use?.web_search_requests ?? 0;
  const { micro, uncachedMicro } = billOf(prices, {
    input,
    output,
    read: cacheRead,
    write: cacheWrite - (writeHour ?? 0),
    writeHour: writeHour ?? 0,
    searches,
    region: data.usage.inference_geo === "us",
  });
  return {
    model: name,
    text: data.content.map((b) => (b.type === "text" ? b.text : "")).join(""),
    content: data.content as Block[],
    stop: data.stop_reason,
    input: input + cacheRead + cacheWrite,
    output,
    cacheRead,
    cacheWrite,
    ...(writeHour ? { cacheWriteHour: writeHour } : {}),
    ...(searches ? { searches, toolsUsd: (searches * searchMicro) / 1e6 } : {}),
    usd: micro / 1e6,
    uncachedUsd: uncachedMicro / 1e6,
  } satisfies Completion;
}
/** How many pictures go along with a request, for its bill. */
export function picturesIn(text: string) {
  try {
    const turn = JSON.parse(text) as Turn;
    return picturesOf(turn).length + seenIn(turn).length;
  } catch {
    return 0;
  }
}
/** The shortest answer that is still worth asking for, thinking included. */
const leastAnswer = 12_000;
/** The most a request can use and cost. Asked before every single one of them. */
export function mostOf(
  prices: Prices,
  text: string,
  known?: { bytes: number; tokens: number },
  room = Infinity,
) {
  const turn = JSON.parse(text) as Turn;
  const shown = picturesOf(turn).length + seenIn(turn).length;
  const bytes = Buffer.byteLength(text);
  if (bytes + 4096 > sizeOf(turn).context) throw Error("Context limit");
  // A picture costs by its size on the screen, not by the length of its file.
  // What was sent before is known to the token, only the rest is guessed.
  const input =
    4096 +
    shown * pictureTokens +
    (known ? known.tokens + Math.max(0, bytes - known.bytes) : bytes);
  const full = answerSize(turn);
  // The dearest way every token could be billed, also the long price.
  const cost = (output: number) =>
    Math.max(
      ...[prices, ...(prices.long ? [prices.long] : [])].map(
        (p) =>
          input * Math.max(p.input, p.write, p.read, prices.writeHour ?? 0) +
          output * p.output,
      ),
    ) / 1e6;
  let output = full;
  if (cost(full) > room) {
    const dear = Math.max(prices.output, prices.long?.output ?? 0);
    const fits = Math.floor(full - ((cost(full) - room) * 1e6) / dear);
    // Too little left even for a short one: whoever holds the money says no.
    if (fits >= Math.min(full, leastAnswer)) output = fits;
  }
  return { tokens: input + output, usd: cost(output), output };
}
export const heads = (key: string) => ({
  "x-api-key": key,
  "anthropic-version": "2023-06-01",
  "content-type": "application/json",
});
/**
 * RISEBRICK_API sends everything through a guard on this machine that holds the
 * key and counts the money itself (ceiling.ts). It can be nowhere else, or a
 * wrong setting would show the key to somebody.
 */
export const serviceUrl = () => {
  const set = process.env.RISEBRICK_API;
  if (!set) return "https://api.anthropic.com";
  if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(set))
    throw Error("RISEBRICK_API may only be on this machine");
  return set;
};
/** Busy for a moment is worth another try, everything else is an end. */
export async function refusedBy(res: Response): Promise<Error> {
  const said = Refusal.safeParse(await res.json().catch(() => undefined));
  const { type, message, details } = said.data?.error ?? {};
  // Our account there is empty or at a limit we set. Depending on the limit that
  // comes as 402, 400 or 429. Nothing was billed, and again does not help.
  if (
    res.status === 402 ||
    type === "billing_error" ||
    details?.error_code === "enforced_spend_limit_reached" ||
    (res.status < 500 &&
      /^You have reached your (specified )?(workspace )?API usage limits/.test(
        message ?? "",
      ))
  )
    return new Rejected(402, 0, false, message ?? "no money");
  if (
    [429, 500, 502, 503, 529].includes(res.status) &&
    res.headers.get("x-should-retry") !== "false"
  ) {
    const delay = Number(res.headers.get("retry-after") ?? 0) * 1000;
    if (Number.isFinite(delay) && delay >= 0 && delay <= 60000)
      return new Rejected(res.status, delay);
  }
  // The service itself says that it will not do this. No answer was written, so
  // there is no bill, and the same request would be turned away again.
  if (res.status >= 400 && res.status < 500 && said.success)
    return new Rejected(res.status, 0, false, `${type}, ${message}`);
  return Error("Model unavailable");
}
const Refusal = z.object({
  type: z.literal("error"),
  error: z.object({
    type: z.string().max(60),
    message: z.string().transform((s) => s.slice(0, 300)),
    details: z.object({ error_code: z.string().optional() }).nullish(),
  }),
});
function service(key: string, name: string, prices: Prices): Model {
  /**
   * Shared material can only be found in the store once the first answer began.
   * Until then the others would all write it again, so they wait for it.
   */
  const first = new Map<string, Promise<void>>();
  return {
    name,
    protocol: "messages",
    prices,
    reserve: (text, known, room) => mostOf(prices, text, known, room),
    patient: (dir) => waiting({ key, name, prices, dir }),
    async complete(text, signal, output) {
      const body = requestOf(text, name, prices, output);
      const material = materialOf(body);
      let began = () => {};
      if (material) {
        const before = first.get(material);
        if (before) await before;
        else first.set(material, new Promise<void>((done) => (began = done)));
      }
      let res;
      try {
        res = await fetch(serviceUrl() + "/v1/messages", {
          method: "POST",
          signal,
          redirect: "error",
          headers: heads(key),
          body: JSON.stringify(body),
        });
        if (!res.ok) throw await refusedBy(res);
      } catch (error) {
        // Nobody wrote it, so the next one does.
        if (material) first.delete(material);
        throw error;
      } finally {
        began();
      }
      return answered(await received(res), name, prices);
    },
  };
}
