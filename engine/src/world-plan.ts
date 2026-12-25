import { drawOutfitter, planGiant, planHunt, type HuntPlan } from "./hunt.ts";
import { mazeSize } from "./maze.ts";
import { createHash } from "node:crypto";
import { intent } from "./intent.ts";
import {
  amount,
  number,
  readRules,
  ruleProblems,
  type Mechanics,
} from "./rules.ts";
import { reach, thingIds } from "./things.ts";
import { readHomage } from "./homage.ts";
import {
  launchSystems,
  small,
  mapLaunch,
  planLaunch,
  readLaunch,
  type LaunchMap,
  type LaunchPlan,
} from "./launch.ts";
import {
  arrows,
  beamSign,
  mapStride,
  padSign,
  planStride,
  portal,
  readStride,
  strideSystems,
  type StridePlan,
} from "./stride.ts";
import {
  dice,
  lighter,
  machines,
  settle,
  siteProblems,
  type Route,
  type Site,
} from "./site.ts";
import { blend, partsOf } from "./models.ts";
import { hull } from "./shapes.ts";
import { centrepiece, goodsFor, goodsModel, readGoods } from "./decor.ts";
import { complete, type Told } from "./complete.ts";
import {
  drawCamp,
  drawWorn,
  planFoes,
  type FoePlan,
  strangerIn,
} from "./foes.ts";
import { chasesPlayers, fightsFoes } from "./interview.ts";
import { calls, cover, modelOf, sight, sightsFor } from "./sights.ts";
import { feeling, isFear, readTone } from "./style.ts";
import { World } from "./world.ts";

/**
 * Lays out an open world from what players do in it. Every activity brings its
 * own areas and routes and claims a side of a shared plaza, so "tycoon with a
 * race track" is two activities on one map and not a genre of its own.
 */
export const activities = [
  "drive",
  "fly",
  "climb",
  "gather",
  "produce",
  "contest",
  "survive",
  "react",
  "launch",
  "stride",
  "explore",
  "battle",
  "chase",
] as const;
export type Activity = (typeof activities)[number];
/** Planning hints each activity answers. Others are reported as open. */
const covers: Record<Activity, string[]> = {
  drive: ["race", "drive", "contest"],
  fly: ["flight", "drive", "delivery"],
  climb: ["climb", "transport"],
  gather: ["cultivate", "gate", "grow", "shop", "save"],
  produce: ["produce", "transport", "grow", "save"],
  contest: ["contest", "defense", "combat"],
  survive: ["hazard", "oxygen", "defense"],
  react: ["gate", "craft", "cooperate", "puzzle"],
  launch: ["cultivate", "gate", "grow", "shop", "save", "transport", "flight"],
  stride: ["climb", "gate", "grow", "shop", "save", "transport", "race"],
  explore: ["gate", "save"],
  battle: ["combat", "defense", "gate", "grow", "shop", "save"],
  chase: ["pursuit", "avoid", "hazard", "gate", "grow", "shop", "save", "cultivate"],
};
const always = ["team", "navigate"];
/** Games with rules of their own. No activity plays them, so they stay open. */
const foreign =
  /\b(?:disc |mini)?golf\b|volleyball|fußball|football|soccer|basketball|baseball|handball|tennis|hockey|bowling|billard|billiards|schach|chess|relay|baton|staffellauf|rowers?|rowing|dodge ?ball|\bdodge\b|\btag\b|hide and seek|verstecken|tower defen[cs]e|fishing|angeln|cooking|kochen/g;
const signals: Record<Activity, { ids: string[]; words: RegExp }> = {
  drive: {
    ids: ["race"],
    words: /rennspiel|rennstrecke|autorennen|racing|race ?track|kart/,
  },
  fly: {
    ids: ["flight"],
    words: /flugsimulator|flugzeug|airport|flughafen|(?<!paper )\bplanes?\b/,
  },
  climb: {
    ids: ["climb"],
    words:
      /hindernis|parcours|jump and run|\bobby\b|\b(?:cross|jump)\b.*(?:bridges|platforms|checkpoints)/,
  },
  gather: {
    ids: ["cultivate"],
    words:
      /sammel|sammle|abbau|verkauf|collect|gather|mine\b|mining|sell\b|(?<!flug|flight |flight)simulator/,
  },
  produce: { ids: ["produce"], words: /tycoon|fabrik|factory/ },
  contest: {
    ids: ["contest"],
    words:
      /\barena|teamkampf|team battle|capture|erober|king of the hill|\bpvp\b|deathmatch|\bduel/,
  },
  survive: {
    ids: ["hazard", "oxygen"],
    words: /überleb|survival|\bsurvive|hold out|durchhalten|\bshelter|zuflucht/,
  },
  // Decided by the rules found in the text, see readRules.
  react: { ids: [], words: /(?!)/ },
  // Needs an object, a far place and finds together, see readLaunch.
  launch: { ids: [], words: /(?!)/ },
  // Decided by readStride.
  stride: { ids: [], words: /(?!)/ },
  // Wandering has to be what one does, not a word in passing.
  explore: {
    ids: [],
    words:
      /\b(?:explor(?:e|es|ing|ation)|discover(?:s|ing)?)\b(?!\s+\d)|erkund|entdeck|schatzsuche|treasure hunt|(?:hidden|secret) (?:places?|spots?|treasures?|things)|\bsecrets\b|geheimnisse|versteckte (?:orte|schätze|dinge|sachen)/,
  },
  // Against somebody the game brings. Players against players are a contest.
  battle: { ids: [], words: fightsFoes },
  // Somebody comes after the players. Along a course it runs behind them instead.
  chase: { ids: [], words: chasesPlayers },
};

