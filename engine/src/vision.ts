/**
 * What the customer imagines, kept for as long as the game exists. Their words
 * stay as they wrote them, and every line derived from them says where it comes
 * from: said by them, taken from what we proposed, confirmed, or assumed by us.
 * An assumption never turns into a wish by itself.
 *
 * The conversation follows from the idea and from the last answer. A sentence
 * leads to a few questions, a page to none. Whoever wants to be surprised is.
 */
import { z } from "zod";
import { limits } from "./concept.ts";
import {
  languageOf,
  type Answers,
  type Language,
  type Round,
} from "./interview.ts";
import { overlap, until, type Last } from "./research.ts";
import type { Criterion } from "./project.ts";

const line = (min: number, max: number) => z.string().trim().min(min).max(max);
const id = z.string().regex(/^[a-z][a-z0-9-]{1,30}$/);
export const forces = ["must", "wish", "never"] as const;
export type Item = {
  id: string;
  what: string;
  force: (typeof forces)[number];
  /** said: their words. picked: our proposal, they took it. confirmed: we decided
   *  it and they agreed to exactly this. assumed: we decided it. */
  from: "said" | "picked" | "confirmed" | "assumed";
  /** The exact words it comes from. */
  words?: string;
  because?: string;
};
const Heard = z.strictObject({
  id,
  what: line(4, 300).describe("One requirement, complete and in plain words"),
  force: z
    .enum(forces)
    .describe(
      "must: without it this is not their game. wish: they would like it. never: they do not want it",
    ),
  words: line(2, 600).describe(
    "The exact words of the customer it comes from, copied letter by letter",
  ),
});
const Ask = z.strictObject({
  id,
  ask: line(8, 160).describe("One plain question about this game"),
  why: line(10, 180).describe("What of the game hangs on it"),
  own: line(4, 90).describe("Example of an own answer, as a hint"),
  settles: id.optional().describe("Id of the contradiction it settles"),
  options: z
    .array(
      z.strictObject({
        id,
        label: line(3, 80),
        say: line(10, 260).describe(
          "The answer as a full sentence of the customer about the game",
        ),
        changed: line(10, 180).describe(
          "What one sees or does differently in the game then",
        ),
      }),
    )
    .min(2)
    .max(4),
});
export const Listening = z.strictObject({
  heard: z
    .array(Heard)
    .max(60)
    .describe("Everything new they said, each thing on its own"),
  asides: z
    .array(line(2, 300))
    .max(20)
    .default([])
    .describe("Their exact words that hold no wish, such as a greeting"),
  against: z
    .array(
      z.strictObject({
        id,
        what: line(12, 300).describe("Which two of their wishes do not fit"),
        settled: line(8, 300)
          .optional()
          .describe("How it is solved, if both can be true in this game"),
      }),
    )
    .max(6)
    .default([]),
  imagines: line(20, 700).describe(
    "What they seem to see before them, also between the lines. Say what you conclude and what they said",
  ),
  clear: z
    .boolean()
    .describe("Whether you could build what they imagine without asking more"),
  because: line(10, 400),
  ask: z.array(Ask).max(3).default([]),
});
export type Listening = z.infer<typeof Listening>;
const way = z.strictObject({ say: line(10, 220), changed: line(8, 180) });
export const Concept = z.strictObject({
  sentences: z.array(line(12, 240)).min(3).max(6),
  decided: z
    .array(
      z.strictObject({
        id,
        what: line(8, 240).describe("What we decided and they did not say"),
        because: line(8, 240).describe("Why this serves what they imagine"),
      }),
    )
    .max(8),
  dials: z
    .array(z.strictObject({ id, label: line(3, 40), more: way, less: way }))
    .max(5),
});
export type Concept = z.infer<typeof Concept>;
type Question = z.infer<typeof Ask>;
export type Vision = {
  /** Every message of the customer, letter by letter, oldest first. */
  words: string[];
  language: Language;
  items: Item[];
  imagines?: string;
  against: { id: string; what: string; settled?: string }[];
  asked: Question[];
  answers: Answers;
  /** Proposals they looked at and said no to. */
  refused: string[];
  /** Questions they left to us, or to chance. */
  ours: { ask: string; surprise: boolean }[];
  /** Open, because nobody was there to answer. */
  open: string[];
  /** Parts of their words without a wish in them. */
  asides: string[];
  concept?: Concept;
  /** seen: they read the concept and let it be built. away: nobody was there. */
  approved?: "seen" | "away";
  rounds: number;
};
export const talking = { rounds: 4, questions: 8, concepts: 3 };

