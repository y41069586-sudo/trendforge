/**
 * What a trial run of the Starter plan cost and brought, out of the books that
 * were kept on the way: the guard in front of the service (ceiling.ts), the meter
 * of the engine, the database of the website and the notebook of the project.
 * Nothing is added up twice and nothing is guessed: what a book does not say is
 * said to be unknown.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Line } from "./ceiling.ts";
import { costOf } from "./ceiling.ts";
import type { Book } from "./project.ts";
import type { Price } from "./routing.ts";
import { phaseOf } from "./meter.ts";
import type { Whole } from "./whole.ts";

type Call = {
  at?: string;
  agent: string;
  model: string;
  result: string;
  missed?: string;
  broke?: string;
  usd?: number;
};
export type Run = {
  /** paid: real requests. rehearsal: a script answered, no number means anything. */
  kind: "paid" | "rehearsal";
  idea: string;
  commit: string;
  changed: boolean;
  from: string;
  to: string;
  limitUsd: number;
  credits: { authorized: number; used: number | null; left: number | null };
  /** What the customer saw and did, in order. */
  steps: { at: string; what: string }[];
  /** Whether the customer got a file, and what the page said about the game. */
  delivered: { file: boolean; bytes: number; says: string };
  database: { calls: number; usd: number; unresolved: number };
  whole?: Whole;
  /** Played again after the delivery by the test players of the engine. */
  played?: { worst: string[]; error?: string };
};
const money = (n: number) => Math.round(n * 1e6) / 1e6;
const jsonl = <T>(file: string): T[] =>
  existsSync(file)
    ? readFileSync(file, "utf8")
        .split("\n")
        .filter(Boolean)
        .map((l) => JSON.parse(l) as T)
    : [];
const cells = (all: Record<string, Sum>) =>
  Object.entries(all).sort(([, a], [, b]) => b.usd - a.usd);
type Sum = {
  requests: number;
  usd: number;
  input: number;
  written: number;
  read: number;
  output: number;
};
const none = (): Sum => ({
  requests: 0,
  usd: 0,
  input: 0,
  written: 0,
  read: 0,
  output: 0,
});

