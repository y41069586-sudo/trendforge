import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import {
  propose,
  readChoice,
  rework,
  wishOf,
  type Ask,
  type Concept,
  type Critique,
  type Wish,
} from "./concept.ts";
import { lessonsFor, studied } from "./brain.ts";
import { languageOf, type Answers } from "./interview.ts";
import { playsIn } from "./playbook.ts";
import { factsOf, type Prepared } from "./prepare.ts";
import type { Sense } from "./mind.ts";
import type { Findings } from "./research.ts";
import type { Sparks } from "./spark.ts";

/**
 * The talk about concepts, kept in one file. Numbers only grow, so "2" means the
 * same idea an hour later, whatever was mixed or asked for in between.
 */
export type Session = {
  idea: string;
  answers?: Answers;
  wish: Wish;
  facts?: unknown;
  /** What reading real games of this exact kind found out. */
  found?: Findings;
  /** What the wish means, thought through before the first concept. */
  sense?: Sense;
  concepts: {
    n: number;
    from: number[];
    /** What the customer asked for when it was made. */
    asked?: string;
    concept: Concept;
  }[];
  /** What the critic said, by the number of the concept it was about. */
  critiques: {
    points: Record<number, Critique["concepts"][number]["points"]>;
    struck?: Concept;
    because: string;
    replaced: boolean;
  }[];
  refused: string[][];
  /** For each round what was thought first and put aside, and every rule tried. */
  sparks?: Sparks[];
  chosen?: number;
};
export const fileOf = (folder: string) => join(folder, "concepts.json");
export function load(folder: string): Session {
  if (!existsSync(fileOf(folder)))
    throw Error("In diesem Ordner gibt es keine Konzepte: " + folder);
  return JSON.parse(readFileSync(fileOf(folder), "utf8")) as Session;
}
export function store(folder: string, session: Session) {
  mkdirSync(folder, { recursive: true });
  writeFileSync(fileOf(folder), JSON.stringify(session, null, 1) + "\n");
  writeFileSync(join(folder, "concepts.md"), describe(session));
}

/** The concept a build starts from: the given number, or the one that was chosen. */
export function chosenOf(folder: string, number?: string) {
  const s = load(folder);
  const n = number === undefined ? s.chosen : Number(number);
  const row = s.concepts.find((c) => c.n === n);
  // A folder may have moved since the pictures were looked at.
  const at = (frames: string[]) =>
    frames
      .map((f) => (existsSync(f) ? f : join(folder, "recherche", basename(f))))
      .filter((f) => existsSync(f));
  if (!row)
    throw Error(
      n === undefined
        ? "Hier ist noch kein Konzept gewählt"
        : `Konzept ${n} gibt es nicht, nur ${s.concepts.map((c) => c.n).join(", ")}`,
    );
  return {
    concept: row.concept,
    prompt: s.wish.said.join("\n").slice(0, 4000),
    ...(s.sense ? { sense: s.sense } : {}),
    ...(s.found ? { found: { ...s.found, frames: at(s.found.frames) } } : {}),
  };
}

/** What the designer reads about real games, without their names. */
export function conceptFacts(prepared: Prepared) {
  const facts = factsOf(prepared);
  if (facts.studied) return facts;
  // No game sounds like this idea, but some are played like it.
  const act = playsIn([prepared.asked])[0];
  const alike = studied()
    .filter((g) => act && g.record.acts[0] === act)
    .sort((a, b) => b.playing - a.playing)
    .slice(0, 6)
    .map((game) => ({ game, score: 1, because: ["played alike: " + act] }));
  return { ...facts, studied: lessonsFor(alike) };
}