const flat = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
export const beginVision = (words: string): Vision => ({
  words: [words.trim()],
  language: languageOf(words),
  items: [],
  against: [],
  asked: [],
  answers: {},
  refused: [],
  ours: [],
  open: [],
  asides: [],
  rounds: 0,
});
/** Sentences of the customer nobody kept anything of. */
export function unheard(v: Vision, more: { words: string }[] = []): string[] {
  const kept = [...v.items, ...more]
    .flatMap((i) => i.words ?? [])
    .concat(v.asides)
    .map(flat);
  return v.words
    .flatMap((w) => w.split(/(?<=[.!?;:])\s+|\n+/))
    .map((s) => s.trim())
    .filter((s) => flat(s).split(" ").length > 2)
    .filter((s) => {
      const me = flat(s);
      return !kept.some((k) => k && (me.includes(k) || k.includes(me)));
    });
}
/** What the customer said, chose or agreed to. What we made up is not in here. */
export function linesOf(v: Vision): string[] {
  const own = v.items.filter(
    (i) =>
      i.from !== "assumed" &&
      // Their own message already says it in better words.
      !v.words.some((w) => flat(w).includes(flat(i.words ?? "\n"))),
  );
  return [
    ...v.words,
    ...own.map((i) => (i.force === "never" ? `Not: ${i.what}` : i.what)),
  ];
}

const german = (v: Vision) => v.language === "de";
/** Two answers that fit every question. They come from us, not from the model. */
const always = (v: Vision) =>
  german(v)
    ? [
        {
          id: "surprise",
          label: "Überrasch mich",
          say: "Hier will ich überrascht werden.",
          changed: "Wir denken uns etwas aus, das du nicht erwartest",
        },
        {
          id: "other",
          label: "Etwas ganz anderes",
          say: "Davon passt nichts, schlag mir etwas ganz anderes vor.",
          changed: "Du bekommst dazu neue Vorschläge",
        },
      ]
    : [
        {
          id: "surprise",
          label: "Surprise me",
          say: "I want to be surprised here.",
          changed: "We come up with something you do not expect",
        },
        {
          id: "other",
          label: "Something else entirely",
          say: "None of these fit, propose something completely different.",
          changed: "You get new proposals for this",
        },
      ];

export function reviewListening(answer: unknown, v: Vision, last = false) {
  const parsed = Listening.safeParse(answer);
  if (!parsed.success)
    return {
      findings: parsed.error.issues
        .slice(0, 16)
        .map((i) => i.path.join(".") + ": " + i.message),
    };
  const value = parsed.data;
  const findings: string[] = [];
  const all = [
    ...v.words,
    ...Object.values(v.answers).flatMap((a) => a.own ?? []),
  ].map(flat);
  const theirs = (w: string) => all.some((t) => t.includes(flat(w)));
  value.heard = value.heard.filter((h) => {
    if (theirs(h.words)) return true;
    // Nobody may put words into their mouth. After several tries it is left out.
    if (!last)
      findings.push(
        `heard ${h.id}: they never wrote "${h.words}". Copy their words, or leave it out if you only suppose it`,
      );
    return false;
  });
  value.asides = value.asides.filter(theirs);
  if (!last)
    for (const s of unheard(
      { ...v, asides: [...v.asides, ...value.asides] },
      value.heard,
    ))
      findings.push(`heard: nothing is kept of "${s.slice(0, 200)}"`);
  if (value.clear && value.ask.length)
    findings.push("ask: if it is clear there is nothing to ask");
  if (!value.clear && !value.ask.length)
    findings.push("ask: say what you need to know, or that it is clear");
  const open = value.against.filter((a) => !a.settled);
  for (const a of open)
    if (!value.ask.some((q) => q.settles === a.id))
      findings.push(
        `against ${a.id}: ask about it (settles), or say how both can be true (settled)`,
      );
  const text = value.ask.flatMap((q) => [
    q.ask,
    q.why,
    ...q.options.map((o) => `${o.say} ${o.changed}`),
  ]);
  if (text.length && languageOf(text.join(". ")) !== v.language)
    findings.push(
      `Ask in the language of the customer (${german(v) ? "German" : "English"})`,
    );
  const { no } = limits({ said: v.words });
  const ids = new Set(v.asked.map((q) => q.id));
  for (const [i, q] of value.ask.entries()) {
    if (ids.has(q.id))
      findings.push(`${q.id}: this id was used, take a new one`);
    ids.add(q.id);
    const before = v.asked.find(
      (p) => flat(p.ask) === flat(q.ask) || overlap(p.ask, q.ask) > 0.85,
    );
    if (before && v.answers[before.id]?.picks?.[0] !== "other")
      findings.push(`"${q.ask}" was asked already`);
    if (value.ask.slice(i + 1).some((p) => overlap(p.ask, q.ask) > 0.85))
      findings.push(`"${q.ask}" is asked twice`);
    const seen = new Set<string>();
    for (const o of q.options) {
      if (seen.has(flat(o.say)) || seen.has(o.id))
        findings.push(`${q.id}: two answers lead to the same game`);
      seen.add(flat(o.say)).add(o.id);
      const out = [...no].find((w) => flat(o.say).split(" ").includes(w));
      if (out && !q.settles)
        findings.push(`${q.id}: they said no to "${out}" already`);
    }
  }
  return { findings, value };
}
export function reviewConcept(answer: unknown, v: Vision) {
  const parsed = Concept.safeParse(answer);
  if (!parsed.success)
    return {
      findings: parsed.error.issues
        .slice(0, 12)
        .map((i) => i.path.join(".") + ": " + i.message),
    };
  const c = parsed.data;
  const findings: string[] = [];
  if (languageOf(c.sentences.join(" ")) !== v.language)
    findings.push(
      `Write in the language of the customer (${german(v) ? "German" : "English"})`,
    );
  for (const r of v.refused)
    if (c.decided.some((d) => flat(d.what) === flat(r)))
      findings.push(`decided: they said no to "${r}"`);
  const ids = [...c.decided, ...c.dials].map((x) => x.id);
  if (new Set(ids).size < ids.length)
    findings.push("Every point and every dial needs its own id");
  return { findings, value: c };
}

