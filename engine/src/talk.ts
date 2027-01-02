/**
 * Step two of every build: at most five questions that only this idea raises,
 * then five plain sentences about the game it becomes, and "more or less of
 * this?". Every answer is a sentence of the customer from then on. The checks
 * of the concepts refuse a game that forgets one of its words, so no answer is
 * ever without effect.
 *
 * Without a model the fixed questions of src/interview.ts stay.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { terms } from "./brain.ts";
import { find, shelfOf } from "./capabilities.ts";
import { limits } from "./concept.ts";
import {
  interview,
  languageOf,
  type Answers,
  type Language,
  type Question,
  type Round,
} from "./interview.ts";
import { withoutLibrary } from "./library.ts";
import {
  overlap,
  recallKinds,
  until,
  type AskResearch,
  type Findings,
  type Known,
} from "./research.ts";

export type { Round };

const line = (min: number, max: number) => z.string().trim().min(min).max(max);
const id = z.string().regex(/^[a-z][a-z0-9-]{1,30}$/);
const lists = ["must", "never", "chance", "kind"] as const;
export const Asking = z.strictObject({
  questions: z
    .array(
      z.strictObject({
        id,
        ask: line(8, 120).describe("One plain question about this game"),
        why: line(10, 160).describe("What of the game hangs on it"),
        from: z.strictObject({
          list: z.enum(lists),
          n: z.int().min(1).describe("Which line of that list it comes from"),
        }),
        own: line(6, 80).describe("Example of an own answer, as a hint"),
        options: z
          .array(
            z.strictObject({
              id,
              label: line(3, 70),
              say: line(12, 220).describe(
                "The answer as a full sentence of the customer about the game",
              ),
              changed: line(10, 160).describe(
                "One sentence: what becomes different in the game",
              ),
            }),
          )
          .min(2)
          .max(4),
      }),
    )
    .min(3)
    .max(5),
});
export type Asking = z.infer<typeof Asking>;
const Turn = z.strictObject({
  say: line(12, 200),
  changed: line(10, 160),
});
export const Outline = z.strictObject({
  sentences: z.array(line(15, 170)).length(5),
  dials: z
    .array(
      z.strictObject({
        id,
        label: line(3, 40).describe("One thing there can be more or less of"),
        more: Turn,
        less: Turn,
      }),
    )
    .min(3)
    .max(5),
});
export type Outline = z.infer<typeof Outline>;
export type Talk = {
  idea: string;
  language: Language;
  findings?: Findings;
  asking?: Asking;
  answers: Answers;
  outline?: Outline;
  /** What there should be more or less of, by the id of the dial. */
  turned?: Record<string, "more" | "less">;
};

const flat = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const issues = (e: z.ZodError) =>
  e.issues.slice(0, 16).map((i) => i.path.join(".") + ": " + i.message);

export type Ground = Pick<Findings, "must" | "never" | "chance"> & {
  kinds: Findings["others"];
};
export const groundOf = (f: Findings): Ground => ({
  must: f.must,
  never: f.never,
  chance: f.chance,
  kinds: [f.kind, ...f.others],
});
/** Findings of an earlier reading, when nobody can look outside right now. */
export const groundFrom = (known: Known[]): Ground | undefined =>
  known.length
    ? {
        must: known[0].must,
        never: known[0].never,
        chance: known[0].chance,
        kinds: known.map(({ name, what, feeling }) => ({
          name,
          what,
          feeling,
          games: [],
          fits: "Invented once for somebody else, so it is taken. Ask for other ways to play it",
        })),
      }
    : undefined;

/** Questions that would stand on any form are not about this idea. */
const shelf = (language: Language) =>
  interview(language === "de" ? "Ein Spiel" : "A game", language).map(
    (q) => q.ask,
  );
