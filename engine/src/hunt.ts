import { sculptor } from "./creatures.ts";
import { drawFoe, foeWords, grown, type Family } from "./foes.ts";
import { layMaze } from "./maze.ts";
import { blend, partsOf, type Line } from "./models.ts";
import { hull } from "./shapes.ts";

/**
 * Hunters, their mazes and what one fetches there. No named game and no
 * genre: the sentence says who hunts, the place decides when nobody is named.
 */
/** A stand with what helps against being caught: bags, shoes and a clock. */
export function drawOutfitter(main: string, second: string): Line[] {
  const t = sculptor();
  const wood = "8a5a34";
  const dark = blend(wood, "12101c", 0.35);
  t.part("box", [0, 0.3, 0], [22, 0.6, 14], blend(main, "e9dcc2", 0.75));
  for (const x of [-10, 10])
    for (const z of [-5.6, 6])
      t.part("box", [x, 5.4, z], [1.2, 10.2, 1.2], dark);
  // A striped roof, every second strip lies a little higher.
  for (let i = 0; i < 8; i++)
    t.part(
      "box",
      [-10.5 + i * 3, 11.2 + (i % 2) * 0.12, 0],
      [3, 0.7, 15],
      i % 2 ? "fff3df" : main,
      [-9, 0, 0],
    );
  for (let i = 0; i < 8; i++)
    t.part(
      "round",
      [-10.5 + i * 3, 9.6, -7.2],
      [3, 0.5, 3],
      i % 2 ? "fff3df" : main,
      [90, 0, 0],
    );
  t.part("box", [0, 5.4, 6.2], [19, 8.6, 0.7], blend(wood, "ffffff", 0.12));
  for (const y of [4.2, 7.4]) t.part("box", [0, y, 5.2], [18.6, 0.4, 2], dark);
  // Bags on the shelves, each a size larger than the one before.
  for (const [i, c] of [main, second, "f0b93a"].entries()) {
    const k = 1 + i * 0.22;
    const x = -6.6 + i * 3.8;
    t.part("box", [x, 4.4 + 0.9 * k, 5.1], [1.9 * k, 1.8 * k, 1.3], c);
    t.part(
      "box",
      [x, 4.4 + 1.5 * k, 4.6],
      [2 * k, 0.7 * k, 0.9],
      blend(c, "12101c", 0.25),
    );
    t.part(
      "box",
      [x, 4.4 + 1.1 * k, 4.1],
      [0.5, 0.4, 0.2],
      "ffe08a",
      undefined,
      "Metal",
    );
  }
  // Shoes in pairs.
  for (const [i, c] of [second, main, "57c785"].entries())
    for (const s of [-1, 1]) {
      const x = -6.6 + i * 3.8 + s * 0.6;
      t.part("box", [x, 8, 5], [0.8, 0.6, 1.9], c);
      t.part("box", [x, 8.5, 5.5], [0.8, 0.9, 0.9], c);
      t.part("box", [x, 7.75, 5], [0.86, 0.2, 2], "fffaf0");
    }
  // A stopwatch as large as a wheel says what this is about.
  t.part(
    "round",
    [6.6, 6.8, 5.5],
    [4.6, 0.8, 4.6],
    "f0b93a",
    [90, 0, 0],
    "Metal",
  );
  t.part("round", [6.6, 6.8, 5.05], [3.9, 0.3, 3.9], "fffaf0", [90, 0, 0]);
  t.part("box", [6.6, 7.5, 4.8], [0.34, 1.6, 0.2], "191c24");
  t.part("box", [7.2, 6.8, 4.8], [1.4, 0.34, 0.2], "e8433b");
  t.part("box", [6.6, 9.4, 5.5], [1, 0.8, 0.8], "f0b93a", undefined, "Metal");
  for (const x of [-7.4, 7.4]) {
    t.part("box", [x, 1.9, -3.4], [6.4, 2.6, 2.4], wood);
    t.part("box", [x, 3.4, -3.4], [7, 0.5, 3], dark);
  }
  for (const [i, c] of [second, "57c785", main].entries())
    t.part("box", [-9.2 + i * 1.9, 4.3, -3.4], [1.4, 1.4, 1.2], c);
  t.part(
    "round",
    [7.4, 4.2, -3.4],
    [2.2, 1.2, 2.2],
    "ffd84a",
    undefined,
    "Neon",
  );
  return t.out;
}

/** Small and round ones come first, giants last. */
const threat = (f: string) =>
  [
    "cookie",
    "mushroom",
    "goblin",
    "snowman",
    "ghost",
    "alien",
    "robot",
  ].includes(f)
    ? 0
    : ["golem", "dragon", "yeti"].includes(f)
      ? 2
      : 1;
