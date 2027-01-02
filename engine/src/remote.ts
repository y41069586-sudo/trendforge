import { keyNames } from "./llm.ts";
import { fork } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { languageOf } from "./interview.ts";
import { hostname } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { milestones } from "./worker.ts";

/**
 * Fetches builds from the website, one at a time. The machine opens no port and
 * knows no database key. Every build gets an empty folder of its own, so
 * nothing a customer made can reach another one.
 */
export type RemoteOptions = {
  site: string;
  token: string;
  /** Unique per process. The website ties a claimed build to it. */
  name: string;
  directory: string;
  /**
   * The most this machine lets one build cost, in USD. Zero never calls a model.
   * The website says for every build what its customer has agreed to, and the
   * lower of the two counts.
   */
  usd?: number;
  tokens?: number;
  hours?: number;
  heartbeat?: number;
  /** How often it looks for an answer while a customer is asked, in ms. */
  listen?: number;
  job?: string;
  /** Leaves the folder of a build there for whoever wants to look into it. */
  keep?: boolean;
};
type Cost = {
  usd?: number;
  unconfirmedUsd?: number;
  inputTokens?: number;
  outputTokens?: number;
};
type Message = {
  /** One request to a model, before it leaves or after its bill is known. */
  bank?: { n: number; what: "open" | "close" };
  /** One round of questions for the customer. */
  talk?: { round: number };
  stage?: string;
  /** Percent, when the build knows better than its stage says. */
  progress?: number;
  /** The project behind the game, for a later order. */
  pack?: string;
  status?: string;
  build?: string;
  file?: string;
  checks?: unknown;
  notes?: string[];
  ended?: { state: string; why?: string; turns: number };
  /** It runs, but it is not what was ordered yet. */
  draft?: boolean;
  /** Whether it is theirs, good and working, and what kind of proof there is. */
  acceptance?: unknown;
  evidence?: unknown;
  /** Wishes that are not in the game yet. */
  open?: string[];
  reason?: string;
  cost?: Cost;
};

const fresh = (language: "de" | "en") =>
  language === "de"
    ? "Das alte Projekt war nicht mehr da. Dieses Spiel wurde neu gebaut, nicht geändert."
    : "The old project was no longer there. This game was built anew, not changed.";
/** Nothing of a build that never came back stays longer than this. */
const forgotten = 3 * 24 * 3600_000;