export function starterReport(
  run: Run,
  lines: Line[],
  prices: Map<string, Price>,
  project?: string,
) {
  const book: Book | undefined =
    project && existsSync(join(project, "book.json"))
      ? JSON.parse(readFileSync(join(project, "book.json"), "utf8"))
      : undefined;
  const own: Record<string, unknown> =
    project && existsSync(join(project, "report.json"))
      ? JSON.parse(readFileSync(join(project, "report.json"), "utf8"))
      : {};
  const calls = project ? jsonl<Call>(join(project, "calls.jsonl")) : [];
  const log = project
    ? jsonl<{ at: number; kind: string; text: string }>(
        join(project, "log.jsonl"),
      )
    : [];
  const by = {
    phase: {} as Record<string, Sum>,
    role: {} as Record<string, Sum>,
    model: {} as Record<string, Sum>,
  };
  const all = none();
  let without = 0;
  for (const l of lines) {
    if (l.state !== "settled" || !l.usage) continue;
    const u = l.usage;
    const role = l.role ?? "unknown";
    for (const s of [
      all,
      (by.phase[phaseOf(role)] ??= none()),
      (by.role[role] ??= none()),
      (by.model[l.model ?? "unknown"] ??= none()),
    ]) {
      s.requests++;
      s.usd = money(s.usd + l.usd);
      s.input += u.input_tokens ?? 0;
      s.written += u.cache_creation_input_tokens ?? 0;
      s.read += u.cache_read_input_tokens ?? 0;
      s.output += u.output_tokens ?? 0;
    }
    const price = prices.get(l.model ?? "");
    if (price)
      without += costOf(price, {
        input_tokens:
          (u.input_tokens ?? 0) +
          (u.cache_creation_input_tokens ?? 0) +
          (u.cache_read_input_tokens ?? 0),
        output_tokens: u.output_tokens,
        inference_geo: u.inference_geo,
      });
  }
  const unclear = lines.filter((l) => /open|unclear/.test(l.state));
  const versions = book?.versions ?? [];
  const problems = book?.problems ?? [];
  return {
    run,
    money: {
      spent: all.usd,
      unclear: money(unclear.reduce((s, l) => s + l.usd, 0)),
      limit: run.limitUsd,
      total: all,
      ...by,
      /** The same requests at the plain price, worked out and not measured. */
      withoutCache: money(without),
      /** Three books that do not know of each other. */
      books: {
        guard: all.usd,
        engine: money(calls.reduce((s, c) => s + (c.usd ?? 0), 0)),
        database: run.database.usd,
      },
    },
    cache: {
      hits: lines.filter((l) => (l.usage?.cache_read_input_tokens ?? 0) > 0)
        .length,
      missed: calls
        .filter((c) => c.missed)
        .map((c) => ({ agent: c.agent, why: c.missed, broke: c.broke })),
    },
    failures: {
      requests: lines
        .filter((l) => l.state !== "settled" || l.why)
        .map((l) => ({
          n: l.n,
          role: l.role,
          state: l.state,
          status: l.status,
          why: l.why,
        })),
      versions: versions
        .filter((v) => !v.green)
        .map((v) => ({ n: v.n, why: v.why, failed: v.failed })),
      met: book?.met ?? [],
    },
    repairs: {
      problems: problems.map(({ id, what, state, tried, why }) => ({
        id,
        what,
        state,
        tried,
        why,
      })),
      versions: versions.map((v) => ({ n: v.n, why: v.why, green: v.green })),
      decisions: log.filter((l) => l.kind === "decision").map((l) => l.text),
    },
    features: {
      idea: book?.direction?.idea,
      shown: (book?.criteria ?? [])
        .filter((c) => c.proof)
        .map((c) => ({ what: c.what, by: c.proof!.by, proof: c.proof!.what })),
      open: own.open ?? [],
      parts: (book?.parts ?? []).map((p) => ({ what: p.what, state: p.state })),
    },
    ends: {
      state: own.state,
      reason: own.reason,
      ready: own.ready,
      flaws: own.flaws,
      acceptance: own.acceptance,
    },
  };
}
export type StarterReport = ReturnType<typeof starterReport>;

const usd = (n: number) => `${n.toFixed(4)} USD`;
const table = (head: string[], rows: (string | number)[][]) =>
  rows.length
    ? [
        `| ${head.join(" | ")} |`,
        `|${head.map(() => "---").join("|")}|`,
        ...rows.map(
          (r) =>
            `| ${r.map((c) => String(c).replaceAll("|", "/").replaceAll("\n", " ")).join(" | ")} |`,
        ),
      ].join("\n")
    : "Nichts.";
