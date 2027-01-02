import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import type { Direction } from "./director.ts";
import type { GateResult } from "./gates.ts";
import type { Intent } from "./intent.ts";
import type { GameSpec } from "./spec.ts";
import { rank } from "./skills.ts";

// A match is a local precedent, never a proof for a new build. Only closed
// categories reach another prompt. No diagnostic text or source is indexed.
const required = [
  "selene",
  "luau-lsp",
  "rojo",
  "place",
  "entry",
  "custom",
  "rules",
  "simulation",
  "luau-tests",
  "selene (Bibliothek)",
] as const;
const changes = {
  lowerBound:
    "A passing revision introduced math.max as a possible lower bound. Check zero, underflow and repeated drains against unchanged assertions.",
  upperBound:
    "A passing revision introduced math.min as a possible upper bound. Check capacity and overflow against unchanged assertions.",
  clamp:
    "A passing revision introduced a possible clamp. Test both endpoints and values outside the range.",
  module:
    "The failing module changed. Replay its original checks and check invalid inputs.",
  layout:
    "World data changed. Recheck collision clearance, camera paths and reachable interactions.",
  order:
    "Objective data changed. Replay prerequisites, completion and recovery in order.",
} as const;
const change = z.enum(
  Object.keys(changes) as [keyof typeof changes, ...(keyof typeof changes)[]],
);
const topics = {
  energy: /batter|charge|stamina|oxygen|ausdauer|sauerstoff|energy|energie/i,
  economy:
    /coins?|münzen|currency|income|balance|payout|shop|einkommen|währung|geld/i,
  movement:
    /velocity|flight|speed|tempo|geschwindigkeit|movement|jump|sprung|flug/i,
};
type Topic = keyof typeof topics;
function topic(text: string) {
  return (Object.keys(topics) as Topic[]).find((key) => topics[key].test(text));
}
const lesson = z
  .object({
    gate: z.enum(["custom", "world", "place", "simulation"]),
    change,
    topic: z.enum(["energy", "economy", "movement"]).optional(),
  })
  .strict();
const record = z
  .object({
    version: z.literal(1),
    status: z.literal("local-only"),
    build: z.uuid(),
    at: z.iso.datetime(),
    cadence: z.enum(["objective", "chapters", "continuous", "rounds"]),
    actions: z
      .array(z.string().regex(/^[a-z-]{1,30}$/))
      .min(1)
      .max(64),
    systems: z
      .array(z.string().regex(/^[a-z-]+\/[a-z-]+$/))
      .min(1)
      .max(64),
    passed: z
      .array(
        z.enum([
          ...required,
          "boot",
          "client",
          "start",
          "touch",
          "site",
          "extras",
          "foes",
          "hunt",
          "flight",
          "giant",
          "story",
          "mechanics",
          "scenario",
          "delivery",
        ]),
      )
      .max(30),
    repairs: z.array(lesson).max(12),
    rounds: z.int().min(0).max(5),
  })
  .strict();
type Row = z.infer<typeof record>;
type Failure = { rule: string; file: string };
const digest = (text: string) =>
  createHash("sha256").update(text).digest("hex");
const complete = (row: Row) =>
  required.every((g) => row.passed.includes(g)) &&
  (!row.systems.includes("economy/logistics") ||
    row.passed.includes("delivery"));

function repairs(
  history: Failure[][],
  drafts: Map<number, GameSpec>,
  final: GameSpec,
) {
  const found = new Map<string, z.infer<typeof lesson>>();
  for (const [index, failures] of history.entries()) {
    const before = drafts.get(index);
    if (!before) continue;
    for (const { rule, file } of failures) {
      let subject: Topic | undefined;
      let kind: keyof typeof changes | undefined;
      if (rule === "custom") {
        const mod = before.custom.find(
          (m) => file.split("/").at(-1) === m.name + ".luau",
        );
        const next = final.custom.find(
          (m) => m.name === mod?.name && m.side === mod.side,
        );
        if (
          !mod?.checks?.length ||
          !next ||
          mod.source === next.source ||
          JSON.stringify(mod.checks) !== JSON.stringify(next.checks)
        )
          continue;
        subject = topic(next.purpose);
        kind = "module";
        for (const [method, label] of [
          ["clamp", "clamp"],
          ["max", "lowerBound"],
          ["min", "upperBound"],
        ] as const) {
          const pattern = new RegExp("\\bmath\\." + method + "\\s*\\(");
          if (pattern.test(next.source) && !pattern.test(mod.source)) {
            kind = label;
            break;
          }
        }
      }
      if (
        (rule === "world" || rule === "place") &&
        JSON.stringify(before.world) !== JSON.stringify(final.world)
      )
        kind = "layout";
      if (
        rule === "simulation" &&
        JSON.stringify(before.story) !== JSON.stringify(final.story)
      )
        kind = "order";
      if (kind)
        found.set(
          rule + kind + (subject ?? ""),
          lesson.parse({ gate: rule, change: kind, topic: subject }),
        );
    }
  }
  return [...found.values()];
}

