/**
 * What the service can find again. It keeps the beginning of a request and
 * compares it byte by byte: tools, then rules, then the conversation. One other
 * letter near the front and everything behind it is paid in full again. So this
 * reads two requests the way the service does and says whether the second only
 * goes on where the first one ended. It also plays the store over a whole run,
 * without sending anything. What the service really does only a bill can show.
 */
import { createHash } from "node:crypto";
import type { requestOf, Turn } from "./llm.ts";

export type Broke = "tools" | "rules" | `message ${number}`;
/** Whether a request only adds to the one before it, and where it does not. */
export function follow(
  before: string,
  now: string,
): { same: true } | { same: false; where: Broke } {
  const [a, b] = [before, now].map((t) => JSON.parse(t) as Turn);
  const equal = (x: unknown, y: unknown) =>
    JSON.stringify(x) === JSON.stringify(y);
  if (!equal(a.tools, b.tools)) return { same: false, where: "tools" };
  if (a.system !== b.system) return { same: false, where: "rules" };
  const at = a.messages.findIndex((m, i) => !equal(m, b.messages[i]));
  return at < 0 ? { same: true } : { same: false, where: `message ${at}` };
}

type Body = ReturnType<typeof requestOf>;
type Spot = { print: string; bytes: number; mark: boolean };
/** The service looks back over so many places from every mark. */
const lookback = 20;
/** Fewer tokens than this are never kept. */
const least = 512;
/** About 1,200 tokens. */
const picture = "p".repeat(3600);
/**
 * The places at which the service could have kept something, in its order. Many
 * calls of one turn count as one place, and so do their results.
 */
export function spotsOf(body: Body): Spot[] {
  const hash = createHash("sha256");
  let bytes = 0;
  const spots: Spot[] = [];
  let run = "";
  const put = (what: unknown, kind: string) => {
    const { cache_control: mark, ...bare } = what as Record<string, unknown>;
    const text = JSON.stringify(bare);
    hash.update(text);
    // A picture weighs what it shows and not what its file does.
    bytes += Buffer.byteLength(
      JSON.stringify(bare, (k, v: unknown) =>
        k === "data" && typeof v === "string" && v.length > 4000 ? picture : v,
      ),
    );
    const spot = {
      print: hash.copy().digest("hex"),
      bytes,
      mark: Boolean(mark),
    };
    // Calls in a row are one place, and so are results in a row.
    if (kind === run && /^tool_/.test(kind)) spots.splice(-1, 1, spot);
    else spots.push(spot);
    run = kind;
  };
  hash.update(body.model);
  for (const t of body.tools ?? [])
    if (!(t as { defer_loading?: boolean }).defer_loading) put(t, "tool");
  const system = body.system as unknown;
  for (const s of Array.isArray(system) ? system : [{ text: system }])
    put(s, "rules");
  // Another depth of thinking makes the conversation another one.
  hash.update(JSON.stringify(body.output_config ?? {}));
  for (const m of body.messages as { role: string; content: unknown }[]) {
    hash.update(m.role);
    if (typeof m.content === "string") put({ text: m.content }, "text");
    else for (const b of m.content as { type: string }[]) put(b, b.type);
    run = "";
  }
  // The service puts a mark of its own at the end when it is asked to.
  if ("cache_control" in body && spots.length) spots.at(-1)!.mark = true;
  return spots;
}
export type Played = {
  /** Tokens, guessed from the length of the text. */
  read: number;
  written: number;
  plain: number;
  /** A mark that found nothing, although something was there to find. */
  far?: true;
};
/**
 * Plays the store over requests in the order they left. at: when, in
 * milliseconds. Requests that run side by side cannot read from each other,
 * so each one says when its answer began.
 */
export function replay(
  sent: { body: Body; at: number; began: number }[],
  { ttl = 300_000, perToken = 3 } = {},
): Played[] {
  const store = new Map<string, { from: number; until: number }>();
  const tokens = (bytes: number) => Math.round(bytes / perToken);
  return sent.map(({ body, at, began }) => {
    const spots = spotsOf(body);
    const all = spots.at(-1)?.bytes ?? 0;
    const has = (s: Spot) => {
      const kept = store.get(s.print);
      return Boolean(kept && kept.from <= at && kept.until >= at);
    };
    const marks = spots.flatMap((s, i) => (s.mark ? [i] : []));
    let read = 0;
    for (const m of marks)
      for (let i = m; i > m - lookback && i >= 0; i--)
        if (has(spots[i])) {
          read = Math.max(read, spots[i].bytes);
          store.get(spots[i].print)!.until = at + ttl;
          break;
        }
    const reachable = spots.findLast(has)?.bytes ?? 0;
    let written = 0;
    for (const m of marks) {
      const s = spots[m];
      if (tokens(s.bytes) < least) continue;
      if (s.bytes > read) written = Math.max(written, s.bytes - read);
      store.set(s.print, { from: began, until: began + ttl });
    }
    return {
      read: tokens(read),
      written: tokens(written),
      plain: tokens(all - read - written),
      ...(reachable > read ? { far: true as const } : {}),
    };
  });
}