type Theme = {
  words: RegExp;
  name: string;
  ground: Site["ground"];
  surround: Site["surround"];
  water?: string;
  scatter: string[];
  cover?: string[];
  hub: [string, "Cobblestone" | "Concrete" | "WoodPlanks" | "Sand" | "Slate"];
  accents: string[];
  track?: string;
  preset: "day" | "dusk" | "night" | "space";
  goods: string;
  landmark: string;
  nouns: string[];
};
const theme = (
  words: RegExp,
  name: string,
  ground: [Site["ground"]["material"], string],
  surround: Site["surround"],
  scatter: string,
  hub: Theme["hub"],
  accents: string,
  goods: string,
  landmark: string,
  nouns: string,
  more: Partial<Theme> = {},
): Theme => ({
  words,
  name,
  ground: { material: ground[0], color: ground[1] },
  surround,
  scatter: scatter.split(" "),
  hub,
  accents: accents.split(" "),
  goods,
  landmark,
  nouns: nouns.split(" "),
  preset: "day",
  ...more,
});
// Original palettes. The first match wins, so special worlds stand first.
const themes: Theme[] = [
  theme(
    /weltraum|weltall|space|\bmond|moon|planet|galax|alien|asteroid|\bmars/,
    "Space",
    ["Slate", "5b5a72"],
    "hills",
    "Crystal Antenna Rocks",
    ["8a90a6", "Concrete"],
    "6fd6ff ff8a5c b79bff",
    "star shards",
    "Antenna",
    "Orbit Nova Crater Comet",
    { preset: "space", track: "2f3350" },
  ),
  theme(
    /candy|süßigkeit|süssigkeit|zucker|sweet|lollipop|lolli|dessert|bonbon/,
    "Candy",
    ["Grass", "a6dd8f"],
    "hills",
    "Lollipop FlowerPatch Bush",
    ["f2d3e0", "Concrete"],
    "ff6fa8 6fc8ff ffd23f",
    "sugar drops",
    "Lollipop",
    "Sugar Taffy Sprinkle Marzipan",
    { track: "6b4a5c" },
  ),
  theme(
    /lava|vulkan|volcan|magma|inferno|hölle/,
    "Lava",
    ["Slate", "4a4140"],
    "hills",
    "LavaRock Rocks",
    ["6b5f5a", "Slate"],
    "ff6a2b ffb02e d8433b",
    "embers",
    "LavaRock",
    "Ember Cinder Obsidian Ash",
    { preset: "dusk", water: "ff6a2b" },
  ),
  theme(
    /magi|zauber|fantasy|pilz|mushroom|feen|fairy|enchant|verzaubert/,
    "Magic",
    ["Grass", "5f9a78"],
    "forest",
    "GiantMushroom BlossomTree Crystal",
    ["9c8fb0", "Cobblestone"],
    "b06fd8 4fc3a1 ffb0d8",
    "moon petals",
    "GiantMushroom",
    "Willow Spell Fern Whisper",
    { preset: "dusk" },
  ),
  theme(
    /schnee|snow|winter|arktis|arctic|gletscher|glacier|frost|eiswelt|eisig|\bice\b|frozen/,
    "Snow",
    ["Snow", "eef4f8"],
    "hills",
    "SnowFir Rocks",
    ["a9b8c4", "Slate"],
    "3a86d0 d8433b 57c7c0",
    "ice crystals",
    "SnowFir",
    "Frost Glacier Polar Icicle",
    { track: "5d7488" },
  ),
  theme(
    /wüste|desert|canyon|mesa|cowboy|western|ägypt|egypt|pyramid|düne|dune/,
    "Desert",
    ["Sand", "d9b074"],
    "hills",
    "Cactus Rocks Mesa",
    ["b98a58", "Cobblestone"],
    "d8433b 3a7fd0 e0a92e",
    "amber stones",
    "Mesa",
    "Mesa Dune Canyon Mirage",
  ),
  theme(
    /insel|island|strand|beach|pirat|karibik|caribbean|ozean|ocean|\bmeer\b|küste|coast|koralle|coral/,
    "Island",
    ["Sand", "e6cf9a"],
    "sea",
    "Palm Rocks Bush",
    ["b89467", "WoodPlanks"],
    "3aa0a8 ef7d57 f2c14e",
    "pearls",
    "Palm",
    "Coral Lagoon Harbor Tide",
  ),
  theme(
    /dschungel|jungle|tropisch|tropical|regenwald|rainforest/,
    "Jungle",
    ["Grass", "4f8f4a"],
    "forest",
    "Palm TallTree Bush Rocks FlowerPatch",
    ["8d8a6d", "Cobblestone"],
    "e08a2e 2f9e8f f2c14e",
    "golden fruits",
    "Palm",
    "Vine Canopy Liana Toucan",
  ),
  theme(
    /stadt|city|neon|cyberpunk|urban|metropol|tokyo|tokio|skyline|downtown/,
    "City",
    ["Concrete", "7f8894"],
    "open",
    "CityBlock Bush",
    ["a7adb5", "Concrete"],
    "ff4f8b 2fd6c3 ffd23f",
    "data chips",
    "CityBlock",
    "Metro Neon Uptown Skyline",
    { preset: "dusk", track: "2f333b" },
  ),
  theme(
    /farm|bauernhof|acker|landwirt|harvest|ernte|weizen|wheat/,
    "Farm",
    ["Grass", "86b85a"],
    "forest",
    "CropRows HayBale Barn RoundTree",
    ["b98f5f", "WoodPlanks"],
    "c9473f f2c14e 5f8f3f",
    "pumpkins",
    "Barn",
    "Meadow Orchard Harvest Clover",
  ),
  theme(
    // Only a serious threat leads here, see readBrief.
    /(?!)/,
    "Gloom",
    ["Grass", "4a5240"],
    "forest",
    "DeadTree BareFir Gravestone Rocks",
    ["5d5a55", "Cobblestone"],
    "9a4038 b08a4a 5f7a72",
    "old candles",
    "DeadTree",
    "Hollow Raven Ashen Withered",
    { water: "24363a", cover: ["DryGrass", "Rocks"] },
  ),
  theme(
    /(?:)/,
    "Valley",
    ["Grass", "5fc23f"],
    "hills",
    "RoundTree Fir BlossomTree TallTree Rocks",
    ["e3d3ac", "Cobblestone"],
    "3a7fd0 e0752e 57b36a",
    "crystals",
    "RoundTree",
    "Clover River Hazel Sunny",
  ),
];
/** A place under threat loses its colour. Green valleys become dead woods. */
function gloomy(place: Theme): Theme {
  if (["Valley", "Farm"].includes(place.name)) {
    const dead = themes.find((t) => t.name === "Gloom")!;
    return place.name === "Farm"
      ? { ...dead, name: "Farm", scatter: ["DeadTree", "Barn", "HayBale"] }
      : dead;
  }
  const fade = (c: string, k: number) => blend(c, "2a2c33", k);
  return {
    ...place,
    ground: { ...place.ground, color: fade(place.ground.color, 0.45) },
    hub: [fade(place.hub[0], 0.4), place.hub[1]],
    accents: place.accents.map((c) => fade(c, 0.35)),
    scatter: [
      ...place.scatter.filter((k) => !/Flower|Blossom|Bush/.test(k)),
      "DeadTree",
    ],
    cover: ["DryGrass", "Rocks"],
  };
}
const grows = (color: string) => {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(color.slice(i, i + 2), 16));
  return g > r * 1.1 && g > b;
};
const goodsWords: [RegExp, string][] = [
  [/kristall|crystal/, "crystals"],
  [/muschel|shell/, "shells"],
  [/perle|pearl/, "pearls"],
  [/edelstein|gems?\b|diamant|diamond/, "gems"],
  [/erz|\bores?\b/, "ore"],
  [/\bgold/, "gold nuggets"],
  [/pilz|mushroom/, "mushrooms"],
  [/blume|blüte|flower/, "flowers"],
  [/kürbis|pumpkin/, "pumpkins"],
  [/frucht|früchte|obst|fruit/, "fruits"],
  [/honig|honey/, "honeycombs"],
  [/schrott|scrap/, "scrap"],
  [/süßigkeit|candy|candies|bonbon/, "candies"],
  [/holz|wood\b|logs?\b/, "logs"],
];
/** What players keep running, what they carry to it and what threatens it. */
const hearts: [RegExp, [string, string, string]][] = [
  [
    /warm|cold|kält|kalt|schnee|snow|blizzard|\bhail|hagel|frost/,
    ["campfire", "firewood", "blizzard"],
  ],
  [
    /oxygen|sauerstoff|\bluft\b|\bair\b/,
    ["air pump", "oxygen tanks", "meteor shower"],
  ],
  [/meteor|asteroid|comet|komet/, ["shield", "power cells", "meteor shower"]],
  [/flood|flut|regen|\brain|raft|floß|sturm|storm/, ["pump", "fuel", "storm"]],
  [/./, ["beacon", "power cells", "storm"]],
];
const minutes = (text: string) => {
  const found = new RegExp(`(${number})[\\s-]*minut`, "u").exec(text)?.[1];
  return found ? amount(found) : undefined;
};
const endings: Record<Activity, string[]> = {
  drive: ["Circuit", "Grand Prix", "Speedway"],
  fly: ["Airfield", "Skyport", "Flyers"],
  climb: ["Climb", "Ascent", "Leap"],
  gather: ["Trails", "Collectors", "Fields"],
  produce: ["Works", "Builders", "Yards"],
  contest: ["Clash", "Arena", "Rivals"],
  survive: ["Refuge", "Vigil", "Last Light"],
  react: ["Machine", "Works", "Riddle"],
  launch: ["Launchers", "Flingers", "Keepers"],
  stride: ["Dash", "Sprint", "Runners"],
  explore: ["Secrets", "Expedition", "Wilds"],
  battle: ["Slayers", "Legends", "Raid"],
  chase: ["Escape", "Getaway", "Maze"],
};

