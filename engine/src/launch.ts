import {
  bodyNames,
  blend,
  creature,
  projectiles,
  line,
  partsOf,
  scenery,
  type Body,
  type Line,
} from "./models.ts";

/**
 * "Launch something into zones, bring home what lives there, get stronger" as a
 * plan of data: words, zones, finds and prices. No genre and no named game. The
 * same plan can come from a model, this file only fills it from a short brief.
 */
export type Way = "up" | "across" | "down";
export type Verb = "throw" | "kick" | "cast" | "drop" | "press";
export type Zone = {
  name: string;
  from: number;
  sky: string;
  glow: string;
  haze: number;
  clock: number;
  scenery: string[];
  ground?: string;
};
export type Kind = {
  model: string;
  name: string;
  zone: number;
  tier: number;
  income: number;
};
type Look = [
  name: string,
  sky: string,
  glow: string,
  haze: number,
  clock: number,
  scenery: string,
  colors: string,
  bodies: string,
  word: string,
];
/** Zone sets from near to far. Names and palettes are our own. */
const sets: Record<string, Look[]> = {
  sky: [
    [
      "Rooftop Breeze",
      "8fd0ff",
      "ffd23f",
      0.28,
      14,
      "towers balloon cloud",
      "ff9f6e ffd9a0 ffe15a",
      "bird blob beast",
      "Roof",
    ],
    [
      "Cloud Meadow",
      "bfe6ff",
      "ffffff",
      0.36,
      13,
      "cloud island cloud",
      "9fd8ff ffffff fff2a8",
      "blob bird beast",
      "Cloud",
    ],
    [
      "Lantern Dusk",
      "ff9a6b",
      "ffd27a",
      0.34,
      18,
      "lanterns island balloon",
      "ff8a5c 8a4fd8 ffe08a",
      "moth bird serpent",
      "Lantern",
    ],
    [
      "Aurora Veil",
      "3fd6b0",
      "8dffd9",
      0.3,
      5.4,
      "crystals cloud lanterns",
      "4fe0b8 3a8fd8 d9ff9a",
      "serpent moth jelly",
      "Aurora",
    ],
    [
      "Moon Harbor",
      "3a4a78",
      "cfe0ff",
      0.12,
      0,
      "rocks star rocks",
      "c9d2e6 8794b8 fff2a8",
      "golem beast crab",
      "Moon",
    ],
    [
      "Ring Gardens",
      "5a3a8a",
      "ff9ae0",
      0.1,
      0,
      "planet star rocks",
      "c58bff ff8ac8 8ff6ff",
      "jelly serpent moth",
      "Ring",
    ],
    [
      "Comet Reef",
      "123a66",
      "6ff0ff",
      0.08,
      0,
      "crystals gate planet",
      "3fb8ff 2f5fd8 b8ffff",
      "fish serpent golem",
      "Comet",
    ],
    [
      "Edge of Night",
      "1a0f2e",
      "ff5fa8",
      0.05,
      0,
      "gate star planet",
      "3a2f5a ff5fa8 ffe15a",
      "golem jelly beast",
      "Void",
    ],
  ],
  land: [
    [
      "Farm Lane",
      "a8dcff",
      "ffd23f",
      0.26,
      14,
      "island balloon island",
      "8fcf6a ffd9a0 ffe15a",
      "beast bird blob",
      "Meadow",
    ],
    [
      "Mushroom Hollow",
      "9fd0a8",
      "ffb3d9",
      0.32,
      11,
      "mushrooms roots mushrooms",
      "ff7a8a fff0dc ffd1f0",
      "blob moth crab",
      "Spore",
    ],
    [
      "Copper Canyon",
      "ffb27a",
      "ffe08a",
      0.3,
      17,
      "rocks bones rocks",
      "d9793f a8542f ffe08a",
      "serpent golem beast",
      "Copper",
    ],
    [
      "Frost Ridge",
      "d6ecff",
      "8fe8ff",
      0.36,
      10,
      "iceberg crystals iceberg",
      "e6f6ff 9fc8e8 8fe8ff",
      "beast bird golem",
      "Frost",
    ],
    [
      "Lantern City",
      "3a3f78",
      "ffb84d",
      0.24,
      20,
      "towers lanterns towers",
      "ff8a5c 4f5fb8 ffe08a",
      "bird beast golem",
      "Neon",
    ],
    [
      "Ember Plains",
      "6a2f2a",
      "ff7a2f",
      0.34,
      19,
      "magma rocks magma",
      "ff6a2b 5a3a3a ffd23f",
      "golem crab serpent",
      "Ember",
    ],
    [
      "Prism Steppe",
      "4a3a8a",
      "b88fff",
      0.22,
      0,
      "crystals gate crystals",
      "a86bff 5fd8ff ffe6ff",
      "jelly moth serpent",
      "Prism",
    ],
    [
      "World's Edge",
      "141a3a",
      "6ff0c8",
      0.1,
      0,
      "gate star planet",
      "3a4f8a 6ff0c8 ffffff",
      "golem jelly bird",
      "Edge",
    ],
  ],
  sea: [
    [
      "Sunny Shallows",
      "9fe3f0",
      "ffd23f",
      0.26,
      14,
      "island coral island",
      "ffb86f fff0c0 ffe15a",
      "crab fish bird",
      "Sand",
    ],
    [
      "Palm Cays",
      "8fe0d0",
      "a6ff4d",
      0.28,
      13,
      "island reef coral",
      "6fd88f ffd9a0 d9ff7a",
      "bird beast crab",
      "Palm",
    ],
    [
      "Coral Arches",
      "ff9fb0",
      "ff6fa8",
      0.32,
      17.6,
      "reef coral reef",
      "ff7f9f ffc0d0 fff2a8",
      "fish crab jelly",
      "Coral",
    ],
    [
      "Mist Isles",
      "b8c4cc",
      "e8fff8",
      0.5,
      7,
      "reef lanterns island",
      "9fb0b8 e8f0f0 8dffd9",
      "moth serpent blob",
      "Mist",
    ],
    [
      "Ember Archipelago",
      "ff7a4a",
      "ffb02e",
      0.38,
      18,
      "magma rocks magma",
      "ff6a3c 5a3a38 ffd23f",
      "golem crab serpent",
      "Ember",
    ],
    [
      "Glass Bergs",
      "a8e4ff",
      "ffffff",
      0.24,
      10,
      "iceberg crystals iceberg",
      "bfeaff 5fb0f0 ffffff",
      "beast bird golem",
      "Frost",
    ],
    [
      "Thunder Shoals",
      "4a5578",
      "8fb8ff",
      0.42,
      19,
      "wreck rocks reef",
      "5f6fa8 c9d8ff fff27a",
      "serpent fish jelly",
      "Storm",
    ],
    [
      "Edge of the Map",
      "2a1f4a",
      "ffc83d",
      0.12,
      0,
      "gate wreck crystals",
      "4a3a7a ffc83d ff8ff0",
      "golem serpent fish",
      "Myth",
    ],
  ],
  deep: [
    [
      "Sunlit Reef",
      "6fd8e8",
      "ffe15a",
      0.4,
      14,
      "coral reef kelp",
      "ff9f6e fff0c0 ffe15a",
      "fish crab blob",
      "Reef",
    ],
    [
      "Kelp Halls",
      "3fae8a",
      "b8ff6f",
      0.46,
      12,
      "kelp coral kelp",
      "5fc88f 2f7a5a d9ff7a",
      "serpent fish crab",
      "Kelp",
    ],
    [
      "Wreck Row",
      "3a86a8",
      "ffc83d",
      0.5,
      10,
      "wreck kelp wreck",
      "8fa8b8 c98a4a ffd23f",
      "crab golem fish",
      "Rust",
    ],
    [
      "Jelly Drift",
      "7a4fc8",
      "ff9ae0",
      0.46,
      7,
      "lanterns coral kelp",
      "ff9ae0 a86fff 8ff6ff",
      "jelly moth fish",
      "Drift",
    ],
    [
      "Trench Lights",
      "1f3f78",
      "6ff0ff",
      0.5,
      5,
      "rocks lanterns crystals",
      "2f6fd8 6ff0ff ffffff",
      "fish serpent jelly",
      "Trench",
    ],
    [
      "Vent Gardens",
      "5a2430",
      "ff7a3a",
      0.5,
      4,
      "magma mushrooms magma",
      "d8433b ffb02e fff27a",
      "crab golem serpent",
      "Vent",
    ],
    [
      "Giant's Rest",
      "2a4a4a",
      "8dffd9",
      0.46,
      3,
      "bones rocks bones",
      "d9e8d8 5a8a80 8dffd9",
      "golem beast serpent",
      "Bone",
    ],
    [
      "Sunken Throne",
      "140f30",
      "ffc83d",
      0.4,
      0,
      "reef gate crystals",
      "4a3f8a ffc83d ff8ff0",
      "golem jelly serpent",
      "Abyss",
    ],
  ],
  core: [
    [
      "Topsoil",
      "b98a5a",
      "a6ff4d",
      0.42,
      12,
      "roots mushrooms roots",
      "b98a5a 7ddc6a d9ff7a",
      "beast crab blob",
      "Mud",
    ],
    [
      "Root Halls",
      "7a8a4a",
      "d9ff7a",
      0.46,
      10,
      "roots lanterns mushrooms",
      "8fb85a 5a3f2a ffe15a",
      "moth beast serpent",
      "Root",
    ],
    [
      "Mushroom Deep",
      "8a5fb0",
      "8ff6ff",
      0.44,
      8,
      "mushrooms crystals mushrooms",
      "e06a8a f2e6d2 8ff6ff",
      "blob moth beast",
      "Spore",
    ],
    [
      "Crystal Vein",
      "3a7ab8",
      "8ff6ff",
      0.34,
      6,
      "crystals rocks crystals",
      "6fc8ff b79bff ffffff",
      "golem bird crab",
      "Crystal",
    ],
    [
      "Fossil Vault",
      "a8926a",
      "ffe08a",
      0.46,
      9,
      "bones rocks bones",
      "e8dcc0 8a7350 ffb02e",
      "beast serpent golem",
      "Fossil",
    ],
    [
      "Magma Falls",
      "d8502a",
      "ffb02e",
      0.46,
      18,
      "magma rocks magma",
      "ff6a2b 4a3030 ffe15a",
      "serpent golem crab",
      "Magma",
    ],
    [
      "Echo Abyss",
      "1f2f4a",
      "a88fff",
      0.36,
      0,
      "gate rocks lanterns",
      "3a4a78 a88fff 8dffd9",
      "moth jelly serpent",
      "Echo",
    ],
    [
      "Heart of Stone",
      "4a1020",
      "fff27a",
      0.4,
      0,
      "gate magma crystals",
      "ff3b30 ffc83d ffffff",
      "golem beast jelly",
      "Heart",
    ],
  ],
};