type Asker = (agent: string, data: unknown) => Promise<unknown>;
/** What whoever listens and whoever writes the concept knows. */
const known = (v: Vision) => ({
  customer: v.words,
  kept: v.items.map(({ id, what, force, from }) => ({ id, what, force, from })),
  ...(v.imagines ? { imagines: v.imagines } : {}),
  ...(v.against.length ? { contradictions: v.against } : {}),
  talked: v.asked.map((q) => {
    const a = v.answers[q.id];
    const pick = a?.picks?.[0];
    return {
      asked: q.ask,
      offered: q.options.map((o) => o.label),
      answer:
        a?.own ??
        (pick === "surprise"
          ? "Surprise me"
          : pick === "other"
            ? "None of these, propose something completely different"
            : q.options.find((o) => o.id === pick)?.say) ??
        "You decide",
    };
  }),
  ...(v.refused.length ? { saidNoTo: v.refused } : {}),
});
async function listen(v: Vision, ask: Asker, found: unknown, may: number) {
  let tries = 0;
  return until<Listening>(
    (last?: Last) => {
      tries++;
      return ask("listener", {
        task: "You are the game director a customer came to. Understand the game they see before them so well that they say: yes, exactly that. Keep what they said, see what does not fit together, and ask only what you cannot decide better yourself.",
        ...known(v),
        ...(found ? { gamesOfThisKind: found } : {}),
        mind: [
          ...(process.env.RISEBRICK_COMPACT_PLAN === "1" ? [
            "If the action and goal are clear, ask nothing unless wishes conflict. Otherwise prefer one question with two or three distinct actions, 2–5 words each. The app supplies skip, surprise and write-in. Never add those options. A second question is only for a separate choice that would change the core game.",
          ] : []),
          "Use short, concrete choices. Ask about actions the player can picture. No abstract dilemmas, lore trivia, repeated questions or requests to type. Aim for 12 words per question and 7 per option. Never ask about something the player already specified.",
          "Their words weigh more than your taste. Do not make their idea into another one because you like it better.",
          "Keep every requirement on its own, the small ones too, and what belongs together stays connected in your words.",
          "A question is worth asking when the answers lead to different games and you cannot tell which one they mean. The one that decides most comes first. What you ask next follows from what they just said.",
          "Nobody is asked for a genre, a camera, a difficulty or a number of players from a list. Ask about this game: a moment in it, what it feels like, who one is, what must never happen.",
          "Every proposal is a small scene one sees at once, each leads somewhere else, and at least one is better than what they would have thought of.",
          "Who writes a page has decided much: ask nothing they answered. Who is tired of questions, says that you decide or wants a surprise gets no more of them.",
          "Two wishes that fight each other: find the game in which both are true, or ask which one matters more.",
        ],
        ...(may > 0
          ? { questions: `up to ${Math.min(3, may)} now, none is fine` }
          : { questions: "None any more. Say that it is clear" }),
        ...last,
        schema: z.toJSONSchema(Listening, { io: "input" }),
      });
    },
    (a) => reviewListening(a, v, tries > 2),
  );
}
function conceptFor(v: Vision, direction: unknown, ask: Asker) {
  return until<Concept>(
    (last) =>
      ask("listener", {
        task: "Tell the customer what game this becomes, short enough to read in half a minute, so that they notice at once if something is meant otherwise.",
        ...known(v),
        ...(direction ? { whatWeWantToMake: direction } : {}),
        weDecide: [
          ...v.ours.map((o) =>
            o.surprise ? `${o.ask} (surprise them)` : o.ask,
          ),
          ...v.open,
        ],
        mind: [
          "The first sentence is the collapsed preview: describe the player's action, goal and twist in at most 18 words. Put backstory later.",
          "Aim for three short sentences, one idea each. Put the playable goal and hook first. Prefer at most three important decisions and two useful dials. Keep every explicit customer requirement even when more space is needed.",
          "sentences: who one is, what one does, where, what goes wrong, what one does together, how it goes on. As one sees it while playing. Everything they said is in there or follows from it.",
          "decided: only what they did not say and what makes it this game and no other. Say it openly as ours, they may refuse each one. Nothing they said stands here.",
          "The unusual in it is what they should feel, in words somebody of twelve understands.",
          "Where they want a surprise, say that one waits there and not what it is.",
          "dials: what there can be more or less of, felt while playing. None is fine.",
        ],
        ...last,
        schema: z.toJSONSchema(Concept, { io: "input" }),
      }),
    (a) => reviewConcept(a, v),
  );
}