export function reviewAsking(answer: unknown, idea: string, ground: Ground) {
  const parsed = Asking.safeParse(answer);
  if (!parsed.success) return { findings: issues(parsed.error) };
  const findings: string[] = [];
  const { questions } = parsed.data;
  const language = languageOf(idea);
  const words = questions
    .flatMap((q) => [
      q.ask,
      q.why,
      ...q.options.flatMap((o) => [o.say, o.changed]),
    ])
    .join(". ");
  if (languageOf(words) !== language)
    findings.push(
      `Ask in the language of the customer (${language === "de" ? "German" : "English"})`,
    );
  if (new Set(questions.map((q) => q.id)).size < questions.length)
    findings.push("Every question needs its own id");
  const { no } = limits({ said: [idea] });
  const common = shelf(language);
  questions.forEach((q, i) => {
    const at = `questions.${i}`;
    const list = q.from.list === "kind" ? ground.kinds : ground[q.from.list];
    if (!list[q.from.n - 1])
      findings.push(
        `${at}.from: there is no line ${q.from.n} in ${q.from.list}`,
      );
    const same = common.find((c) => flat(c) === flat(q.ask));
    if (same)
      findings.push(
        `${at}: "${q.ask}" is asked for every game. Ask what only this idea raises`,
      );
    if (new Set(q.options.map((o) => o.id)).size < q.options.length)
      findings.push(`${at}: every option needs its own id`);
    for (const [j, o] of q.options.entries()) {
      for (const p of q.options.slice(j + 1))
        if (flat(o.say) === flat(p.say) || overlap(o.say, p.say) > 0.8)
          findings.push(
            `${at}: "${o.label}" and "${p.label}" lead to the same game`,
          );
      // A sentence without a word of its own could not change a plan.
      const own = terms(o.say).want.filter(
        (w) => !terms(idea).want.includes(w),
      );
      if (own.length < 2)
        findings.push(
          `${at}: "${o.say}" says nothing new, the plan would stay the same`,
        );
      const out = terms(o.say).want.find((w) => no.includes(w));
      if (out) findings.push(`${at}: the customer said no to "${out}" already`);
    }
  });
  // Words of the customer come back in every question, they prove nothing.
  const own = (ask: string) => {
    const known = terms(idea).want;
    const left = terms(ask).want.filter((w) => !known.includes(w));
    return left.length > 1 ? left.join(" ") : "";
  };
  for (const [i, q] of questions.entries())
    for (const p of questions.slice(i + 1))
      if (overlap(own(q.ask), own(p.ask)) > 0.75)
        findings.push(`"${q.ask}" and "${p.ask}" ask the same`);
  return { findings, value: parsed.data };
}
export const askingRules = [
  "At most five questions, fewer if the idea says enough. Never ask what it already says.",
  "Each one comes out of the reading: a decision that makes another game, not another colour.",
  "Suggestions are concrete and different, so somebody sees the game when reading them. Places fit the idea and the other answers, never a list from the shelf.",
  "Short words somebody of twelve understands. One question asks one thing.",
  "say is what the customer would say, with the words that matter. changed says what becomes different in the game.",
  "ready lists what this machine has done and played before that is near the idea. It tells you which answers can become deep quickly. It is no menu: never ask about a part because it is there, never name one, and offer what is not in it just as gladly.",
  "At least one question is about playing together or alone, if the idea leaves it open.",
];
/** What was built and played before and lies near this idea and its kind of game, in a line each. */
export function readyFor(idea: string, ground: Ground, most = 14): string[] {
  if (withoutLibrary()) return [];
  const shelf = shelfOf();
  const lines = new Map<string, number>();
  // Several wishes in one sentence hide each other, so every part of it is looked up too.
  const pieces = idea
    .split(/[,;.!?]\s*|\s(?:und|and|oder|or|with|mit)\s/i)
    .filter((x) => x.trim().length > 7);
  const texts = [
    idea,
    ...(pieces.length > 1 ? pieces : []),
    ...ground.must,
    ...ground.chance,
  ];
  for (const [i, text] of texts.entries()) {
    const { hits, sure } = find(shelf, text, { most: i ? 2 : 4 });
    if (sure === "none") continue;
    for (const h of hits) {
      const title = shelf.library.get(h.id)?.title;
      // Some say first how they are called, that helps nobody who asks.
      const does = /^(?:Server|Client) :/.test(h.does) ? "" : h.does;
      const line = title && does ? `${title}: ${does}` : (title ?? does);
      lines.set(line, (lines.get(line) ?? 0) + h.score * (i ? 1 : 2));
    }
  }
  return [...lines]
    .sort((a, b) => b[1] - a[1])
    .slice(0, most)
    .map(([does]) => does);
}
export async function askingFor(
  idea: string,
  ground: Ground,
  ask: AskResearch,
): Promise<Asking> {
  const ready = readyFor(idea, ground);
  return until<Asking>(
    (last) =>
      ask("researcher", {
        task: "Ask the customer what this idea leaves open and the game hangs on. The questions come out of what you read.",
        customer: [idea],
        found: ground,
        ...(ready.length ? { ready } : {}),
        rules: askingRules,
        schema: z.toJSONSchema(Asking, { io: "input" }),
        ...last,
      }),
    (a) => reviewAsking(a, idea, ground),
  );
}
/** The same shape the website and the terminal already show. */
export const shown = (a: Asking): Question[] =>
  a.questions.map(({ id, ask, why, own, options }) => ({
    id,
    ask,
    why,
    own,
    options: options.map(({ id, label, say }) => ({ id, label, say })),
  }));