/** What the land below a zone is made of, from near to far. */
const soils = "8fcf6a 7fae78 c98a55 eef6fb 4a5270 4a3532 6a5aa8 2a3358".split(
  " ",
);
const words: { verb: Verb; test: RegExp; action: string }[] = [
  {
    verb: "kick",
    test: /\bkick|\bschie(?:ß|ss)(?:t|en)?\b.*\b(?:ball|kürbis)|\btritt|\btreten/,
    action: "Kick",
  },
  {
    verb: "cast",
    test: /\bcast\b|\bangel|\bfishing|\bfish for|auswerfen/,
    action: "Cast",
  },
  {
    verb: "drop",
    test: /\bdrop|fallen ?lassen|fallenlass|lass\w* .*fallen/,
    action: "Drop",
  },
  {
    verb: "press",
    test: /\blaunch|\bshoot|\bsnipe|\bfire\b|\babschie(?:ß|ss)|\bschie(?:ß|ss)|katapult|catapult|cannon|kanone|slingshot|schleuder/,
    action: "Launch",
  },
  {
    verb: "throw",
    test: /\bthrow|\btoss|\bhurl|\byeet|\bw[ei]rf|\bwerfen|\bwurf|\bgeworfen|\bschmei(?:ß|ss)/,
    action: "Throw",
  },
];
/** Objects with a model of their own, and rounder or squarer relatives. */
const things: [RegExp, string, string][] = [
  [/\beggs?\b|\bei(?:er)?\b/, "egg", "egg"],
  [/pumpkins?|kürbis(?:se)?/, "pumpkin", "pumpkin"],
  [/rockets?|raketen?/, "rocket", "rocket"],
  [/lanterns?|laternen?/, "lantern", "lantern"],
  [/crates?|kisten?|packages?|pakete?|presents?|geschenke?/, "crate", "crate"],
  [
    /food|essen|fruits?|frucht|früchte|obst|apples?|apfel|äpfel|melonen?|melons?/,
    "fruit",
    "fruit",
  ],
  [/snowballs?|schneebälle?|schneeball/, "ball", "snowball"],
  [/rocks?|stones?|steine?|boulders?/, "ball", "rock"],
  [/balls?|kugeln?|orbs?\b/, "ball", "ball"],
];
/** What brings the finds. Without one the launch would have no reward. */
const catches =
  /\bpets?\b|haustier|\btiere?n?\b|animals?|monsters?|creatures?|kreatur|critters?|dragons?|drache|\bfish\b|fische?\b|dinos?|brainrots?|hatch|schlüpf|collect|sammel|sammle|\bcatch|\bfang|beasts?\b|bestien?|\bfind\b|\bfinde|bring back|\bdiscover/;