const tint = (color: string, by: number) =>
  lighter(color, by)
    .map((n) =>
      Math.round(n * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
type Room = World["rooms"][number];
type Pad = NonNullable<Room["area"]>;
type Plan = {
  rooms: Room[];
  routes: Route[];
  sky?: LaunchMap["sky"];
  models?: LaunchMap["models"];
  scatter?: string[];
};
type Point = [number, number, number];
type Tools = {
  roll: () => number;
  pick: <T>(list: readonly T[]) => T;
  look: Theme;
  level: number;
  plots: number;
  things: Mechanics["things"];
  /** The brief asks for steps that move. */
  moving: boolean;
  launch?: LaunchPlan;
  stride?: StridePlan;
  foes?: FoePlan;
  hunt?: HuntPlan;
};
const area = (
  id: string,
  x: number,
  z: number,
  role: Pad["role"],
  width: number,
  depth: number,
  more: Partial<Pad> = {},
  room: Partial<Room> = {},
): Room => ({
  id,
  x,
  z,
  kind: "yard",
  hide: false,
  light: 2,
  area: {
    role,
    width,
    depth,
    height: 0,
    border: "none",
    turn: 2,
    structure: "none",
    scale: 1,
    count: 5,
    ...more,
  },
  ...room,
});
const route = (
  id: string,
  kind: Route["kind"],
  width: number,
  points: Point[],
  more: Partial<Route> = {},
): Route => ({
  id,
  kind,
  width,
  points,
  closed: false,
  gates: 0,
  level: 2,
  ...more,
});
/**
 * Local plans on the grid. The plaza lies at positive z, the activity grows
 * towards negative z and is entered at the origin.
 */
const layouts: Record<Activity, (t: Tools) => Plan> = {
  launch({ launch, look, plots, roll }) {
    const map = mapLaunch(launch!, look.accents, plots, roll, {
      color: tint(look.ground.color, 0.12),
      material: look.ground.material,
    });
    return {
      rooms: map.areas.map((a) => {
        const { role, width, depth, set, ...more } = a.area;
        const room = area(
          a.id,
          a.x,
          a.z,
          role as Pad["role"],
          width,
          depth,
          more as Partial<Pad>,
          a.sign ? { sign: a.sign } : {},
        );
        const pad = room.area!;
        if (set) pad.set = settle(map.models, pad, set) as Pad["set"];
        return room;
      }),
      routes: map.paths.map((p) => route(p.id, "trail", p.width, p.points)),
      sky: map.sky,
      models: map.models,
      scatter: map.scatter,
    };
  },
  stride({ stride, look, roll, level }) {
    const { pads, lanes } = mapStride(stride!, 8, roll);
    const away = -Math.sign(pads[1].x) || 1;
    const rooms = pads.map(({ x, z, y }, i) =>
      area(
        i ? (i === lanes.length ? "FinishLine" : "Pause" + i) : "StartLine",
        x,
        z,
        i === lanes.length ? "finish" : "meeting",
        40,
        40,
        {
          height: y,
          accent: look.accents[i % look.accents.length],
          color: look.hub[0],
          material: look.hub[1],
          ...(i < lanes.length
            ? {
                set: [
                  {
                    model: "Portal" + (i % 3),
                    at: [0, 17],
                    y: 0,
                    turn: 0,
                    scale: 1,
                    sign: beamSign(lanes[i].stage),
                  },
                  { model: "Arrows", at: [0, 0], y: 0, turn: 0, scale: 1 },
                  ...[-1, 1].flatMap((s) => [
                    {
                      model: "Lamp",
                      at: [s * 16, -4],
                      y: 0,
                      turn: 0,
                      scale: 1,
                    },
                    {
                      model: "Flag",
                      at: [s * 16, 8],
                      y: 0,
                      turn: 0,
                      scale: 0.8,
                    },
                  ]),
                ] as Pad["set"],
              }
            : {}),
        },
        { sign: padSign(stride!, i) },
      ),
    );
    const [one, two, three = one] = look.accents;
    rooms.push(
      area(
        "Yard",
        away * 12,
        -4,
        "training",
        88,
        72,
        {
          turn: 2,
          accent: look.accents[1 % look.accents.length],
          color: tint(look.hub[0], 0.1),
          material: look.hub[1],
          count: stride!.machines.length,
          stations: "treadmills",
        },
        { sign: "Training" },
      ),
    );
    return {
      rooms,
      models: {
        Portal0: portal(one, two),
        Portal1: portal(two, three),
        Portal2: portal(three, one),
        Arrows: arrows(one, two),
        Lamp: small.lamp(one),
        Flag: small.banner(one, two),
      },
      routes: lanes.map(({ stage, points }, i) =>
        route(stage.route, "course", 15, points, {
          gates: 4,
          level: Math.max(1, Math.min(5, level + (i >> 1))),
          speed: stage.speed,
          color: look.accents[i % look.accents.length],
        }),
      ),
    };
  },
  react({ things, look }) {
    // What players do stands in front, what happens is seen behind it.
    const rows: Tools["things"][] = [];
    for (const list of [
      things.filter((t) => t.trigger),
      things.filter((t) => !t.trigger),
    ])
      for (let i = 0; i < list.length; i += 5) rows.push(list.slice(i, i + 5));
    const gap = 6;
    const wideOf = (row: Tools["things"]) =>
      row.reduce((n, t) => n + 2 * reach[t.shape][0] + gap, -gap);
    const deepOf = (row: Tools["things"]) =>
      Math.max(...row.map((t) => 2 * reach[t.shape][1]));
    const width = Math.max(
      56,
      8 * Math.ceil((Math.max(...rows.map(wideOf)) + 12) / 8),
    );
    const depth =
      16 * Math.ceil((rows.reduce((n, r) => n + deepOf(r) + gap, 0) + 26) / 16);
    let z = -depth / 2 + 19;
    const placed = rows.flatMap((row) => {
      let x = -wideOf(row) / 2;
      const deep = deepOf(row);
      const line = row.map((t) => {
        const half = reach[t.shape][0];
        const item = {
          id: t.id,
          shape: t.shape,
          ...(t.label ? { label: t.label } : {}),
          ...(t.to?.length ? { to: t.to.slice(0, 6) } : {}),
          x: x + half,
          z: z + deep / 2,
        };
        x += 2 * half + gap;
        return item;
      });
      z += deep + gap;
      return line;
    });
    return {
      rooms: [
        area(
          "Mechanism",
          0,
          -depth / 16 - 1,
          "scenery",
          width,
          depth,
          {
            border: "curb",
            color: look.hub[0],
            material: look.hub[1],
            accent: look.accents[0],
          },
          { sign: "The mechanism", things: placed },
        ),
      ],
      routes: [],
    };
  },
  drive({ roll, pick, look }) {
    // A closed loop around a tilted oval with uneven radii and gentle hills.
    const start = -14;
    const reach = 26 + Math.round(roll() * 8);
    const deep = 26 + Math.round(roll() * 8);
    const n = pick([8, 9, 10]);
    const points: Point[] = [
      [-10, start, 0],
      [0, start, 0],
      [10, start, 0],
    ];
    const cz = start - deep / 2;
    const dent = 1 + Math.floor(roll() * (n - 4));
    let up = 0;
    for (let i = 1; i < n - 1; i++) {
      const a = -Math.PI / 2 + ((i + 0.35) / (n - 0.3)) * 2 * Math.PI;
      const k = i === dent ? 0.62 : 0.92 + roll() * 0.16;
      up = i === 1 || i >= n - 3 ? 0 : Math.round(roll() * 7);
      points.push([
        Math.round(Math.cos(a) * reach * k),
        Math.round(cz - Math.sin(a) * (deep / 2) * k * -1 * -1),
        up,
      ]);
    }
    return {
      rooms: [
        area(
          "Paddock",
          0,
          -6,
          "start",
          72,
          56,
          { border: "curb", accent: look.accents[0] },
          { sign: "Paddock" },
        ),
        area("Stand", -11, -6, "scenery", 64, 48, {
          turn: 0,
          structure: "stand",
          accent: look.accents[0],
        }),
        area("Garage", 11, -6, "scenery", 64, 48, {
          turn: 0,
          structure: "hall",
          accent: look.accents[1],
        }),
      ],
      routes: [
        route("Circuit", "track", 24 + 2 * Math.round(roll() * 2), points, {
          closed: true,
          gates: pick([6, 8, 9]),
          ...(look.track ? { color: look.track } : {}),
        }),
      ],
    };
  },
  fly({ roll, look }) {
    const wide = 16 + Math.round(roll() * 8);
    const top = 60 + Math.round(roll() * 30);
    const far = 42 + Math.round(roll() * 8);
    return {
      rooms: [
        area(
          "Apron",
          0,
          -6,
          "start",
          88,
          56,
          { material: "Concrete", color: "8f959c", accent: look.accents[0] },
          { sign: "Airfield" },
        ),
        area("Tower", -10, -6, "landmark", 48, 48, {
          structure: "tower",
          accent: look.accents[0],
        }),
        area("Hangar", 11, -6, "scenery", 64, 56, {
          turn: 0,
          structure: "hangar",
          material: "Concrete",
          color: "8f959c",
          accent: look.accents[1],
        }),
        area(
          "Outpost",
          4,
          -far - 21,
          "scenery",
          64,
          52,
          {
            turn: 0,
            structure: "hangar",
            material: "Concrete",
            color: "8f959c",
            accent: look.accents[2 % look.accents.length],
          },
          { sign: "Outpost" },
        ),
      ],
      routes: [
        route("Runway", "runway", 36, [
          [-15, -14, 0],
          [40, -14, 0],
        ]),
        route("Taxiway", "road", 20, [
          [0, -8, 0],
          [0, -13, 0],
        ]),
        // A second field gives every flight a destination. It lies beyond the
        // first one, because other activities use the far side of the plaza.
        route("Outstrip", "runway", 32, [
          [40, -far - 14, 0],
          [-8, -far - 14, 0],
        ]),
        route(
          "Sky",
          "rings",
          26,
          [
            [50, -16, 34],
            [54, -16 - wide, 56],
            [28, -20 - wide, top],
            [-6, -18 - wide, top + 14],
            [-24, -14 - wide, top - 10],
            [-28, -20, 44],
          ],
          { gates: 8, closed: true },
        ),
      ],
    };
  },
  contest({ look }) {
    return {
      rooms: [
        area(
          "Arena",
          0,
          -9,
          "arena",
          120,
          112,
          { border: "fence", accent: look.accents[0], count: 3 },
          { sign: "Arena" },
        ),
        area("StandWest", -11, -9, "scenery", 48, 72, {
          turn: 1,
          structure: "stand",
          accent: look.accents[0],
        }),
        area("StandEast", 11, -9, "scenery", 48, 72, {
          turn: 3,
          structure: "stand",
          accent: look.accents[1],
        }),
      ],
      routes: [],
    };
  },
  survive({ roll, look }) {
    const wing = 13 + Math.round(roll() * 2);
    const back = 25 + Math.round(roll() * 2);
    const glow = look.accents[0];
    const depot = (id: string, x: number, z: number, turn: number) =>
      area(
        id,
        x,
        z,
        "supply",
        40,
        40,
        { turn, accent: glow, count: 4 },
        { sign: "Supplies" },
      );
    return {
      rooms: [
        area(
          "Refuge",
          0,
          -9,
          "refuge",
          80,
          80,
          { round: true, accent: glow },
          { sign: "Refuge" },
        ),
        depot("DepotWest", -wing, -11, 1),
        depot("DepotEast", wing, -11, 3),
        depot("DepotNorth", 0, -back, 2),
      ],
      routes: [
        route("PathWest", "trail", 10, [
          [-4, -9, 0],
          [-wing + 2, -11, 0],
        ]),
        route("PathEast", "trail", 10, [
          [4, -9, 0],
          [wing - 2, -11, 0],
        ]),
        route("PathNorth", "trail", 10, [
          [0, -13, 0],
          [0, -back + 2, 0],
        ]),
      ],
    };
  },
  explore({ roll, look }) {
    // Four sights off a path that ends at a place nobody can enter yet.
    const kinds = sightsFor(look.name)
      .map((k) => ({ k, n: roll() }))
      .sort((a, b) => a.n - b.n)
      .slice(0, 4)
      .map((x) => x.k);
    const colors = {
      stone: blend(look.hub[0], "8a8f94", 0.55),
      // Bushes the colour of sand look like more sand.
      plant: grows(look.ground.color)
        ? tint(look.ground.color, -0.08)
        : ["Island", "Desert", "City"].includes(look.name)
          ? "5f9f4a"
          : tint(look.ground.color, 0.12),
    };
    const low = cover(look.name, {
      ...colors,
      main: look.accents[0],
      second: look.accents[1] ?? look.accents[0],
    });
    const models: NonNullable<Plan["models"]> = { [low.name]: low.lines };
    const rooms: Room[] = [];
    const routes: Route[] = [
      route("Ramble", "trail", 9, [
        [0, 0, 0],
        [0, -36, 0],
      ]),
    ];
    kinds.forEach((kind, i) => {
      const s = i % 2 ? 1 : -1;
      const x = s * (11 + Math.round(roll() * 2)),
        z = -8 - Math.floor(i / 2) * 14 - (i % 2) * 2 - Math.round(roll() * 2);
      const name = modelOf(kind);
      models[name] = sight(kind, {
        ...colors,
        main: look.accents[i % look.accents.length],
        second: look.accents[(i + 1) % look.accents.length],
      });
      rooms.push(
        area(
          name + "Place",
          x,
          z,
          "landmark",
          88,
          88,
          {
            round: roll() > 0.5,
            turn: s < 0 ? 1 : 3,
            color: tint(look.ground.color, i % 2 ? 0.1 : -0.06),
            material: look.ground.material,
            accent: look.accents[i % look.accents.length],
            set: [
              { model: name, at: [0, 8], y: 0, turn: 0, scale: 1.6 },
              // Corners to look behind, and the middle does not stand alone.
              ...[
                [-27, -8],
                [26, -11],
                [-25, 22],
                [26, 21],
                [-13, -17],
              ].map(([u, v]) => ({
                model: low.name,
                at: [
                  u + Math.round(roll() * 4 - 2),
                  v + Math.round(roll() * 4 - 2),
                ] as [number, number],
                y: 0,
                turn: Math.floor(roll() * 12) * 30,
                scale: 0.9 + Math.round(roll() * 5) / 10,
              })),
            ],
          },
          { sign: calls[kind].sign },
        ),
      );
    });
    rooms.push(
      area(
        "Sanctum",
        0,
        -41,
        "unlock",
        72,
        56,
        { accent: look.accents[0] },
        { sign: "Sealed place" },
      ),
    );
    return { rooms, routes, models };
  },
  chase({ hunt, look, roll }) {
    // One maze after the other along a path, the largest at its end.
    const plan = hunt!;
    const lights = blend(look.hub[0], "8a8f94", 0.3);
    const walls = [
      blend(look.accents[0], look.hub[0], 0.62),
      blend(look.accents[1] ?? look.accents[0], look.hub[0], 0.62),
      blend(look.accents[2] ?? look.accents[0], look.hub[0], 0.62),
    ];
    const floor = tint(look.ground.color, -0.1);
    const s = roll() > 0.5 ? 1 : -1;
    const rooms = plan.mazes.map((m, i) => {
      const [wide, deep] = mazeSize(m.rows);
      const at = [
        [s * 9, -10],
        [s * -10, -16],
        [0, -33],
      ][i];
      return area(
        m.area,
        at[0],
        at[1],
        "maze",
        i === 2 ? wide : deep,
        i === 2 ? deep : wide,
        {
          turn: i === 2 ? 2 : at[0] < 0 ? 1 : 3,
          color: i === 1 ? blend(floor, "ffffff", 0.08) : floor,
          material: look.ground.material,
          accent: look.accents[(i + 1) % look.accents.length],
          maze: { rows: m.rows, wall: walls[i], trim: m.color },
        },
        { sign: m.sign },
      );
    });
    rooms.push(
      area(
        "GearShop",
        s * -7,
        -4,
        "landmark",
        40,
        40,
        {
          turn: s > 0 ? 1 : 3,
          accent: look.accents[0],
          color: lights,
          opens: "Gear",
          set: [{ model: "GearStand", at: [0, 9], y: 0, turn: 0, scale: 1 }],
        },
        { sign: "Escape gear" },
      ),
    );
    return {
      rooms,
      routes: [
        route("Dread", "trail", 12, [
          [0, 0, 0],
          [0, -25, 0],
        ]),
      ],
      models: {
        ...plan.models,
        GearStand: drawOutfitter(look.accents[0], look.accents[1] ?? "57c785"),
      },
    };
  },
  battle({ foes, look, roll }) {
    // A path from one kind of enemy to the next, at its end lives the boss.
    const plan = foes!;
    const [stone, plant] = [
      blend(look.hub[0], "8a8f94", 0.55),
      grows(look.ground.color) ? tint(look.ground.color, -0.08) : "5f9f4a",
    ];
    const tones = {
      stone,
      plant,
      main: look.accents[0],
      second: look.accents[1] ?? look.accents[0],
    };
    const low = cover(look.name, tones);
    const back = sightsFor(look.name)
      .map((k) => ({ k, n: roll() }))
      .sort((a, b) => a.n - b.n)
      .slice(0, 3)
      .map((x) => x.k);
    const models: NonNullable<Plan["models"]> = {
      ...plan.models,
      [low.name]: low.lines,
      FlatWorn: drawWorn(look.ground.color, roll),
    };
    plan.kinds.forEach((kind, i) => {
      const { flag, camp } = drawCamp(
        kind.color,
        look.accents[(i + 1) % look.accents.length],
        plan.future,
      );
      models["Flag" + (i + 1)] = flag;
      if (i < 3) models["Camp" + (i + 1)] = camp;
    });
    const put = (
      model: string,
      at: [number, number],
      turn = 0,
      scale = 1,
    ) => ({ model, at, y: 0, turn, scale });
    const around = (list: [number, number][]) =>
      list.map(([u, v]) => ({
        model: low.name,
        at: [u + Math.round(roll() * 4 - 2), v + Math.round(roll() * 4 - 2)] as [
          number,
          number,
        ],
        y: 0,
        turn: Math.floor(roll() * 12) * 30,
        scale: 1 + Math.round(roll() * 4) / 10,
      }));
    const rooms = plan.kinds.slice(0, 3).map((kind, i) => {
      const s = i % 2 ? -1 : 1;
      const name = modelOf(back[i % back.length]);
      models[name] ??= sight(back[i % back.length], {
        ...tones,
        main: look.accents[i % look.accents.length],
      });
      return area(
        kind.area,
        s * 10,
        [-9, -14, -24][i],
        "den",
        104,
        [88, 88, 96][i],
        {
          turn: s < 0 ? 1 : 3,
          color: tint(look.ground.color, i % 2 ? 0.1 : -0.07),
          material: look.ground.material,
          accent: kind.color,
          set: [
            put(name, [s * 22, 37]),
            put("Camp" + (i + 1), [s * -24, 34], s * 20, 1.2),
            put("Flag" + (i + 1), [0, 46]),
            put("Flag" + (i + 1), [-40, -2], -90),
            put("Flag" + (i + 1), [40, -2], 90),
            put("FlatWorn", [0, 4], 0, 1.3),
            put("FlatWorn", [-16, -22], 70, 0.8),
            ...around([
              [-32, -36],
              [31, -35],
              [33, 14],
              [-33, 13],
              [30, -14],
            ]),
          ],
        },
        { sign: plan.signs[i] },
      );
    });
    rooms.push(
      area(
        "Lair",
        0,
        -41,
        "den",
        120,
        120,
        {
          color: tint(look.ground.color, -0.16),
          material: look.ground.material,
          accent: plan.kinds.at(-1)!.color,
          set: [
            put("FlatWorn", [0, 0], 0, 2),
            put("Flag4", [-22, 52], 0, 1.4),
            put("Flag4", [22, 52], 0, 1.4),
            put("Flag4", [-53, 0], -90, 1.4),
            put("Flag4", [53, 0], 90, 1.4),
            ...around([
              [-48, -46],
              [47, -46],
              [-48, 46],
              [48, 46],
              [0, 52],
            ]),
          ],
        },
        { sign: plan.signs[3] },
      ),
      area(
        "Smith",
        -7,
        -4,
        "landmark",
        40,
        40,
        {
          turn: 1,
          accent: look.accents[0],
          opens: "Weapons",
          set: [{ model: "Smithy", at: [0, 9], y: 0, turn: 0, scale: 1 }],
        },
        { sign: "Weapon smith" },
      ),
    );
    return {
      rooms,
      routes: [
        route("March", "trail", 12, [
          [0, 0, 0],
          [0, -33, 0],
        ]),
      ],
      models,
    };
  },
  climb({ roll, look, level, moving }) {
    const stages = 2 + (roll() > 0.4 ? 1 : 0);
    const rooms = [
      area(
        "Base",
        0,
        -4,
        "meeting",
        40,
        40,
        { round: true, accent: look.accents[0] },
        { sign: "Base camp" },
      ),
    ];
    const routes: Route[] = [];
    let [x, z, y] = [0, -4, 0];
    let side = roll() > 0.5 ? 1 : -1;
    for (let i = 1; i <= stages; i++) {
      const nx = x + side * (7 + Math.round(roll() * 5)),
        nz = z - 22 - Math.round(roll() * 3);
      const ny = y + 16 + Math.round(roll() * 4) + level * 2;
      const last = i === stages;
      routes.push(
        route(
          "Climb" + i,
          "course",
          9 - Math.min(3, level - 1),
          [
            [x, z - 3, y],
            [x - side * 3, z - 9, Math.round(y + (ny - y) * 0.3)],
            [nx + side * 2, nz + 9, Math.round(y + (ny - y) * 0.75)],
            [nx, nz + 3, ny],
          ],
          {
            gates: 4,
            level: Math.max(1, Math.min(5, level + i - 1)),
            ...(moving ? { moving } : {}),
            color: look.accents[i % look.accents.length],
          },
        ),
      );
      rooms.push(
        area(
          last ? "Summit" : "Rest" + i,
          nx,
          nz,
          last ? "finish" : "meeting",
          40,
          40,
          { height: ny, round: true, accent: look.accents[i % 3] },
          { sign: last ? "Summit" : "Rest stop " + i },
        ),
      );
      [x, z, y, side] = [nx, nz, ny, -side];
    }
    return { rooms, routes };
  },
  gather({ roll, look }) {
    const s = roll() > 0.5 ? 1 : -1;
    const wide = 72 + 8 * Math.floor(roll() * 4);
    const rooms = [
      area(
        "Market",
        -9 * s,
        -5,
        "sell",
        48,
        48,
        {
          turn: s > 0 ? 1 : 3,
          structure: "canopy",
          accent: look.accents[0],
        },
        { sign: "Market" },
      ),
      area(
        "Outfitter",
        9 * s,
        -5,
        "shop",
        48,
        48,
        { turn: s > 0 ? 3 : 1 },
        { sign: "Outfitter" },
      ),
      area(
        "Field",
        0,
        -16,
        "collect",
        wide,
        72,
        { border: roll() > 0.5 ? "fence" : "hedge", count: 6 },
        { sign: "First field" },
      ),
      area(
        "Reserve",
        s * Math.round(roll() * 5),
        -28,
        "unlock",
        80,
        56,
        {},
        { sign: "Hidden reserve" },
      ),
    ];
    return {
      rooms,
      routes: [
        route("Way", "trail", 10, [
          [0, 0, 0],
          [0, -11, 0],
        ]),
      ],
    };
  },
  produce({ plots, look }) {
    const rows = Math.ceil(plots / 2);
    const rooms = Array.from({ length: plots }, (_, i) => {
      const s = i % 2 ? 1 : -1;
      return area(
        "Plot" + (i + 1),
        s * 7,
        -5 - Math.floor(i / 2) * 9,
        "plot",
        72,
        64,
        {
          turn: s < 0 ? 1 : 3,
          accent: look.accents[i % look.accents.length],
          count: machines.length + 1,
        },
        { sign: "Plot " + (i + 1) },
      );
    });
    return {
      rooms,
      routes: [
        route("Avenue", "road", 16, [
          [0, 0, 0],
          [0, -(rows * 9 + 1), 0],
        ]),
      ],
    };
  },
};
const spin = (q: number, x: number, z: number): [number, number] => {
  const [a, b] = [
    [x, z],
    [-z, x],
    [-x, -z],
    [z, -x],
  ][q];
  return [a + 0, b + 0];
};
/** Turns a local plan to a side of the plaza and moves it out by `far`. */
function place(plan: Plan, q: number, far: number): Plan {
  return {
    rooms: plan.rooms.map((r) => {
      const [x, z] = spin(q, r.x, r.z - far);
      const a = r.area!;
      const odd = q % 2 === 1;
      return {
        ...r,
        x,
        z,
        area: {
          ...a,
          turn: (a.turn + q) % 4,
          width: odd ? a.depth : a.width,
          depth: odd ? a.width : a.depth,
        },
      };
    }),
    routes: plan.routes.map((r) => ({
      ...r,
      points: r.points.map(([x, z, y]): Point => [...spin(q, x, z - far), y]),
    })),
    sky: plan.sky?.map((s) => {
      const [x, z] = spin(q, s.at[0], s.at[2] - far);
      return { ...s, at: [x, s.at[1], z] };
    }),
    models: plan.models,
    scatter: plan.scatter,
  };
}
/** Half of the width a plan needs beside its axis, in grid steps. */
const halfWidth = (p: Plan) =>
  Math.ceil(
    Math.max(
      ...p.rooms.map((r) => Math.abs(r.x) + r.area!.width / 16),
      ...p.routes
        .filter((r) => r.kind !== "rings")
        .flatMap((r) => r.points.map(([x]) => Math.abs(x) + r.width / 16 + 1)),
    ),
  );

/** "Into space" names the way of a launch, not the place where it starts. */
function homeOf(asked: string, set: string): Theme {
  const rest = asked.replace(
    /(?:in(?:s|to)?|to|zum|zur|across|über|towards?|up to|down to)\s+(?:(?:the|den|das|die|dem|der)\s+)?(?:\p{L}+\s+)?(?:weltall|weltraum|space|sky|himmel|mond|moon|stars?|sterne?|ocean|ozean|meer|sea|tiefsee|erdkern|core|inseln?|islands?|clouds?|wolken)/gu,
    " ",
  );
  const named = themes.find((t) => t.words.test(rest));
  if (named && named !== themes.at(-1)) return named;
  const home = {
    sky: "Valley",
    land: "Valley",
    sea: "Island",
    deep: "Island",
    core: "Desert",
  }[set];
  return themes.find((t) => t.name === home) ?? themes.at(-1)!;
}
const fields = /sammel|sammle|abbau|collect|gather|mining/;
/** What a brief asks players to do, and which of it a layout can answer. */
export function readBrief(original: string) {
  const homage = readHomage(original);
  const prompt = homage?.brief ?? original;
  const mechanics = readRules(
    // A camera that flies is a scene, no plane.
    prompt.replace(/camera flights?|kamerafl[uü]ge?/giu, "camera intro"),
  );
  // Words inside a rule describe the rule, not another activity.
  const plan = intent(mechanics.rest.trim() || "game");
  const ids = new Set(plan.mechanics.map((m) => m.id));
  const text = prompt.normalize("NFKC").toLowerCase();
  const asked = mechanics.rest.normalize("NFKC").toLowerCase();
  const denied = (a: Activity) =>
    signals[a].ids.some((id) => plan.excluded.includes(id)) ||
    new RegExp(
      "(?:kein(?:e|en|em)?|ohne|no|without)\\s+(?:\\p{L}+\\s+)?(?:" +
        signals[a].words.source +
        ")",
      "u",
    ).test(asked);
  const launch = readLaunch(mechanics.rest);
  const stride = !launch && readStride(mechanics.rest);
  const chosen = activities.filter((a) =>
    a === "react"
      ? mechanics.rules.length > 0
      : a === "launch"
        ? !!launch
        : a === "stride"
          ? stride
          : // A launch brings its own finds, flights and falls. Only words that name
            // another activity outright add one.
            !denied(a) &&
            !(launch && ["gather", "fly", "survive", "climb"].includes(a)) &&
            // Stages are its course, and "simulator" alone names no field.
            !(
              stride &&
              (a === "climb" || (a === "gather" && !fields.test(asked)))
            ) &&
            ((!launch && !stride && signals[a].ids.some((id) => ids.has(id))) ||
              signals[a].words.test(asked)),
  );
  // Whoever fights monsters in an arena wants no second team.
  if (
    chosen.includes("battle") &&
    !/\bteams?\b|\bpvp\b|\bduel|capture|erober|deathmatch|king of the hill|(?:other|andere|gegen) (?:players?|spieler)/.test(
      asked,
    )
  ) {
    const at = chosen.indexOf("contest");
    if (at >= 0) chosen.splice(at, 1);
  }
  // What one fetches while being hunted lies in the maze and not on a field.
  const drop = (a: Activity) => {
    const at = chosen.indexOf(a);
    if (at >= 0) chosen.splice(at, 1);
  };
  if (chosen.includes("chase") && !/verkauf|\bsell|\bfarm|\bfields?\b|felder/.test(asked))
    drop("gather");
  // On a course it comes from behind, that needs no maze.
  const behind =
    chosen.includes("chase") &&
    (chosen.includes("climb") || chosen.includes("stride")) &&
    !/labyrinth|\bmazes?\b/.test(asked);
  if (behind) drop("chase");
  // Being chased in a vehicle is another game than being hunted on foot.
  if (
    (chosen.includes("drive") || chosen.includes("fly")) &&
    !/labyrinth|\bmazes?\b/.test(asked)
  )
    drop("chase");
  // Both run the one round every player sees, so the second one stays open.
  const second =
    chosen.includes("contest") && chosen.includes("survive")
      ? chosen.splice(chosen.indexOf("contest"), 1)
      : [];
  const covered = new Set([...always, ...chosen.flatMap((a) => covers[a])]);
  // Every open world can open with a flight. A story told in scenes stays open.
  if (
    /(?:beginnt|startet|öffnet|opens?|starts?|begins?) (?:mit|with) (?:einer |einem |a |an )?(?:kamerafahrt|intro|camera flight)|(?:ohne|without) (?:eine |a )?(?:kamerafahrt|camera flight)/u.test(
      text,
    )
  )
    covered.add("film");
  // Monsters that are found and carried home chase nobody.
  if (launch?.find === "monster" && !/verfolg|jag(?:t|en)|chas|hunt/.test(text))
    covered.add("pursuit");
  // Enemies come at whoever enters their field, nobody is hunted elsewhere.
  if (
    chosen.includes("battle") &&
    !chosen.includes("chase") &&
    !/verfolg|chas(?:e|ing)|(?:jag(?:t|en)|hunts?) (?:sie|dich|euch|uns|you|them|players?|spieler)/.test(
      text,
    )
  )
    covered.add("pursuit");
  // "Speed Escape" names a kind of game. Nobody in the sentence hunts anybody.
  const hunted =
    /verfolg|jag(?:t|en)|chas(?:e|ing)|hunt|monster|flood|flut|lava rises/.test(
      text,
    );
  if (stride && !hunted) covered.add("avoid");
  // Whoever has no body here is said so, nobody else takes the part in secret.
  const stranger =
    behind || chosen.includes("chase") ? strangerIn(asked) : undefined;
  if (behind) for (const id of ["pursuit", "avoid", "hazard"]) covered.add(id);
  const place = launch
    ? homeOf(asked, launch.set)
    : themes.find((t) => t.words.test(asked))!;
  const tone = readTone(prompt, { activities: chosen, place: place.name });
  const fear = isFear(tone);
  const look = fear ? gloomy(place) : place;
  // Things flown at in the sky are finds of their own, see launch.ts.
  const named = launch ? undefined : readGoods(asked);
  return {
    homage,
    asked,
    /** Choices a reader of the result should know about. They do not block. */
    notes: [
      ...(launch?.notes ?? []),
      ...(stride && ids.has("avoid") && !hunted
        ? ["Nothing chases the players, falling is the danger."]
        : []),
    ],
    activities: chosen,
    // A name in quotes after "called" or "namens" becomes the title.
    title:
      /(?:called|named|namens|heißt|genannt|title[d:]*)\s+["„“'»]([^"“”„'«»\n]{2,40})["“”'«]/i.exec(
        prompt,
      )?.[1],
    mechanics,
    open: [
      ...[...ids].filter((id) => !covered.has(id)),
      ...second.map((a) => "second round: " + a),
      ...(stranger ? ["chaser: " + stranger] : []),
      ...new Set([...asked.matchAll(foreign)].map((m) => "game: " + m[0])),
      ...mechanics.unread.map((s) => "rule: " + s),
    ],
    launch,
    stride,
    behind,
    look,
    tone,
    fear,
    goods:
      named ??
      goodsFor(goodsWords.find(([w]) => w.test(text))?.[1] ?? look.goods),
    level: /schwer|hard|difficult|extrem/.test(text)
      ? 4
      : /leicht|einfach|easy|beginner|anfänger/.test(text)
        ? 1
        : 2,
    laps: amount(
      new RegExp(`(${number})[\\s-]*(?:runden|laps?)\\b`, "u").exec(text)?.[1],
      3,
    ),
    pens: launch ? 6 : 0,
    plots:
      Number(/(\d)\s*(?:plots|grundstücke|grundstücken)/.exec(text)?.[1]) || 4,
    moving: ids.has("transport") || /moving|beweglich|rising/.test(asked),
    // Only prompts about fighting get weapons, all others stay peaceful.
    fight:
      chosen.includes("contest") &&
      /kampf|kämpf|fight|battle|combat|\bduel|knock|\bpvp\b|gegner|opponent|deathmatch/.test(
        asked,
      ),
    heart: hearts.find(([w]) => w.test(text))![1],
    seconds: Math.max(60, Math.min(900, 60 * (minutes(text) ?? 3))),
    floating: /schweb|float|himmel|\bsky\b|wolken|cloud/.test(text),
  };
}

/** Who comes from behind on a course. */
const giantOf = (brief: ReturnType<typeof readBrief>) =>
  planGiant(brief.asked, brief.look.name, brief.look.accents, {
    future: brief.tone.future > 0.45,
    fear: brief.fear,
    shared: brief.activities.length > 1,
  });
/** The same seed always brings the same enemies, for the map and its rules. */
const huntOf = (brief: ReturnType<typeof readBrief>, seed: number) =>
  planHunt(
    brief.asked,
    brief.look.name,
    brief.look.accents,
    {
      future: brief.tone.future > 0.45,
      fear: brief.fear,
      goods: brief.goods.name,
    },
    dice(seed, "hunt"),
  );
const foesOf = (brief: ReturnType<typeof readBrief>, seed: number) =>
  planFoes(
    brief.asked,
    brief.look.name,
    brief.look.accents,
    { future: brief.tone.future > 0.45, fear: brief.fear },
    dice(seed, "foes"),
  );
function lay(brief: ReturnType<typeof readBrief>, seed: number): World {
  const roll = dice(seed, "plan");
  const pick = <T>(list: readonly T[]) =>
    list[Math.floor(roll() * list.length)];
  const { look } = brief;
  const tools: Tools = {
    roll,
    pick,
    look: { ...look, accents: [...look.accents].sort(() => roll() - 0.5) },
    level: brief.level,
    plots: brief.launch ? brief.pens : Math.max(1, Math.min(8, brief.plots)),
    things: brief.mechanics.things,
    moving: brief.moving,
    ...(brief.launch ? { launch: planLaunch(brief.launch, seed, dice) } : {}),
    ...(brief.stride ? { stride: planStride(brief.level) } : {}),
    ...(brief.activities.includes("battle") ? { foes: foesOf(brief, seed) } : {}),
    ...(brief.activities.includes("chase") ? { hunt: huntOf(brief, seed) } : {}),
  };
  if (brief.activities.length > 4)
    throw Error("An open world holds at most four activities");
  const only = brief.activities.length === 1;
  const drifting = only && brief.activities[0] === "climb" && brief.floating;
  const plans: Plan[] = brief.activities
    .map((a) => layouts[a](tools))
    .sort((a, b) => halfWidth(b) - halfWidth(a));
  // The widest activities face each other, narrow ones fill the sides.
  const sides = plans.length > 2 ? [0, 2, 1, 3] : [0, 2];
  const hubSize = drifting ? 40 : only ? 64 : 80;
  const near = hubSize / 16 + (drifting ? 0 : 2);
  const flank = Math.max(0, ...plans.slice(2).map(halfWidth));
  const rooms: Room[] = [];
  const routes: Route[] = [];
  const sky: LaunchMap["sky"] = [];
  const models: LaunchMap["models"] = {};
  const scatter = [...look.scatter];
  plans.forEach((plan, i) => {
    const q = sides[i];
    const far = i < 2 && flank ? Math.max(near, flank + 2) : near;
    const placed = place(plan, q, Math.ceil(far));
    rooms.push(...placed.rooms);
    routes.push(...placed.routes);
    sky.push(...(placed.sky ?? []));
    Object.assign(models, placed.models);
    scatter.push(...(placed.scatter ?? []));
    const edge = Math.floor(hubSize / 16);
    const own = plan.routes.find((r) => ["Way", "Avenue", "Ramble", "March", "Dread"].includes(r.id));
    const ends: Point[] = [
      [...spin(q, 0, -edge), 0],
      [...spin(q, 0, -Math.ceil(far) - (own ? 0 : 2)), 0],
    ];
    if (ends[0].some((v, k) => v !== ends[1][k]))
      routes.push(route("Link" + (i + 1), "trail", own?.width ?? 10, ends));
  });
  if (brief.behind) Object.assign(models, giantOf(brief).models);
  // Fields grow out of the ground of the theme, paths use the paving of its plaza.
  for (const r of rooms)
    if (
      !r.area!.color &&
      (r.area!.role === "collect" || r.area!.structure === "stand")
    ) {
      r.area!.color = tint(look.ground.color, 0.14);
      r.area!.material = look.ground.material;
    }
  for (const r of routes)
    if (r.kind === "trail" && !r.color) r.color = tint(look.hub[0], 0.12);
  const title =
    brief.title ?? pick(look.nouns) + " " + pick(endings[brief.activities[0]]);
  const hub = area(
    "Plaza",
    0,
    0,
    "meeting",
    hubSize,
    hubSize,
    {
      round: true,
      turn: 0,
      color: look.hub[0],
      material: look.hub[1],
      accent: tools.look.accents[0],
    },
    { sign: title },
  );
  const centre =
    !drifting &&
    centrepiece(look.name, brief.tone, brief.fear, {
      main: tools.look.accents[0],
      second: tools.look.accents[1],
      stone: blend(look.hub[0], "ffffff", 0.25),
    });
  if (centre) {
    models.Centre = centre;
    const scale = only ? 0.9 : 1.1;
    const deep = Math.max(
      ...partsOf(centre).map((p) => Math.abs(p.offset[2]) + hull(p)[2] / 2),
    );
    // On a small place it steps back, or the first camera stands inside of it.
    const back = Math.max(0, Math.ceil(deep * scale + 22 - (hubSize / 2 - 8)));
    hub.area!.set = [{ model: "Centre", at: [0, back], y: 0, turn: 0, scale }];
  }
  const goods =
    brief.activities.includes("gather") ||
    brief.activities.includes("explore") ||
    brief.activities.includes("chase");
  // Behind a seal lies treasure, not what grows outside.
  if (goods)
    models.Goods = brief.activities.some((a) => a === "gather" || a === "chase")
      ? goodsModel(brief.goods.shape, brief.goods.color)
      : goodsModel("star", "ffc531");
  if (drifting) {
    // Nothing stands between islands but the course, so its base is the start.
    const base = rooms.find((r) => r.id === "Base")!;
    base.sign = title;
    base.area!.role = "start";
    return World.parse({
      seed,
      spawn: "Base",
      facing: 0,
      rooms,
      links: [],
      patrol: [],
      site: {
        ground: look.ground,
        surround: "void",
        scatter: [],
        routes: routes.filter((r) => !r.id.startsWith("Link")),
      },
    });
  }
  return World.parse({
    seed,
    spawn: "Plaza",
    rooms: [hub, ...rooms],
    links: [],
    patrol: [],
    site: {
      // One activity on foot makes a compact place: walls close it, nothing is
      // far away and giants of the same world look in from behind.
      ...(only &&
      !["drive", "fly", "climb", "stride"].includes(brief.activities[0]) &&
      ["hills", "forest"].includes(look.surround)
        ? {
            ground: { ...look.ground, checker: true },
            surround: "cliffs" as const,
          }
        : { ground: look.ground, surround: look.surround }),
      ...(look.water ? { water: look.water } : {}),
      scatter: scatter.slice(0, 6),
      density: 5,
      routes,
      ...(Object.keys(models).length ? { models } : {}),
      ...(sky.length ? { sky } : {}),
      ...(goods ? { goods: "Goods" } : {}),
      ...(look.cover ? { cover: look.cover } : {}),
      ...(tools.launch ? { zones: tools.launch.zones } : {}),
    },
  });
}

/** One sentence per activity that the planner reads as exactly this activity. */
export const grammar: Record<Activity, string> = {
  drive: "A race track with 3 laps",
  fly: "Planes fly cargo from the airport to an outpost",
  climb: "A parkour with checkpoints",
  gather: "Players collect crystals in a field and sell them",
  produce: "A factory tycoon with 4 plots",
  contest: "An arena where two teams capture rings",
  survive: "Players survive 5 minutes of storm in a shelter",
  react: "When 3 players stand on the scale, the vault opens",
  launch: "Throw an egg as far as possible and bring home the monsters it finds",
  stride: "Every step makes you faster through stages with bigger and bigger gaps",
  explore: "Players explore a wild land and find its hidden secrets",
  battle: "Players fight monsters and defeat the boss",
  chase: "Players fetch coins out of a maze while a monster chases them",
};
/** A playable open world for a brief, without a model. */
export function compileWorld(
  prompt: string,
  base?: number,
  /** Adds what no activity brings, before the game is rounded off. */
  extend?: (spec: Parameters<typeof complete>[0]) => void,
  /** Leaves out what nobody asked for, when somebody decided it already. */
  told?: Told,
) {
  const brief = readBrief(prompt);
  if (!brief.activities.length)
    throw Error(
      "World composition needs an activity: " + activities.join(", "),
    );
  const first =
    base ?? createHash("sha256").update(prompt).digest().readUInt32LE(0) >>> 1;
  let world: World | undefined,
    problems: string[] = [];
  for (let i = 0; i < 40; i++) {
    const next = lay(brief, (first + i * 7919) % 2147483647);
    problems = siteProblems(next);
    if (!problems.length) {
      world = next;
      break;
    }
  }
  if (!world)
    throw Error("No valid layout: " + problems.slice(0, 3).join("; "));
  const has = (a: Activity) => brief.activities.includes(a);
  const title = world.rooms.find((r) => r.id === world.spawn)!.sign!;
  const verbs = {
    drive: "race ordered laps",
    fly: "fly cargo between two fields and thread the rings",
    climb: "climb from checkpoint to checkpoint",
    gather: `gather ${brief.goods.name}, sell them and open the reserve`,
    produce: "claim a plot and grow its building",
    contest: "hold rings for their team",
    survive: `keep the ${brief.heart[0]} running through a ${brief.heart[2]}`,
    react: "work the mechanism together",
    explore:
      "explore strange places, find what is hidden there and open the sealed one",
    battle:
      "fight stronger and stronger enemies with better weapons until the boss falls",
    chase: `fetch ${brief.goods.name} out of mazes, get away from what hunts them there and bring out more at once each time`,
    stride:
      "get faster with every step, train on better machines and cross stages whose gaps need more and more speed",
    launch: brief.launch
      ? `${brief.launch.action.toLowerCase()} the ${brief.launch.noun} through ${world.site!.zones!.length} zones, bring home the ${brief.launch.find}s they reach and train for more distance`
      : "",
  };
  const plan = brief.launch && planLaunch(brief.launch, world.seed!, dice);
  const strides = brief.stride && planStride(brief.level);
  const foes = has("battle") ? foesOf(brief, world.seed!) : undefined;
  const hunt = has("chase") ? huntOf(brief, world.seed!) : undefined;
  const loop = brief.activities.map((a) => verbs[a]).join(", then ");
  const coins = brief.mechanics.rules.some((r) =>
    r.effects.some((e) => e.what === "Coins"),
  );
  if (has("react")) {
    const wrong = ruleProblems({
      rules: brief.mechanics.rules,
      ids: new Set(thingIds(world)),
    });
    if (wrong.length) throw Error("Rules do not work: " + wrong.join("; "));
  }
  const gated = world.site!.routes.filter((r) => r.gates > 1);
  // One feeling for screen, sound, light and camera, read from the idea.
  const mood = feeling(prompt, {
    activities: brief.activities,
    place: brief.look.name,
    accents: brief.look.accents,
  });
  const spec = {
    version: 3,
    world,
    assets: [],
    meta: {
      title,
      genres: brief.activities.map(
        (a) =>
          ({
            drive: "racing",
            fly: "flight",
            climb: "obby",
            gather: "simulator",
            produce: "tycoon",
            contest: "arena",
            survive: "survival",
            react: "adventure",
            launch: "simulator",
            stride: "simulator",
            explore: "adventure",
            battle: "rpg",
            chase: "escape",
          })[a],
      ),
      pitch:
        brief.look.name +
        " world where players " +
        loop.replace(/, then ([^,]*)$/, " and $1") +
        ".",
      theme: brief.look.name,
      source: { kind: "prompt", prompt },
    },
    design: {
      coreLoop: "Players " + loop + ".",
      progression: brief.activities.map((a) => verbs[a]),
      sessionMinutes: 8 + 6 * brief.activities.length,
    },
    multiplayer: {
      min: 1,
      max: brief.pens || (has("produce") ? tools(brief) : 8),
      cutscenes: "individual",
      progress: "individual",
      death: "checkpoint",
    },
    story: [],
    tests: [
      ...(gated.length
        ? [{ metric: "routesFinished", op: "eq", value: gated.length }]
        : []),
      ...(has("gather")
        ? [
            { metric: "secondsToFirstSale", op: "lte", value: 60 },
            { metric: "secondsToUnlock", op: "lte", value: 600 },
          ]
        : []),
      ...(has("produce")
        ? [{ metric: "plots", op: "eq", value: tools(brief) }]
        : []),
      ...(has("contest")
        ? [
            { metric: "teamScores", op: "eq", value: 2 },
            { metric: "roundsCompleted", op: "gte", value: 2 },
          ]
        : []),
      ...(has("survive")
        ? [{ metric: "survivalSeconds", op: "gte", value: brief.seconds }]
        : []),
      ...(has("launch")
        ? [
            { metric: "launches", op: "gte", value: 4 },
            { metric: "zonesReached", op: "gte", value: 2 },
            { metric: "secondsToFirstFind", op: "lte", value: 60 },
          ]
        : []),
      ...(has("stride")
        ? [
            { metric: "stagesCleared", op: "gte", value: 3 },
            { metric: "secondsToFirstStage", op: "lte", value: 60 },
            { metric: "rebirths", op: "gte", value: 1 },
          ]
        : []),
      ...(has("explore")
        ? [
            { metric: "secretsFound", op: "gte", value: 8 },
            { metric: "placesDiscovered", op: "gte", value: 4 },
            { metric: "sealOpened", op: "eq", value: 1 },
          ]
        : []),
      ...(has("battle")
        ? [
            { metric: "foesDefeated", op: "gte", value: 30 },
            { metric: "bossesBeaten", op: "gte", value: 1 },
            { metric: "secondsToFirstDefeat", op: "lte", value: 60 },
          ]
        : []),
      ...(has("chase")
        ? [
            { metric: "broughtOut", op: "gte", value: 20 },
            { metric: "mazesOpened", op: "gte", value: 2 },
            { metric: "secondsToFirstRescue", op: "lte", value: 90 },
          ]
        : []),
      ...(brief.behind
        ? [
            { metric: "chaseEscapes", op: "gte", value: 3 },
            { metric: "chaseClosest", op: "lte", value: 45 },
          ]
        : []),
      ...(has("react")
        ? [
            {
              metric: "rulesFired",
              op: "eq",
              value: brief.mechanics.rules.length,
            },
          ]
        : []),
      ...(has("drive") || has("fly")
        ? [{ metric: "vehicles", op: "gte", value: 1 }]
        : []),
    ],
    systems: [
      {
        id: "world/atmosphere",
        config: { preset: mood.light ?? brief.look.preset },
      },
      ...(gated.length
        ? [
            {
              id: "world/checkpoints",
              config: { laps: Math.max(1, Math.min(20, brief.laps)) },
            },
          ]
        : []),
      ...(has("gather") || has("produce") || has("climb")
        ? [
            {
              id: "world/areas",
              config: {
                resource: brief.goods.name,
                // That one opens with finds, not with coins.
                ...(has("explore") ? { sealed: "Sanctum" } : {}),
              },
            },
          ]
        : []),
      ...(has("produce")
        ? [
            {
              id: "economy/tycoon",
              config: {
                levels: machines.length + 1,
                // What each upgrade adds to a plot, in the order of its stages.
                steps: machines.map((m) => m[1]),
              },
            },
          ]
        : []),
      // Both know falling, so coming back takes seconds and not a new server.
      ...(has("survive") || brief.fight
        ? [
            {
              id: "core/party",
              config: { capacity: has("produce") ? tools(brief) : 8 },
            },
            { id: "player/health", config: { timeout: 6, fraction: 1 } },
          ]
        : []),
      ...(has("contest")
        ? [
            ...(brief.fight
              ? [
                  {
                    id: "player/combat",
                    config: {
                      power: 34,
                      cooldown: 0.8,
                      ranged: false,
                      reach: 8,
                    },
                  },
                ]
              : []),
            { id: "core/contest", config: {} },
          ]
        : []),
      ...(has("survive")
        ? [
            {
              id: "core/survive",
              config: {
                seconds: brief.seconds,
                heart: brief.heart[0],
                fuel: brief.heart[1],
                danger: brief.heart[2],
              },
            },
          ]
        : []),
      ...(has("drive") || has("fly")
        ? [{ id: "vehicle/garage", config: {} }]
        : []),
      ...(has("react")
        ? [
            ...(coins && !plan && !strides
              ? [{ id: "economy/currency", config: {} }]
              : []),
            {
              id: "core/rules",
              config: {
                rules: brief.mechanics.rules,
                // Other activities guide each player on their own.
                goal:
                  has("gather") ||
                  has("produce") ||
                  has("launch") ||
                  has("stride") ||
                  has("explore") ||
                  has("chase") ||
                  has("battle")
                    ? ""
                    : brief.mechanics.goal,
              },
            },
          ]
        : []),
      ...(has("fly")
        ? [
            { id: "vehicle/aircraft", config: {} },
            {
              id: "vehicle/flights",
              config: { names: ["the home field", "the outpost"] },
            },
          ]
        : []),
      ...(has("explore")
        ? [
            // What is hidden and where follows when everything stands.
            { id: "world/secrets", config: {
                // Rounds, throws and sprints are led by their own system.
                lead: !["contest", "survive", "launch", "stride"].some((a) =>
                  has(a as Activity),
                ),
                share: brief.activities.length > 1,
                sealed: "Sanctum",
              } },
          ]
        : []),
      ...(hunt
        ? [
            {
              id: "npc/hunter",
              config: {
                mazes: hunt.mazes.map(({ area, need, value, hunter }) => ({
                  area,
                  need,
                  value,
                  hunter,
                })),
                goods: { ...hunt.goods, model: "Goods", scale: 1.15 },
                gear: hunt.gear,
                share: brief.activities.length > 1,
              },
            },
          ]
        : []),
      ...(brief.behind
        ? [
            {
              id: "npc/giant",
              // Between tiles people hesitate, on speed stages they run through.
              config: {
                cast: giantOf(brief).cast,
                pace: strides ? 0.72 : 0.52,
                share: brief.activities.length > 1 && !strides,
              },
            },
          ]
        : []),
      ...(foes
        ? [
            {
              id: "npc/foes",
              config: {
                kinds: foes.kinds,
                weapons: foes.weapons,
                classes: foes.classes,
                share: brief.activities.length > 1,
              },
            },
          ]
        : []),
      ...(plan ? launchSystems(plan) : []),
      ...(strides ? strideSystems(strides) : []),
      { id: "ui/style", config: mood.style },
      { id: "ui/hud", config: { accent: mood.style.accent } },
      {
        id: "ui/guide",
        config: { color: "#" + brief.look.accents[0], ...mood.guide },
      },
      {
        id: "fx/feel",
        config: {
          mood: has("drive")
            ? "drive"
            : brief.look.preset === "space" || has("fly") || has("launch")
              ? "wonder"
              : brief.look.preset === "day"
                ? "bright"
                : "calm",
          ...mood.feel,
        },
      },
    ],
    custom: [],
  };
  extend?.(spec);
  // The mechanic is there. Everything around it makes it a whole game.
  return complete(spec, prompt, mood, told);
}
const tools = (b: ReturnType<typeof readBrief>) =>
  Math.max(1, Math.min(8, b.plots));