/** Takes in what was understood. What the customer said is never overwritten by us. */
export function absorb(v: Vision, l: Listening): Vision {
  const next = structuredClone(v);
  for (const h of l.heard) {
    const item: Item = { ...h, from: "said" };
    const at = next.items.findIndex((i) => i.id === h.id);
    if (at >= 0) next.items[at] = item;
    else next.items.push(item);
  }
  next.imagines = l.imagines;
  next.asides = [...new Set([...next.asides, ...l.asides])];
  next.against = l.against;
  return next;
}
const clean = (own: string, most: number) =>
  own
    .replace(/[<>\r\t]+/g, " ")
    .replace(/ {2,}/g, " ")
    .trim()
    .slice(0, most);
const Back = z.object({
  answers: z
    .record(
      z.string(),
      z.object({
        picks: z.array(z.string()).max(1).optional(),
        own: z.string().max(4000).optional(),
      }),
    )
    .optional(),
  turned: z.record(z.string(), z.enum(["more", "less"])).optional(),
  /** Points of the concept: yes, exactly, or no, not that. */
  points: z.record(z.string(), z.enum(["yes", "no"])).optional(),
  /** What should be different, in their words. */
  say: z.string().max(4000).optional(),
});
/** Takes in what the page sent back. What was never shown is left out. */
export function answered(
  v: Vision,
  input: unknown,
): { vision: Vision; news: boolean; any: boolean } {
  const back = Back.safeParse(input);
  if (!back.success) return { vision: v, news: false, any: false };
  const next = structuredClone(v);
  const { answers = {}, turned = {}, points = {}, say = "" } = back.data;
  let news = false;
  let any = false;
  for (const q of v.asked) {
    const a = answers[q.id];
    if (!a) continue;
    const own = clean(a.own ?? "", 600);
    const pick = [...q.options, ...always(v)].find(
      (o) => o.id === a.picks?.[0],
    );
    const now = own ? { own } : pick ? { picks: [pick.id] } : undefined;
    any ||= Boolean(now);
    if (JSON.stringify(now) === JSON.stringify(v.answers[q.id])) continue;
    news = true;
    if (now) next.answers[q.id] = now;
    else delete next.answers[q.id];
    const mine = `a-${q.id}`.slice(0, 31);
    next.items = next.items.filter((i) => i.id !== mine);
    if (now) {
      next.ours = next.ours.filter((o) => o.ask !== q.ask);
      next.open = next.open.filter((o) => o !== q.ask);
    }
    if (own)
      next.items.push({
        id: mine,
        // Two words only make sense next to the question.
        what: own.split(" ").length < 4 ? `${q.ask} ${own}` : own,
        force: "wish",
        from: "said",
        words: own,
      });
    else if (pick && pick.id !== "surprise" && pick.id !== "other")
      next.items.push({
        id: mine,
        what: pick.say,
        force: "wish",
        from: "picked",
      });
    else if (pick?.id === "surprise")
      next.ours.push({ ask: q.ask, surprise: true });
  }
  for (const d of v.concept?.dials ?? []) {
    const way = turned[d.id];
    if (!way) continue;
    any = true;
    next.items = next.items.filter((i) => i.id !== `d-${d.id}`.slice(0, 31));
    next.items.push({
      id: `d-${d.id}`.slice(0, 31),
      what: d[way].say,
      force: "wish",
      from: "picked",
    });
  }
  for (const p of v.concept?.decided ?? []) {
    const verdict = points[p.id];
    if (!verdict) continue;
    any = true;
    if (verdict === "no") {
      next.refused.push(p.what);
      news = true;
    } else
      next.items = [
        ...next.items.filter((i) => i.id !== p.id),
        {
          id: p.id,
          what: p.what,
          force: "wish",
          from: "confirmed",
          because: p.because,
        },
      ];
  }
  const more = clean(say, 4000);
  if (more) {
    next.words.push(more);
    news = any = true;
  }
  return { vision: next, news, any };
}