/** Finds with a word of their own, and the bodies that look like it. */
const nouns: [RegExp, string, Body[]?][] = [
  [/monster/, "monster"],
  [/dragon|drache/, "dragon", ["serpent", "moth", "beast"]],
  [/dino/, "dino", ["beast", "serpent"]],
  [/penguin|pinguin/, "penguin", ["bird"]],
  [
    /\bbirds?\b|vögel|vogel|\bducks?\b|\benten?\b|\bowls?\b|eulen?\b/,
    "bird",
    ["bird"],
  ],
  [/firefl|glühwürm/, "firefly", ["moth"]],
  [/butterfl|schmetterling|\bmoths?\b/, "butterfly", ["moth"]],
  [/slime|schleim/, "slime", ["blob", "jelly"]],
  [/robots?\b|roboter/, "robot", ["golem"]],
  [/\bcrabs?\b|krabbe|krebse/, "crab", ["crab"]],
  [/\baliens?\b|außerirdisch/, "alien", ["jelly", "blob", "crab"]],
  [
    /\bfish\b|fische?\b|fishing|\bangel/,
    "fish",
    ["fish", "fish", "crab", "serpent"],
  ],
  [/\bpets?\b|haustier/, "pet"],
  [/animals?|\btiere?n?\b/, "animal"],
];
/** The word right after the verb, for objects without a model of their own. */
const named =
  /(?:throw|toss|hurl|yeet|kick|drop|launch|shoot|fire|cast)(?:ing|s|es)?\s+(?:(?:an?|your|the|some|giant|huge|big|tiny|magic)\s+)+([a-z]{3,16})\b/;

export type LaunchBrief = {
  verb: Verb;
  action: string;
  way: Way;
  set: keyof typeof sets;
  object: string;
  noun: string;
  find: string;
  /** Bodies that look like the finds the brief names. */
  bodies?: Body[];
  shop: boolean;
  /** What the plan had to choose or simplify. */
  notes: string[];
};
/** Reads who launches what where. Undefined when the brief is about something else. */
export function readLaunch(prompt: string): LaunchBrief | undefined {
  const text = prompt.normalize("NFKC").toLowerCase();
  const hit = words.find((w) => w.test.test(text));
  if (!hit) return;
  // Throwing at players or in a ball sport is another game.
  if (
    /\bat (?:each other|players|enemies|opponents)|gegner|basketball|dodge|baseball|bowling|\bgoal\b|\btor(?:e|en)?\b|\bpvp\b/.test(
      text,
    )
  )
    return;
  const place =
    /weltall|weltraum|\bspace\b|\bsky\b|himmel|\bmond\b|\bmoon\b|stars?\b|sterne?|as (?:high|far)|so (?:hoch|weit)|möglichst (?:hoch|weit)|higher|höher|further|farther|weiter|\bdeep|\btief|ocean|ozean|\bmeer\b|\bsea\b|core\b|erdkern|underground|islands?|inseln?|zones?\b|zonen?\b|across|upward|nach oben|\bover (?:the|a) |\bover (?:mountains|hills|cities)|über (?:den|die|das|einen|eine) |mountains?\b|berge?\b|canyon|\bdesert|wüste|as far|distance/;
  // Words are searched where they stand first: a wish before a reference wins.
  const own = place.exec(text)?.index;
  const first = <T extends [RegExp, ...unknown[]]>(list: T[]) =>
    list
      .map((row) => ({ row, at: text.search(row[0]) }))
      .filter((o) => o.at >= 0)
      .sort((a, b) => a.at - b.at)[0]?.row;
  const thing = first(things);
  if (
    !(thing || catches.test(text)) ||
    !(own !== undefined || hit.verb === "cast")
  )
    return;
  // Only the sentence that names the place decides on the way.
  const line = text.split(/(?<=[.;!?])\s/).find((l) => place.test(l)) ?? text;
  const water =
    /ocean|ozean|\bmeer\b|\bsea\b|\bsee\b|\blake|wasser|water|trench|tiefsee|unterwasser|islands?|inseln?|lagoon/.test(
      line,
    );
  const down =
    hit.verb === "cast" ||
    ((hit.verb === "drop" ||
      /\binto the (?:deep|core|earth|ground|abyss)|erdkern|\bcore\b|in die tiefe|tiefsee|underground|unter die erde|\bhole\b|\bloch\b|schacht|\bshaft/.test(
        line,
      )) &&
      !/across|\bover\b|über(?:s| das| den| die)/.test(line));
  const flat =
    !down &&
    /across|islands?|inseln?|\bweit|\bfar\b|distance|\bover\b|über(?:s| das| den| die| einen| eine)? |mountains?\b|berge?\b|canyon|desert|wüste/.test(
      line,
    ) &&
    !/space|weltall|weltraum|\bsky\b|himmel|hoch\b|high\b|\bmoon\b|\bmond\b/.test(
      line,
    );
  const way: Way = down ? "down" : flat ? "across" : "up";
  const set =
    way === "up"
      ? "sky"
      : way === "across"
        ? water
          ? "sea"
          : "land"
        : water || hit.verb === "cast"
          ? "deep"
          : "core";
  const word = thing ? undefined : named.exec(text)?.[1];
  const find = first(nouns);
  const notes: string[] = [];
  if (!thing && hit.verb !== "cast")
    notes.push(
      word
        ? `The ${word} has no model of its own and flies as a crate`
        : "No object is named, so the plan chose one",
    );
  const wanted =
    /(?:collect|catch|hatch|find|bring (?:back|home)|sammle|sammeln?|fange?n?)\s+(?:the |rare |wild |seltene |wilde )*([\p{L}]{4,16})/u.exec(
      text,
    )?.[1];
  if (!find && wanted)
    notes.push(`No body looks like "${wanted}", so the finds are our own`);
  const object =
    hit.verb === "cast"
      ? "lure"
      : (thing?.[1] ??
        (word
          ? "crate"
          : {
              sky: "rocket",
              sea: "ball",
              land: "ball",
              deep: "lantern",
              core: "crate",
            }[set]!));
  return {
    verb: hit.verb,
    action: hit.action,
    way,
    set,
    object,
    noun: hit.verb === "cast" ? "lure" : (thing?.[2] ?? word ?? object),
    find: find?.[1] ?? "critter",
    ...(find?.[2] ? { bodies: find[2] } : {}),
    shop: !/\b(?:no|without|kein(?:en|e)?|ohne)\s+(?:\p{L}+\s+)?(?:shops?|upgrades?|laden)\b/u.test(
      text,
    ),
    notes,
  };
}

