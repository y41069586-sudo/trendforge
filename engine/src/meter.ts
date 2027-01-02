import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { converse, type Known } from "./agents.ts";
import { follow } from "./prefix.ts";
import {
  picturesIn,
  Rejected,
  refusals,
  type Completion,
  type Model,
} from "./llm.ts";
import { workspace } from "./tools.ts";

export type Bill = {
  usd: number;
  input: number;
  output: number;
  calls: number;
  unconfirmedUsd: number;
  /** Read again from the store of the service, part of input. */
  cached: number;
  /** Who it went to. Only what is measured can be made cheaper without loss. */
  by: Record<string, Share>;
  cache: {
    /** Tokens written into the store, part of input. */
    written: number;
    /** The same work without a store. */
    uncachedUsd: number;
    /** Paid again because the store had forgotten it, or because it had changed. */
    expired: { times: number; usd: number };
    changed: { times: number; usd: number };
    /** Neither: the request went on where the last one ended, in time. */
    lost?: { times: number; usd: number };
    /** What keeping everything for an hour would have cost on top. */
    hourUsd: number;
  };
  /** Times the main model had to take over from the model of a role. */
  escalated: number;
  /** What hides inside the sums above. Bills of earlier runs do not have it. */
  kinds?: {
    /** Tokens kept for an hour, part of cache.written. */
    hourWritten: number;
    searches: number;
    /** What those searches cost, part of usd. */
    toolsUsd: number;
    /** Pictures that were sent along. They are paid as input. */
    pictures: number;
    /** The same question once more, because the answer was of no use. */
    again: { times: number; usd: number };
  };
};
/**
 * Whoever holds the money of the customer. Asked before every single request,
 * told afterwards what it cost. Without one only the limits below count.
 */
export type Bank = {
  open: (call: {
    call: string;
    role: string;
    phase: string;
    model: string;
    /** The most it can cost, in millionths of a dollar. */
    max: number;
    simulated: boolean;
    escalated: boolean;
  }) => Promise<{ ok: boolean; reason?: string }>;
  close: (call: {
    call: string;
    status: "settled" | "rejected" | "unresolved";
    usage?: Record<string, number | string | undefined>;
  }) => Promise<unknown>;
};
/** Dollars without the crumbs of binary fractions. */
const money = (usd: number) => Math.round(usd * 1e6) / 1e6;
const micro = (usd: number) => Math.ceil(usd * 1e6 - 1e-6);
export type Share = {
  usd: number;
  input: number;
  output: number;
  cached: number;
  calls: number;
  ms: number;
};
/** What part of the work a role belongs to, in the order things happen. */
const phases = {
  understand: /^(?:listener|producer|researcher)$/,
  invent:
    /^(?:muse|skeptic|creative-director|one-head|thinker|journey-designer|inventor)$/,
  build: /^(?:developer|sculptor|artist|animator|sounder|stylist)$/,
  judge:
    /^(?:reviewer|stranger|part-critic|walker|advocate|specialist|judge|critic)$/,
  learn: /^learner$/,
};
export const phaseOf = (role: string) =>
  Object.entries(phases).find(([, r]) => r.test(role))?.[0] ?? "other";