/** For the owner to read, in plain German. */
export function tell(r: StarterReport): string {
  const { run, money: m } = r;
  const rows = (all: Record<string, Sum>) =>
    table(
      ["", "Anfragen", "Kosten", "neu gelesen", "aus Speicher", "geschrieben"],
      cells(all).map(([k, s]) => [
        k,
        s.requests,
        usd(s.usd),
        s.input + s.written,
        s.read,
        s.output,
      ]),
    );
  const mark = (ok: boolean) => (ok ? "belegt" : "**nicht belegt**");
  const list = (all: string[]) =>
    all.length ? all.map((l) => `- ${l}`).join("\n") : "Nichts.";
  const w = run.whole;
  const read = m.total.input + m.total.written + m.total.read;
  return [
    `# Testlauf Starter-Abo`,
    run.kind === "rehearsal"
      ? "**Das ist eine Probe.** Ein Skript hat geantwortet, keine KI. Kein Betrag hier wurde bezahlt, und keine Zahl sagt etwas über Kosten oder Qualität."
      : "Echte, bezahlte Anfragen. Geprüft wurde im Nachbau, **niemand hat das Spiel in Roblox Studio gespielt**.",
    `Idee des Kunden: „${run.idea}“`,
    `Stand der Engine: ${run.commit}${run.changed ? " mit nicht gespeicherten Änderungen" : ""}. Von ${run.from} bis ${run.to}.`,
    "## Ergebnis",
    table(
      ["Frage", "Antwort"],
      [
        [
          "Datei beim Kunden angekommen",
          run.delivered.file
            ? `ja, ${Math.ceil(run.delivered.bytes / 1000)} kB`
            : "nein",
        ],
        [
          "Ende des Baus",
          `${r.ends.state ?? "unbekannt"}: ${r.ends.reason ?? ""}`,
        ],
        [
          "Als fertig freigegeben",
          r.ends.ready ? "ja" : "nein, höchstens ein Entwurf",
        ],
        ...(w
          ? [
              ["Anfang", `${mark(w.begins.ok)}. ${w.begins.proof}`],
              ["Fortschritt", `${mark(w.goesOn.ok)}. ${w.goesOn.proof}`],
              [
                "Gewinnen oder verlieren",
                `${mark(w.decided.ok)}. ${w.decided.proof}`,
              ],
              ["Nochmal spielen", `${mark(w.again.ok)}. ${w.again.proof}`],
              ["Ganzes Spiel", w.whole ? "ja, im Nachbau" : "**nein**"],
            ]
          : [["Ganzes Spiel", "**nein**, es gibt kein Projekt zum Prüfen"]]),
        [
          "Credits",
          `${run.credits.used ?? "unbekannt"} von ${run.credits.authorized} verbraucht`,
        ],
        [
          "Ausgegeben",
          `${usd(m.spent)} von höchstens ${usd(m.limit)}${m.unclear ? `, dazu ${usd(m.unclear)} ungeklärt` : ""}`,
        ],
      ],
    ),
    "## Was noch auffiel",
    list([
      ...(Array.isArray(r.ends.flaws) ? (r.ends.flaws as string[]) : []),
      ...(run.played?.worst ?? []),
      ...(run.played?.error
        ? [`Nachspielen ging nicht: ${run.played.error}`]
        : []),
    ]),
    "## Kosten nach Phase",
    rows(m.phase),
    "## Kosten nach Rolle",
    rows(m.role),
    "## Kosten nach Modell",
    rows(m.model),
    "## Speicher (Cache)",
    `${r.cache.hits} von ${m.total.requests} Anfragen haben etwas aus dem Speicher gelesen, ${read ? Math.round((100 * m.total.read) / read) : 0} % aller gelesenen Tokens. Ohne Speicher hätten dieselben Anfragen rechnerisch ${usd(m.withoutCache)} gekostet.`,
    table(
      ["Rolle", "Warum nicht gefunden", "Wo geändert"],
      r.cache.missed.map((c) => [c.agent, c.why ?? "", c.broke ?? ""]),
    ),
    "## Drei Bücher im Vergleich",
    table(
      ["Buch", "Summe"],
      [
        ["Wächter vor dem Dienst", usd(m.books.guard)],
        ["Zähler der Engine", usd(m.books.engine)],
        ["Datenbank der Website", usd(m.books.database)],
      ],
    ),
    "## Fehlschläge",
    table(
      ["Anfrage", "Rolle", "Ausgang", "Grund"],
      r.failures.requests.map((f) => [
        f.n,
        f.role ?? "",
        `${f.state}${f.status ? " " + f.status : ""}`,
        f.why ?? "",
      ]),
    ),
    "Versionen, die nicht bestanden:",
    list(
      r.failures.versions.map(
        (v) => `${v.n} (${v.why}): ${v.failed?.join(", ") ?? ""}`,
      ),
    ),
    "## Reparaturen",
    list(
      r.repairs.problems.map(
        (p) =>
          `${p.what} (${p.state})${p.tried.length ? ", versucht: " + p.tried.join("; ") : ""}`,
      ),
    ),
    "Alle Versionen:",
    list(
      r.repairs.versions.map(
        (v) => `${v.n}: ${v.why}, ${v.green ? "bestanden" : "nicht bestanden"}`,
      ),
    ),
    "## Gelieferte Funktionen",
    table(
      ["Was", "Belegt durch"],
      r.features.shown.map((f) => [f.what, `${f.by}: ${f.proof}`]),
    ),
    "## Nicht geliefert oder nicht belegt",
    list(r.features.open as string[]),
    "## Ablauf aus Sicht des Kunden",
    list(run.steps.map((s) => `${s.at.slice(11, 19)} ${s.what}`)),
  ].join("\n\n");
}