// ------------------------------------------------------------------ economy

export const from = [0, 45, 240, 1500, 9000, 60000, 400000, 3000000];
const base = [1, 6, 32, 170, 900, 4800, 26000, 140000];
const share = [1, 2.4, 7, 30];
export const tiers = [
  [1, 0],
  [4, 90],
  [14, 6500],
  [50, 95000],
  [190, 1100000],
  [750, 11000000],
  [3000, 100000000],
  [12000, 800000000],
].map(([gain, price]) => ({ gain, price }));
export const gears = [
  [1, 0],
  [1.3, 700],
  [1.7, 26000],
  [2.2, 330000],
  [2.9, 3600000],
  [3.8, 36000000],
  [5, 330000000],
  [6.5, 2400000000],
].map(([factor, price]) => ({ factor, price }));
export const slotPrice = 400;
export const slotGrowth = 9;

/**
 * Plays the numbers of a plan with a player who follows the shown goals at
 * walking pace. Returns the minute in which every zone is first reached.
 */
export function rehearse(
  plan: { slots?: number; walk?: number; grade?: number } = {},
) {
  const { slots = 6, walk = 11, grade = 1.0 } = plan;
  let time = 0,
    power = 20,
    coins = 0,
    tier = 0,
    gear = 0,
    places = slots,
    best = -1;
  const pen: number[] = [];
  const reached: number[] = [];
  const rate = () => pen.reduce((a, b) => a + b, 0) * 1.3;
  const pass = (s: number) => {
    time += s;
    coins += rate() * s;
  };
  const zoneOf = (r: number) => from.findLastIndex((f) => r >= f);
  let throws = 0;
  while (time < 24 * 3600 && best < from.length - 1) {
    const next = from[best + 1];
    if (tiers[tier + 1] && coins >= tiers[tier + 1].price) {
      coins -= tiers[++tier].price;
      pass(walk);
    } else if (gears[gear + 1] && coins >= gears[gear + 1].price) {
      coins -= gears[++gear].price;
      pass(walk);
    } else if (
      places < 12 &&
      pen.length >= places &&
      coins >= slotPrice * slotGrowth ** (places - slots)
    ) {
      coins -= slotPrice * slotGrowth ** (places++ - slots);
      pass(walk / 2);
    } else if (
      throws % 3 &&
      best >= 0 &&
      power * grade * gears[gear].factor < next
    ) {
      // Two sets of training for every launch, as the goals suggest.
      const reps = Math.min(
        30,
        Math.ceil(
          (next / gears[gear].factor / grade - power) / tiers[tier].gain,
        ),
      );
      pass(walk + reps);
      power += reps * tiers[tier].gain;
      throws++;
    } else {
      const zone = zoneOf(power * grade * gears[gear].factor);
      pass(2 * walk + 6 + zone);
      throws++;
      // The typical find of a zone, now and then a better one.
      const value = base[zone] * share[throws % 4 ? 0 : throws % 9 ? 1 : 2];
      if (pen.length < places) pen.push(value);
      else {
        const low = Math.min(...pen);
        if (low < value) pen[pen.indexOf(low)] = value;
      }
      if (zone > best) {
        for (let z = best + 1; z <= zone; z++) reached[z] = time / 60;
        best = zone;
      }
    }
  }
  return reached;
}

// --------------------------------------------------------------------- plan

