/**
 * The same model at half the price, for work nobody waits for: comparing ways
 * of inventing, learning from our own games. An answer may take up to a day, so
 * a customer never gets one of these. Whoever asks notices nothing but the time,
 * reserving, counting and paying go the usual way (meter.ts).
 *
 * Every batch is written down before and after it is sent. Whoever starts the
 * same work again gets the answers that were already paid for, and what may have
 * arrived is looked for at the service instead of being sent a second time.
 */
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { z } from "zod";
import type { Prices } from "./forecast.ts";
import {
  answered,
  heads,
  mostOf,
  refusedBy,
  Rejected,
  requestOf,
  serviceUrl,
  type Completion,
  type Model,
} from "./llm.ts";

const Batch = z.object({
  id: z.string().regex(/^msgbatch_\w+$/),
  processing_status: z.enum(["in_progress", "canceling", "ended"]),
  created_at: z.string(),
});
const Row = z.object({
  custom_id: z.string(),
  result: z.object({
    type: z.enum(["succeeded", "errored", "canceled", "expired"]),
    message: z.unknown().optional(),
    error: z
      .object({ error: z.object({ type: z.string() }).optional() })
      .optional(),
  }),
});
type Result = z.infer<typeof Row>["result"];
type Note = {
  at: string;
  state: "sending" | "sent" | "never arrived";
  ids: string[];
  batch?: string;
};
/** Half of everything, also of what the store costs. */
export const half = (p: Prices): Prices => ({
  ...p,
  input: p.input / 2,
  output: p.output / 2,
  write: p.input / 2,
  read: p.input / 2,
  // Requests of a batch run in any order, so nothing is kept for the next one.
  cache: false,
  hour: false,
  writeHour: undefined,
  ...(p.long
    ? {
        long: {
          over: p.long.over,
          input: p.long.input / 2,
          output: p.long.output / 2,
          write: p.long.input / 2,
          read: p.long.input / 2,
        },
      }
    : {}),
});
/** More than this in one piece is refused, 256 MB is the most. */
const mostBytes = 100_000_000;