/** The bill by phase and by role, the most expensive first. */
export function spent(bill: Bill) {
  const all = Object.entries(bill.by).sort(([, a], [, b]) => b.usd - a.usd);
  const sum: Record<string, { usd: number; calls: number; share: number }> = {};
  for (const [name, s] of all) {
    const p = (sum[phaseOf(name)] ??= { usd: 0, calls: 0, share: 0 });
    p.usd += s.usd;
    p.calls += s.calls;
  }
  for (const p of Object.values(sum))
    p.share = bill.usd > 0 ? Math.round((100 * p.usd) / bill.usd) : 0;
  const { cache } = bill;
  return {
    phases: sum,
    roles: Object.fromEntries(all),
    escalated: bill.escalated,
    ...(bill.kinds ? { kinds: bill.kinds } : {}),
    cache: {
      /** Share of everything that was sent which came from the store. */
      hit: bill.input ? Math.round((100 * bill.cached) / bill.input) : 0,
      savedUsd: money(cache.uncachedUsd - bill.usd),
      expired: cache.expired,
      changed: cache.changed,
      lost: cache.lost ?? { times: 0, usd: 0 },
      /** Whether RISEBRICK_CACHE_TTL=1h would have been cheaper for this build. */
      hourPays: cache.expired.usd > cache.hourUsd,
    },
  };
}
type Most = { usd: number; tokens: number };
/**
 * Asks a model outside of a build with the same limits: nothing is sent that
 * could cost more than what is left, and an unknown bill stops everything.
 */
