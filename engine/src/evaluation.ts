import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
const twists = [
  "Two complementary roles exchange tools at each change of tide.",
  "Every shortcut consumes a shared reserve of daylight. Offer a safe longer route.",
  "Build a moving workshop where discarded components unlock a different route on the next lap.",
  "Each milestone restores one sound to a silent city. Provide equivalent visual cues.",
  "Make every upgrade reversible, with a different ability available after each trade.",
  "An unreliable map changes after each objective. Preserve stable landmarks and accessible exits.",
];
export function nightly(day: string, slot: number) {
  const index = Math.floor(Date.parse(day) / 86400000) + slot;
  return twists[index % twists.length];
}

type Row = {
  id: string;
  genre: string;
  local: string;
  /** What the local planner could not serve in this task. */
  missing?: string[];
  checks: { metric: string; result: string }[];
  usd: number;
  repairs?: number;
  tokens?: number;
};
type Report = { mode: string; date: string; rows: Row[] };
/** The skills that would unlock most tasks, so the next work is measured, not guessed. */
export function gaps(rows: Row[]) {
  const found = new Map<string, { blocks: string[]; alone: string[] }>();
  for (const row of rows) {
    const missing = [
      ...new Set(
        (row.missing ?? []).map((m) => (m.startsWith("rule:") ? "rule" : m)),
      ),
    ];
    for (const id of missing) {
      const gap = found.get(id) ?? { blocks: [], alone: [] };
      gap.blocks.push(row.id);
      if (missing.length === 1) gap.alone.push(row.id);
      found.set(id, gap);
    }
  }
  return [...found]
    .map(([skill, gap]) => ({ skill, ...gap }))
    .sort(
      (a, b) =>
        b.alone.length - a.alone.length ||
        b.blocks.length - a.blocks.length ||
        a.skill.localeCompare(b.skill),
    );
}
/** Tasks that got better or worse since an earlier comparable report. */
export function changes(before: Row[], now: Row[]) {
  const passed = (r: Row) =>
    r.checks.filter((c) => c.result === "pass").length +
    (r.local === "local-pass" ? 0.5 : 0);
  const old = new Map(before.map((r) => [r.id, passed(r)]));
  const known = now.filter((r) => old.has(r.id));
  return {
    better: known.filter((r) => passed(r) > old.get(r.id)!).map((r) => r.id),
    worse: known.filter((r) => passed(r) < old.get(r.id)!).map((r) => r.id),
  };
}
function summarize(rows: Row[]) {
  const checks = rows.flatMap((r) => r.checks);
  const passed = checks.filter((c) => c.result === "pass").length;
  const measured = checks.filter((c) => c.result !== "pending").length;
  return {
    built: rows.filter((r) => r.local === "local-pass").length,
    passed,
    measured,
    total: checks.length,
    rate: measured ? passed / measured : null,
    cost: rows.reduce((v, r) => v + r.usd, 0),
    repairs: rows.every((r) => r.repairs !== undefined)
      ? rows.reduce((v, r) => v + r.repairs!, 0)
      : null,
  };
}
/** Earlier reports with the same mode and the same tasks, oldest first. */
export function comparable(folder: string, report: Report) {
  const signature = (rows: Row[]) =>
    JSON.stringify(
      rows.map((r) => [r.id, r.checks.map((c) => c.metric)]).sort(),
    );
  return readdirSync(folder)
    .filter((n) => n.endsWith(".json"))
    .map((n) => JSON.parse(readFileSync(join(folder, n), "utf8")) as Report)
    .filter(
      (r) =>
        r.mode === report.mode &&
        r.date < report.date &&
        Array.isArray(r.rows) &&
        signature(r.rows) === signature(report.rows),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
}
// Compare the most recent comparable snapshot per UTC week. Never mix
// synthetic, paid and unmeasured runs, or differently sized catalogs.
export function weekly(folder: string, report: Report) {
  const weeks = new Map<string, ReturnType<typeof summarize>>();
  for (const r of [...comparable(folder, report), report]) {
    const date = new Date(r.date);
    date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
    weeks.set(date.toISOString().slice(0, 10), summarize(r.rows));
  }
  return Object.fromEntries(weeks);
}
