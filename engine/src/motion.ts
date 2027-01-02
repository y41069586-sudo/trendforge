import { z } from "zod";
import type { GameSpec } from "./spec.ts";

/**
 * How things move, decided before anybody draws or writes them. Whoever only says
 * "an ant that walks" gets legs that trample. Whoever has thought of a real ant
 * knows that three feet stand while three swing, that a crumb makes it slow and
 * that it feels its way before it turns.
 */
const line = (min: number, max: number) => z.string().trim().min(min).max(max);
export const holds = [
  "legs",
  "wheels",
  "tracks",
  "wings",
  "propeller",
  "fins",
  "body",
  "hops",
  "rolls",
  "slides",
  "floats",
  "hinge",
  "hands",
] as const;
export const Motion = z.strictObject({
  thing: line(2, 40).describe(
    "What moves, as it is called in this game: who one is, who hunts, what one drives, opens or carries",
  ),
  real: line(20, 300).describe(
    "The real thing it moves like and what one sees when one watches that closely: which foot goes when, what stays still, what comes a moment later",
  ),
  by: z
    .enum(holds)
    .describe("What carries it or pushes it on. body: it winds like a snake"),
  count: z
    .int()
    .min(0)
    .max(12)
    .default(0)
    .describe("How many legs or wheels stand on the ground"),
  weight: z
    .number()
    .min(0)
    .max(1)
    .describe("0 a feather or an insect, 0.5 a horse, 1 a colossus or a lorry"),
  starts: line(12, 240).describe(
    "What happens in the moment before and while it gets going, nothing has its full speed at once",
  ),
  turns: line(12, 240).describe("How it gets round, also on the spot"),
  stops: line(12, 240).describe(
    "What still moves after it stopped and how it stands then",
  ),
  loaded: line(12, 240).describe(
    "What changes with a load, on a slope or against something that holds it",
  ),
  limit: line(12, 240).describe(
    "Where it stops working, how it shows that beforehand and what happens then",
  ),
  heard: line(8, 200).describe("What one hears of it and in which moment"),
});
export type Motion = z.infer<typeof Motion>;

/** Systems whose bodies everybody watches while they go somewhere. */
const goes: Record<string, string> = {
  "player/creature": "who one is",
  "npc/foes": "who one fights",
  "npc/hunter": "who hunts",
  "npc/stalker": "who stalks",
  "npc/giant": "the giant",
  "vehicle/car": "what one drives",
  "vehicle/roadcar": "the car",
  "vehicle/garage": "the vehicles",
  "vehicle/aircraft": "the aircraft",
};
const empty =
  /^(?:it |es |just |einfach )?(?:\w+ )?(?:moves?|walks?|goes|runs?|stops?|turns?|starts?|läuft|geht|dreht|hält|startet|bewegt)\b[^,.;:]{0,24}$/i;
const vague =
  /\b(?:realistic(?:ally)?|natural(?:ly)?|smooth(?:ly)?|normal(?:ly)?|as usual|fluid(?:ly)?|realistisch|natürlich|flüssig|normal|wie üblich)\b/i;
const words = (s: string) => new Set(s.toLowerCase().match(/[\p{L}]{4,}/gu));
const same = (a: string, b: string) => {
  const [x, y] = [words(a), words(b)];
  const both = [...x].filter((w) => y.has(w)).length;
  return both / Math.max(1, Math.min(x.size, y.size)) >= 0.8;
};

/** What is missing or empty in the thoughts about moving. */
export function reviewMotion(
  motion: readonly Motion[],
  systems: readonly string[],
): string[] {
  const out: string[] = [];
  const moving = systems.filter((id) => goes[id]);
  if (moving.length > motion.length)
    out.push(
      `motion: ${moving.map((id) => `${id} (${goes[id]})`).join(", ")} move in front of everybody. Say for each how the real one does it`,
    );
  for (const m of motion) {
    const say = (what: string) => out.push(`motion ${m.thing}: ${what}`);
    if ((m.by === "legs" || m.by === "wheels") && m.count < 1)
      say(`count says how many ${m.by} it has`);
    const parts = Object.entries({
      real: m.real,
      starts: m.starts,
      turns: m.turns,
      stops: m.stops,
      loaded: m.loaded,
      limit: m.limit,
    });
    for (const [i, [key, text]] of parts.entries()) {
      const soft = vague.exec(text);
      if (soft)
        say(
          `${key}: "${soft[0]}" is a wish and no movement. Say which part does what, in which order`,
        );
      else if (empty.test(text))
        say(`${key} only says that it moves. What does one see of it?`);
      if (parts.slice(0, i).some(([, other]) => same(other, text)))
        say(`${key} repeats another line`);
    }
  }
  const names = motion.map((m) => m.thing.toLowerCase());
  if (new Set(names).size !== names.length)
    out.push("motion: one thing is in it twice");
  return out;
}

