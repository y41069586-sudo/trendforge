import { keyNames } from "./llm.ts";
import {
  Credits,
  CreditError,
  type CreditPolicy,
  type Receipt,
} from "./credits.ts";
import { createServer } from "node:http";
import { fork } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  mkdirSync,
  writeFileSync,
  readFileSync,
  readdirSync,
  renameSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { Request, estimate } from "./pipeline.ts";

type Payload = z.output<typeof Request>;
export type Job = {
  account?: string;
  credits?: Receipt;
  id: string;
  status: string;
  stage: string;
  created: string;
  progress: number;
  logs: string[];
  screenshots: string[];
  cost: unknown;
  request: Payload;
  build?: string;
  studio: string;
  checks?: unknown;
};
export const milestones: Record<string, number> = {
  reference: 2,
  "concept-designer": 3,
  designer: 5,
  architect: 12,
  "level-builder": 25,
  programmer: 38,
  validation: 52,
  build: 61,
  "place-gates": 70,
  "library-gates": 85,
  simulation: 96,
  repair: 45,
};
export function worker(
  directory: string,
  token: string,
  ceiling = 0,
  policy?: CreditPolicy,
) {
  if (
    (!policy && token.length < 24) ||
    !Number.isFinite(ceiling) ||
    ceiling < 0
  )
    throw Error("Invalid worker configuration");
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const credits = policy
    ? new Credits(join(directory, "credits.sqlite"), policy)
    : undefined;
  const accountBase = (id: string) => join(directory, "accounts", id);
  const jobs = new Map<string, Job>();
  const queue: Job[] = [];
  let active: ReturnType<typeof fork> | undefined;
  let stopping = false;
  function persist(job: Job) {
    if (credits) {
      Object.assign(job, credits.persist(job));
      return;
    }
    const path = join(directory, job.id + ".json");
    writeFileSync(path + ".tmp", JSON.stringify(job), { mode: 0o600 });
    renameSync(path + ".tmp", path);
  }
  const restored = credits
    ? credits.jobs()
    : readdirSync(directory)
        .filter((f) => /^[\da-f-]{36}\.json$/.test(f))
        .map((file) => {
          const job = JSON.parse(
            readFileSync(join(directory, file), "utf8"),
          ) as Job;
          if (job.id + ".json" !== file) throw Error("Invalid queue state");
          return job;
        });
  for (const job of restored) {
    jobs.set(job.id, job);
    if (
      job.status === "queued" &&
      job.request.budgetUsd <= ceiling &&
      (!credits || credits.enabled(job.account!))
    )
      queue.push(job);
    else if (["running", "queued"].includes(job.status)) {
      job.status = "interrupted";
      persist(job);
    }
  }
  queue.sort((a, b) => a.created.localeCompare(b.created));
  function next() {
    if (active || stopping) return;
    const job = queue.shift();
    if (!job) return;
    if (job.status !== "queued") {
      queueMicrotask(next);
      return;
    }
    job.status = "running";
    job.stage = "starting";
    persist(job);
    const env = { ...process.env };
    delete env.RISEBRICK_JOB_TOKEN;
    delete env.RISEBRICK_CREDIT_POLICY;
    if (!job.request.budgetUsd) for (const n of keyNames) delete env[n];
    const child = fork(
      fileURLToPath(new URL("./job.ts", import.meta.url)),
      [],
      { env, stdio: ["ignore", "ignore", "ignore", "ipc"] },
    );
    active = child;
    const timer = setTimeout(
      () => {
        if (job.status === "running") {
          job.status = "timeout";
          persist(job);
          child.kill();
        }
      },
      Math.ceil(job.request.maxHours * 3600000),
    );
    child.on("message", (m: Partial<Job> & { bank?: { n: number } }) => {
      if (job.status !== "running") return;
      // All an order may cost is reserved here before it starts, and the build
      // counts against it itself.
      if (m.bank) return void child.send({ bank: m.bank.n, ok: true });
      if (m.stage) {
        job.stage = m.stage;
        job.logs.push(m.stage);
        job.progress = milestones[m.stage] ?? 0;
      }
      if (m.cost) job.cost = m.cost;
      if (m.status) {
        job.status = m.status;
        job.build = m.build;
        job.checks = m.checks;
        job.stage = m.status;
        if (m.status === "local-pass") job.progress = 100;
      }
      persist(job);
    });
    child.on("error", () => {
      if (job.status !== "running") return;
      job.status = "failed";
      persist(job);
    });
    child.once("close", () => {
      clearTimeout(timer);
      if (job.status === "running") {
        job.status = "interrupted";
        persist(job);
      }
      active = undefined;
      next();
    });
    child.send({
      request: job.request,
      base: credits ? accountBase(job.account!) : undefined,
    });
  }
  const server = createServer(async (req, res) => {
    function respond(code: number, value: unknown) {
      res.writeHead(code, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(value));
    }
    const account = credits?.authorize(req.headers.authorization);
    if (credits ? !account : req.headers.authorization !== "Bearer " + token)
      return respond(401, { error: "Unauthorized" });
    try {
      if (credits && req.method === "GET" && req.url === "/credits")
        return respond(200, credits.balance(account!));
      const quote = credits && req.url === "/jobs/quote";
      if (req.method === "POST" && (req.url === "/jobs" || quote)) {
        if (stopping || queue.length >= 100)
          return respond(503, { error: "Queue full" });
        let input = "";
        for await (const chunk of req.setEncoding("utf8")) {
          input += chunk;
          if (input.length > 16000)
            return respond(413, { error: "Request too large" });
        }
        const request = Request.parse(JSON.parse(input));
        if (request.budgetUsd > ceiling)
          return respond(400, { error: "Budget exceeds operator limit" });
        if (credits && quote) {
          const preview = estimate(request, {
            base: accountBase(account!),
            paid: request.budgetUsd > 0,
          });
          const scenario = (s: typeof preview.first) => ({
            credits:
              s.usd === null ? null : credits.quote(account!, s.usd).maximum,
            estimatedSpendFits: s.estimatedSpendFits,
          });
          return respond(200, {
            ...credits.quote(account!, request.budgetUsd),
            route: preview.route,
            basis: preview.basis,
            first: scenario(preview.first),
            expanded: scenario(preview.expanded),
          });
        }
        let job: Job = {
          request,
          id: randomUUID(),
          status: "queued",
          stage: "queued",
          progress: 0,
          cost: { usd: 0 },
          logs: [],
          screenshots: [],
          created: new Date().toISOString(),
          studio: "ungesehen",
        };
        if (stopping || queue.length >= 100)
          return respond(503, { error: "Queue full" });
        if (credits) {
          const key = req.headers["idempotency-key"];
          const limit = req.headers["x-max-credits"];
          if (
            typeof key !== "string" ||
            typeof limit !== "string" ||
            !/^\d+$/.test(limit)
          )
            throw new CreditError(
              400,
              "Idempotency-Key and X-Max-Credits required",
            );
          const result = credits.reserve(account!, key, Number(limit), job);
          job = result.job;
          if (result.repeated)
            return respond(200, { id: job.id, credits: job.credits });
        } else persist(job);
        jobs.set(job.id, job);
        queue.push(job);
        respond(202, { id: job.id, credits: job.credits });
        next();
        return;
      }
      const id = req.url?.match(/^\/jobs\/([a-f0-9-]{36})$/)?.[1];
      const job = id && jobs.get(id);
      if (!job || job.account !== account)
        return respond(404, { error: "Unknown job" });
      if (
        req.method === "DELETE" &&
        ["queued", "running"].includes(job.status)
      ) {
        const running = job.status === "running";
        job.status = "cancelled";
        persist(job);
        if (running) active?.kill();
      } else if (req.method !== "GET")
        return respond(409, { error: "Not cancellable" });
      const { request: _, account: __, ...visible } = job;
      respond(200, visible);
    } catch (error) {
      if (error instanceof CreditError)
        return respond(error.code, { error: error.message });
      respond(400, { error: "Invalid job" });
    }
  });
  server.once("listening", next);
  server.once("close", () => {
    if (active) active.once("close", () => credits?.close());
    else credits?.close();
  });
  return {
    server,
    close() {
      stopping = true;
      active?.kill();
      server.close();
    },
  };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let policy: CreditPolicy | undefined;
  if (process.env.RISEBRICK_CREDIT_POLICY) {
    try {
      policy = JSON.parse(process.env.RISEBRICK_CREDIT_POLICY);
      if (!policy) throw Error();
    } catch {
      throw Error("Invalid credit configuration");
    }
  }
  const w = worker(
    "out/jobs",
    process.env.RISEBRICK_JOB_TOKEN ?? "",
    Number(process.env.RISEBRICK_JOB_USD || 0),
    policy,
  );
  w.server.listen(8787, "127.0.0.1");
  process.once("SIGTERM", w.close);
  process.once("SIGINT", w.close);
}
