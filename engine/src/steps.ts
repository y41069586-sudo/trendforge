/**
 * The way through a game, step by step, from joining to the reason to come back.
 * First the question the beginning asks and its answer are fixed, then every
 * step gets a full card. The checks refuse what is empty, exchangeable, there
 * twice or not missed when it is gone, and name the reason. In the end somebody
 * who knows nothing reads only the tasks and tells the game back. Knows no genre.
 */
import { z } from "zod";
import type { Blueprint } from "./blueprint.ts";
import type { Concept } from "./concept.ts";
import type { GameSpec } from "./spec.ts";

const line = (min: number, max: number) => z.string().trim().min(min).max(max);
export const Frame = z.strictObject({
  story: z
    .boolean()
    .describe(
      "Whether this game tells a story. Never force one on a game that has none",
    ),
  question: line(15, 200).describe(
    "In the language of the concept, like the cards after it: what the first minute makes everybody ask. Without a story: the goal one wants to reach and does not know yet how",
  ),
  answer: line(15, 260).describe("What exactly this question is answered with"),
  again: line(15, 260).describe(
    "Why somebody comes back afterwards, out of what they did, not out of a daily gift",
  ),
  tasks: z
    .array(
      z.strictObject({
        seen: line(15, 240).describe(
          "A task players of the real games in found do, only what is known about them",
        ),
        works: line(15, 240).describe(
          "Why it is fun or frightening: the decision, the risk, the skill or the friends in it",
        ),
        ours: line(15, 240).describe(
          "What this game does with that reason, another task with another thing",
        ),
      }),
    )
    .max(6)
    .optional()
    .describe(
      "How tasks work in real games of this kind. Needed as soon as found is there, at least three",
    ),
});
export type Frame = z.infer<typeof Frame>;

const some = line(12, 320);
export const Card = z.strictObject({
  name: line(2, 40),
  task: line(5, 110).describe(
    "The one sentence players read or hear, in the language of the concept",
  ),
  link: z
    .enum(["start", "therefore", "but"])
    .describe("How it hangs together with the step in from"),
  from: line(2, 40)
    .optional()
    .describe("Name of the earlier step it follows from, none for the first"),
  reason: some.describe(
    "Why the player or figure wants this now, out of what happened in from",
  ),
  verb: line(2, 20).describe("What the hands do, one verb: pull, carry, aim"),
  thing: line(2, 40).describe("The thing they do it with or to"),
  hands: some.describe("The action, with which thing, at which grip"),
  each: z
    .array(line(10, 160))
    .max(12)
    .optional()
    .describe(
      "Only if the task asks for three or more of a kind: what is different about each one and why there are so many",
    ),
  place: line(2, 40).describe("Id of the area"),
  where: some.describe("How large it is, what stands there and why"),
  way: some.describe("How one sees without any text where to go"),
  light: some.describe("What one sees from the entrance"),
  body: some.describe(
    "How the body moves and what weighs: getting up, reaching, sitting, falling",
  ),
  camera: some.describe(
    "First person, shoulder or scene, and when players get it back",
  ),
  sound: z.strictObject({
    before: line(8, 200),
    during: line(8, 200),
    after: line(8, 200),
  }),
  answer: some.describe("What changes in the world so that everybody sees it"),
  play: some.describe(
    "What one decides or gets better at here: more against safe, fast against quiet, now or later, aiming, balancing, timing with a friend. Holding a key until something is full is neither",
  ),
  ahead: z
    .strictObject({
      beyond: line(12, 240).describe(
        "What players will try here that nobody asked them to: too high, too fast, too much, too early, letting go",
      ),
      sign: line(12, 240).describe(
        "How the thing itself warns them before it is too late: it shakes, creaks, tilts, gets loud",
      ),
      then: line(12, 240).describe(
        "What happens then, as it would in the real world, seen by everybody, up to the crash",
      ),
      back: line(12, 240).describe(
        "How one gets out of it with the right move, and why it never happens to somebody who does nothing wrong",
      ),
    })
    .describe("One step further than the task"),
  fails: some.describe("What happens after a mistake, a death or waiting"),
  second: line(8, 260).describe("What the second player does meanwhile"),
  alone: line(8, 260).describe("How it works for somebody alone"),
  fresh: some.describe("What is different from the step before"),
  twist: line(12, 200)
    .optional()
    .describe(
      "Needed if the step before has the same verb: what turns the same action into another one",
    ),
  without: some.describe("What would be missing if this step were deleted"),
});
export type Card = z.infer<typeof Card>;
export const Cards = z.strictObject({ steps: z.array(Card).min(3).max(24) });
export type Steps = { frame: Frame; steps: Card[] };