/** Three more concepts, numbered on. */
export async function round(s: Session, ask: Ask, asked?: string) {
  const wish = asked ? { ...s.wish, said: [...s.wish.said, asked] } : s.wish;
  const made = await propose({
    wish,
    facts: s.facts,
    earlier: s.concepts.map((c) => c.concept),
    ...(s.sense ? { sense: s.sense } : {}),
    ask,
  });
  const first = s.concepts.length + 1;
  const next: Session = {
    ...s,
    wish,
    concepts: [
      ...s.concepts,
      ...made.concepts.map((concept, i) => ({
        n: first + i,
        from: [],
        ...(asked ? { asked } : {}),
        concept,
      })),
    ],
    critiques: [...s.critiques],
    refused: [...s.refused, ...made.refused],
    ...(made.sparks ? { sparks: [...(s.sparks ?? []), made.sparks] } : {}),
  };
  if (made.critique && made.struck) {
    const { struck, critique } = made;
    next.critiques.push({
      points: Object.fromEntries(
        critique.concepts
          // Nobody judged the replacement, so it carries no verdict.
          .filter((c) => c.n !== struck.place || !struck.replaced)
          .map((c) => [first + c.n - 1, c.points]),
      ),
      ...(struck.replaced ? { struck: struck.concept } : {}),
      because: critique.because,
      replaced: struck.replaced,
    });
  }
  return next;
}
/** Does what the customer answered. Says what is unclear instead of guessing. */
export async function pick(
  s: Session,
  answer: string,
  ask?: Ask,
): Promise<Session> {
  const de = languageOf(s.wish.said[0]) === "de";
  const choice = readChoice(
    answer,
    s.concepts.map((c) => c.n),
  );
  if (choice.kind === "unclear")
    throw Error(
      de
        ? 'Das ist nicht eindeutig. Zum Beispiel: "2", "2, aber im Weltraum", "mische 1 und 3", "drei neue, aber gruseliger".'
        : 'That is not clear. For example: "2", "2, but in space", "mix 1 and 3", "three new ones, but scarier".',
    );
  if (choice.kind === "take") return { ...s, chosen: choice.n };
  if (!ask) throw Error(needsModel);
  const { chosen: _, ...open } = s;
  if (choice.kind === "again")
    return round(open, ask, choice.wish || undefined);
  const numbers = choice.kind === "mix" ? choice.of : [choice.n];
  const extra = choice.wish ? wishOf(choice.wish) : "";
  const wish = extra ? { ...s.wish, said: [...s.wish.said, extra] } : s.wish;
  const made = await rework({
    wish,
    facts: s.facts,
    from: numbers.map((n) => s.concepts.find((c) => c.n === n)!.concept),
    ...(s.sense ? { sense: s.sense } : {}),
    ask,
  });
  return {
    ...open,
    wish,
    concepts: [
      ...s.concepts,
      {
        n: s.concepts.length + 1,
        from: numbers,
        ...(extra ? { asked: extra } : {}),
        concept: made.concepts[0],
      },
    ],
    refused: [...s.refused, ...made.refused],
  };
}
export const needsModel =
  "Konzepte brauchen ein Modell. Ohne Modell gibt es keine, Schablonen wären keine Ideen. Mit --desk beantwortet ein Assistent die Fragen über Dateien (npm run desk -- next <Ordner>), mit --paid ein bezahltes Modell nach Freigabe.";

