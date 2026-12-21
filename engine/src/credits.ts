import { DatabaseSync } from "node:sqlite";
import { z } from "zod";
import type { Job } from "./worker.ts";

const units = z.int().positive().max(1_000_000_000);
const account = z
  .object({
    id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,62}$/),
    token: z.string().regex(/^[A-Za-z0-9._~-]{24,256}$/),
    monthly: units,
  })
  .strict();
const config = z
  .object({
    accounts: z.array(account).min(1),
    baseCredits: units,
    creditsPerUsd: units.max(1_000_000),
  })
  .strict();
export type CreditPolicy = z.infer<typeof config>;
export type Receipt = {
  period: string;
  maximum: number;
  held: number;
  charged: number;
  released: number;
  status: "reserved" | "settled" | "refunded";
};
type Row = {
  payload: string;
  rate: number;
  base: number;
  period: string;
  maximum: number;
  charged: number | null;
  account: string;
};
export class CreditError extends Error {
  code: number;
  constructor(code: number, message: string) {
    super(message);
    this.code = code;
  }
}

// Suppress floating point noise at integral boundaries such as 0.07 * 100.
function charge(usd: number, rate: number) {
  const value = usd * rate;
  return Math.ceil(value - Number.EPSILON * value * 4);
}
// The SQLite row is both the persistent queue entry and its credit hold.
// One worker owns a queue. BEGIN IMMEDIATE serializes balance checks and holds.
export class Credits {
  private db: DatabaseSync;
  private policy: CreditPolicy;
  private clock: () => Date;
  constructor(file: string, options: CreditPolicy, clock = () => new Date()) {
    const parsed = config.safeParse(options);
    if (!parsed.success) throw Error("Invalid credit configuration");
    this.policy = parsed.data;
    const accounts = this.policy.accounts;
    if (
      new Set(accounts.map((a) => a.id)).size !== accounts.length ||
      new Set(accounts.map((a) => a.token)).size !== accounts.length
    )
      throw Error("Duplicate credit account or credential");
    this.clock = clock;
    this.db = new DatabaseSync(file);
    this.db.exec(`PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS periods(
        account TEXT NOT NULL, period TEXT NOT NULL, allowance INTEGER NOT NULL,
        PRIMARY KEY(account,period)
      ) STRICT;
      CREATE TABLE IF NOT EXISTS jobs(
        id TEXT PRIMARY KEY,account TEXT NOT NULL,period TEXT NOT NULL,
        nonce TEXT NOT NULL, payload TEXT NOT NULL,
        base INTEGER NOT NULL,rate INTEGER NOT NULL,
        maximum INTEGER NOT NULL CHECK(maximum>0),
        charged INTEGER CHECK(charged BETWEEN 0 AND maximum),
        UNIQUE(account,nonce),
        FOREIGN KEY(account,period) REFERENCES periods(account,period)
      ) STRICT;
      CREATE INDEX IF NOT EXISTS balances ON jobs(account,period);`);
  }
  close() {
    this.db.close();
  }
  authorize(header: string | undefined) {
    return this.policy.accounts.find((a) => header === "Bearer " + a.token)?.id;
  }
  enabled(id: string) {
    return this.policy.accounts.some((a) => a.id === id);
  }
  private transaction<T>(fn: () => T) {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const value = fn();
      this.db.exec("COMMIT");
      return value;
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }
  private period() {
    return this.clock().toISOString().slice(0, 7);
  }
  balance(id: string, period = this.period()) {
    const a = this.policy.accounts.find((a) => a.id === id);
    if (!a) throw new CreditError(403, "Unknown account");
    const result = this.db
      .prepare(
        `SELECT p.allowance,
      COALESCE(SUM(CASE WHEN j.charged IS NULL THEN j.maximum ELSE 0 END),0) held,
      COALESCE(SUM(j.charged),0) charged
      FROM periods p LEFT JOIN jobs j ON p.account=j.account AND p.period=j.period
      WHERE p.account=? AND p.period=? GROUP BY p.account,p.period`,
      )
      .get(id, period) as
      | { allowance: number; held: number; charged: number }
      | undefined;
    const { allowance, held, charged } = result ?? {
      allowance: a.monthly,
      held: 0,
      charged: 0,
    };
    return {
      period,
      allowance,
      held,
      charged,
      available: allowance - held - charged,
    };
  }
  quote(id: string, budgetUsd: number) {
    if (!Number.isFinite(budgetUsd) || budgetUsd < 0)
      throw new CreditError(400, "Invalid USD limit");
    const balance = this.balance(id);
    const maximum =
      this.policy.baseCredits + charge(budgetUsd, this.policy.creditsPerUsd);
    return { balance, maximum, affordable: maximum <= balance.available };
  }
  private decode(row: Row): Job {
    const j = JSON.parse(row.payload) as Job;
    const { period, maximum, charged } = row;
    const held = charged === null ? maximum : 0;
    j.account = row.account;
    j.credits = {
      period,
      maximum,
      held,
      charged: charged ?? 0,
      released: maximum - held - (charged ?? 0),
      status:
        charged === null ? "reserved" : charged === 0 ? "refunded" : "settled",
    };
    return j;
  }
  jobs() {
    return this.db
      .prepare("SELECT * FROM jobs")
      .all()
      .map((row) => this.decode(row as Row));
  }
  reserve(id: string, key: string, limit: number, job: Job) {
    if (
      !/^[A-Za-z0-9_-]{1,128}$/.test(key) ||
      !Number.isSafeInteger(limit) ||
      limit < 0 ||
      job.status !== "queued"
    )
      throw new CreditError(400, "Invalid idempotency key or credit limit");
    return this.transaction(() => {
      const previous = this.db
        .prepare("SELECT * FROM jobs WHERE account=? AND nonce=?")
        .get(id, key) as Row | undefined;
      if (previous) {
        const original = this.decode(previous);
        if (JSON.stringify(original.request) !== JSON.stringify(job.request))
          throw new CreditError(
            409,
            "Key already used for a different request",
          );
        return { job: original, repeated: true };
      }
      const { balance, maximum, affordable } = this.quote(
        id,
        job.request.budgetUsd,
      );
      if (maximum > limit)
        throw new CreditError(409, "Credit limit below quote");
      if (!affordable) throw new CreditError(402, "Insufficient credits");
      this.db
        .prepare("INSERT OR IGNORE INTO periods VALUES(?,?,?)")
        .run(id, balance.period, balance.allowance);
      this.db
        .prepare("INSERT INTO jobs VALUES(?,?,?,?,?,?,?,?,NULL)")
        .run(
          job.id,
          id,
          balance.period,
          key,
          JSON.stringify(job),
          this.policy.baseCredits,
          this.policy.creditsPerUsd,
          maximum,
        );
      return {
        job: this.decode(
          this.db.prepare("SELECT * FROM jobs WHERE id=?").get(job.id) as Row,
        ),
        repeated: false,
      };
    });
  }
  persist(job: Job) {
    return this.transaction(() => {
      const row = this.db
        .prepare("SELECT * FROM jobs WHERE id=? AND account=?")
        .get(job.id, job.account!) as Row | undefined;
      if (!row) throw Error("Missing credit reservation");
      if (row.charged !== null) return this.decode(row);
      const cost = job.cost as { usd?: number; unconfirmedUsd?: number };
      let charged: number | null = null;
      if (job.status === "local-pass") {
        const usd = cost?.usd;
        if (
          typeof usd !== "number" ||
          !Number.isFinite(usd) ||
          usd < 0 ||
          cost.unconfirmedUsd !== 0
        ) {
          job.status = "failed";
          charged = 0;
        } else
          charged = Math.min(row.maximum, row.base + charge(usd, row.rate));
      } else if (!["queued", "running"].includes(job.status)) charged = 0;
      const { credits: _, account: __, ...payload } = job;
      const data = JSON.stringify(payload);
      this.db
        .prepare("UPDATE jobs SET payload=?,charged=? WHERE id=?")
        .run(data, charged, job.id);
      return this.decode({ ...row, payload: data, charged });
    });
  }
}