/** Words that promise something without saying what. */
const hollowWords =
  /\b(?:passend\w*|entsprechend\w*|geeignet\w*|stimmungsvoll\w*|atmosphärisch\w*|cool\w*|schön\w*|spannend\w*|üblich\w*|normal\w*|irgend\w*|matching|fitting|appropriate|suitable|atmospheric|nice|cool|exciting|epic|usual|normal|standard|generic|some kind of)\s+(?:\w+\s+)?(?:animation\w*|sounds?|ton|töne|klang|klänge|geräusch\w*|licht\w*|beleuchtung|light\w*|kamera\w*|camera|musik|music|effekt\w*|effects?|bewegung\w*|movements?|umgebung|environment|stimmung|mood|atmosphere|atmosphäre|things?|dinge|objekte?|objects?|deko\w*|decoration\w*)\b/i;
const nothing =
  /^(?:n\/?a|none|nothing|nichts|keine?|same|wie (?:vorher|zuvor|oben|immer|im schritt davor)|same as (?:before|above)|as (?:before|above|usual)|siehe oben|see above|tbd|todo|egal|beliebig)\b[\s.!,]*(?:\w+[\s.]*){0,3}$/i;
const written =
  /\b(?:text|texts|message|messages|caption|subtitle|subtitles|popup|pop-up|notification|untertitel|meldung|hinweistext|einblendung|textbox|dialog ?box)\b/i;
const told =
  /^(?:an? |the |ein |eine |der |die |das )?(?:\w+ )?(?:text|message|caption|subtitle|popup|notification|note|voice|narrator|untertitel|meldung|hinweis|einblendung|erzähler\w*|stimme|zettel)\b/i;
const passive =
  /^(?:read|listen|watch|wait|look|hear|see|lesen|hören|zuhören|zuschauen|schauen|warten|ansehen|sehen)$/i;
const many =
  /\b(?:[3-9]|[1-9]\d|three|four|five|six|seven|eight|nine|ten|drei|vier|fünf|sechs|sieben|acht|neun|zehn)\s+(?:[\p{L}-]+\s+){0,2}[\p{L}-]{3,}/iu;
const seeks =
  /\b(?:find|collect|gather|get|bring|search|pick|fetch|activate|repair|fix|light|turn on|switch|finde\w*|such\w*|sammel\w*|sammle|hol\w*|bring\w*|besorg\w*|aktivier\w*|reparier\w*|schalte\w*|zünde\w*)\b/i;

/** A bar that fills while somebody holds a key is no game. */
const idle =
  /\b(?:hold\w*|press\w*|keep\w*|halte\w*|gedrückt|drück\w*)\b[^.]{0,60}\b(?:until|till|bis)\b[^.]{0,40}\b(?:full|filled|done|complete\w*|finished|voll|fertig|gefüllt)\b/i;

/** Darkness is a mood, never what makes a task hard. */
const blind =
  /\b(?:in the dark(?:ness)?|without (?:any )?light|in total darkness|im dunkeln|im finstern|in der dunkelheit|in der finsternis|ohne licht)\b/i;