/** What the page shows: never where a proposal comes from. */
export const shownOf = (v: Vision): Omit<Round, "round" | "minutes"> => {
  const view = (q: Question) => ({
    id: q.id,
    ask: q.ask,
    why: q.why,
    own: q.own,
    options: [...q.options, ...always(v)].map(({ id, label, say }) => ({
      id,
      label,
      say,
    })),
    changed: Object.fromEntries(
      [...q.options, ...always(v)].map((o) => [o.id, o.changed]),
    ),
  });
  const c = v.concept;
  return {
    questions: v.asked
      // While we still ask, only what is new. Later every answer can be changed.
      .filter(
        (q) =>
          c ||
          !(
            q.id in v.answers ||
            v.open.includes(q.ask) ||
            v.ours.some((o) => o.ask === q.ask)
          ),
      )
      .map(view),
    answers: v.answers,
    ...(c
      ? {
          sentences: c.sentences,
          dials: c.dials.map((d) => ({
            id: d.id,
            label: d.label,
            more: d.more.changed,
            less: d.less.changed,
          })),
          points: c.decided.map(({ id, what, because }) => ({
            id,
            what,
            because,
          })),
        }
      : {}),
  };
};
/** Shows something and brings back the answer. Undefined: nobody was there. */
export type Show = (
  round: Omit<Round, "round" | "minutes">,
) => Promise<unknown>;

type Talking = {
  ask: Asker;
  /** What reading real games of this kind found out so far. */
  found?: () => unknown;
  show?: Show;
  /** Keeps every step, so that nobody is asked twice after a restart. */
  keep: (v: Vision) => void;
  note?: (text: string) => void;
};
const over = (error: unknown) => {
  const { message } = error as Error;
  // Money and time are over for everything, not only for this.
  return (
    !message.startsWith("No usable answer") &&
    /budget|token|time|limit|exhausted|abort/i.test(message)
  );
};
/** Listens, asks, listens again, until it is clear or nobody wants more. */
export async function understandCustomer(
  v: Vision,
  o: Talking,
  most = talking.rounds,
): Promise<Vision> {
  if (process.env.RISEBRICK_COMPACT_PLAN === "1") most = Math.min(most, 1);
  let here = Boolean(o.show);
  // Asked before a restart and not answered yet.
  let waiting = v.asked.filter(
    (q) =>
      here &&
      !v.answers[q.id] &&
      !v.open.includes(q.ask) &&
      !v.ours.some((x) => x.ask === q.ask),
  );
  for (let round = 0; ; round++) {
    if (!waiting.length) {
      const compact = process.env.RISEBRICK_COMPACT_PLAN === "1";
      const may = here && round < most ? Math.min(compact ? 2 : 3, talking.questions - v.asked.length) : 0;
      let l: Listening;
      try {
        l = await listen(v, o.ask, o.found?.(), may);
      } catch (error) {
        if (over(error)) throw error;
        // Their words stand, whether or not somebody took them apart.
        o.note?.("Listening failed: " + (error as Error).message.slice(0, 200));
        return v;
      }
      v = absorb(v, l);
      if (may <= 0 || !l.ask.length) {
        v.open.push(...l.ask.map((q) => q.ask));
        o.keep(v);
        return v;
      }
      v.asked.push(...l.ask);
      v.rounds++;
      o.keep(v);
      waiting = l.ask;
    }
    const back = await o.show!(shownOf(v));
    if (back === undefined) here = false;
    const { vision, any } = answered(v, back);
    v = vision;
    const left = waiting.filter((q) => !v.answers[q.id]).map((q) => q.ask);
    waiting = [];
    if (back === undefined) v.open.push(...left);
    else v.ours.push(...left.map((ask) => ({ ask, surprise: false })));
    o.keep(v);
    // Whoever leaves every question to us does not want the next ones.
    if (!any) return v;
    // A selected option already carries a complete wish. Re-read only new prose,
    // a rejected set of options or a contradiction that needs interpretation.
    if (process.env.RISEBRICK_COMPACT_PLAN === "1" &&
        !v.against.some(a => !a.settled) &&
        Object.values(v.answers).every(a => !a.own && !a.picks?.includes("other"))) return v;
  }
}
/**
 * The customer reads what game it becomes and may refuse single decisions. Only
 * what they object to is thought about again. Nobody has to answer.
 */
