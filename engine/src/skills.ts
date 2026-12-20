import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { parseSpec, type GameSpec } from "./spec.ts";
const words = (s: string): string[] =>
  s.toLowerCase().match(/[\p{L}\d]+/gu) ?? [];
const hash = (text: string) => createHash("sha256").update(text).digest("hex");
export function rank(query: string, documents: string[]) {
  const rows = documents.map(words),
    terms = [...new Set(words(query))];
  const n = rows.length,
    avg = rows.reduce((s, t) => s + t.length, 0) / n || 1;
  const idf = terms.map((t) => {
    const hits = rows.filter((row) => row.includes(t)).length;
    return Math.log(1 + (n - hits + 0.5) / (hits + 0.5));
  });
  return rows
    .map((row, index) => ({
      index,
      score: terms.reduce((score, t, i) => {
        const f = row.filter((v) => v === t).length;
        return (
          score +
          (idf[i] * f * 2.2) / (f + 1.2 * (0.25 + (0.75 * row.length) / avg))
        );
      }, 0),
    }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);
}
type Evidence = {
  systems: string[];
  models: string[];
  passed: string[];
  pending: string[];
  repaired: string[];
};
type RecordRow = {
  evidence?: Evidence;
  id: string;
  prompt: string;
  description: string;
  digest: string;
  build: string;
  date: string;
  limits: string;
  status: string;
};
export function remember(
  dir: string,
  build: string,
  prompt: string,
  spec: GameSpec,
  repairs: unknown[],
  evidence?: Evidence,
) {
  if (!spec.custom.length || !spec.tests.length) return;
  const data = JSON.stringify(spec, null, 2),
    digest = hash(data);
  const id = hash(prompt + digest);
  const folder = join(dir, id);
  if (existsSync(folder)) return;
  mkdirSync(folder, { recursive: true });
  const row: RecordRow = {
    id,
    build,
    prompt,
    digest,
    description: spec.custom.map((m) => m.purpose).join(" "),
    date: new Date().toISOString(),
    status: "local-only",
    evidence,
    limits: "Unseen. Recheck on reuse. Human review before promotion.",
  };
  for (const mod of spec.custom)
    writeFileSync(join(folder, mod.name + ".luau"), mod.source);
  writeFileSync(join(folder, "spec.json"), data);
  writeFileSync(
    join(folder, "tests.json"),
    JSON.stringify(spec.tests, null, 2),
  );
  writeFileSync(
    join(folder, "repairs.json"),
    JSON.stringify({ failures: repairs, correctedSpec: digest }, null, 2),
  );
  writeFileSync(join(folder, "skill.json"), JSON.stringify(row, null, 2));
}
export function searchSkills(dir: string, query: string) {
  if (!existsSync(dir)) return [];
  const rows: RecordRow[] = [];
  for (const id of readdirSync(dir).filter((id) => /^[a-f0-9]{64}$/.test(id))) {
    const file = join(dir, id, "skill.json");
    if (!existsSync(file)) continue;
    const row = JSON.parse(readFileSync(file, "utf8")) as RecordRow;
    if (row.id === id && hash(row.prompt + row.digest) === id) rows.push(row);
  }
  const matches = rank(
    query,
    rows.map((r) =>
      [
        r.prompt,
        r.description,
        ...(r.evidence?.systems ?? []),
        ...(r.evidence?.models ?? []),
        ...(r.evidence?.repaired ?? []),
      ].join(" "),
    ),
  );
  return matches.map((m) => ({ ...rows[m.index], score: m.score }));
}
export function reuse(dir: string, query: string) {
  const row = searchSkills(dir, query)
    .filter((r) => r.prompt === query)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  if (!row) return;
  const data = readFileSync(join(dir, row.id, "spec.json"), "utf8");
  if (hash(data) !== row.digest) throw Error("Changed skill content");
  return parseSpec(JSON.parse(data));
}

// A candidate is scoped to this workspace's local skill directory. Match the
// complete ordered contract and re-run every gate in the receiving build.
export function reusableMechanic(
  dir: string,
  task: import("./spec.ts").Contract,
) {
  for (const row of searchSkills(dir, task.purpose)) {
    if (row.status !== "local-only" || !row.evidence?.passed.includes("custom"))
      continue;
    const data = readFileSync(join(dir, row.id, "spec.json"), "utf8");
    if (hash(data) !== row.digest) throw Error("Changed skill content");
    const candidate = parseSpec(JSON.parse(data)).custom.find(
      (m) =>
        m.isolated &&
        m.name === task.name &&
        m.purpose === task.purpose &&
        JSON.stringify(m.checks) === JSON.stringify(task.checks),
    );
    if (candidate)
      return { source: candidate.source, build: row.build, digest: row.digest };
  }
}