export function waiting(o: {
  key: string;
  name: string;
  prices: Prices;
  /** Where it is written down what was sent. */
  dir: string;
  /** Milliseconds without another question after which a batch leaves. */
  quiet?: number;
  /** Milliseconds between two looks at a batch. */
  every?: number;
}): Model {
  const service = serviceUrl() + "/v1/messages/batches";
  const prices = half(o.prices);
  const quiet = o.quiet ?? 1500;
  const every = o.every ?? 30_000;
  const book = join(o.dir, "batches.jsonl");
  const notes = (): Note[] =>
    existsSync(book)
      ? readFileSync(book, "utf8")
          .split("\n")
          .filter(Boolean)
          .map((l) => JSON.parse(l) as Note)
      : [];
  const write = (n: Omit<Note, "at">) => {
    mkdirSync(o.dir, { recursive: true });
    appendFileSync(
      book,
      JSON.stringify({ at: new Date().toISOString(), ...n }) + "\n",
    );
  };
  const get = async (url: string) => {
    const res = await fetch(url, {
      redirect: "error",
      headers: heads(o.key),
      signal: AbortSignal.timeout(120_000),
    });
    // What was handed in may be done and billed, whatever this look says.
    if (!res.ok) throw Error("The batch cannot be looked up: " + res.status);
    return res;
  };
  /** Looking costs nothing, so a moment without an answer is no reason to stop. */
  const patiently = async <T>(look: () => Promise<T>): Promise<T> => {
    for (let i = 0; ; i++)
      try {
        return await look();
      } catch (error) {
        if (i >= 10) throw error;
        await sleep(Math.min(every, 1000 * 2 ** i));
      }
  };
  const ended = new Map<string, Promise<Map<string, Result>>>();
  /** All answers of one batch, once it has ended. */
  const resultsOf = (id: string) => {
    const known = ended.get(id);
    if (known) return known;
    const all = (async () => {
      for (;;) {
        const now = await patiently(async () =>
          Batch.parse(await (await get(`${service}/${id}`)).json()),
        );
        if (now.processing_status === "ended") break;
        await sleep(every);
      }
      const text = await patiently(async () =>
        (await get(`${service}/${id}/results`)).text(),
      );
      return new Map(
        text
          .split("\n")
          .filter(Boolean)
          .map((l) => Row.parse(JSON.parse(l)))
          .map((r) => [r.custom_id, r.result]),
      );
    })();
    ended.set(id, all);
    return all;
  };
  /**
   * Something was sent and nobody knows whether it arrived. The service knows:
   * a batch from that time that is not in our book has our names in it, or not.
   */
  const searching = new Map<string, Promise<string | undefined>>();
  const lookFor = (n: Note) => {
    const key = n.ids.join();
    const known = searching.get(key);
    if (known) return known;
    const found = (async () => {
      const ours = new Set(notes().flatMap((x) => x.batch ?? []));
      const { data } = await patiently(async () =>
        z
          .object({ data: z.array(Batch) })
          .parse(await (await get(service + "?limit=100")).json()),
      );
      const since = Date.parse(n.at) - 60_000;
      for (const b of data) {
        if (ours.has(b.id) || Date.parse(b.created_at) < since) continue;
        const has = await resultsOf(b.id);
        if (!n.ids.some((id) => has.has(id))) continue;
        write({ state: "sent", ids: n.ids, batch: b.id });
        return b.id;
      }
      write({ state: "never arrived", ids: n.ids });
      return undefined;
    })();
    searching.set(key, found);
    return found;
  };
  /** The batch in which a question already is, if it was ever sent. */
  const sentIn = async (id: string) => {
    const last = notes().findLast((n) => n.ids.includes(id));
    if (last?.state === "sent") return last.batch;
    return last?.state === "sending" ? lookFor(last) : undefined;
  };

  type Waiting = {
    id: string;
    params: object;
    bytes: number;
    sent: (batch: string) => void;
    failed: (error: Error) => void;
  };
  let queue: Waiting[] = [];
  let timer: NodeJS.Timeout | undefined;
  const leave = async () => {
    clearTimeout(timer);
    const all = queue;
    queue = [];
    if (!all.length) return;
    const ids = all.map((w) => w.id);
    // Written down first. If the machine goes down now, somebody can look for it.
    write({ state: "sending", ids });
    try {
      const res = await fetch(service, {
        method: "POST",
        redirect: "error",
        headers: heads(o.key),
        signal: AbortSignal.timeout(300_000),
        body: JSON.stringify({
          requests: all.map((w) => ({ custom_id: w.id, params: w.params })),
        }),
      });
      if (!res.ok) {
        // Turned away at the door. Behind any other failure it may have been taken.
        if (res.status < 500 || res.status === 529)
          write({ state: "never arrived", ids });
        throw await refusedBy(res);
      }
      const { id } = Batch.parse(await res.json());
      write({ state: "sent", ids, batch: id });
      for (const w of all) w.sent(id);
    } catch (error) {
      for (const w of all) w.failed(error as Error);
    }
  };
  const submit = (id: string, params: object) =>
    new Promise<string>((sent, failed) => {
      const bytes = Buffer.byteLength(JSON.stringify(params));
      const held = queue.reduce((sum, w) => sum + w.bytes, 0);
      if (held + bytes > mostBytes) void leave();
      queue.push({ id, params, bytes, sent, failed });
      clearTimeout(timer);
      timer = setTimeout(() => void leave(), quiet);
    });
  /** The same question may be asked twice on purpose, and gets two answers. */
  const times = new Map<string, number>();
  /** Names whose batch may not have arrived. Whoever tries again takes them over. */
  const unsure = new Map<string, number[]>();
  return {
    name: o.name,
    protocol: "messages",
    prices,
    reserve: (text, known, room) => mostOf(prices, text, known, room),
    async complete(text, signal, output): Promise<Completion> {
      const { stream: _, ...params } = requestOf(text, o.name, prices, output);
      const { max_tokens: __, ...asked } = params;
      const print = createHash("sha256")
        .update(JSON.stringify(asked))
        .digest("hex")
        .slice(0, 40);
      const over = unsure.get(print)?.shift();
      const nth = over ?? times.get(print) ?? 0;
      if (over === undefined) times.set(print, nth + 1);
      const id = `${print}-${nth}`;
      const answer = (async () => {
        const batch =
          (await sentIn(id)) ??
          (await submit(id, params).catch((error: unknown) => {
            unsure.set(print, [...(unsure.get(print) ?? []), nth]);
            throw error;
          }));
        return (await resultsOf(batch)).get(id);
      })();
      const result = await Promise.race([
        answer,
        new Promise<never>((_, stop) => {
          const end = () => stop(Error("The time for this batch is over"));
          if (signal.aborted) end();
          else signal.addEventListener("abort", end, { once: true });
        }),
      ]);
      if (result?.type === "succeeded")
        return answered(result.message, o.name, prices);
      // None of these is billed. A request that was wrong stays wrong.
      if (result?.error?.error?.type === "invalid_request_error")
        throw Error("Model unavailable");
      throw new Rejected(500, 0);
    },
  };
}