const looking =
  /\b(?:find|search|look for|seek|locate|collect|gather|finde\w*|such\w*|sammel\w*|sammle)\b/i;
const somewhere =
  /\b(?:in|inside|at|on|under|behind|beside|near|above|below|between|by|from|im|am|ans|ins|auf|unter|hinter|neben|bei|beim|über|zwischen|aus|vom)\s+(?!\p{L}*\s*(?:dark|time|order|dunkeln|dunkelheit))\p{L}{3,}/iu;

const words = (s: string) =>
  new Set(
    (s.toLowerCase().match(/[\p{L}\d]+/gu) ?? []).filter((w) => w.length > 3),
  );
const alike = (a: string, b: string) => {
  const [p, q] = [words(a), words(b)];
  const both = [...p].filter((w) => q.has(w)).length;
  return both / Math.max(1, Math.min(p.size, q.size));
};
const fields = [
  "reason",
  "hands",
  "where",
  "way",
  "light",
  "body",
  "camera",
  "answer",
  "play",
  "fails",
  "second",
  "alone",
  "fresh",
  "without",
] as const satisfies readonly (keyof Card)[];
const same = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

export function reviewFrame(
  answer: unknown,
  /** Real games of this kind were looked at. */
  found = false,
): {
  findings: string[];
  frame?: Frame;
} {
  const parsed = Frame.safeParse(answer);
  if (!parsed.success) return { findings: spell(parsed.error) };
  const f = parsed.data;
  const findings: string[] = [];
  if (f.story && !f.question.includes("?"))
    findings.push("question: this is no question, end it with one");
  if (found && (f.tasks?.length ?? 0) < 3)
    findings.push(
      "tasks: real games of this kind were looked at. Name at least three of their tasks, why each one works, and what this game does with that reason",
    );
  for (const t of f.tasks ?? [])
    if (alike(t.seen, t.ours) >= 0.8)
      findings.push(
        `tasks: "${t.ours}" is the same task again. Take over the reason, not the task`,
      );
  if (/\b(?:daily|login|streak|täglich\w*|tagesbonus)\b/i.test(f.again))
    findings.push(
      "again: a daily gift is no reason out of the game itself, name what players left open or want to do differently",
    );
  return { findings, frame: f };
}
const spell = (error: z.ZodError) =>
  error.issues.slice(0, 16).map((i) => i.path.join(".") + ": " + i.message);