const stationNames: Record<Verb, string[]> = {
  throw: [
    "Pebble",
    "Brick",
    "Barrel",
    "Anvil",
    "Boulder",
    "Safe",
    "Truck Axle",
    "Moon Rock",
  ],
  kick: [
    "Pebble",
    "Brick",
    "Barrel",
    "Anvil",
    "Boulder",
    "Safe",
    "Truck Axle",
    "Moon Rock",
  ],
  cast: [
    "Twig",
    "Oar",
    "Anchor",
    "Net Winch",
    "Mast",
    "Ship Chain",
    "Lighthouse",
    "Kraken Arm",
  ],
  drop: [
    "Pebble",
    "Brick",
    "Barrel",
    "Anvil",
    "Boulder",
    "Safe",
    "Drill Head",
    "Core Shard",
  ],
  press: [
    "Spring",
    "Coil",
    "Piston",
    "Turbine",
    "Dynamo",
    "Reactor",
    "Thruster",
    "Star Engine",
  ],
};
const gearNames = [
  "Plain Trail",
  "Ribbon Trail",
  "Leaf Trail",
  "Spark Trail",
  "Frost Trail",
  "Flame Trail",
  "Prism Trail",
  "Comet Trail",
];
const gearColors = [
  "ffffff",
  "ff9ac8",
  "8ce04a",
  "ffe15a",
  "8fe3ff",
  "ff7a3a",
  "c58bff",
  "6ff0ff",
];

/** Things look like themselves, whatever the first zone is colored in. */
const tones: Record<string, { main: string; second: string; glow: string }> = {
  lure: { main: "ff4f5e", second: "f7fbff", glow: "ffe15a" },
  egg: { main: "fff1cf", second: "ff7a8a", glow: "ffd23f" },
  pumpkin: { main: "ff8a2b", second: "4f8f3a", glow: "ffe15a" },
  crate: { main: "c08a4e", second: "7a4e2d", glow: "ffd23f" },
  rocket: { main: "f4f7fa", second: "ff4f5e", glow: "ffb02e" },
  lantern: { main: "ff5f5f", second: "ffd23f", glow: "fff1a8" },
  fruit: { main: "ff5a6e", second: "4fae4a", glow: "ffe15a" },
  snowball: { main: "f7fbff", second: "cfe6f7", glow: "ffffff" },
  rock: { main: "8b929c", second: "6d747e", glow: "b8c0ca" },
  ball: { main: "3aa0ff", second: "ffffff", glow: "ffe15a" },
};
export type LaunchPlan = {
  brief: LaunchBrief;
  zones: Zone[];
  kinds: Kind[];
  models: Record<string, Line[]>;
  stations: { name: string; gain: number; price: number }[];
  gear: { name: string; factor: number; price: number; color: string }[];
};
/** Fills a brief with zones, 32 own creatures, their models and prices. */
export function planLaunch(
  brief: LaunchBrief,
  seed: number,
  dice: (seed: number, name: string) => () => number,
): LaunchPlan {
  const looks = sets[brief.set];
  const models: Record<string, Line[]> = {};
  const kinds: Kind[] = [];
  const used = new Set<string>();
  looks.forEach((look, z) => {
    const palette = look[6].split(" ");
    const plans = brief.bodies ?? (look[7].split(" ") as Body[]);
    const roll = dice(seed, "zone" + z);
    for (const key of new Set(look[5].split(" "))) {
      const name = `Z${z + 1}_${key}`;
      models[name] = scenery[key](
        { main: palette[0], second: palette[1], glow: look[2] },
        roll,
      );
    }
    for (let t = 1; t <= 4; t++) {
      // Legendary finds take the most imposing body of their zone.
      const body = plans[(t - 1 + Math.floor(roll() * 1.6)) % plans.length];
      const shifted = [
        t % 2 ? palette[0] : palette[1],
        t % 2 ? palette[1] : palette[0],
        t === 4 ? look[2] : palette[2],
      ].map((c, i) => (i < 2 && t === 3 ? blend(c, look[2], 0.35) : c));
      const model = `C${z + 1}_${t}`;
      models[model] = creature(body, shifted, t, dice(seed, model));
      const options = bodyNames[body];
      let name = "";
      for (let i = 0; !name || used.has(name); i++)
        name = `${["", "", "Bright ", "Royal "][t - 1]}${look[8]} ${options[(Math.floor(roll() * 3) + i) % 3]}${i > 3 ? " " + i : ""}`;
      used.add(name);
      kinds.push({
        model,
        name,
        zone: z + 1,
        tier: t,
        income: Math.max(1, Math.round(base[z] * share[t - 1])),
      });
    }
  });
  models.Object = projectiles[brief.object](
    tones[brief.noun] ?? tones[brief.object],
  );
  return {
    brief,
    models,
    kinds,
    zones: looks.map(([name, sky, glow, haze, clock, keys], i) => ({
      name,
      from: from[i],
      sky,
      glow,
      haze,
      clock,
      scenery: keys.split(" ").map((k) => `Z${i + 1}_${k}`),
      ...(brief.set === "land" ? { ground: soils[i] } : {}),
    })),
    stations: tiers.map((t, i) => ({
      name: stationNames[brief.verb][i],
      ...t,
    })),
    gear: gears.slice(0, brief.shop ? undefined : 1).map((g, i) => ({
      name: gearNames[i],
      ...g,
      color: gearColors[i],
    })),
  };
}

// ---------------------------------------------------------------------- map

