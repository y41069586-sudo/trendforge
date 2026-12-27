import { fork } from "node:child_process";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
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
  /** Spending ceiling per build in USD. Zero never calls a model. */
  usd?: number;
  tokens?: number;
  hours?: number;
  heartbeat?: number;
  /** How often it looks for an answer while a customer is asked, in ms. */
  listen?: number;
  job?: string;
};
type Cost = {
  usd?: number;
  unconfirmedUsd?: number;
  inputTokens?: number;
  outputTokens?: number;
};
type Message = {
  /** One round of questions for the customer. */
  talk?: { round: number };
  stage?: string;
  status?: string;
  build?: string;
  file?: string;
  checks?: unknown;
  notes?: string[];
  reason?: string;
  cost?: Cost;
};

export function remote(options: RemoteOptions) {
  const { site, token, name, directory } = options;
  if (token.length < 32) throw Error("RISEBRICK_WORKER_TOKEN is too short");
  if (!/^https:\/\/|^http:\/\/(?:127\.0\.0\.1|localhost)[:/]/.test(site))
    throw Error("RISEBRICK_SITE must use https");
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
      job: { id: string; prompt: string } | null;
    }>("claim", {});
    if (!job) return false;
    const base = join(directory, job.id);
    mkdirSync(base, { recursive: true, mode: 0o700 });
    let last: Message = {},
      cost: Cost = {},
      gone = false,
      late = false,
      stage = "starting",
      asked: number | undefined;
    try {
      const env = { ...process.env };
      delete env.RISEBRICK_WORKER_TOKEN;
      if (!options.usd) delete env.ANTHROPIC_API_KEY;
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
              progress: milestones[stage] ?? 0,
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
        (options.hours ?? 4) * 3600000,
      );
      running.on("message", (m: Message) => {
        if (m.cost) cost = m.cost;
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
          void beat();
        }
        if (m.status) last = m;
      });
      running.on("error", () => {});
      const closed = new Promise((done) => running.once("close", done));
      running.send({
        request: {
          prompt: job.prompt,
          budgetUsd: options.usd ?? 0,
          maxTokens: options.tokens ?? 200000,
          maxHours: options.hours ?? 4,
        },
        base,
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
      if (ok) {
        const { url } = await retry(() =>
          call<{ url: string }>("upload", { id: job.id }),
        );
        await retry(async () => {
          const res = await fetch(url, {
            method: "PUT",
            headers: { "Content-Type": "application/xml" },
            body: readFileSync(last.file!),
          });
          if (!res.ok) throw Error("Upload answered " + res.status);
        });
      }
      await retry(() =>
        call("finish", {
          id: job.id,
          ok,
          report: { checks: last.checks, notes: last.notes },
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
  const w = remote({
    site: (env.RISEBRICK_SITE ?? "").replace(/\/$/, ""),
    token: env.RISEBRICK_WORKER_TOKEN ?? "",
    name: `${hostname()
      .replace(/[^\w-]/g, "")
      .slice(0, 30)}-${process.pid}-${Date.now().toString(36)}`,
    directory: "out/remote",
    usd: Number(env.RISEBRICK_JOB_USD || 0),
  });
  process.once("SIGTERM", w.stop);
  process.once("SIGINT", w.stop);
  await w.run();
}