export const roundOf = (t: Talk, round: number, minutes: number): Round => ({
  round,
  minutes,
  questions: shown(t.asking!).map((q, i) => ({
    ...q,
    changed: Object.fromEntries(
      t.asking!.questions[i].options.map((o) => [o.id, o.changed]),
    ),
  })),
  answers: t.answers,
  ...(t.outline
    ? {
        sentences: t.outline.sentences,
        dials: t.outline.dials.map((d) => ({
          id: d.id,
          label: d.label,
          more: d.more.changed,
          less: d.less.changed,
        })),
      }
    : {}),
});
const Heard = z.object({
  answers: z
    .record(
      z.string(),
      z.object({
        picks: z.array(z.string()).max(1).optional(),
        own: z.string().max(600).optional(),
      }),
    )
    .optional(),
  turned: z.record(z.string(), z.enum(["more", "less"])).optional(),
});
/** Takes what came back from a page. What was never asked is left out. */
export function heard(t: Talk, input: unknown): Talk {
  const parsed = Heard.safeParse(input);
  if (!parsed.success) return t;
  const next = structuredClone(t);
  const { answers = {}, turned = {} } = parsed.data;
  for (const q of t.asking?.questions ?? []) {
    const a = answers[q.id];
    if (!a) continue;
    const own = clean(a.own ?? "");
    const picks = (a.picks ?? []).filter((id) =>
      q.options.some((o) => o.id === id),
    );
    if (own) next.answers[q.id] = { own };
    else if (picks.length) next.answers[q.id] = { picks };
    else delete next.answers[q.id];
  }
  const dials = (t.outline?.dials ?? []).filter((d) => turned[d.id]);
  if (dials.length)
    next.turned = Object.fromEntries(dials.map((d) => [d.id, turned[d.id]]));
  return next;
}