/** Everything that keeps the cards from being a plan. Each line says why. */
export function reviewCards(
  answer: unknown,
  frame: Frame,
): { findings: string[]; steps?: Card[] } {
  const parsed = Cards.safeParse(answer);
  if (!parsed.success) return { findings: spell(parsed.error) };
  const { steps } = parsed.data;
  const findings: string[] = [];
  const names = steps.map((s) => s.name.toLowerCase());
  for (const [i, s] of steps.entries()) {
    const say = (why: string) => findings.push(`${s.name}: ${why}`);
    if (names.indexOf(s.name.toLowerCase()) !== i)
      say("two steps carry this name");

    // Empty or exchangeable.
    const all: [string, string][] = [
      ...fields.map((f) => [f, s[f]] as [string, string]),
      ...Object.entries(s.sound).map(
        ([k, v]) => [`sound.${k}`, v] as [string, string],
      ),
      ...Object.entries(s.ahead).map(
        ([k, v]) => [`ahead.${k}`, v] as [string, string],
      ),
    ];
    for (const [f, text] of all) {
      const empty = hollowWords.exec(text);
      if (nothing.test(text)) say(`${f} is empty ("${text}")`);
      else if (empty)
        say(
          `${f} is empty: "${empty[0]}" fits every game. Say which one it is, in this place`,
        );
    }
    for (const f of fields) {
      const twin = steps.slice(0, i).find((o) => alike(o[f], s[f]) >= 0.8);
      if (twin && words(s[f]).size > 2)
        say(
          `${f} says the same as in ${twin.name}, so it is made for neither of them`,
        );
    }

    // Therefore or but, never only and then.
    if (i === 0) {
      if (s.link !== "start") say("the first step starts, link is start");
    } else if (s.link === "start" || !s.from)
      say(
        'it only comes "and then". Name in from the step it follows from, with therefore or but',
      );
    else if (names.indexOf(s.from.toLowerCase()) < 0)
      say(`from: there is no step ${s.from}`);
    else if (names.indexOf(s.from.toLowerCase()) >= i)
      say(`from: ${s.from} comes later, a reason comes before`);
    if (
      i < steps.length - 1 &&
      !steps.slice(i + 1).some((o) => o.from && same(o.from, s.name))
    )
      say(
        "nothing follows from it. Delete it, or let a later step happen because of it",
      );

    // Three of a kind.
    const asked = `${s.task} ${s.hands}`;
    if (many.test(s.task) && seeks.test(asked)) {
      const n = countIn(s.task);
      if (!s.each || s.each.length < Math.min(n, 12))
        say(
          `the task asks for ${n} of a kind. Say in each what is different about every one and why there are ${n}, or ask for a single one`,
        );
    }
    // One looks for something only where one knows where, and sees it at once.
    if (blind.test(s.task))
      say(
        "the task makes darkness the difficulty. Dark is a mood: say what one looks at, not that one cannot see it",
      );
    if (looking.test(s.task)) {
      if (!somewhere.test(s.task.replace(blind, "")))
        say(
          `the task sends somebody searching and does not say where. Name the room or the place in it ("${s.task}")`,
        );
      if (!shares(`${s.thing} ${s.each?.join(" ") ?? ""}`, s.light))
        say(
          `light: from the entrance one does not notice the ${s.thing} one looks for. Say what shows it`,
        );
    }
    for (const [k, e] of (s.each ?? []).entries())
      if (s.each!.slice(0, k).some((o) => alike(o, e) >= 0.8))
        say(`each: "${e}" is the same thing again`);

    // Something to decide or to get better at, and one step further than the task.
    if (idle.test(s.play))
      say(
        "play: waiting for a bar with a key held down is no play. Say what one decides, risks or gets better at",
      );
    if (
      alike(s.ahead.then, s.fails) >= 0.8 ||
      alike(s.ahead.then, s.answer) >= 0.8
    )
      say(
        "ahead: this is what happens anyway. Think of what players try beyond the task and what the world really does then",
      );
    if (alike(s.ahead.sign, s.ahead.then) >= 0.8)
      say(
        "ahead: the warning and what follows are the same. Whoever is not warned feels cheated",
      );
    const ahead = steps
      .slice(0, i)
      .find((o) => alike(o.ahead.then, s.ahead.then) >= 0.8);
    if (ahead) say(`ahead: the same happens in ${ahead.name} already`);

    // The same action again.
    const past = steps[i - 1];
    if (past && same(past.verb, s.verb) && !s.twist)
      say(
        `the hands do the same as in ${past.name} (${s.verb}). Give it a twist or another action`,
      );
    if (
      past &&
      same(past.verb, s.verb) &&
      steps[i - 2] &&
      same(steps[i - 2].verb, s.verb)
    )
      say(`${s.verb} three times in a row`);

    // Text instead of a scene.
    if (told.test(s.answer))
      say(
        "answer: somebody only says or writes it. Show in the world what changed",
      );
    if (written.test(s.way))
      say("way: a text is no guidance, let light, form or movement lead there");
    if (passive.test(s.verb) && past && passive.test(past.verb))
      say(
        `two steps in a row in which one only watches (${past.verb}, ${s.verb})`,
      );
  }
  const still = steps.filter((s) => passive.test(s.verb));
  if (still.length > steps.length / 4)
    findings.push(
      `${still.map((s) => s.name).join(", ")}: in ${still.length} of ${steps.length} steps the hands do nothing, texts and scenes stand in for the game`,
    );
  // The end has to be about the question of the beginning.
  const end = steps.at(-1)!;
  const last = [end.task, end.reason, end.answer, end.without].join(" ");
  if (frame.story && !shares(`${frame.question} ${frame.answer}`, last, 2))
    findings.push(
      `${end.name}: the last step does not answer the question of the beginning ("${frame.question}")`,
    );
  const first = [steps[0].task, steps[0].reason, steps[0].answer].join(" ");
  if (frame.story && !shares(frame.question, first))
    findings.push(
      `${steps[0].name}: the first step does not raise the question ("${frame.question}")`,
    );
  return { findings, steps };
}
/** Words that hold every sentence together and say nothing about this one. */
const glue =
  /^(?:every\w*|with|from|there|their|they|them|that|this|then|than|when|what|which|where|while|still|because|have|having|been|will|would|into|over|only|come|comes|after|before|does|night|jede\w*|eine\w*|sein\w*|ihre\w*|nicht|noch|wird|werden|wenn|weil|dass|diese\w*|auch|über|nach|oder|aber|immer|haben|sind|kann)$/;
