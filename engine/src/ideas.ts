import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dice } from "./site.ts";
import { readBrief, type Activity } from "./world-plan.ts";

/**
 * New game ideas the engine can build. Every idea crosses two activities, a
 * setting and one unusual rule. How often public games already describe the
 * cross is counted, so a common one is recognized as common.
 */
type Kind = Exclude<Activity, "react" | "launch">;
const actions: Record<Kind, [string, RegExp][]> = {
  drive: [
    ["a race track with 3 laps", /\brac(?:e|es|ing)\b|driv|\bcars?\b|vehicle/i],
  ],
  fly: [["a plane and rings in the sky", /\bfly|flight|\bplanes?\b|aircraft/i]],
  climb: [
    ["a climbing course with checkpoints", /obby|obstacle|parkour|climb|jump/i],
  ],
  gather: [
    [
      "a field where players collect and sell {goods}",
      /collect|\bsell|gather|\bmine\b|harvest|farm/i,
    ],
  ],
  produce: [
    [
      "a tycoon where each player builds a workshop",
      /tycoon|factory|\bbuild|income|upgrade your/i,
    ],
  ],
  contest: [
    [
      "an arena where two teams capture rings",
      /\bteams?\b|arena|\bpvp\b|battle|fight/i,
    ],
  ],
  survive: [
    [
      "a refuge that players keep running to survive three minutes of storm",
      /surviv|disaster|storm|wave/i,
    ],
  ],
  explore: [
    [
      "a land where players explore strange places and find hidden secrets",
      /explor|secret|hidden|discover|treasure/i,
    ],
  ],
  battle: [
    [
      "a land where players fight monsters and defeat the boss",
      /monster|enem(?:y|ies)|boss|zombie|dungeon|slay/i,
    ],
  ],
  chase: [
    [
      "a maze where players fetch {goods} while a monster chases them",
      /chas|escape|\bmaze|labyrinth|run away|hunt/i,
    ],
  ],
  stride: [
    [
      "stages where every step makes players faster",
      /every step|each step|\+\s?1 speed|treadmill|get faster/i,
    ],
  ],
};
const settings: [string, string, string][] = [
  ["on the moon", "star shards", "airlock"],
  ["in a candy canyon", "candies", "gate"],
  ["on a lava mountain", "ore", "vault"],
  ["in a magic mushroom forest", "mushrooms", "door"],
  ["in a frozen valley", "crystals", "gate"],
  ["in a desert of ruins", "gems", "vault"],
  ["on a pirate island", "pearls", "gate"],
  ["in a jungle", "fruits", "door"],
  ["in a neon city", "scrap", "vault"],
  ["on a farm", "pumpkins", "barrier"],
];
// Each rule changes what players decide, none is only decoration.
const twists: [string, string][] = [
  ["together", "When {n} players stand on the scale, the {door} opens."],
  [
    "pressure",
    "Every {s} seconds the lava rises. When a player touches the lava, they take 25 damage.",
  ],
  [
    "courage",
    "Whoever pulls the lever gets {c} coins. Every {s} seconds the water rises.",
  ],
  ["hold", "When {n} players stand on the plate, the bridge appears."],
  [
    "bait",
    "Whoever takes the relic gets {c} coins. When a player takes the relic, the {door} closes.",
  ],
];

const corpus: { name: string; text: string }[] = (() => {
  const read = (path: string) =>
    JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
  const charts = Object.values(
    read("../../lib/data/roblox-snapshot.json").games,
  ) as { name: string; description?: string }[];
  const listings = read("../research/listings.json").games as {
    title: string;
    observed: string;
  }[];
  return [
    ...charts.map((g) => ({
      name: g.name,
      text: g.name + " " + (g.description ?? ""),
    })),
    ...listings.map((g) => ({
      name: g.title,
      text: g.title + " " + g.observed,
    })),
  ];
})();
const known = new Set(
  corpus.map((g) =>
    g.name
      .toLowerCase()
      .replace(/[^\p{L}\d]+/gu, " ")
      .trim(),
  ),
);
export const checkedGames = corpus.length;
/** How many of the checked public games mention both activities. */
export const mentions = (a: Kind, b: Kind) =>
  corpus.filter(
    ({ text }) => actions[a][0][1].test(text) && actions[b][0][1].test(text),
  ).length;
export const isKnownTitle = (title: string) =>
  known.has(
    title
      .toLowerCase()
      .replace(/[^\p{L}\d]+/gu, " ")
      .trim(),
  );

/** Two rounds for everybody or two courses in one do not fit. */
const clash = ["contest+survive", "climb+stride"];
export type Idea = {
  prompt: string;
  activities: [Kind, Kind];
  setting: string;
  twist: string;
  mentions: number;
};
export function ideas(count: number, seed: number, keep?: Kind): Idea[] {
  const roll = dice(seed, "ideas");
  const pick = <T>(list: readonly T[]) =>
    list[Math.floor(roll() * list.length)];
  const kinds = Object.keys(actions) as Kind[];
  const list: Idea[] = [];
  const seen = new Map<string, number>();
  const uses = (key: string) => seen.get(key) ?? 0;
  for (let i = 0; i < count; i++) {
    // The least used and least common of a few throws wins.
    const best = Array.from({ length: 24 }, () => {
      const a = keep ?? pick(kinds);
      const b = pick(
        kinds.filter(
          (k) => k !== a && !clash.includes([a, k].sort().join("+")),
        ),
      );
      const [place, goods, door] = pick(settings);
      const [twist, rule] = pick(twists);
      const common = mentions(a, b);
      const pair = [a, b].sort().join("+");
      return {
        cost:
          uses(pair) * 4 +
          uses(place) * 3 +
          uses(twist) * 2 +
          (10 * common) / checkedGames +
          roll(),
        pair,
        rule,
        door,
        goods,
        idea: {
          activities: [a, b] as [Kind, Kind],
          setting: place,
          twist,
          mentions: common,
        },
      };
    }).sort((x, y) => x.cost - y.cost)[0];
    for (const key of [best.pair, best.idea.setting, best.idea.twist])
      seen.set(key, uses(key) + 1);
    const text = (k: Kind) => actions[k][0][0].replace("{goods}", best.goods);
    const [a, b] = best.idea.activities;
    const world = `${text(a)} and ${text(b)} ${best.idea.setting}. `;
    const rule = best.rule
      .replace("{n}", String(2 + Math.floor(roll() * 2)))
      .replace("{s}", String(20 + 10 * Math.floor(roll() * 4)))
      .replace("{c}", String(5 + 5 * Math.floor(roll() * 5)))
      .replace("{door}", best.door);
    list.push({
      prompt: world[0].toUpperCase() + world.slice(1) + rule,
      ...best.idea,
    });
  }
  return list;
}
/** The activity of a trend, so an idea keeps its mechanic and nothing else. */
export function activityOf(loop: string): Kind | undefined {
  return (Object.keys(actions) as Kind[]).find(
    (k) =>
      readBrief(loop).activities.includes(k) || actions[k][0][1].test(loop),
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [count = "8", seed = "1"] = process.argv.slice(2);
  for (const idea of ideas(Number(count), Number(seed)))
    console.log(
      `${idea.prompt}\n  ${idea.mentions} of ${checkedGames} checked public games mention ${idea.activities.join(" and ")} together\n`,
    );
}