export function remote(options: RemoteOptions) {
  const { site, token, name, directory } = options;
  if (token.length < 32) throw Error("RISEBRICK_WORKER_TOKEN is too short");
  if (!/^https:\/\/|^http:\/\/(?:127\.0\.0\.1|localhost)[:/]/.test(site))
    throw Error("RISEBRICK_SITE must use https");
  if (existsSync(directory))
    for (const name of readdirSync(directory)) {
      const old = join(directory, name);
      if (Date.now() - statSync(old).mtimeMs > forgotten)
        rmSync(old, { recursive: true, force: true });
    }
  let child: ReturnType<typeof fork> | undefined;
  let stopping = false;

  async function call<T>(action: string, body: object): Promise<T> {
    const res = await fetch(`${site}/api/worker/${action}`, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ worker: name, ...body }),
      signal: AbortSignal.timeout(30000),
      redirect: "error",
    });
    if (!res.ok)
      throw Error(`${action} answered ${res.status}`, {
        cause: res.status < 500 && "final",
      });
    return (await res.json()) as T;
  }
  /** A finished build must not get lost because the network blinked. */
  async function retry<T>(run: () => Promise<T>, times = 5): Promise<T> {
    for (let i = 1; ; i++)
      try {
        return await run();
      } catch (error) {
        if (i >= times || (error as Error).cause === "final") throw error;
        await new Promise((r) => setTimeout(r, 500 * 2 ** i));
      }
  }

  /** Builds one waiting game. False when there is none. */
  async function step(): Promise<boolean> {
    const { job } = await call<{
      job: {
        id: string;
        prompt: string;
        /** What it may cost, in millionths of a dollar. Missing: nothing. */
        budget?: number;
        /** A wish for an earlier game, whose project lies behind this link. */
        change?: boolean;
        project?: string;
      } | null;
    }>("claim", {});
    if (!job) return false;
    // The way with a blueprint does not ask before every request, so it may
    // spend nothing on an order that somebody pays for.
    const usd =
      process.env.RISEBRICK_BUILDER === "blueprint"
        ? 0
        : Math.min(options.usd ?? 0, (job.budget ?? 0) / 1e6);
    const base = join(directory, job.id);
    mkdirSync(base, { recursive: true, mode: 0o700 });
    const packed = join(base, "packed.json");
    if (job.project && !existsSync(packed)) {
      const res = await retry(() =>
        fetch(job.project!, { signal: AbortSignal.timeout(60_000) }),
      ).catch(() => undefined);
      if (res?.ok) writeFileSync(packed, await res.text(), { mode: 0o600 });
    }
    let last: Message = {},
      cost: Cost = {},
      gone = false,
      late = false,
      stage = "starting",
      progress = 0,
      asked: number | undefined;
    try {
      const env = { ...process.env };
      delete env.RISEBRICK_WORKER_TOKEN;
      if (!usd) for (const n of keyNames) delete env[n];
      const running = fork(
        options.job ?? fileURLToPath(new URL("./job.ts", import.meta.url)),
        [],
        { env, stdio: ["ignore", "ignore", "ignore", "ipc"] },
      );
      child = running;
      const beat = async () => {
        try {
          const to = asked;
          const { go, answer } = await call<{ go: boolean; answer?: unknown }>(
            "report",
            {
              id: job.id,
              stage,
              progress,
              ...(to ? { waiting: true } : {}),
            },
          );
          if (to && to === asked && answer) {
            asked = undefined;
            running.send({ answer, to });
          }
          if (!go) {
            gone = true;
            running.kill();
          }
        } catch {
          // The lease lasts longer than several missed reports.
        }
      };
      const pulse = setInterval(beat, options.heartbeat ?? 20000);
      // Somebody sits in front of the page and has just answered.
      const ear = setInterval(
        () => void (asked && beat()),
        options.listen ?? 3000,
      );
      const limit = setTimeout(
        () => {
          late = true;
          running.kill();
        },
        // The build ends itself in time and then still has to hand over.
        (options.hours ?? 4) * 3600000 + 20 * 60000,
      );
      running.on("message", (m: Message) => {
        if (m.cost) cost = m.cost;
        if (m.bank) {
          const { n, what, ...book } = m.bank;
          // The same question twice is one permission, so asking again is safe.
          retry(() =>
            call<{ ok: boolean; reason?: string }>(what, {
              id: job.id,
              ...book,
            }),
          )
            .catch(() => ({ ok: false, reason: "unreachable" }))
            .then(
              (said) => running.connected && running.send({ bank: n, ...said }),
            );
          return;
        }
        if (m.talk) {
          const { talk } = m;
          retry(() => call("ask", { id: job.id, talk })).then(
            () => (asked = talk.round),
            // Without the page nobody can answer, so the engine decides now.
            () => running.connected && running.send({ to: talk.round }),
          );
        }
        if (m.stage) {
          asked = undefined;
          stage = m.stage;
          progress = m.progress ?? milestones[stage] ?? 0;
          void beat();
        }
        if (m.status) last = m;
      });
      running.on("error", () => {});
      const closed = new Promise((done) => running.once("close", done));
      running.send({
        request: {
          prompt: job.prompt,
          budgetUsd: usd,
          maxTokens: options.tokens ?? 5_000_000,
          maxHours: options.hours ?? 4,
        },
        base,
        ...(existsSync(packed) ? { packed } : {}),
      });
      await closed;
      clearInterval(pulse);
      clearInterval(ear);
      clearTimeout(limit);
      child = undefined;
      // Cancelled by the customer, or this machine is going down. In the second
      // case the lease runs out and the build starts again elsewhere.
      if (stopping) return true;
      const ok = !gone && last.status === "local-pass" && Boolean(last.file);
      // The log of the machine is public: how it ended and what it cost, nothing
      // of the idea or of the game.
      console.log(
        "[remote] ended",
        JSON.stringify({
          status: last.status ?? "failed",
          ...last.ended,
          why: last.ended?.why?.slice(0, 120),
          usd: Number((cost.usd ?? 0).toFixed(2)),
          byStrong: (cost as { escalated?: number }).escalated,
        }),
      );
      const put = (to: string, file: string, type: string) =>
        retry(async () => {
          const res = await fetch(to, {
            method: "PUT",
            headers: { "Content-Type": type },
            body: readFileSync(file),
          });
          if (!res.ok) throw Error("Upload answered " + res.status);
        });
      // Nothing to play yet, but work somebody can go on with.
      let kept = false;
      if (!ok && !gone && last.pack)
        kept = await retry(() =>
          call<{ project?: string }>("upload", { id: job.id, project: true }),
        )
          .then(({ project }) =>
            project
              ? put(project, last.pack!, "application/json").then(() => true)
              : false,
          )
          .catch(() => false);
      if (ok) {
        const { url, project } = await retry(() =>
          call<{ url: string; project?: string }>("upload", {
            id: job.id,
            ...(last.pack ? { project: true } : {}),
          }),
        );
        await put(url, last.file!, "application/xml");
        // The game counts. Without its project a later wish starts anew.
        if (project && last.pack)
          await put(project, last.pack, "application/json").catch((error) =>
            console.error("[remote] project", (error as Error).message),
          );
      }
      await retry(() =>
        call("finish", {
          id: job.id,
          ok,
          ...(kept ? { resumable: true } : {}),
          report: {
            checks: last.checks,
            ...(last.draft ? { draft: true } : {}),
            ...(last.acceptance
              ? { acceptance: last.acceptance, evidence: last.evidence }
              : {}),
            ...(last.open?.length ? { open: last.open } : {}),
            notes: [
              ...(last.notes ?? []),
              ...(job.change && !existsSync(packed)
                ? [fresh(languageOf(job.prompt))]
                : []),
            ],
          },
          error: ok
            ? undefined
            : late
              ? "timeout"
              : (last.reason ?? "not_passed"),
          usd: cost.usd,
          unconfirmed: cost.unconfirmedUsd,
          tokens: (cost.inputTokens ?? 0) + (cost.outputTokens ?? 0),
        }),
      );
    } finally {
      // Whoever goes down in the middle goes on from here after the restart.
      if (!stopping && !options.keep)
        rmSync(base, { recursive: true, force: true });
    }
    return true;
  }
  return {
    step,
    async run(idle = 10000) {
      while (!stopping) {
        let worked = false;
        try {
          worked = await step();
        } catch (error) {
          console.error("[remote]", (error as Error).message);
        }
        if (!worked && !stopping) await new Promise((r) => setTimeout(r, idle));
      }
    },
    stop() {
      stopping = true;
      child?.kill();
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const env = process.env;
  // A long conversation without the cache costs about eight times as much.
  if (
    Number(env.RISEBRICK_JOB_USD || 0) > 0 &&
    env.RISEBRICK_BUILDER !== "blueprint" &&
    env.RISEBRICK_CACHE !== "1"
  )
    throw Error("The developer needs RISEBRICK_CACHE=1, see engine/README.md");
  const w = remote({
    site: (env.RISEBRICK_SITE ?? "").replace(/\/$/, ""),
    token: env.RISEBRICK_WORKER_TOKEN ?? "",
    name: `${hostname()
      .replace(/[^\w-]/g, "")
      .slice(0, 30)}-${process.pid}-${Date.now().toString(36)}`,
    directory: "out/remote",
    // Zero unless the owner sets it. The other two only end what money allows.
    usd: Number(env.RISEBRICK_JOB_USD || 0),
    tokens: Number(env.RISEBRICK_JOB_TOKENS) || undefined,
    hours: Number(env.RISEBRICK_JOB_HOURS) || undefined,
  });
  process.once("SIGTERM", w.stop);
  process.once("SIGINT", w.stop);
  await w.run();
}