const shares = (a: string, b: string, least = 1) => {
  const own = (s: string) => [
    ...new Set([...words(s)].filter((w) => !glue.test(w))),
  ];
  const q = own(b);
  return (
    own(a).filter((w) => q.some((v) => v.slice(0, 5) === w.slice(0, 5)))
      .length >= least
  );
};
const numbers =
  "zwei two drei three vier four fünf five sechs six sieben seven acht eight neun nine zehn ten".split(
    " ",
  );
function countIn(task: string): number {
  const said = many.exec(task)?.[0].split(/\s+/)[0].toLowerCase() ?? "";
  const at = numbers.indexOf(said);
  return at < 0 ? Number(said) : 2 + Math.floor(at / 2);
}

export const Retold = z.strictObject({
  sentences: z
    .array(line(10, 300))
    .length(3)
    .describe("What happens in this game, beginning, middle and end"),
  question: line(5, 200).describe("What one wants to know or reach"),
  answer: line(2, 260).describe("What comes out in the end"),
  lost: z
    .array(line(5, 200))
    .max(8)
    .describe("Tasks whose reason one does not understand"),
});
export type Retold = z.infer<typeof Retold>;
export const Same = z.strictObject({
  same: z.boolean().describe("Whether both tell the same game"),
  differs: z
    .array(line(10, 300))
    .max(6)
    .describe("What came out differently, and which task is to blame"),
});

type Ask = (
  role: "lead" | "listener" | "judge",
  data: unknown,
) => Promise<unknown>;
type Last = { answer: unknown; findings: string[] };
type Until = <T>(
  ask: (last?: Last) => Promise<unknown>,
  check: (answer: unknown) => { findings: string[] } & T,
) => Promise<T>;

const how = [
  "From joining to the end, and then the reason to come back. This game decides how many steps that takes. Fewer steps that are complete are worth more than many halves.",
  "Joining, meeting and the first ten seconds are the first step: ten seconds after the start one does what the game is about.",
  'Steps hang together with "therefore" or "but", never with "and then".',
  "If a task can be deleted and nothing is missing, delete it.",
  "Never three equal things without a reason, never the same action twice in a row without a twist, never a text that stands in for a scene.",
  "Dark is a mood, never the difficulty. Whoever looks for something is told the room and notices the thing from its entrance.",
  "Every task has something to decide, to risk or to get better at. Turning a thing because a list says so is no task: say what one wants with it and what gets worse meanwhile.",
  "Think one step further than the task, every time: what will somebody try here, what does the real world do then, and would that be a moment to tell friends about? Whoever pulls a plane up too steeply and too slowly stalls and falls, but a little up never does that. Consequences follow the laws of the thing, announce themselves and can be caught again.",
  "What the hands do is seen: own hands reach, touch, take the weight and let go in the same moment the key is pressed.",
  "found shows what players of real games of this kind do and why they stay. Tasks follow those reasons, never a wheel to turn because no better thing came to mind.",
  "Every field is about this step in this place. What would fit another step or another game comes back.",
  "A place, thing or sound that is named here gets built. Name nothing the game does not need.",
];
const roundHow = [
  "This game has no story, so do not invent one. The steps are the first round, what the second one adds, how the goal comes closer and what changes on the way.",
];