/** For whoever draws it, so that what shall bend can bend. */
export const motionHow =
  "motion says how things move, draw them so that they can. A leg goes from the hip to the ground out of two or three long parts in a row whose ends touch, there it gets its knee, with a foot at the end. As many legs as motion counts, all in limbs. Wheels, rotors and flaps are parts of their own around their axle.";
/** For whoever writes code that moves something. */
export const motionCode =
  "What your code moves behaves like the real thing in motion: it gathers speed and loses it, never jumps from one place to the next, leans or pitches with it and settles after. Wheels and rollers turn by the way they went divided by their radius. Feet stand still on the ground while the body goes over them: ctx.shared['world/gait'] does that for anything with legs, no leg swings by a sine. What is heavy starts late, stops late and lets itself be pushed only slowly.";

type Kind = { model?: unknown; limbs?: unknown; name?: unknown };
/** The bodies of a game one looks at while they walk. */
function walkers(spec: GameSpec): { model: string; limbs: string }[] {
  const out = new Map<string, { model: string; limbs: string }>();
  const find = (v: unknown): void => {
    if (Array.isArray(v)) v.forEach(find);
    else if (v && typeof v === "object") {
      const { model, limbs } = v as Kind;
      if (typeof model === "string" && typeof limbs === "string" && limbs)
        out.set(model, { model, limbs });
      Object.values(v).forEach(find);
    }
  };
  for (const s of spec.systems)
    if (goes[s.id] && s.id !== "npc/foes") find(s.config);
  return [...out.values()];
}
const numbers = (s = "") => s.split(",").map(Number);
/** Legs that cannot step, however good the thoughts about them were. */
export function stilts(
  spec: GameSpec,
  motion: readonly Motion[] = [],
): string[] {
  const models = spec.world?.site?.models ?? {};
  const out: string[] = [];
  for (const { model, limbs } of walkers(spec)) {
    const lines = models[model];
    // A sculpted figure has bones and brings its knees along.
    if (!Array.isArray(lines) || spec.world?.site?.figures?.[model]) continue;
    let feet = 0;
    const stiff: string[] = [];
    for (const text of limbs.split(";")) {
      const [name = "", range = "", at = ""] = text.trim().split(" ");
      if (!/^(?:Leg|Arm)/.test(name)) continue;
      const hip = numbers(at)[1] ?? 0;
      const [from = 1, to = from] = range.split("-").map(Number);
      const parts = lines.slice(from - 1, to).map((l) => {
        const [, place, size] = String(l).split("|");
        const [a = 0, b = 0, c = 0] = numbers(size).sort((x, y) => y - x);
        return { y: numbers(place)[1] ?? 0, long: a, bone: a >= b * 1.5, c };
      });
      const low = Math.min(...parts.map((p) => p.y - p.long / 2));
      if (!(low < hip * 0.3)) continue;
      feet++;
      if (parts.filter((p) => p.bone).length < 2) stiff.push(name);
    }
    const said = motion.find(
      (m) =>
        m.by === "legs" &&
        (motion.length === 1 ||
          same(m.thing, model.replace(/([a-z])([A-Z])/g, "$1 $2"))),
    );
    if (said && said.count !== feet)
      out.push(
        `${model}: motion counts ${said.count} legs, ${feet} in limbs reach the ground. Every one gets its own limb from the hip down`,
      );
    if (stiff.length)
      out.push(
        `${model}: ${[...new Set(stiff)].join(" and ")} is one stiff piece and walks like on stilts. Two or three long parts in a row, their ends touching, give it knees`,
      );
  }
  return out;
}