/** Large pieces around the pads. They say at a glance where a launch goes. */
const landmarks: Record<Way, (zones: Zone[], accent: string) => Line[]> = {
  // A mast striped in the colors of all zones, with a deck at every one.
  up(zones, accent) {
    const out = [
      line("round", [0, 1, 0], [13, 2, 13], "e8edf2", "Marble"),
      line("round", [0, 2.4, 0], [10, 0.8, 10], accent, "Neon"),
    ];
    zones.forEach((z, i) => {
      const y = 3 + i * 9;
      const r = 4.6 - i * 0.36;
      out.push(
        line("round", [0, y + 4.5, 0], [r, 9, r], z.sky, "SmoothPlastic"),
        line(
          "round",
          [0, y + 8.6, 0],
          [r + 3.4, 0.7, r + 3.4],
          "f4f7fa",
          "Marble",
        ),
        line("round", [0, y + 9.1, 0], [r + 1.6, 0.4, r + 1.6], z.glow, "Neon"),
      );
    });
    const top = 3 + zones.length * 9;
    out.push(
      line("round", [0, top + 5, 0], [1, 10, 1], "d5dbe0", "Metal"),
      line("ball", [0, top + 11, 0], [5, 5, 5], zones.at(-1)!.glow, "Neon"),
      line("box", [0, top + 6, 0], [12, 0.6, 0.6], accent, "Metal"),
      line("box", [0, top + 6, 0], [0.6, 0.6, 12], accent, "Metal"),
    );
    return out;
  },
  // A lighthouse whose rings count the zones out at sea.
  across(zones, accent) {
    const out = [
      line("ball", [0, -1, 0], [17, 8, 17], "8b8f98", "Slate"),
      line("ball", [6, 0, 4], [8, 6, 8], "777c86", "Slate"),
    ];
    zones.forEach((z, i) => {
      const r = 8.4 - i * 0.5;
      out.push(
        line(
          "round",
          [0, 5.5 + i * 5, 0],
          [r, 5, r],
          i % 2 ? "f7f3ea" : z.sky,
          "SmoothPlastic",
        ),
        line(
          "round",
          [0, 7.8 + i * 5, 0],
          [r + 0.4, 0.5, r + 0.4],
          z.glow,
          "Neon",
        ),
      );
    });
    out.push(
      line("round", [0, 44, 0], [9, 1, 9], "3a424c", "Metal"),
      line("round", [0, 47, 0], [5, 5, 5], "fff1c9", "Neon"),
      line("round", [0, 50, 0], [7, 1, 7], accent, "Metal"),
      line("ball", [0, 51, 0], [5.4, 4, 5.4], accent, "Metal"),
      line("box", [0, 47, -12], [2.4, 2, 18], "fff1c9", "Neon"),
      line("box", [0, 47, 12], [2.4, 2, 18], "fff1c9", "Neon"),
    );
    return out;
  },
  // A derrick over a glowing shaft with a layer model of the way down.
  down(zones, accent) {
    const out = [
      line("round", [0, 0.5, 0], [22, 1, 22], "3a424c", "Metal"),
      line("round", [0, 0.9, 0], [18, 0.6, 18], zones[0].glow, "Neon"),
      line(
        "round",
        [0, 1.1, 0],
        [15, 0.6, 15],
        zones.at(-1)!.sky,
        "SmoothPlastic",
      ),
      line("round", [0, 1.3, 0], [8, 0.5, 8], "05070a", "SmoothPlastic"),
    ];
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        for (let i = 0; i < 4; i++)
          out.push(
            line(
              "box",
              [x * (9 - i * 1.9), 5 + i * 9, z * (9 - i * 1.9)],
              [1.5, 10, 1.5],
              i % 2 ? "f4f7fa" : accent,
              "Metal",
            ),
          );
    for (let i = 0; i < 4; i++) {
      const w = 18.6 - i * 3.8;
      for (const s of [-1, 1])
        out.push(
          line(
            "box",
            [0, 9.6 + i * 9, (s * w) / 2 - s * 0.8],
            [w, 0.8, 0.8],
            "d5dbe0",
            "Metal",
          ),
          line(
            "box",
            [(s * w) / 2 - s * 0.8, 9.6 + i * 9, 0],
            [0.8, 0.8, w],
            "d5dbe0",
            "Metal",
          ),
        );
    }
    out.push(
      line("roundX", [0, 40, 0], [2, 6, 6], accent, "Metal"),
      line("round", [0, 27, 0], [0.4, 24, 0.4], "2b333b", "Metal"),
      line("ball", [0, 14, 0], [4, 4, 4], "ffe15a", "Neon"),
    );
    return out;
  },
};
const floats = /cloud|balloon|lantern|star|planet|island/;
const small = {
  /** An arch over the way to the pads with the flying object on top. */
  gateway: (a: string, b: string, c: string) => [
    ...[-1, 1].flatMap((s) => [
      line("box", [s * 12, 1, 0], [7, 2, 7], "f0ead8", "Marble"),
      line("round", [s * 12, 9, 0], [4.4, 15, 4.4], a),
      line("round", [s * 12, 4, 0], [5, 1, 5], "ffffff", "Neon"),
      line("round", [s * 12, 12, 0], [5, 1, 5], "ffffff", "Neon"),
      line("box", [s * 12, 17.4, 0], [6.4, 1.8, 6.4], "f0ead8", "Marble"),
      line("ball", [s * 12, 20.2, 0], [4.4, 4.4, 4.4], c, "Neon"),
      line("box", [s * 17.6, 9.6, 0], [6, 9, 0.3], b, "Fabric"),
      line(
        s < 0 ? "slope1" : "slope3",
        [s * 17.6, 14.6, 0],
        [6, 1, 0.5],
        b,
        "Fabric",
      ),
    ]),
    line("box", [0, 19, 0], [20, 2.4, 3.4], a),
    line("box", [0, 21, 0], [13, 1.8, 4.4], b),
    line("box", [0, 22.4, 0], [8, 1, 5.4], "fff7d6", "Neon"),
  ],
  /** A hoop of light. Flat for a way up or down, standing for a way across. */
  hoop: (color: string, flat: boolean) =>
    Array.from({ length: 16 }, (_, i) => {
      const t = (i / 16) * Math.PI * 2;
      const [p, q] = [Math.cos(t) * 11, Math.sin(t) * 11];
      return line(
        "ball",
        flat ? [p, 0, q] : [p, q, 0],
        [1.8, 1.8, 1.8],
        i % 4 ? color : "ffffff",
        "Neon",
      );
    }),
  pedestal: (accent: string) => [
    line("round", [0, 0.6, 0], [10, 1.2, 10], "f0ead8", "Marble"),
    line("round", [0, 1.5, 0], [8.4, 0.8, 8.4], accent, "SmoothPlastic"),
    line("round", [0, 2, 0], [7.4, 0.3, 7.4], "fff7d6", "Neon"),
  ],
  lamp: (accent: string) => [
    line("round", [0, 0.4, 0], [2, 0.8, 2], "2b333b", "Metal"),
    line("round", [0, 4.5, 0], [0.5, 8, 0.5], "2b333b", "Metal"),
    line("ball", [0, 9, 0], [2.4, 2.4, 2.4], "fff1c9", "Neon"),
    line("round", [0, 10.4, 0], [2.6, 0.5, 2.6], accent, "Metal"),
  ],
  banner: (a: string, b: string) => [
    line("box", [0, 0.5, 0], [2.6, 1, 2.6], "3a424c", "Metal"),
    line("round", [0, 8, 0], [0.6, 15, 0.6], "d5dbe0", "Metal"),
    line("box", [0, 14.6, -0.6], [5.6, 0.5, 0.5], "d5dbe0", "Metal"),
    line("box", [0, 9.8, -0.6], [5, 9.2, 0.2], a, "Fabric"),
    line("box", [0, 9.8, -0.75], [2, 9.2, 0.2], b, "Fabric"),
    line("slope0", [0, 4.4, -0.6], [5, 1.6, 0.2], a, "Fabric"),
    line("ball", [0, 16, 0], [1.6, 1.6, 1.6], b, "Neon"),
  ],
  bench: (accent: string) => [
    line("box", [0, 1.4, 0], [7, 0.5, 2.2], "b9804e", "Wood"),
    line("box", [0, 2.7, 1.2], [7, 1.6, 0.4], "b9804e", "Wood"),
    line("box", [-2.8, 0.7, 0], [0.6, 1.4, 2], accent, "Metal"),
    line("box", [2.8, 0.7, 0], [0.6, 1.4, 2], accent, "Metal"),
  ],
};
type Placed = {
  model: string;
  at: [number, number];
  y?: number;
  turn?: number;
  scale?: number;
};
type Ground = {
  role: string;
  width: number;
  depth: number;
  turn?: number;
  accent: string;
  round?: boolean;
  border?: string;
  count?: number;
  color?: string;
  material?: string;
  set?: Placed[];
};
export type LaunchMap = {
  areas: { id: string; x: number; z: number; sign?: string; area: Ground }[];
  models: Record<string, Line[]>;
  sky: {
    model: string;
    at: [number, number, number];
    turn: number;
    scale: number;
  }[];
  paths: { id: string; width: number; points: [number, number, number][] }[];
  scatter: string[];
};
/** Half of the room a model takes at floor level. */
export function reachOf(lines: Line[], scale = 1) {
  return (
    scale *
    Math.max(
      ...partsOf(lines).map((p) =>
        Math.max(
          Math.abs(p.offset[0]) + p.size[0] / 2,
          Math.abs(p.offset[2]) + p.size[2] / 2,
        ),
      ),
    )
  );
}
/**
 * The home map of a plan: pads, pens around a promenade, training, trails, a
 * gallery with the rarest finds and a landmark. Entered at the origin from +z.
 */