export function meter(
  model: Model,
  o: {
    dir: string;
    skills: string;
    budgetUsd: number;
    maxTokens: number;
    minutes: number;
    onAsk?: (agent: string) => void;
    /** Told after every bill what it all cost so far. */
    onCost?: (cost: Bill) => void;
    /** Goes on counting where an interrupted run of the same order stopped. */
    resume?: boolean;
    bank?: Bank;
    /** Roles nobody waits for. They cost half and may take hours (batch.ts). */
    patient?: RegExp;
  },
) {
  const end = Date.now() + o.minutes * 60_000;
  const book = join(o.dir, "cost.json");
  const { open: lost = {}, ...before } = (
    o.resume && existsSync(book) ? JSON.parse(readFileSync(book, "utf8")) : {}
  ) as Partial<Bill> & { open?: Record<string, Most> };
  const cost: Bill = {
    usd: 0,
    input: 0,
    output: 0,
    calls: 0,
    unconfirmedUsd: 0,
    cached: 0,
    by: {},
    cache: {
      written: 0,
      uncachedUsd: 0,
      expired: { times: 0, usd: 0 },
      changed: { times: 0, usd: 0 },
      lost: { times: 0, usd: 0 },
      hourUsd: 0,
    },
    escalated: 0,
    kinds: {
      hourWritten: 0,
      searches: 0,
      toolsUsd: 0,
      pictures: 0,
      again: { times: 0, usd: 0 },
    },
    ...before,
  };
  /**
   * A long conversation is sent again with every turn. What the service still
   * has of it costs a twentieth, so only what is new counts as work. The money
   * is counted in full in any case.
   */
  const worked = () => cost.input - cost.cached + cost.output + unsure;
  let unsure = 0;
  /** Why nothing more may be asked: what was agreed is used up, or we say stop. */
  let dry: "money" | "stopped" | undefined;
  /** Requests that are on their way. Several may be, and all of them cost. */
  const flying = new Map<string, Most>();
  const inTheAir = (what: keyof Most) =>
    [...flying.values()].reduce((sum, f) => sum + f[what], 0);
  /** On their way or not yet written down everywhere. Each of them frees money. */
  let busy = 0;
  let landings = 0;
  const queue: (() => void)[] = [];
  const landed = () => {
    landings++;
    for (const go of queue.splice(0)) go();
  };
  const landing = () => new Promise<void>((done) => queue.push(done));
  // The machine went down while these were on their way. They may have been billed.
  for (const l of Object.values(lost)) {
    unsure += l.tokens;
    cost.unconfirmedUsd = money(cost.unconfirmedUsd + l.usd);
  }
  const execute = workspace(o.dir, o.skills);
  const signal = () => AbortSignal.timeout(Math.max(1, end - Date.now()));
  const keep = () =>
    writeFileSync(
      book,
      JSON.stringify(
        flying.size ? { ...cost, open: Object.fromEntries(flying) } : cost,
        null,
        2,
      ),
    );
  const note = (event: Record<string, unknown>) => {
    appendFileSync(join(o.dir, "calls.jsonl"), JSON.stringify(event) + "\n");
    keep();
    o.onCost?.(cost);
  };
  if (Object.keys(lost).length) keep();
  /** An end of a build must never hang on somebody who does not answer. */
  const tell = (call: Parameters<Bank["close"]>[0]) =>
    o.bank?.close(call).catch(() => undefined);
  let slow: Model | undefined;
  /** Roles whose work goes on with the strong model, see lift. */
  const lifted = new Map<string, Model>();
  /**
   * From now on the strong model does the work of this role. False when it
   * already does, or when nobody stronger is there. Whoever calls it begins a new
   * conversation: what the service has kept belongs to the other model.
   */
  const lift = (agent: string) => {
    const strong = model.strong?.(agent);
    if (!strong || lifted.has(agent)) return false;
    lifted.set(agent, strong);
    return true;
  };
  /** Back to the usual model. Again a new conversation, for the same reason. */
  const lower = (agent: string) => lifted.delete(agent);
  /**
   * Every request word for word with its answer, for whoever wants to check a
   * build later (scripts/audit.ts). Only on request: it is the whole project of
   * a customer, many times over.
   */
  const record = (id: string, agent: string, text: string, got: Completion) => {
    if (process.env.RISEBRICK_RECORD !== "1") return;
    const to = join(o.dir, "requests");
    mkdirSync(to, { recursive: true, mode: 0o700 });
    writeFileSync(
      join(to, `${id}.json.gz`),
      gzipSync(JSON.stringify({ id, agent, at: Date.now(), text, got })),
      { mode: 0o600 },
    );
  };
  /**
   * Sends one request, as soon as the money for the most it can cost is free.
   * Several at once set aside far more than they use, so whoever does not fit
   * beside the others waits for one of them. Only when nobody is left to wait
   * for, the money is really gone. A shorter answer is asked for in that case
   * and never because of the others, a cut answer would be paid for nothing.
   */
  async function send(
    agent: string,
    text: string,
    attempt = 0,
    known?: Known,
    instead?: Model,
  ): Promise<Completion> {
    instead ??= lifted.get(agent);
    const by = instead ?? model;
    for (;;) {
      const room =
        o.budgetUsd - cost.usd - cost.unconfirmedUsd - inTheAir("usd");
      const most = by.reserve(text, known, room);
      const dear = most.usd > room;
      const long =
        worked() + inTheAir("tokens") + most.tokens - (known?.cached ?? 0) >
        o.maxTokens;
      if (
        busy &&
        (dear || long || most.output !== by.reserve(text, known).output)
      ) {
        await landing();
        continue;
      }
      if (dear) dry ??= "money";
      if (dear || long || !(most.usd >= 0) || !(most.tokens >= 0))
        throw Error("Cost or token budget exhausted");
      busy++;
      const before = landings;
      let got;
      let refused = false;
      try {
        got = await fly(agent, text, attempt, known, by, most, instead);
        refused = !got;
      } finally {
        busy--;
        // One that never left has given nothing back.
        if (!refused) landed();
      }
      if (got) return got;
      // The website had no room for it. Has anything come back since then?
      if (landings === before) {
        if (!busy) {
          dry ??= "money";
          landed();
          note({
            agent,
            model: by.routedName?.(text) ?? by.name,
            attempt,
            result: "not allowed: job_limit",
          });
          throw Error("Budget: this request was not allowed (job_limit)");
        }
        await landing();
      }
    }
  }
  /** Nothing: the website holds too much for others at the moment. known: what this conversation was billed for the last time. */
  async function fly(
    agent: string,
    text: string,
    attempt: number,
    known: Known | undefined,
    by: Model,
    most: ReturnType<Model["reserve"]>,
    /** Another model than the one this role usually has. */
    instead?: Model,
  ): Promise<Completion | undefined> {
    const id = randomUUID();
    const event = {
      agent,
      model: by.routedName?.(text) ?? by.name,
      attempt,
      id,
    };
    const landed = () => flying.delete(id);
    // Written down before it leaves. Whoever finds it after a crash knows that
    // this may have been billed.
    flying.set(id, most);
    keep();
    if (o.bank && most.usd > 0) {
      const said = await o.bank
        .open({
          call: id,
          role: agent,
          phase: phaseOf(agent),
          model: event.model,
          max: micro(most.usd),
          simulated: Boolean(by.fixture),
          escalated: Boolean(instead) && instead !== slow,
        })
        .catch(() => ({ ok: false, reason: "nobody answered" }));
      if (!said.ok) {
        landed();
        if (said.reason === "job_limit") return keep() as undefined;
        dry ??= "stopped";
        note({ ...event, result: "not allowed: " + said.reason });
        throw Error(`Budget: this request was not allowed (${said.reason})`);
      }
    }
    const then = Date.now();
    const lose = (result: string) => {
      landed();
      unsure += most.tokens;
      cost.unconfirmedUsd = money(cost.unconfirmedUsd + most.usd);
      note({ ...event, ms: Date.now() - then, result, most: most.usd });
      void tell({ call: id, status: "unresolved" });
      return Error("No confirmed model usage. Stopped to protect budget.");
    };
    let answer;
    try {
      answer = await by.complete(text, signal(), most.output);
    } catch (error) {
      if (!(error instanceof Rejected)) throw lose("usage unknown");
      landed();
      keep();
      // Busy is no news. What the service will never take is.
      if (!error.again)
        note({ ...event, ms: Date.now() - then, result: error.message });
      await tell({ call: id, status: "rejected" });
      // Ours is empty there, not what the customer allowed. They pay nothing for that.
      if (error.status === 402) {
        dry ??= "stopped";
        throw Error("Budget: the account at the service has no money left");
      }
      throw error;
    }
    record(id, agent, text, answer);
    const { input, output, usd } = answer;
    if (!(input >= 0 && output >= 0 && usd >= 0)) throw lose("bad usage");
    landed();
    const cached = answer.cacheRead ?? 0;
    const written = answer.cacheWrite ?? 0;
    const uncached = answer.uncachedUsd ?? usd;
    const prices = by.prices;
    // Only a conversation that goes on could have been read again.
    let missed: "expired" | "changed" | "lost" | undefined;
    const went = known?.text ? follow(known.text, text) : undefined;
    const again = (known?.tokens ?? 0) - cached;
    if (prices?.cache && known?.at && again > 0.1 * known.tokens) {
      const kept = prices.hour ? 3600_000 : 300_000;
      missed =
        then - known.at > kept ? "expired" : went?.same ? "lost" : "changed";
      const m = (cost.cache[missed] ??= { times: 0, usd: 0 });
      m.times++;
      m.usd = money(m.usd + (again * (prices.write - prices.read)) / 1e6);
    }
    cost.usd = money(cost.usd + usd);
    cost.input += input;
    cost.output += output;
    cost.cached += cached;
    cost.calls++;
    cost.cache.written += written;
    cost.cache.uncachedUsd = money(cost.cache.uncachedUsd + uncached);
    // Five minutes cost a quarter more than plain input, an hour costs double.
    if (prices?.cache && !prices.hour)
      cost.cache.hourUsd = money(
        cost.cache.hourUsd + (written * 0.75 * prices.input) / 1e6,
      );
    if (instead && instead !== slow) cost.escalated++;
    const mine = (cost.by[agent] ??= {
      usd: 0,
      input: 0,
      output: 0,
      cached: 0,
      calls: 0,
      ms: 0,
    });
    const hourWritten = answer.cacheWriteHour ?? 0;
    const searches = answer.searches ?? 0;
    const toolsUsd = answer.toolsUsd ?? 0;
    const pictures = picturesIn(text);
    const k = cost.kinds;
    if (k) {
      k.hourWritten += hourWritten;
      k.searches += searches;
      k.toolsUsd = money(k.toolsUsd + toolsUsd);
      k.pictures += pictures;
      if (attempt) {
        k.again.times++;
        k.again.usd = money(k.again.usd + usd);
      }
    }
    const ms = Date.now() - then;
    mine.usd = money(mine.usd + usd);
    mine.input += input;
    mine.output += output;
    mine.cached += cached;
    mine.calls++;
    mine.ms += ms;
    note({
      ...event,
      ...(answer.model ? { model: answer.model } : {}),
      ms,
      input,
      output,
      ...(cached ? { cached } : {}),
      ...(written ? { written } : {}),
      ...(hourWritten ? { hourWritten } : {}),
      ...(searches ? { searches, toolsUsd } : {}),
      ...(pictures ? { pictures } : {}),
      ...(missed ? { missed } : {}),
      // Something before the end is another one than last time: this must not be.
      ...(went && !went.same ? { broke: went.where } : {}),
      ...(most.output ? { room: most.output } : {}),
      usd,
      result: answer.stop ?? "received",
    });
    await tell({
      call: id,
      status: "settled",
      usage: {
        cost_micro: micro(usd),
        uncached_micro: micro(uncached),
        input: input - cached - written,
        cache_write: written,
        cache_read: cached,
        output,
        cache_miss: missed,
        ms,
        ...(hourWritten ? { cache_write_hour: hourWritten } : {}),
        ...(searches ? { searches, tools_micro: micro(toolsUsd) } : {}),
        ...(pictures ? { pictures } : {}),
        ...(attempt ? { tries: attempt } : {}),
        ...(answer.stop ? { result: answer.stop } : {}),
      },
    });
    if (usd > most.usd || input + output > most.tokens)
      throw Error("Usage exceeded reservation");
    return answer;
  }
  /** How the models of single roles do. Somebody who keeps failing is not cheap. */
  const tried: Record<string, { asked: number; failed: number }> = {};
  async function ask(agent: string, data: unknown): Promise<unknown> {
    o.onAsk?.(agent);
    const talk = (instead?: Model) =>
      converse(
        agent,
        data,
        instead ?? model,
        (tool, input) => execute(tool, input),
        (text, attempt, known) => send(agent, text, attempt, known, instead),
        signal,
      );
    // Most batches are done within an hour. Whoever has less time pays in full.
    if (
      o.patient?.test(agent) &&
      end - Date.now() > 3600_000 &&
      (slow ??= model.patient?.(o.dir))
    )
      return talk(slow);
    const strong = model.strong?.(agent);
    if (!strong) return talk();
    const mine = (tried[agent] ??= { asked: 0, failed: 0 });
    // Twice corrected and still refused, or it failed as often as not.
    const again = refusals.getStore() ?? 0;
    if (again === 2) mine.failed++;
    if (again >= 2 || (mine.failed >= 2 && mine.failed * 2 >= mine.asked))
      return talk(strong);
    if (!again) mine.asked++;
    try {
      return await talk();
    } catch (error) {
      const { message } = error as Error;
      // Money, time and unclear bills are no question of who is asked.
      if (/budget|exhausted|usage/i.test(message) || error instanceof Rejected)
        throw error;
      if (signal().aborted || !left()) throw error;
      mine.failed++;
      return talk(strong);
    }
  }
  /** Share of the money, the tokens or the time that is left, whichever is less. */
  const left = () =>
    Math.max(
      0,
      Math.min(
        o.budgetUsd > 0
          ? 1 - (cost.usd + cost.unconfirmedUsd) / o.budgetUsd
          : 1,
        1 - worked() / o.maxTokens,
        (end - Date.now()) / (o.minutes * 60_000),
      ),
    );
  return {
    ask,
    send,
    lift,
    lower,
    left,
    signal,
    cost,
    dry: () => dry,
    agreedUsd: o.budgetUsd,
  };
}