/** The plan somebody can build and somebody else understands. */
export async function writeSteps(o: {
  concept: Concept;
  said: string[];
  /** What is approved already and stays as it is. */
  core?: unknown;
  /** What the style sheet decided, if there is one. */
  sheet?: unknown;
  /** What was read about real games of this kind. */
  found?: unknown;
  /** What this game lives from and how such things are made. */
  mind?: unknown;
  ask: Ask;
  until: Until;
}): Promise<Steps & { retold: Retold }> {
  const about = {
    customer: o.said,
    concept: o.concept,
    ...(o.sheet ? { sheet: o.sheet } : {}),
    ...(o.found ? { found: o.found } : {}),
    ...(o.mind ? { mind: o.mind } : {}),
    ...(o.core ? { core: o.core } : {}),
  };
  const { frame } = await o.until(
    (last) =>
      o.ask("lead", {
        task: "Before anything is planned: which question does the beginning of this game ask, and how exactly does the end answer it? Both stand before the middle is written.",
        ...about,
        ...(last ?? {}),
        schema: z.toJSONSchema(Frame, { io: "input" }),
      }),
    (answer) => reviewFrame(answer, Boolean(o.found)),
  );
  let retold: Retold | undefined;
  const { steps } = await o.until<{ steps?: Card[] }>(
    (last) =>
      o.ask("lead", {
        task: last
          ? "Correct the cards. Change what the findings name and return all of them."
          : "Write the way through this game as cards, one for every step.",
        ...about,
        frame,
        rules: frame!.story ? how : [...how, ...roundHow],
        ...(last ?? {}),
        schema: z.toJSONSchema(Cards, { io: "input" }),
      }),
    // Checked for form first, a stranger only reads what holds.
    (answer) => reviewCards(answer, frame!),
  );
  // Somebody without any knowledge reads nothing but the tasks.
  let now = steps!;
  for (let round = 0; ; round++) {
    const told = await o.until<{ retold?: Retold }>(
      (last) =>
        o.ask("listener", {
          task: "These are the tasks of a game, in their order. You know nothing else about it. Tell in three sentences what happens in it. Do not guess kindly: say which tasks you do not understand.",
          tasks: now.map((s) => s.task),
          ...(last ?? {}),
          schema: z.toJSONSchema(Retold, { io: "input" }),
        }),
      (answer) => {
        const parsed = Retold.safeParse(answer);
        return parsed.success
          ? { findings: [], retold: parsed.data }
          : { findings: spell(parsed.error) };
      },
    );
    retold = told.retold!;
    const { verdict } = await o.until<{ verdict?: z.infer<typeof Same> }>(
      (last) =>
        o.ask("judge", {
          task: "Somebody read only the tasks of a game and told it back. Did they understand what was planned? Other words are fine, another beginning, reason or end is not.",
          planned: { ...frame, steps: now.map((s) => [s.task, s.reason]) },
          retold,
          ...(last ?? {}),
          schema: z.toJSONSchema(Same, { io: "input" }),
        }),
      (answer) => {
        const parsed = Same.safeParse(answer);
        if (!parsed.success) return { findings: spell(parsed.error) };
        return {
          findings:
            !parsed.data.same && !parsed.data.differs.length
              ? ["differs: say what came out differently"]
              : [],
          verdict: parsed.data,
        };
      },
    );
    if (verdict!.same) return { frame: frame!, steps: now, retold };
    if (round === 2)
      throw Error(
        `Nobody understands the tasks of this game: ${verdict!.differs.join("; ")}`,
      );
    const before: Last = {
      answer: { steps: now },
      findings: verdict!.differs.map(
        (d) => `Somebody who read only the tasks understood another game: ${d}`,
      ),
    };
    const next = await o.until<{ steps?: Card[] }>(
      (last) =>
        o.ask("lead", {
          task: "Correct the cards. Change what the findings name and return all of them.",
          ...about,
          frame,
          rules: frame!.story ? how : [...how, ...roundHow],
          ...(last ?? before),
          schema: z.toJSONSchema(Cards, { io: "input" }),
        }),
      (answer) => reviewCards(answer, frame!),
    );
    now = next.steps!;
  }
}