export function mapLaunch(
  plan: LaunchPlan,
  accents: string[],
  pens: number,
  roll: () => number,
): LaunchMap {
  const { zones, kinds } = plan;
  const [one, two, three] = accents;
  const own = Object.fromEntries(
    Object.entries(plan.models).filter(
      ([k]) => k.startsWith("C") || k === "Object" || /^Z/.test(k),
    ),
  );
  const models: Record<string, Line[]> = {
    ...own,
    Landmark: landmarks[plan.brief.way](zones, one),
    Pedestal: small.pedestal(two),
    Lamp: small.lamp(one),
    BannerA: small.banner(one, two),
    BannerB: small.banner(two, three),
    Bench: small.bench(one),
    Gateway: small.gateway(one, two, three),
    Hoop: small.hoop("ffe15a", plan.brief.way !== "across"),
  };
  const near = zones[0].scenery,
    next = zones[1].scenery;
  /** Places a model so that it fits into `room` studs around its spot. */
  const fit = (
    model: string,
    x: number,
    z: number,
    room: number,
    more: Partial<Placed> = {},
  ): Placed => ({
    model,
    at: [x, z],
    turn: Math.round(roll() * 8) * 45,
    scale: Math.max(
      0.3,
      Math.min(6, Math.floor((room / reachOf(models[model])) * 100) / 100),
    ),
    ...more,
  });
  /** Things that belong in the air hover above their spot. */
  const prop = (model: string, x: number, z: number, room: number): Placed =>
    fit(
      model,
      x,
      z,
      room,
      floats.test(model) ? { y: 7.5 + Math.round(room / 2), turn: 0 } : {},
    );
  const mirror = (list: (s: number) => Placed[]) => [-1, 1].flatMap(list);
  const statue = (
    kind: Kind,
    x: number,
    z: number,
    turn: number,
    room = 4.6,
  ): Placed[] => [
    { model: "Pedestal", at: [x, z], scale: 1 },
    fit(kind.model, x, z, room, { y: 2.1, turn }),
  ];
  const legends = kinds.filter((k) => k.tier === 4);
  const areas: LaunchMap["areas"] = [
    {
      id: "Stage",
      x: 0,
      z: -8,
      sign: `${plan.brief.action} here`,
      area: {
        role: "launch",
        width: 96,
        depth: 88,
        accent: one,
        count: 3,
        border: "curb",
        set: [
          { model: "Gateway", at: [0, -40] },
          { model: "Object", at: [0, -40], y: 22.9, scale: 3.4 },
          ...mirror((s) => [
            prop(near[s < 0 ? 0 : 1 % near.length], s * 37, -28, 9),
            fit(kinds[s < 0 ? 0 : 1].model, s * 37, -9, 4, { turn: s * -60 }),
            { model: "BannerB", at: [s * 27, -17], turn: s * -20 },
            { model: "Bench", at: [s * 41, 3], turn: s * 90 },
            { model: "Lamp", at: [s * 29, 14] },
          ]),
          prop(next[0], 35, 24, 8),
          ...[0, 1, 2].map((i): Placed => ({
            model: "Hoop",
            at: plan.brief.way === "across" ? [0, 40 + i * 26] : [0, 0],
            y: 34 + i * 20,
            scale: 1 - i * 0.12,
          })),
        ],
      },
    },
    {
      id: "Gym",
      x: -13,
      z: -7,
      sign: "Training",
      area: {
        role: "training",
        width: 72,
        depth: 80,
        turn: 1,
        accent: two,
        count: 8,
        border: "fence",
        set: mirror((s) => [
          { model: "BannerB", at: [s * 34, -34] },
          prop(near[0], s * 26, -28, 6),
          prop(near[1 % near.length], s * 33, 15, 3),
        ]),
      },
    },
    {
      id: "Trails",
      x: 13,
      z: -4,
      sign: "Trails",
      area: {
        role: "gear",
        width: 56,
        depth: 48,
        turn: 3,
        accent: three,
        set: mirror((s) => [
          { model: "Lamp", at: [s * 22, -18] },
          prop(next[1 % next.length], s * 21, 2, 6),
        ]),
      },
    },
    {
      id: "Gallery",
      x: 13,
      z: -11,
      sign: "Rarest finds",
      area: {
        role: "scenery",
        width: 56,
        depth: 48,
        turn: 3,
        accent: one,
        color: "e9e2cf",
        material: "Marble",
        set: [
          ...statue(legends[1], -18, -6, 0),
          ...statue(legends[3], 18, -6, 0),
          ...statue(legends[5], -10, 14, 0),
          ...statue(legends[7], 10, 14, 0),
          ...mirror((s) => [{ model: "Bench", at: [s * 11, -18], turn: 180 }]),
          { model: "BannerA", at: [-24, 20] },
          { model: "BannerB", at: [24, 20] },
        ],
      },
    },
  ];
  if (!plan.brief.shop) areas.splice(2, 1);
  // Pens line up along a promenade behind the pads.
  const gap = 8;
  for (let i = 0; i < pens; i++) {
    const s = i % 2 ? 1 : -1;
    const n = Math.floor(i / 2);
    const accent = [one, two, three][i % 3];
    areas.push({
      id: "Pen" + (i + 1),
      x: s * (gap / 2 + n * gap),
      z: -20,
      area: {
        role: "pen",
        width: 58,
        depth: 64,
        accent,
        border: "hedge",
        set: mirror((q) => [
          { model: "Lamp", at: [q * 24, -28] },
          prop(near[(i + (q > 0 ? 1 : 0)) % near.length], q * 24, 30, 3.2),
        ]),
      },
    });
  }
  const giant = legends[2 + Math.floor(roll() * 4)];
  areas.push({
    id: "Landmark",
    x: 0,
    z: -30,
    area: {
      role: "landmark",
      width: 104,
      depth: 72,
      accent: three,
      set: [
        fit("Landmark", 0, 14, 16, { turn: 0 }),
        ...mirror((s) => [
          fit(s < 0 ? giant.model : legends[1].model, s * 30, 8, 13, {
            turn: s * 14,
          }),
          prop(near[0], s * 44, -20, 7),
          prop(next[0], s * 45, 26, 6),
          prop(near[1 % near.length], s * 18, -22, 6),
          { model: "BannerA", at: [s * 8, -32] },
        ]),
      ],
    },
  });
  const sky: LaunchMap["sky"] = [];
  const high = [...near, ...next, ...zones[2].scenery].filter((k) =>
    /cloud|island|balloon|lanterns|crystals|star/.test(k),
  );
  if (plan.brief.way !== "up") {
    models.Cloud = scenery.cloud(
      { main: "ffffff", second: "e6f2ff", glow: "ffffff" },
      roll,
    );
    models.Balloon = scenery.balloon(
      { main: one, second: two, glow: three },
      roll,
    );
    high.splice(0, high.length, "Cloud", "Cloud", "Balloon");
  }
  for (let i = 0; i < 16; i++) {
    const turn = i * 2.4;
    const far = 13 + (i % 4) * 5 + roll() * 3;
    sky.push({
      model: high[i % high.length],
      at: [
        Math.round(Math.cos(turn) * far),
        Math.round(62 + i * 7 + roll() * 12),
        Math.round(-15 + Math.sin(turn) * far),
      ],
      turn: Math.round(roll() * 360),
      scale: Math.round((1.1 + roll() * 0.9) * 10) / 10,
    });
  }
  const side = Math.ceil(pens / 2) * gap + 1;
  return {
    areas,
    models,
    sky,
    paths: [
      {
        id: "Promenade",
        width: 10,
        points: [
          [-side, -15, 0],
          [side, -15, 0],
        ],
      },
      {
        id: "Homeway",
        width: 12,
        points: [
          [0, -13, 0],
          [0, -14, 0],
        ],
      },
      {
        id: "GymPath",
        width: 12,
        points: [
          [-6, -7, 0],
          [-9, -7, 0],
        ],
      },
      ...(plan.brief.shop
        ? [
            {
              id: "TrailsPath",
              width: 10,
              points: [
                [6, -4, 0],
                [10, -4, 0],
              ] as [number, number, number][],
            },
          ]
        : []),
      {
        id: "GalleryPath",
        width: 10,
        points: [
          [6, -11, 0],
          [10, -11, 0],
        ],
      },
    ],
    scatter: [near[0], near[1 % near.length]].filter(
      (k) => !/cloud|balloon|lantern|star|planet|gate|towers/.test(k),
    ),
  };
}

/** The systems that run a plan. */
export function launchSystems(plan: LaunchPlan, base = 6) {
  const { brief } = plan;
  return [
    { id: "world/models", config: {} },
    { id: "player/motion", config: {} },
    { id: "economy/currency", config: { cap: 1e15 } },
    {
      id: "player/training",
      config: { start: 20, seconds: 1, word: "Power", tiers: plan.stations },
    },
    {
      id: "economy/collection",
      config: {
        slots: base,
        maxSlots: 12,
        slotPrice,
        slotGrowth,
        word: brief.find,
        kinds: plan.kinds,
      },
    },
    {
      id: "player/launch",
      config: {
        verb: brief.verb,
        action: brief.action,
        object: "Object",
        noun: brief.noun,
        way: brief.way,
        gear: plan.gear,
      },
    },
  ];
}