const names = {
  de: {
    together: {
      alone: "allein",
      beside: "nebeneinander",
      helping: "zusammen",
      trading: "mit Tauschen",
      teams: "Team gegen Team",
      rivals: "gegeneinander",
      "one-against-all": "einer gegen alle",
      "secret-roles": "mit geheimen Rollen",
    },
    camera: {
      behind: "Kamera hinter der Figur",
      shoulder: "Schulterkamera",
      "first-person": "Ego-Sicht",
      above: "Blick von oben",
      side: "Blick von der Seite",
      vehicle: "Fahrzeugkamera",
      fixed: "feste Kamera",
    },
    size: { small: "klein", medium: "mittel", large: "groß" },
    points: {
      "first-minute": "Erste Minute",
      core: "Kernhandlung",
      again: "Immer neu",
      return: "Wiederkommen",
      look: "Aussehen",
      sale: "Verkauf",
      share: "Teilen",
    },
    verdict: { strong: "stark", ok: "in Ordnung", weak: "schwach" },
  },
} as const;
/** The session as text. German labels, the concepts keep their own language. */
export function describe(s: Session): string {
  const { together, camera, size, points, verdict } = names.de;
  const lines = [`# ${s.idea}`, ""];
  for (const { n, from, asked, concept: c } of s.concepts) {
    const judged = s.critiques.find((k) => k.points[n])?.points[n];
    const people =
      c.players.min === c.players.max
        ? `${c.players.max}`
        : `${c.players.min} bis ${c.players.max}`;
    lines.push(
      `## ${n}. ${c.title}${s.chosen === n ? " (gewählt)" : ""}`,
      "",
      `**${c.pitch}**`,
      "",
      ...(c.law ? [`Das eine Gesetz: ${c.law.rule}`, ""] : []),
      ...(c.round
        ? [
            `Eine Runde: ${c.round.goes} Jedes Mal anders: ${c.round.dealt.join("; ")}. Verloren: ${c.round.lost} Es bleibt: ${c.round.keeps} Angeben mit: ${c.round.number}.`,
            "",
          ]
        : []),
      ...(from.length ? [`Entstanden aus ${from.join(" und ")}.`, ""] : []),
      ...(asked ? [`Wunsch: ${asked}`, ""] : []),
      `${people} Spieler, ${together[c.together]}, ${camera[c.camera]}. ${c.audience}`,
      "",
      `- **Das Besondere:** ${c.special}`,
      `- **Alle ${c.core.seconds} Sekunden:** ${c.core.action} ${c.core.feels} ${c.core.skill}`,
      `- **Moment zum Filmen:** ${c.surprise}`,
      `- **Miteinander:** ${c.social}`,
      `- **Wiederkommen:** heute: ${c.back.today} Morgen: ${c.back.tomorrow} Nächste Woche: ${c.back.week}`,
      `- **Aussehen:** ${c.look.place} ${c.look.light} ${c.look.hero} Farben: ${c.look.colours.map((x) => x.name).join(", ")}. Icon: ${c.look.icon}`,
      `- **Verkauf:** ${c.sale ? `${c.sale.items.map((i) => i.what).join("; ")}. ${c.sale.fair}` : "keiner"}`,
      `- **Übernommen:** ${c.distance.taken.join(" ") || "nichts"} **Neu:** ${c.distance.fresh.join(" ")}`,
      `- **Größtes Risiko:** ${c.risk.what} Test: ${c.risk.test}`,
      `- **Muss neu geschrieben werden:** ${c.engine.write.map((w) => `${w.what} (${size[w.size]})`).join("; ") || "nichts"}`,
      "",
      "Die ersten 30 Sekunden:",
      ...c.start.map((x) => `- ${x.at} s: ${x.what}`),
      "",
      ...(judged
        ? [
            "Urteil der Kritik:",
            ...judged.map(
              (p) =>
                `- ${points[p.point]}: ${verdict[p.verdict]}. ${p.because}`,
            ),
            "",
          ]
        : []),
    );
  }
  for (const { struck, because } of s.critiques)
    if (struck)
      lines.push(
        `Gestrichen und ersetzt: „${struck.title}“ (${struck.pitch}) ${because}`,
        "",
      );
  for (const { obvious, sparks } of s.sparks ?? [])
    lines.push(
      "Zuerst gedacht und weggelegt, weil es jeder sagt:",
      "",
      ...obvious.map((o) => `- ${o}`),
      "",
      "Geprüfte eigene Regeln:",
      "",
      ...sparks.map((x) => `- ${x.law}`),
      "",
    );
  return lines.join("\n");
}