export function learn(
  dir: string,
  build: string,
  plan: Intent,
  d: Direction,
  spec: GameSpec,
  gates: GateResult[],
  history: Failure[][],
  drafts: Map<number, GameSpec>,
) {
  if (gates.some((g) => !g.ok) || plan.conflicts.length) return;
  const systems = spec.systems.map((s) => s.id);
  const actions = plan.mechanics
    .filter((m) => m.systems.some((id) => systems.includes(id)))
    .map((m) => m.id);
  if (!actions.length) return;
  const parsed = record.safeParse({
    version: 1,
    status: "local-only",
    build: build.slice(-36),
    at: new Date().toISOString(),
    cadence: d.cadence,
    actions,
    systems,
    passed: gates.map((g) => g.gate),
    repairs: repairs(history, drafts, spec),
    rounds: history.length,
  });
  if (!parsed.success || !complete(parsed.data)) return;
  const row = parsed.data;
  const data = JSON.stringify(row);
  const id = digest(data);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, id + ".json"), data, { flag: "wx" });
  return id;
}

export function recall(
  dir: string,
  plan: Intent,
  d: Direction,
  query = d.anchor,
) {
  const rows: Row[] = [];
  let ignored = 0;
  const allowed = plan.mechanics.filter((m) => m.id !== "team");
  if (allowed.length && !plan.conflicts.length && existsSync(dir)) {
    for (const item of readdirSync(dir, { withFileTypes: true })) {
      if (!item.isFile() || !/^([a-f0-9]{64})\.json$/.test(item.name)) continue;
      try {
        const raw = readFileSync(join(dir, item.name), "utf8");
        const row = record.parse(JSON.parse(raw));
        if (digest(raw) + ".json" !== item.name || !complete(row)) {
          ignored++;
          continue;
        }
        if (row.actions.some((a) => d.excluded.includes(a))) continue;
        if (
          allowed.some(
            (m) =>
              row.actions.includes(m.id) &&
              m.systems.some((s) => row.systems.includes(s)),
          )
        )
          rows.push(row);
      } catch {
        ignored++;
      }
    }
  }
  const docs = rows.map((r) =>
    [...r.actions, r.cadence, ...r.systems].join(" "),
  );
  const order = rank(
    [...allowed.map((m) => m.id), d.cadence, ...plan.dependencies].join(" "),
    docs,
  );
  order.sort(
    (a, b) =>
      b.score - a.score ||
      rows[b.index].repairs.length - rows[a.index].repairs.length ||
      rows[b.index].at.localeCompare(rows[a.index].at),
  );
  const seen = new Set<string>();
  const hits = [];
  for (const { index } of order) {
    const r = rows[index];
    const shared = allowed.filter((m) => r.actions.includes(m.id));
    const systems = [
      ...new Set(
        shared.flatMap((m) => m.systems).filter((s) => r.systems.includes(s)),
      ),
    ];
    const repairs = r.repairs
      .filter((l) => !l.topic || topics[l.topic].test(query))
      .map((l) => ({ ...l, check: changes[l.change] }));
    const hint = { actions: shared.map((m) => m.id), systems, repairs };
    const key = JSON.stringify(hint);
    if (seen.has(key)) continue;
    seen.add(key);
    hits.push({
      build: r.build,
      status: r.status,
      at: r.at,
      rounds: r.rounds,
      cadence: r.cadence,
      ...hint,
    });
    if (hits.length === 3) break;
  }
  return { ignored, hits };
}

export function guidance(memory: ReturnType<typeof recall>, agent: string) {
  if (agent === "architect")
    return memory.hits.slice(0, 2).map(({ actions, systems, repairs }) => {
      const checks = repairs
        .filter((r) => r.gate === "simulation")
        .map((r) => r.check);
      return { actions, systems, ...(checks.length ? { checks } : {}) };
    });
  const gates =
    agent === "programmer"
      ? ["custom"]
      : agent === "level-builder"
        ? ["place", "world"]
        : agent === "repair"
          ? ["place", "world", "simulation", "custom"]
          : [];
  return [
    ...new Set(
      memory.hits.flatMap((h) =>
        h.repairs.filter((r) => gates.includes(r.gate)).map((r) => r.check),
      ),
    ),
  ].slice(0, 2);
}