const clean = (own: string) =>
  own
    .replace(/["“”„«»<>\n\r]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    // Own words are the best part of an answer, they are not cut in the middle.
    .slice(0, 600);
/** Everything the customer said, each answer as one sentence. */
export function said(t: Talk): string[] {
  const out = [t.idea.trim()];
  for (const q of t.asking?.questions ?? []) {
    const a = t.answers[q.id];
    const own = clean(a?.own ?? "");
    const picked = q.options.find((o) => o.id === a?.picks?.[0]);
    if (own)
      // Two words only make sense next to the question.
      out.push(own.split(" ").length < 4 ? `${q.ask} ${own}.` : own);
    else if (picked) out.push(picked.say);
  }
  for (const d of t.outline?.dials ?? []) {
    const way = t.turned?.[d.id];
    if (way) out.push(d[way].say);
  }
  return out;
}
/** What the customer reads after an answer. */
export function changedBy(t: Talk, question: string, pick: string) {
  const o = t.asking?.questions
    .find((q) => q.id === question)
    ?.options.find((o) => o.id === pick);
  const d = t.outline?.dials.find((d) => d.id === question);
  return (
    o?.changed ??
    (d && (pick === "more" || pick === "less") ? d[pick].changed : undefined)
  );
}

export function reviewOutline(answer: unknown, t: Talk) {
  const parsed = Outline.safeParse(answer);
  if (!parsed.success) return { findings: issues(parsed.error) };
  const o = parsed.data;
  const findings: string[] = [];
  const all = o.sentences.join(" ");
  if (languageOf(all) !== t.language)
    findings.push(
      `Write in the language of the customer (${t.language === "de" ? "German" : "English"})`,
    );
  const long = o.sentences.find((s) => s.split(/\s+/).length > 26);
  if (long) findings.push(`Too long for one plain sentence: "${long}"`);
  // An answer nobody finds again looks as if it had been ignored.
  said(t)
    .slice(1)
    .forEach((s) => {
      if (overlap(s, all) < 0.25)
        findings.push(`No sentence shows what became of "${s}"`);
    });
  for (const d of o.dials) {
    if (
      overlap(d.more.say, d.less.say) > 0.95 &&
      flat(d.more.say) === flat(d.less.say)
    )
      findings.push(`${d.id}: more and less say the same`);
    for (const way of ["more", "less"] as const)
      if (d[way].say.split(/\s+/).length < 4)
        findings.push(`${d.id}.${way}: say what there is more or less of`);
  }
  if (new Set(o.dials.map((d) => d.id)).size < o.dials.length)
    findings.push("Every dial needs its own id");
  return { findings, value: o };
}
export async function outlineFor(
  t: Talk,
  ground: Ground,
  ask: AskResearch,
): Promise<Outline> {
  return until<Outline>(
    (last) =>
      ask("researcher", {
        task: "Tell the customer in five plain sentences what game this becomes, then offer three to five things there can be more or less of. What was not answered, you decide.",
        customer: said(t),
        found: ground,
        rules: [
          "Sentence one says who one is and what one does. The others: the place, the danger or the difficulty, what friends do, how it ends or why one comes back.",
          "Every answer of the customer is found again in the sentences.",
          "The things to turn up or down are felt while playing, such as moments of fright, chases, riddles, story, darkness.",
        ],
        schema: z.toJSONSchema(Outline, { io: "input" }),
        ...last,
      }),
    (a) => reviewOutline(a, t),
  );
}

const fileOf = (folder: string) => join(folder, "talk.json");
export const loadTalk = (folder: string): Talk | undefined =>
  existsSync(fileOf(folder))
    ? (JSON.parse(readFileSync(fileOf(folder), "utf8")) as Talk)
    : undefined;
export function storeTalk(folder: string, t: Talk) {
  mkdirSync(folder, { recursive: true });
  writeFileSync(fileOf(folder), JSON.stringify(t, null, 1) + "\n");
}
/** "1b 2a 4=Im Keller" or "schreck+ dunkel-", as people type it. */
export function readAnswers(t: Talk, text: string): Talk {
  const next: Talk = structuredClone(t);
  const de = t.language === "de";
  const parts = text.split(/\s+(?=\d+\s*[a-d=]|\S+[+-](?:\s|$))/i);
  for (const raw of parts.map((p) => p.trim()).filter(Boolean)) {
    const pick = /^(\d+)\s*([a-d])$/i.exec(raw);
    const own = /^(\d+)\s*=\s*([\s\S]+)$/.exec(raw);
    const dial = /^(\S+?)([+-])$/.exec(raw);
    const q = t.asking?.questions[Number((pick ?? own)?.[1]) - 1];
    const o = pick && q?.options[pick[2].toLowerCase().charCodeAt(0) - 97];
    const d =
      dial &&
      t.outline?.dials.find((x) =>
        [x.id, flat(x.label)].some((n) => n.startsWith(flat(dial[1]))),
      );
    if (q && o) next.answers[q.id] = { picks: [o.id] };
    else if (q && own) next.answers[q.id] = { own: own[2] };
    else if (d)
      next.turned = {
        ...next.turned,
        [d.id]: dial![2] === "+" ? "more" : "less",
      };
    else
      throw Error(
        de
          ? `„${raw}“ verstehe ich nicht. Zum Beispiel: 1b 2a 3=In einer Bibliothek, später Verfolgung+ Dunkelheit-`
          : `I do not understand "${raw}". For example: 1b 2a 3=In a library, later chases+ darkness-`,
      );
  }
  return next;
}
/** The talk as somebody reads it. */
export function tellTalk(t: Talk): string {
  const de = t.language === "de";
  const lines: string[] = [];
  t.asking?.questions.forEach((q, i) => {
    const a = t.answers[q.id];
    lines.push(
      `${i + 1}. ${q.ask}`,
      `   ${q.why}`,
      ...q.options.map(
        (o, j) =>
          `   ${"abcd"[j]}  ${o.label}${a?.picks?.includes(o.id) ? "  ←" : ""}`,
      ),
      a?.own
        ? `   =  ${a.own}  ←`
        : `   =  ${de ? "eigene Antwort, zum Beispiel" : "own answer, for example"}: ${q.own}`,
    );
    const effect = a?.picks?.[0] && changedBy(t, q.id, a.picks[0]);
    if (effect)
      lines.push(`   ${de ? "Damit ändert sich" : "This changes"}: ${effect}`);
    lines.push("");
  });
  if (t.asking)
    lines.push(
      de ? "Was du auslässt, entscheide ich." : "What you leave out, I decide.",
      "",
    );
  if (t.outline) {
    lines.push(
      de ? "Das wird es:" : "This is what it becomes:",
      ...t.outline.sentences.map((s) => "- " + s),
      "",
      de ? "Mehr oder weniger davon?" : "More or less of this?",
      ...t.outline.dials.map((d) => {
        const way = t.turned?.[d.id];
        return `  ${d.label}${way ? `  ${way === "more" ? "+" : "-"}  ${d[way].changed}` : ""}`;
      }),
      "",
    );
  }
  return lines.join("\n");
}
/** What this build read, otherwise what earlier readings taught about such an idea. */
export const groundFor = (t: Talk) =>
  t.findings ? groundOf(t.findings) : groundFrom(recallKinds(t.idea));