const forms = ["", "armored ", "giant "];
const moods = ["", "angry ", "giant ", "unstoppable "];
/** Scale and width of a figure that has to fit into a space. */
function fit(lines: Line[], wide: number, high: number) {
  const parts = partsOf(lines);
  const span =
    2 *
    Math.max(
      ...parts.map((p) =>
        Math.max(
          Math.abs(p.offset[0]) + hull(p)[0] / 2,
          Math.abs(p.offset[2]) + hull(p)[2] / 2,
        ),
      ),
    );
  const top = Math.max(...parts.map((p) => p.offset[1] + hull(p)[1] / 2));
  const scale = Number(Math.min(wide / span, high / top, 2.2).toFixed(2));
  return { scale, size: Number((span * scale * 0.72).toFixed(1)) };
}
/** One who comes from behind along a course and leaps from tile to tile. */
export function planGiant(
  text: string,
  place: string,
  accents: string[],
  more: { future: boolean; fear: boolean; shared?: boolean },
) {
  const { asked, native, called } = foeWords(text, place, more);
  // One who is named comes back stronger. Otherwise others take over, giants last.
  const cast: [Family, 0 | 1 | 2 | 3][] = asked.length
    ? ([0, 1, 2, 3] as const).map((rank) => [
        asked[Math.min(rank, asked.length - 1)],
        rank,
      ])
    : [...native.filter((f) => f !== "slime").slice(0, 4)]
        .sort((a, b) => threat(a) - threat(b))
        .map((f, i) => [f, i > 1 ? 2 : 1]);
  const models: Record<string, Line[]> = {};
  return {
    models,
    cast: cast.map(([family, rank], i) => {
      const { lines, limbs } = drawFoe(family, grown(family) ? 0 : rank, {
        main: blend(accents[i % accents.length], "ffffff", more.fear ? 0.2 : 0),
        second: accents[(i + 1) % accents.length],
        glow: "ff4a36",
      });
      const model = "Giant" + (i + 1);
      models[model] = lines;
      const name = small(called(family));
      return {
        name: `The ${grown(family) ? moods[rank] + name : rank === 3 ? name + " king" : forms[rank] + name}`,
        model,
        limbs,
        // Each one a little larger than the one before.
        ...fit(lines, 7.4 + i * 0.9, 9.5 + i),
        // Next to other things to do the courses get fewer visits.
        finishes: (more.shared ? [0, 3, 6, 12] : [0, 3, 8, 16])[i],
        coins: [10, 25, 60, 120][i],
      };
    }),
  };
}
export type HuntPlan = ReturnType<typeof planHunt>;
const small = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
export const oneOf = (many: string) =>
  many
    .replace(/ies$/, "y")
    .replace(/(ch|sh|x|ss|z)es$/, "$1")
    .replace(/(?<!s)s$/, "");
export function planHunt(
  text: string,
  place: string,
  accents: string[],
  more: { future: boolean; fear: boolean; goods: string },
  roll: () => number,
) {
  const { fear } = more;
  const { asked, native, called } = foeWords(text, place, more);
  // One who is named hunts everywhere and grows. Otherwise each maze has its own.
  const cast = (asked.length ? asked : native.filter((f) => f !== "slime"))
    .slice(0, 3)
    .sort((a, b) => threat(a) - threat(b));
  const models: Record<string, Line[]> = {};
  const mazes = [0, 1, 2].map((i) => {
    const alone = cast.length === 1;
    const family = cast[i % cast.length];
    const rank = (alone ? i : i === 2 ? 1 : 0) as 0 | 1 | 2;
    const model = "Hunter" + (i + 1);
    const { lines, limbs } = drawFoe(family, grown(family) ? 0 : rank, {
      main: blend(
        accents[i % accents.length],
        fear ? "ffffff" : accents[i % accents.length],
        0.12,
      ),
      second: accents[(i + 1) % accents.length],
      glow: "ff4a36",
    });
    models[model] = lines;
    const form = !alone ? "" : (grown(family) ? moods : forms)[i];
    return {
      area: "Maze" + (i + 1),
      rows: layMaze([5, 6, 7][i], [5, 6, 7][i], {
        roll,
        safe: [3, 4, 4][i],
        hunters: [1, 1, 2][i],
      }),
      need: [8, 12, 20][i],
      value: [6, 18, 50][i],
      hunter: {
        name: `The ${form}${small(called(family))}`,
        model,
        limbs,
        // As large as a corridor allows, so it fills the way behind you.
        ...fit(lines, [9, 9.6, 10.2][i], 11.5),
        speed: [14, 14.8, 15.6][i],
        sight: [38, 44, 50][i],
      },
      color: accents[i % accents.length],
      sign: `${called(family)} maze`.slice(0, 24),
    };
  });
  // Two mazes of the same hunter still need different names.
  const names = ["Crooked maze", "Deep maze", "Last maze"];
  mazes.forEach((m, i) => {
    if (mazes.some((o, k) => k < i && o.sign === m.sign)) m.sign = names[i];
  });
  const gear = [
    {
      key: "bag",
      name: "Bigger bag",
      about: "Carry one more at once",
      icon: "bag",
      prices: [40, 160, 520, 1500, 4200],
    },
    {
      key: "soles",
      name: "Soft soles",
      about: "Seen from less far away",
      icon: "shoe",
      prices: [60, 260, 900, 2800],
    },
    {
      key: "sprint",
      name: "Longer sprint",
      about: "Run away for longer",
      icon: "speed",
      prices: [90, 380, 1300, 3800],
    },
  ];
  return {
    mazes,
    models,
    gear,
    goods: { one: oneOf(more.goods), many: more.goods },
  };
}
