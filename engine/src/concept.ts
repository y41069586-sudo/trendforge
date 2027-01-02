import "./exact.ts";
import { type Sense, sameShape, understoodFor } from "./mind.ts";
import { z } from "zod";
import { loadAbilities } from "./abilities.ts";
import { verdictsFor } from "./bar.ts";
import { reviewRound, Round as Again } from "./essence.ts";
import { craftFor } from "./techniques.ts";
import {
  bare,
  doings,
  same,
  saying,
  sells,
  studied,
  terms,
  thinking,
  type Studied,
} from "./brain.ts";
import { languageOf, type Language } from "./interview.ts";
import { loadLibrary } from "./library.ts";
import {
  Law,
  overlap,
  personally,
  reachOf,
  reviewLaw,
  reviewSparks,
  sparkRequest,
  type Spark,
  type Sparks,
} from "./spark.ts";
import { isFear, readTone } from "./style.ts";

/**
 * Three ideas for one wish, before anything is built. A model invents them, the
 * checks here only refuse what is empty, copied, alike or against the wish. They
 * cannot tell whether an idea is good: that is up to the critic and the customer.
 */
const line = (min: number, max: number) => z.string().trim().min(min).max(max);
export const moods = [
  "playful",
  "cosy",
  "tense",
  "scary",
  "epic",
  "wild",
  "mysterious",
] as const;
export const cameras = [
  "behind",
  "shoulder",
  "first-person",
  "above",
  "side",
  "vehicle",
  "fixed",
] as const;
export const bonds = [
  "alone",
  "beside",
  "helping",
  "trading",
  "teams",
  "rivals",
  "one-against-all",
  "secret-roles",
] as const;
export const Concept = z.strictObject({
  title: line(2, 40).describe("Working title, invented"),
  pitch: line(20, 200).describe("One sentence"),
  audience: line(10, 160).describe("Who plays this and in which mood"),
  mood: z.enum(moods),
  act: z.enum(doings).describe("What players do most of the time"),
  camera: z.enum(cameras),
  together: z.enum(bonds).describe("How players relate to each other"),
  players: z.strictObject({
    min: z.int().min(1).max(50),
    max: z.int().min(1).max(50),
  }),
  core: z.strictObject({
    seconds: z.int().min(1).max(60).describe("How often it repeats"),
    action: line(20, 240).describe("What the hands do"),
    feels: line(20, 240).describe("Why it feels good without any reward"),
    skill: line(20, 200).describe("What somebody who practised does better"),
  }),
  start: z
    .array(z.strictObject({ at: z.int().min(0).max(30), what: line(10, 180) }))
    .min(3)
    .max(6)
    .describe("The first 30 seconds, second by second"),
  law: Law.optional().describe(
    "The one rule that makes this game one of a kind. Needed where sparks are given",
  ),
  round: Again.optional().describe(
    "What comes back again and again. Needed where sparks are given",
  ),
  special: line(30, 220).describe("The one sentence told to a friend"),
  surprise: line(30, 260).describe("The moment somebody would film"),
  back: z
    .strictObject({
      today: line(15, 180),
      tomorrow: line(15, 180),
      week: line(15, 180),
    })
    .describe("Reasons to come back"),
  social: line(20, 220).describe("What players live through with each other"),
  look: z.strictObject({
    place: line(15, 200).describe(
      "Where it is and what stands there. No word about style, blocks, thickness or toys unless the customer said it: how it looks is decided by the art director afterwards",
    ),
    light: line(8, 140),
    colours: z
      .array(
        z.strictObject({
          name: line(3, 40),
          hex: z.string().regex(/^#[0-9a-f]{6}$/),
        }),
      )
      .length(3),
    hero: line(10, 180).describe("Main figure or main object"),
    icon: line(15, 200).describe("What the icon shows, all of it in the game"),
  }),
  sale: z
    .strictObject({
      items: z
        .array(z.strictObject({ what: line(5, 140), gives: z.enum(sells) }))
        .min(1)
        .max(4),
      fair: line(15, 200),
    })
    .nullable()
    .describe("null if the customer wants no shop"),
  distance: z.strictObject({
    taken: z
      .array(line(8, 160))
      .max(4)
      .describe("Mechanics that work like in existing games"),
    fresh: z.array(line(8, 160)).min(2).max(6),
  }),
  risk: z.strictObject({
    what: line(20, 220),
    test: line(20, 220).describe("How to find out early and cheaply"),
  }),
  engine: z.strictObject({
    has: z.array(z.string()).min(1).max(16).describe("Ids from buildingBlocks"),
    write: z
      .array(
        z.strictObject({
          what: line(15, 200),
          size: z.enum(["small", "medium", "large"]),
        }),
      )
      .max(5)
      .describe("What does not exist yet"),
  }),
  wishes: z
    .array(
      z.strictObject({
        wish: line(2, 200).describe("Exact words of the customer"),
        how: line(8, 200),
      }),
    )
    .min(1)
    .max(14),
  ours: z
    .array(
      z.strictObject({
        what: line(20, 300),
        because: line(10, 400),
        by: z.array(z.string()).max(5),
      }),
    )
    .max(6)
    .optional()
    .describe("What the studio added after playing it in its mind"),
});
/** What a designer fills in. Additions come later and from somebody else. */
const asked = () => {
  const schema = z.toJSONSchema(Concept, { io: "input" });
  delete schema.properties?.ours;
  return schema;
};
export type Concept = z.infer<typeof Concept>;

/** What makes a good game. Designers, critics and human testers share it. */
export const goodGame = {
  "first-minute":
    "Title and icon alone say what you do, what you get and what you show off. A strange premise that needs explaining fails here. Understood without text, something funny to do within seconds. The first reward comes fast, the next goal is visible.",
  core: "Fun even without rewards. Every input gets movement, sound and effect at once. Practice pays off.",
  again:
    "It is a game and no film: a round comes back within minutes, chance, people and choices make it another one, losing is quick and funny and starts the next try. People see their own figure among others.",
  return:
    "Always a near, a middle and a far goal. Something of your own to show. Other players make it better, not just fuller.",
  look: "A clear landmark from the start. Calm ground, colour on what matters, something large in the distance. One mood and one art direction throughout, chosen for this idea. Nothing stands around by chance.",
  sale: "Fair, easy to understand, nothing blocks play without paying.",
  share: "At least one moment you would send to a friend.",
} as const;
type Point = keyof typeof goodGame;
const points = Object.keys(goodGame) as [Point, ...Point[]];
const never =
  "Out if it feels like a copy, empty, arbitrary, unfair, or if nobody knows what to do after a minute.";

export const Critique = z.strictObject({
  concepts: z
    .array(
      z.strictObject({
        n: z.int().min(1).max(3),
        points: z
          .array(
            z.strictObject({
              point: z.enum(points),
              verdict: z.enum(["strong", "ok", "weak"]),
              because: line(20, 260),
            }),
          )
          .length(points.length),
      }),
    )
    .length(3),
  weakest: z.int().min(1).max(3),
  because: line(30, 400).describe("Why this one goes"),
  better: line(30, 400).describe("What its replacement has to do better"),
});
export type Critique = z.infer<typeof Critique>;

/** Everything the customer said: the idea with its answers, then later wishes. */
export type Wish = {
  said: string[];
  /** Name of a game the prompt mentions. It must not come back. */
  named?: string;
};

const count: Record<string, number> = {
  zweit: 2,
  dritt: 3,
  viert: 4,
  two: 2,
  three: 3,
  four: 4,
  zwei: 2,
  drei: 3,
  vier: 4,
};
const forShop =
  /^(?:shops?|laden|läden|stores?|k[aä]uf\w*|verkauf\w*|robux|monetari\w*|bezahl\w*|purchases?|payments?)$/;
const running =
  /(?<![\p{L}])(?:führ(?:e|en|st|t)|leiten?|leitet|betreib\p{L}*|verwalt\p{L}*|(?:run|manage|own)(?:s|ning)? (?:a|an|my|our|the|your))(?![\p{L}])/iu;
const deciding =
  /entscheid|wähl|aussuch|bestimm|preis|einkauf|kauf|speisekarte|menü|einstell|anheuer|decide|choose|pick|price|\bbuy|menu|hire/iu;
const forFear = /^(?:horror|grusel\w*|scary|creepy|jumpscares?|angst)$/;
const forFight =
  /^(?:kampf|kämpf\w*|kämpfe|gewalt|waffen?|fight\w*|combat|weapons?|violence)$/;
/** What a wish rules out and asks for, as far as words can tell. */
export function limits({ said, named }: Wish) {
  const no = new Set<string>();
  const want = new Set<string>();
  const without =
    /(?:^|[^\p{L}])(?:ohne|kein(?:e|en|em|er|es)?|without|no|not)\s+(?:(?:ein|eine|einen|any|a)\s+)?([\p{L}-]{3,})(?:\s+(?:und|oder|and|or)\s+(?!ohne|kein|without|no\b)([\p{L}-]{3,}))?/giu;
  let players:
    | { min: number; max: number; exact?: boolean; most?: boolean }
    | undefined;
  let fear = false,
    calm = false;
  for (const raw of said) {
    const text = raw
      .toLowerCase()
      .replace(thinking, ", ")
      .replace(/pay[- ]?(?:to|2)[- ]?win/g, " ")
      .replace(/[„“”"'’]/g, " ");
    const out = [...text.matchAll(without)]
      .flatMap((m) => [m[1], m[2]])
      .filter((w): w is string => !!w && terms(w).want.length > 0);
    const t = terms(text);
    const title = new Set(named ? terms(named).want : []);
    for (const w of t.want) {
      if (out.includes(w) || title.has(w)) continue;
      want.add(w);
      // A later wish beats an earlier one.
      for (const old of [...no]) if (same(old, w) >= 0.8) no.delete(old);
    }
    for (const w of out) {
      no.add(w);
      for (const old of [...want]) if (same(old, w) >= 0.8) want.delete(old);
    }
    const range =
      /(\d+)\s*(?:bis|to|-|–)\s*(\d+)\s*(?:spieler|players|leute|people)/.exec(
        text,
      );
    const some =
      /\bzu (zweit|dritt|viert)\b/.exec(text) ??
      /\b(\d+|two|three|four|zwei|drei|vier)[- ](?:spieler|players?|leute|people|freunde|friends)\b/.exec(
        text,
      );
    if (range) players = { min: +range[1], max: +range[2], exact: true };
    else if (some) {
      const n = count[some[1]] ?? +some[1];
      // "At most 8" is a ceiling, "for 8" is a number that has to fit in.
      const most =
        /(?:höchstens|maximal|max\.?|bis zu|nicht mehr als|up to|at most|no more than)\s*$/.test(
          text.slice(0, some.index),
        );
      players = { min: n, max: n, ...(most ? { most } : {}) };
    } else if (/\b(?:solo|single[- ]?player|allein|alone)\b/.test(text))
      players = { min: 1, max: 1 };
    if (/grusel|horror|scar[iy]|creepy|unheimlich/.test(text) || t.want.length)
      fear =
        ![...no].some((w) => forFear.test(w)) &&
        (fear ||
          isFear(readTone(raw)) ||
          /grusel|horror|scar[iy]|creepy|unheimlich/.test(text));
    // "In a quiet moment one repairs" speaks of a moment, not of a quiet game.
    calm ||= /\bruhig|gemütlich|entspann|\bcosy|\bcozy|\bcalm|relax/.test(
      text.replace(
        /\b(?:ruhig\w*|calm|quiet|relaxed)\s+(?:moment|minute|augenblick|sekunde|phase|stelle|second|spot)\w*/g,
        " ",
      ),
    );
  }
  return {
    no: [...no],
    want: [...want].filter((w) => !/^(?:spiel|game|roblox)/.test(w)),
    noShop: [...no].some((w) => forShop.test(w)),
    noFear: [...no].some((w) => forFear.test(w)),
    noFight: [...no].some((w) => forFight.test(w)),
    fear,
    calm: calm && !fear,
    players,
  };
}

/** Words of a text the customer said no to. */
export function touches(text: string, wish: Wish) {
  const l = limits(wish);
  const used = terms(text).want;
  return [
    ...l.no.flatMap((no) => used.filter((w) => same(no, w) >= 0.6)),
    ...(l.noShop ? used.filter((w) => forShop.test(w)) : []),
    ...(l.noFight ? used.filter((w) => forFight.test(w)) : []),
    ...(l.noFear ? used.filter((w) => forFear.test(w)) : []),
  ].filter((w, i, all) => all.indexOf(w) === i);
}

/** Phrases that sound like a game and say nothing. */
export const filler =
  /spannend\w*|aufregend\w*|episch\w*|einzigartig\w*|unvergesslich\w*|fesselnd\w*|atemberaubend\w*|immersiv\w*|mitreißend\w*|jede menge spaß|für jeden (?:etwas|was) dabei|endlose (?:möglichkeiten|stunden)|tauch\w* (?:ein|ab) in|nächste(?:s|n)? level|magische(?:s|n)? erlebnis|abwechslungsreich\w*|vielfältig\w*|\b(?:exciting|epic|unique|immersive|thrilling|unforgettable|engaging|breathtaking|captivating|endless (?:fun|possibilities|hours)|something for everyone|dive into|next level|action-packed)\b/giu;
/** Who pays must not win against others. */
const unfair = new Set(["power", "weapon", "admin", "troll"]);
const unfairInContest = new Set(["speed", "multiplier", "luck", "skip"]);
const contests = new Set(["teams", "rivals", "one-against-all"]);

/** Everything a player would read or see, without what only explains. */
const shown = (c: Concept) =>
  [
    c.title,
    c.pitch,
    c.core.action,
    c.core.feels,
    c.core.skill,
    ...c.start.map((s) => s.what),
    c.special,
    c.surprise,
    c.back.today,
    c.back.tomorrow,
    c.back.week,
    c.social,
    c.look.place,
    c.look.light,
    c.look.hero,
    c.look.icon,
    ...(c.sale?.items.map((i) => i.what) ?? []),
  ].join(". ");
const all = (c: Concept) =>
  [
    shown(c),
    c.audience,
    c.sale?.fair ?? "",
    ...c.distance.taken,
    ...c.distance.fresh,
    c.risk.what,
    c.risk.test,
    ...c.engine.write.map((w) => w.what),
    ...c.wishes.map((w) => w.how),
    ...(c.law
      ? [c.law.rule, c.law.without, ...c.law.follows.map((f) => f.how)]
      : []),
    ...(c.round
      ? [
          c.round.goes,
          ...c.round.dealt,
          c.round.lost,
          c.round.keeps,
          c.round.shown,
          c.round.others,
        ]
      : []),
  ].join(". ");
const heart = (c: Concept) =>
  new Set(
    terms(
      [
        c.pitch,
        c.core.action,
        c.core.feels,
        c.special,
        c.surprise,
        ...c.start.map((s) => s.what),
      ].join(". "),
    ).want,
  );
/** 0 to 1: how much of the smaller idea is told with the words of the other. */
export function alike(a: Concept, b: Concept, given: string[] = []) {
  const own = (c: Concept) =>
    [...heart(c)].filter((w) => !given.some((g) => same(g, w) >= 0.6));
  const [x, y] = [own(a), own(b)].sort((p, q) => p.length - q.length);
  if (!x.length) return 1;
  return x.filter((w) => y.some((v) => same(v, w) >= 0.8)).length / x.length;
}
export const tooAlike = 0.45;
const differs = (a: Concept, b: Concept) =>
  a.act !== b.act || a.camera !== b.camera || a.together !== b.together;

/** Titles of real games in a concept. Single common words count only as a title. */
export function realNames(c: Concept, games: Studied[] = studied()) {
  const text = all(c);
  const title = bare(c.title);
  const found = new Set<string>();
  for (const g of games) {
    const name = bare(g.title);
    if (name.length < 4) continue;
    if (title === name) found.add(g.title);
    const words = name.split(" ");
    if (words.length < 2 || !text.toLowerCase().includes(words[0])) continue;
    // Written like a name: "Blade Ball", not "a ball and a blade".
    const written = words.map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
    if (text.includes(written)) found.add(g.title);
  }
  return [...found];
}

const systems = () => [
  ...loadLibrary().keys(),
  ...loadAbilities().map((a) => a.id),
];
/** What is wrong with one concept, apart from the others. */
export function reviewConcept(
  answer: unknown,
  wish: Wish,
): { findings: string[]; concept?: Concept } {
  const parsed = Concept.safeParse(answer);
  if (!parsed.success)
    return {
      findings: parsed.error.issues.map(
        (i) => i.path.join(".") + ": " + i.message,
      ),
    };
  const c = parsed.data;
  const findings: string[] = [];
  const l = limits(wish);
  const said = wish.said.join("\n");
  const flat = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^\p{L}\d]+/gu, " ")
      .trim();
  const language = languageOf(wish.said[0]);
  if (languageOf(all(c)) !== language)
    findings.push(
      `Write in the language of the customer (${language === "de" ? "German" : "English"})`,
    );

  const quotes = c.wishes.map((w) => flat(w.wish));
  for (const [i, q] of quotes.entries())
    if (!flat(said).includes(q))
      findings.push(
        `wishes.${i}.wish: "${c.wishes[i].wish}" is not what the customer wrote. Quote exactly`,
      );
  // Whoever runs a place decides something. Without it only the work is left of
  // the wish, and "they run it together" repeats the sentence.
  if (running.test(said)) {
    const at = c.wishes.findIndex((w) => running.test(w.wish));
    if (at >= 0 && !deciding.test(c.wishes[at].how))
      findings.push(
        `wishes.${at}.how: the customer wants to run something. Say what players decide themselves, like what is on the menu, what it costs, what is bought or who is hired`,
      );
  }
  const quoted = quotes.join(" ").split(" ");
  const lost = [...l.want, ...l.no].filter((w) =>
    w.split("-").some((part) => !quoted.includes(part)),
  );
  if (lost.length)
    findings.push(
      `wishes: nothing says what happens to these words of the customer: ${lost.join(", ")}`,
    );
  if (l.noShop && c.sale)
    findings.push("sale: the customer wants no shop, use null");
  if (l.noFight && c.act === "fight")
    findings.push("act: the customer wants no fighting");
  if (l.noFear && c.mood === "scary")
    findings.push("mood: the customer wants no horror");
  if (l.fear && c.mood !== "scary")
    findings.push("mood: the customer asked for something scary");
  if (l.calm && !["cosy", "playful", "mysterious"].includes(c.mood))
    findings.push("mood: the customer asked for something calm");
  const used = terms(shown(c)).want;
  for (const no of l.no) {
    const hit = used.find((w) => same(no, w) >= 0.6);
    if (hit) findings.push(`"${hit}" is in the game, but the customer said no`);
  }
  if (c.players.min > c.players.max)
    findings.push("players: min is larger than max");
  if (l.players) {
    const { min, max, exact, most } = l.players;
    if (
      most
        ? c.players.max > max
        : exact
          ? c.players.min !== min || c.players.max !== max
          : c.players.min > min || c.players.max < max
    )
      findings.push(
        `players: the customer said ${most ? "at most " : ""}${min === max ? min : `${min} to ${max}`}`,
      );
  }
  if (c.players.max === 1 && c.together !== "alone")
    findings.push("together: there is only one player");

  if (c.start[0].at > 2) findings.push("start: nothing happens at the start");
  if (c.start[1].at > 10)
    findings.push("start: the player waits more than ten seconds");
  if (c.start.some((s, i) => i > 0 && s.at <= c.start[i - 1].at))
    findings.push("start: the seconds have to rise");
  const hollow = [...new Set(all(c).match(filler) ?? [])];
  if (hollow.length)
    findings.push(
      `Empty words: ${hollow.join(", ")}. Say what happens instead`,
    );
  if (new Set(Object.values(c.back).map(flat)).size < 3)
    findings.push("back: today, tomorrow and next week need their own reasons");
  if (new Set(c.look.colours.map((x) => x.hex)).size < 3)
    findings.push("look.colours: three different colours");

  for (const { gives, what } of c.sale?.items ?? [])
    if (
      unfair.has(gives) ||
      (contests.has(c.together) && unfairInContest.has(gives))
    )
      findings.push(
        `sale: "${what}" lets people pay to win (${gives}) where players compete`,
      );
  const names = realNames(c);
  if (wish.named && flat(all(c)).includes(flat(wish.named)))
    names.push(wish.named);
  if (names.length)
    findings.push(`Names of real games: ${[...new Set(names)].join(", ")}`);

  const known = systems();
  const unknown = c.engine.has.filter((id) => !known.includes(id));
  if (unknown.length)
    findings.push(`engine.has: no such building block: ${unknown.join(", ")}`);
  // Being honest about the work: the library has no main play for these.
  if (!saying(c.act) && c.act !== "story" && !c.engine.write.length)
    findings.push(
      `engine.write: the library cannot play "${c.act}" yet, say what has to be written`,
    );
  return { findings, concept: c };
}

/** Checks a set. The findings name concepts by their number in the answer. */
export function reviewConcepts(
  answer: unknown,
  wish: Wish,
  size: number,
  earlier: Concept[] = [],
  sparks?: Spark[],
) {
  const list = (answer as { concepts?: unknown } | null)?.concepts;
  if (!Array.isArray(list) || list.length !== size)
    return { findings: [`Return {"concepts": […]} with exactly ${size}`] };
  const reviews = list.map((c) => reviewConcept(c, wish));
  const findings = reviews.flatMap((r, i) =>
    r.findings.map((f) => `Concept ${i + 1}: ${f}`),
  );
  const concepts = reviews.flatMap((r) => (r.concept ? [r.concept] : []));
  if (concepts.length < size) return { findings };
  if (sparks) {
    concepts.forEach((c, i) => {
      for (const f of [
        ...reviewRound(c.round, c, wish.said),
        ...reviewLaw(c.law, sparks, shown(c)),
      ])
        findings.push(`Concept ${i + 1}: ${f}`);
    });
    findings.push(...sameShape(concepts.map((c) => c.round)));
    if (new Set(concepts.map((c) => c.law?.spark)).size < size)
      findings.push("law.spark: every concept grows from another spark");
  }
  findings.push(...sameIdea(concepts, wish, earlier));
  return { findings, concepts };
}
function sameIdea(concepts: Concept[], wish: Wish, earlier: Concept[]) {
  const given = limits(wish).want;
  const findings: string[] = [];
  concepts.forEach((a, i) => {
    concepts.slice(i + 1).forEach((b, k) => {
      const pair = `Concepts ${i + 1} and ${i + k + 2}`;
      if (!differs(a, b))
        findings.push(
          `${pair} share act, camera and together. At least one has to differ, and the game with it`,
        );
      if (alike(a, b, given) >= tooAlike)
        findings.push(`${pair} are the same idea in other colours`);
    });
    for (const old of earlier)
      if (alike(a, old, given) >= tooAlike || bare(a.title) === bare(old.title))
        findings.push(`Concept ${i + 1} is "${old.title}" again`);
  });
  return findings;
}
/** A mixture has to carry something of each parent. */
export function reviewMix(
  answer: unknown,
  wish: Wish,
  parents: Concept[],
): { findings: string[]; concepts?: Concept[] } {
  const result = reviewConcepts(answer, wish, 1);
  const made = result.concepts?.[0];
  if (!made) return result;
  const mine = [...heart(made)];
  for (const p of parents) {
    const own = [...heart(p)].filter(
      (w) => !parents.some((q) => q !== p && heart(q).has(w)),
    );
    if (mine.filter((w) => own.some((o) => same(o, w) >= 0.8)).length < 4)
      result.findings.push(`Nothing of "${p.title}" is left in it`);
  }
  return result;
}

const score = { strong: 2, ok: 1, weak: 0 };
export function reviewCritique(answer: unknown, wish?: Wish) {
  const parsed = Critique.safeParse(answer);
  if (!parsed.success)
    return {
      findings: parsed.error.issues.map(
        (i) => i.path.join(".") + ": " + i.message,
      ),
    };
  const critique = parsed.data;
  const findings: string[] = [];
  const reasons = [
    ...critique.concepts.flatMap((c) => c.points.map((p) => p.because)),
    critique.because,
    critique.better,
  ].join("\n");
  if (wish && languageOf(reasons) !== languageOf(wish.said[0]))
    findings.push("The customer reads these reasons. Write in their language");
  if (new Set(critique.concepts.map((c) => c.n)).size < 3)
    findings.push("Judge each of the three concepts once");
  const sums = critique.concepts.map((c) => {
    if (new Set(c.points.map((p) => p.point)).size < points.length)
      findings.push(`Concept ${c.n}: judge every point once`);
    if (c.points.every((p) => p.verdict === "strong"))
      findings.push(`Concept ${c.n}: no idea on paper is strong everywhere`);
    return {
      n: c.n,
      sum: c.points.reduce((s, p) => s + score[p.verdict], 0),
    };
  });
  const least = Math.min(...sums.map((s) => s.sum));
  if (sums.find((s) => s.n === critique.weakest)?.sum !== least)
    findings.push(
      "weakest: another concept has worse verdicts. Correct one of the two",
    );
  return { findings, critique };
}

/** What the engine can already do, short enough to read before every idea. */
export function buildingBlocks() {
  const first = (s: string) => s.split(/(?<=\.) /)[0];
  return {
    systems: Object.fromEntries(
      [...loadLibrary()].map(([id, s]) => [id, first(s.summary)]),
    ),
    abilities: Object.fromEntries(loadAbilities().map((a) => [a.id, a.say])),
    mainPlay: {
      ready: doings.filter((d) => saying(d)),
      insideRooms: ["story"],
      missing: doings.filter((d) => !saying(d) && d !== "story"),
    },
  };
}
const rules = [
  "Write every text in the language of the customer. Short, concrete sentences, nothing a poster would say.",
  "Name things, numbers and movements. 'Exciting adventures' is an error, 'the egg cracks if you land hard' is right.",
  "Quote each wish of the customer exactly and say what becomes of it. A wish also holds if you would do it differently, what they rule out is not in the game.",
  "What the verb of the wish says is what players do. Who runs a restaurant decides about it, who only cooks in it does not run it.",
  "Mechanics, structure and pace of a named game may come close. Names, figures, texts and map are new, and no text mentions a real game.",
  "Nobody pays to win. Random paid items need open odds, avoid them.",
  "Be honest about what has to be written. An idea may need new code, but the core must be testable in a small place first.",
  "For adults who build Roblox games: their players are of all ages, so no gore, gambling or sexual content.",
];
type Facts = unknown;
/** A game for five friends is judged by five friends, not by the charts. */
const forWhom = (wish: Wish) =>
  reachOf(wish.said, wish.named).personal ? { personal: personally } : {};
export function conceptRequest(
  wish: Wish,
  o: {
    size: number;
    facts?: Facts;
    earlier?: Concept[];
    /** Concepts that stay next to the new one. */
    beside?: Concept[];
    /** Concepts the answer grows from. */
    from?: Concept[];
    replace?: { concept: Concept; because: string; better: string };
    /** Rules of their own, found before. Each concept grows from one of them. */
    sparks?: Spark[];
    /** What the wish means, thought through before. */
    sense?: Sense;
    last?: { answer: unknown; findings: string[] };
  },
) {
  const task = o.last
    ? "Correct your answer. Change only what the findings name."
    : o.replace
      ? "Invent one concept that takes the place of the struck one. Do what the critic asks for, with another idea, not with a repaired one."
      : o.from
        ? "Make one concept out of the given ones, as the customer asks. Keep what they liked, let one idea lead, drop what does not serve it. If they follow a law, the new one follows one too, never two. Never glue two games together."
        : "Invent three concepts for this wish like the lead designer of a small, very good studio. Three different games, not one in three colours: another main action, another camera or another relation between the players, and another reason to laugh, shiver or be proud. Start from the moment a player would tell a friend about, then build the smallest loop that leads there again and again. One of the three may be bold.";
  return {
    task,
    customer: wish.said,
    ...(o.sparks
      ? {
          sparks: o.sparks.map((spark, i) => ({ n: i + 1, ...spark })),
          sparkRule:
            "Every concept grows from another one of sparks and says so in law. Its rule comes first, then everything follows from it: what the hands do, what goes wrong, what one wins, what one hears, where the light is. Leave out whatever does not follow. If a spark breaks while you build on it, make its rule simpler, never add a second one.",
        }
      : {}),
    ...(o.sense
      ? {
          ...understoodFor(o.sense),
          mind: "The concept has to give the fantasy with full weight and never become the dull version. Follow the body into every consequence: ground, camera, others, what breaks. Take different shapes for the three where that is possible. Add what makes it better although nobody asked, as long as it grows out of the wish: in wishes stands what the customer said, everything else is your work and you answer for it.",
        }
      : {}),
    ...forWhom(wish),
    ...(o.from ? { from: o.from } : {}),
    ...(o.replace ? { struck: o.replace } : {}),
    ...(o.beside ? { staysBeside: o.beside } : {}),
    ...(o.earlier?.length
      ? {
          alreadyShown: o.earlier.map(({ title, pitch, special }) => ({
            title,
            pitch,
            special,
          })),
        }
      : {}),
    ...(o.facts ? { facts: o.facts } : {}),
    goodGame,
    never,
    learned: verdictsFor("concept", wish.said.join(" ")),
    ...craftFor("concept", wish.said),
    rules,
    buildingBlocks: buildingBlocks(),
    ...(o.last ?? {}),
    answer: `{"concepts": [exactly ${o.size}]}`,
    schema: asked(),
  };
}
export function critiqueRequest(
  wish: Wish,
  concepts: Concept[],
  last?: { answer: unknown; findings: string[] },
  sense?: Sense,
) {
  return {
    task: "You did not invent these. Judge each concept against every point like somebody who has watched a hundred games fail. Say what a player would do and feel, not what is written. Where a concept has a law, take its rule away in your head: if the same game is still there, the rule is paint, and share is weak. If a player would need it explained, first-minute is weak. Then strike the weakest and say what its replacement has to do better. The customer reads your reasons beside the concepts, so write them in their language.",
    customer: wish.said,
    ...(sense
      ? {
          fantasy: sense.fantasy,
          body: sense.body,
          dull: sense.dull,
          ask: "Does one really get the fantasy, or a usual game with its name on it? Would the third visit differ from the first, and because of what? Is every part there because it makes this game better, or because games have it? again is weak if the same things happen in the same order each time.",
        }
      : {}),
    ...forWhom(wish),
    concepts: concepts.map((c, i) => ({ n: i + 1, ...c })),
    goodGame,
    never,
    learned: verdictsFor("concept", JSON.stringify([wish.said, concepts])),
    ...craftFor("concept", wish.said),
    ...(last ?? {}),
    schema: z.toJSONSchema(Critique, { io: "input" }),
  };
}

export type Ask = (
  agent: "concept-designer" | "concept-critic" | "researcher" | "thinker",
  data: unknown,
) => Promise<unknown>;
export const maxAnswers = 4;
async function until<T>(
  ask: (last?: { answer: unknown; findings: string[] }) => Promise<unknown>,
  check: (answer: unknown) => { findings: string[] } & T,
  log: string[][],
) {
  let last: { answer: unknown; findings: string[] } | undefined;
  for (let i = 0; i < maxAnswers; i++) {
    const answer = await ask(last);
    const result = check(answer);
    if (!result.findings.length) return result;
    log.push(result.findings);
    last = { answer, findings: result.findings.slice(0, 16) };
  }
}
export type Round = {
  /** First thoughts that were put aside and every rule that was looked at. */
  sparks?: Sparks;
  concepts: Concept[];
  critique?: Critique;
  /** The struck idea, or why it stayed after all. */
  struck?: { place: number; concept: Concept; replaced: boolean };
  /** What the checks sent back, one list per refused answer. */
  refused: string[][];
};
/** Three concepts: invented, checked, criticised once, the weakest replaced once. */
export async function propose(o: {
  wish: Wish;
  facts?: Facts;
  earlier?: Concept[];
  sense?: Sense;
  ask: Ask;
}): Promise<Round> {
  const { wish, facts, earlier = [], sense, ask } = o;
  const refused: string[][] = [];
  // Whoever starts with whole concepts writes the ones everybody thinks of.
  const found = await until(
    (last) =>
      ask(
        "concept-designer",
        sparkRequest(wish, {
          facts,
          earlier: earlier.map(({ title, special }) => ({ title, special })),
          ...(sense ? { sense } : {}),
          last,
        }),
      ),
    (a) => reviewSparks(a, wish, filler),
    refused,
  );
  const sparks = found?.sparks;
  const first = await until(
    (last) =>
      ask(
        "concept-designer",
        conceptRequest(wish, { size: 3, facts, earlier, sparks, sense, last }),
      ),
    (a) => reviewConcepts(a, wish, 3, earlier, sparks),
    refused,
  );
  if (!first?.concepts)
    throw Error(
      "No usable concepts: " + refused.at(-1)?.slice(0, 5).join("; "),
    );
  const concepts = first.concepts;
  const judged = await until(
    (last) =>
      ask("concept-critic", critiqueRequest(wish, concepts, last, sense)),
    (answer) => reviewCritique(answer, wish),
    refused,
  );
  const critique = judged?.critique;
  if (!critique)
    return {
      ...(found?.all ? { sparks: found.all } : {}),
      concepts,
      refused,
    };
  const place = critique.weakest - 1;
  const concept = concepts[place];
  const beside = concepts.filter((_, i) => i !== place);
  // The replacement grows from a rule nobody has used yet.
  const left = found?.all?.sparks.filter(
    (x) => !sparks?.some((y) => overlap(x.law, y.law) >= 0.9),
  );
  const next = await until(
    (last) =>
      ask(
        "concept-designer",
        conceptRequest(wish, {
          size: 1,
          facts,
          earlier,
          beside,
          replace: {
            concept,
            because: critique.because,
            better: critique.better,
          },
          sparks: left,
          sense,
          last,
        }),
      ),
    (a) => {
      const one = reviewConcepts(a, wish, 1, [...earlier, concept], left);
      if (one.concepts && !one.findings.length)
        one.findings.push(
          ...sameIdea([one.concepts[0], ...beside], wish, []).filter((f) =>
            f.startsWith("Concepts 1 "),
          ),
        );
      return one;
    },
    refused,
  );
  const made = next?.concepts?.[0];
  return {
    ...(found?.all ? { sparks: found.all } : {}),
    concepts: concepts.map((c, i) => (made && i === place ? made : c)),
    critique,
    struck: { place: place + 1, concept, replaced: !!made },
    refused,
  };
}
/** One concept from others, as the customer asked. */
export async function rework(o: {
  wish: Wish;
  facts?: Facts;
  from: Concept[];
  sense?: Sense;
  ask: Ask;
}): Promise<Round> {
  const refused: string[][] = [];
  const made = await until(
    (last) =>
      o.ask(
        "concept-designer",
        conceptRequest(o.wish, {
          size: 1,
          facts: o.facts,
          from: o.from,
          sense: o.sense,
          last,
        }),
      ),
    (a) => reviewMix(a, o.wish, o.from),
    refused,
  );
  if (!made?.concepts)
    throw Error("No usable concept: " + refused.at(-1)?.slice(0, 5).join("; "));
  return { concepts: made.concepts, refused };
}

export type Choice =
  | { kind: "take"; n: number }
  | { kind: "change"; n: number; wish: string }
  | { kind: "mix"; of: number[]; wish: string }
  | { kind: "again"; wish: string }
  | { kind: "unclear" };
const spoken: [RegExp, number][] = [
  [/\b(?:eins|erste[rsn]?|first|one)\b/g, 1],
  [/\b(?:zwei|zweite[rsn]?|second|two)\b/g, 2],
  [/\b(?:drei|dritte[rsn]?|third|three)\b/g, 3],
];
/** Reads "2", "mische 1 und 3" or "drei neue, aber gruseliger". Never guesses. */
export function readChoice(text: string, known: number[]): Choice {
  const said = text.trim().replace(/\s+/g, " ");
  const again =
    /^(?:bitte |gib mir |mach |zeig mir |ich will |please |give me |show me |i want )*(?:noch(?: ?mal)? |nochmals )?(?:(?:drei|3|three) )?(?:ganz |völlig |completely )?(?:neue|andere|new|other)(?: (?:ones|konzepte|ideen|concepts|ideas))?(?=$|[\s,.!:])/i.exec(
      said,
    );
  if (again)
    return {
      kind: "again",
      wish: said
        .slice(again[0].length)
        .replace(/^[\s,.!:]+/, "")
        .replace(/^(?:aber|but)\s+/i, "")
        .trim(),
    };
  let plain = said.toLowerCase();
  for (const [words, n] of spoken) plain = plain.replace(words, String(n));
  if (
    /\b(?:nicht|kein\w*|not|no) (?:die |das |the |nummer |number )?\d/.test(
      plain,
    )
  )
    return { kind: "unclear" };
  const unit =
    /^\s*(?:spieler|player|leute|people|freunde|friends|minut|sekund|second|runde|round|person|team|etappe|stage|level|welt|world|tag|day|%)/;
  const of = [
    ...new Set(
      [...plain.matchAll(/\d+/g)]
        .filter((m) => !unit.test(plain.slice(m.index + m[0].length)))
        .map((m) => +m[0]),
    ),
  ];
  if (!of.length || of.some((n) => !known.includes(n)))
    return { kind: "unclear" };
  const rest = plain
    .replace(/\d+/g, " ")
    .replace(
      /\b(?:ich|i|nehme|nimm|will|möchte|want|take|pick|wähle|bau|baue|build|bitte|please|konzept|concept|idee|idea|nummer|number|nr|das|die|den|der|the|mische|misch|mix|kombiniere|combine|und|and|mit|with|aus|of|from)\b|[^\p{L}]+/giu,
      " ",
    )
    .trim();
  if (of.length > 1) return { kind: "mix", of, wish: rest ? said : "" };
  return rest
    ? { kind: "change", n: of[0], wish: said }
    : { kind: "take", n: of[0] };
}
/** The part of a choice that is a wish, without the numbers. */
export const wishOf = (text: string) =>
  text
    .replace(
      /^(?:bitte |please )?(?:misch\w*|mix|kombinier\w*|combine|nimm|ich nehme|take)\s+/i,
      "",
    )
    .replace(
      /^(?:(?:konzept|concept|nummer|number|nr\.?) )?\d+(?:\s*(?:und|and|,|\+|mit|with)\s*(?:(?:konzept|concept) )?\d+)*/i,
      "",
    )
    .replace(/^[\s,.:;]+/, "")
    .replace(/^(?:aber|but)\s+/i, "")
    .trim();
export type { Language };