export async function agree<D>(
  v: Vision,
  direction: D,
  o: Talking & {
    /** Changes the direction after an objection, and nothing else in it. */
    revise: (direction: D, v: Vision) => Promise<D>;
  },
): Promise<{ vision: Vision; direction: D }> {
  for (let i = 0; !v.approved; i++) {
    if (!o.show) v.approved = "away";
    else if (i === talking.concepts)
      // They were heard three times, a fourth description holds them up.
      v.approved = "seen";
    else {
      v.concept = await conceptFor(v, direction, o.ask);
      o.keep(v);
      const back = await o.show(shownOf(v));
      const { vision, news } = answered(v, back);
      v = vision;
      if (back === undefined) v.approved = "away";
      else if (!news) v.approved = "seen";
      else {
        delete v.concept;
        o.keep(v);
        v = await understandCustomer(v, o, 1);
        direction = await o.revise(direction, v);
      }
    }
  }
  for (const d of v.concept?.decided ?? [])
    if (!v.items.some((i) => i.id === d.id) && !v.refused.includes(d.what))
      v.items.push({ ...d, force: "wish", from: "assumed" });
  o.keep(v);
  return { vision: v, direction };
}

/** What nobody may forget when the game is done, in the words it came in. */
export const criteriaOf = (v: Vision): z.infer<typeof Criterion>[] =>
  v.items
    .filter((i) => i.from !== "assumed")
    .map((i) => ({
      id: `c-${i.id}`.slice(0, 40),
      what: (i.force === "never"
        ? `Not in this game: ${i.what}`
        : i.what
      ).slice(0, 400),
      from: (i.words ?? i.what).slice(0, 400),
    }));
/** A later wish is a message like the first one. */
export function wished(v: Vision, wish: string): Vision {
  const next = structuredClone(v);
  next.words.push(wish.trim());
  next.items.push({
    id: `later-${next.words.length}`,
    what: wish.trim().slice(0, 300),
    force: "must",
    from: "said",
    words: wish.trim().slice(0, 600),
  });
  return next;
}
/** The notebook page for whoever builds and whoever judges. */
export function tellVision(v: Vision) {
  const of = (f: (i: Item) => boolean) =>
    v.items.filter(f).map((i) => `${i.id}: ${i.what}`);
  const said = (force: Item["force"]) =>
    of((i) => i.from === "said" && i.force === force);
  const all = {
    theyWrote: v.words,
    must: said("must"),
    wish: said("wish"),
    never: said("never"),
    tookFromUs: of((i) => i.from === "picked"),
    agreedTo: of((i) => i.from === "confirmed"),
    refused: v.refused,
    contradictions: v.against.map(
      (a) => a.what + (a.settled ? ` Solved: ${a.settled}` : " Not solved"),
    ),
    onlyOurAssumption: [
      ...of((i) => i.from === "assumed"),
      ...(v.imagines ? [`What we believe they see: ${v.imagines}`] : []),
    ],
    leftToUs: v.ours.map((x) => x.ask + (x.surprise ? " (surprise them)" : "")),
  };
  return {
    note: "must, wish, never, tookFromUs and agreedTo are the customer's. onlyOurAssumption may be changed when something better serves what they imagine, and is never told to anybody as their wish.",
    ...Object.fromEntries(
      Object.entries(all).filter(([, list]) => list.length),
    ),
  };
}