/** What a card may not lose when the way gets shorter. */
export function reviewShorter(
  answer: unknown,
  frame: Frame,
  before: Card[],
  lost: string[],
): { findings: string[]; steps?: Card[] } {
  const { findings, steps } = reviewCards(answer, frame);
  if (!steps) return { findings };
  const gone = new Set(lost.map((n) => n.trim().toLowerCase()));
  const more = [
    ...(steps.length >= before.length
      ? [
          `steps: there are ${steps.length}, before there were ${before.length}. The way has to get shorter`,
        ]
      : []),
    ...steps
      .filter((s) => gone.has(s.name.trim().toLowerCase()))
      .map((s) => `${s.name}: this one was not built, leave it out`),
    ...steps
      .filter((s) => !before.some((b) => same(b.name, s.name)))
      .map((s) => `${s.name}: this is a new card, nothing new comes in now`),
  ];
  return more.length
    ? { findings: [...findings, ...more] }
    : { findings, steps };
}
/**
 * When there is no time left for every step the game gets smaller, never half
 * done: the cards nobody managed to build leave, and those around them are
 * joined again, so that question, answer and every reason still hold.
 */
export async function shorten(o: {
  concept: Concept;
  steps: Steps;
  lost: string[];
  ask: Ask;
  until: Until;
}): Promise<Steps> {
  const { frame, steps: before } = o.steps;
  const { steps } = await o.until<{ steps?: Card[] }>(
    (last) =>
      o.ask("lead", {
        task: "There is no time left to build the cards in lost. The game gets smaller and every step that stays is whole. Return all remaining cards: take lost out, join the ones around them again with a reason that is true without them, and let the end still answer the question. Keep everything else word for word.",
        concept: o.concept,
        frame,
        steps: before,
        lost: o.lost,
        rules: frame.story ? how : [...how, ...roundHow],
        ...(last ?? {}),
        schema: z.toJSONSchema(Cards, { io: "input" }),
      }),
    (answer) => reviewShorter(answer, frame, before, o.lost),
  );
  return { frame, steps: steps! };
}

/** Every step needs somebody who builds it. */
export function reviewBuilders(b: Blueprint, steps: Card[]): string[] {
  const findings: string[] = [];
  const there = new Set([
    ...b.systems.map((s) => s.id),
    ...b.use.map((u) => u.id),
    ...b.missing.map((m) => m.id),
  ]);
  const draw = b.ground.from === "own" ? b.ground.draw : undefined;
  const planned = JSON.stringify(b.systems);
  for (const s of steps) {
    const made = b.steps.find((x) => same(x.step, s.name));
    if (!made) {
      findings.push(`steps: nobody builds ${s.name} ("${s.task}")`);
      continue;
    }
    const wrong = made.by.filter((id) => !there.has(id));
    if (wrong.length)
      findings.push(
        `steps ${s.name}: this blueprint has no ${wrong.join(", ")}`,
      );
    if (draw && !draw.includes(s.place) && !planned.includes(`"${s.place}"`))
      findings.push(
        `steps ${s.name}: ground.draw has no area ${s.place}, where it happens`,
      );
  }
  for (const x of b.steps)
    if (!steps.some((s) => same(s.name, x.step)))
      findings.push(`steps: there is no card ${x.step}`);
  return findings;
}
/** Cards the finished game does not have, seen from its parts. */
export function unbuilt(spec: GameSpec, b: Blueprint, steps: Card[]): string[] {
  const parts = new Set([
    ...spec.systems.map((s) => s.id),
    ...spec.custom.map((m) => m.name),
    ...b.use.map((u) => u.id),
    ...b.missing.map((m) => m.id),
  ]);
  // A step may name a whole place or one room of a building in it.
  const rooms = new Set(
    spec.world?.rooms.flatMap((r) => [
      r.id,
      ...(r.area?.building?.rooms.map((x) => x.id) ?? []),
    ]),
  );
  return steps.flatMap((s) => {
    const by = b.steps.find((x) => same(x.step, s.name))?.by ?? [];
    if (!by.length) return [`${s.name} is not built: "${s.task}"`];
    const gone = by.filter((id) => !parts.has(id));
    return [
      ...(gone.length
        ? [`${s.name} depends on ${gone.join(", ")}, which the game lacks`]
        : []),
      ...(b.ground.from === "own" && rooms.size && !rooms.has(s.place)
        ? [`${s.name} happens in ${s.place}, the map has no such area`]
        : []),
    ];
  });
}
/** Points a comparison has to speak about, next to those of the concept. */
export const stepPoints = (steps: Card[]) =>
  Object.fromEntries(
    steps.map((s) => [
      `step ${s.name}`,
      `${s.task} Hands: ${s.hands} In ${s.place}. The world answers: ${s.answer} One decides or gets better at: ${s.play} Who goes too far: ${s.ahead.beyond} It warns: ${s.ahead.sign} Then: ${s.ahead.then} Out of it: ${s.ahead.back} After a mistake: ${s.fails}`,
    ]),
  );

const german = {
  start: "Beginn",
  therefore: "deshalb",
  but: "aber",
} as const;
/** The cards as the customer reads them. */
export function tellSteps(s: Steps, retold?: Retold): string {
  return [
    `**${s.frame.story ? "Frage am Anfang" : "Ziel"}:** ${s.frame.question}`,
    `**Am Ende:** ${s.frame.answer}`,
    `**Warum noch mal:** ${s.frame.again}`,
    "",
    ...s.steps.flatMap((c, i) => [
      `## ${i + 1}. ${c.name}`,
      `„${c.task}“ (${german[c.link]}${c.from ? `, wegen „${c.from}“` : ""})`,
      "",
      "| | |",
      "|---|---|",
      ...(
        [
          ["Grund", c.reason],
          ["Handlung", c.hands],
          ["Ort", `${c.place}: ${c.where}`],
          ["Führung", c.way],
          ["Licht", c.light],
          ["Körper", c.body],
          ["Kamera", c.camera],
          [
            "Ton",
            `davor ${c.sound.before} / dabei ${c.sound.during} / danach ${c.sound.after}`,
          ],
          ["Antwort", c.answer],
          ["Spaß daran", c.play],
          [
            "Einen Schritt weiter",
            `${c.ahead.beyond} Warnung: ${c.ahead.sign} Dann: ${c.ahead.then} Zurück: ${c.ahead.back}`,
          ],
          ["Scheitern", c.fails],
          ["Zusammen", `${c.second} Allein: ${c.alone}`],
          ["Neu", c.fresh + (c.twist ? ` Dreh: ${c.twist}` : "")],
        ] as const
      ).map(([k, v]) => `| ${k} | ${v.replace(/\|/g, "/")} |`),
      "",
    ]),
    ...(retold
      ? [
          "**So hat es jemand nacherzählt, der nur die Aufgaben kannte:** " +
            retold.sentences.join(" "),
        ]
      : []),
  ].join("\n");
}
