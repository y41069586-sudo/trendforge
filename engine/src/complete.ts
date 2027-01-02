import { readRules } from "./rules.ts";
import { openingConfig, planOpening } from "./opening.ts";
import { feeling, isFear, type Feeling } from "./style.ts";
import { hideFinds } from "./secrets.ts";
import { sightNames } from "./sights.ts";
import { placeBoard, placeStall, stallKind } from "./stall.ts";
import { slotPrice } from "./launch.ts";
import { World } from "./world.ts";

/**
 * Turns a working mechanic into a complete game: a title and a camera flight,
 * a shop whose goods do something, goals, daily gifts, codes, timed events,
 * trading and passes. What fits follows from what the game already counts and
 * from how it should feel. Horror stays silent, a calm game has no countdowns,
 * and whatever the idea rules out stays away.
 */
type Use = { id: string; config: Record<string, unknown> };
type Draft = {
  world?: World;
  story?: unknown[];
  meta?: { title?: string };
  systems: { id: string; config?: Record<string, unknown> }[];
  monetization?: { gamePasses: Pass[]; products: Pass[] };
  [key: string]: unknown;
};
type Pass = {
  key: string;
  name: string;
  description: string;
  priceRobux: number;
  grants: string;
};
export type Extras = {
  opening: boolean;
  shop: boolean;
  passes: boolean;
  goals: boolean;
  daily: boolean;
  codes: boolean;
  events: boolean;
  trade: boolean;
  levels: boolean;
  badges: boolean;
  board: boolean;
  secrets: boolean;
};

const words = {
  opening:
    "cut ?scenes?|intros?|camera flights?|kamerafahrt(?:en)?|zwischensequenz(?:en)?",
  shop: "(?:item ?)?shops?|stores?|l[aä]den|upgrades?",
  passes:
    "game ?pass(?:es)?|robux|microtransactions?|mikrotransaktionen|käufe|purchases|pay ?to ?win|monetarisierung|monetization",
  goals: "rewards?|belohnung(?:en)?|quests?|goals|ziele|achievements?|erfolge",
  daily:
    "daily (?:rewards?|gifts?)|täglichen? belohnung(?:en)?|tagesbelohnung(?:en)?",
  codes: "codes?",
  events: "(?:timed ?|zeit-?)?events?",
  trade: "trad(?:e|es|ing)|tauschen|tausch",
  levels:
    "level ?systems?|level ?ups?|aufleveln|xp|ranks?|ränge|rang|erfahrungspunkte|experience points",
  badges: "badges?|abzeichen|medal(?:s|len)|medaillen",
  board:
    "leader ?boards?|bestenlisten?|ranglisten?|high ?scores?|rekordliste|scoreboards?",
  secrets:
    "secrets|geheimnisse|hidden (?:things|items|places|treasures?)|easter eggs?|versteckte[ns]? (?:dinge|sachen|schätze|orte|gegenstände)",
} satisfies Record<keyof Extras, string>;

const sky =
  /(?<![\p{L}])(?:day[- ](?:and|&|\/|night)|day.?night|tag(?: und |-| & ?|\/)nacht|tageszeit(?:en)?|times? of day|night (?:falls|comes)|nachts?\b|at night|every night|jede nacht|weather|wetter|storm(?:s|y)?|sturm|st[uü]rm(?:e|isch)|gewitter|thunder ?storms?|rain(?:s|y)?|regen|snow ?storms?|schneest[uü]rm(?:e)?|blizzards?)(?![\p{L}])/iu;
/**
 * Time and weather that change the game, where the idea speaks of them: one sky
 * for the usual, one that pays more and is harder.
 */
function planCycle(prompt: string, mood: Feeling, fights: boolean) {
  const text = prompt.normalize("NFKC").toLowerCase();
  const said = text.match(sky)?.[0];
  if (
    !said ||
    new RegExp(
      `(?:ohne|kein(?:e|en|em|er)?|no|without)(?: |-)+(?:[\\p{L}-]+,? +){0,4}${said}`,
      "u",
    ).test(text)
  )
    return undefined;
  const fear = isFear(mood.tone);
  const snow = /snow|schnee|blizzard|winter|arktis|arctic/.test(text);
  const wet = /weather|wetter|storm|sturm|st[uü]rm|gewitter|rain|regen/.test(
    text,
  );
  const night = /day|tag|night|nacht/.test(text) || !wet;
  const harder = fights ? "and enemies get faster" : "and it gets darker";
  const phase = (
    name: string,
    look: string,
    seconds: number,
    more: Record<string, unknown> = {},
  ) => ({ name, look, seconds, weather: "none", coins: 1, danger: 1, ...more });
  return {
    phases: [
      phase("Day", fear ? "dusk" : mood.tone.play > 0.3 ? "vivid" : "day", 210),
      ...(wet
        ? [
            phase(snow ? "Snowstorm" : "Storm", "dusk", 75, {
              weather: snow ? "snow" : "storm",
              coins: 1.5,
              danger: 1.15,
              says: "A storm is coming. Everything pays 1.5x while it lasts.",
            }),
          ]
        : []),
      ...(night
        ? [
            phase("Night", fear ? "horror" : "night", 105, {
              coins: 2,
              danger: 1.35,
              says: `Night is coming. Everything pays double ${harder}.`,
            }),
            phase("Morning", "dawn", 45, { says: "The sun comes up." }),
          ]
        : []),
    ],
  };
}

const drawing =
  /(?<![\p{L}])(auras?|auren|rng|roll(?:s|ing)? for|w[uü]rfel(?:t|n) (?:um|für)|gacha|gl[uü]cks?r[aä]d|lucky wheel)(?![\p{L}])/iu;
/** What is drawn where an idea speaks of auras or rolls: eleven, each rarer. */
function planRolls(prompt: string) {
  const text = prompt.normalize("NFKC").toLowerCase();
  const said = text.match(drawing)?.[0];
  if (
    !said ||
    new RegExp(
      `(?:ohne|kein(?:e|en|em|er)?|no|without)(?: |-)+(?:[\\p{L}-]+,? +){0,4}${said}`,
      "u",
    ).test(text)
  )
    return undefined;
  const list = [
    ["Spark", 2, "ffe27a", "sparks", 1],
    ["Breeze", 4, "b8f0e0", "sparks", 1.05],
    ["Tide", 10, "4fc3ff", "ring", 1.1],
    ["Moss", 25, "6fd06a", "sparks", 1.2],
    ["Ember", 75, "ff7a3c", "flames", 1.35],
    ["Frost", 250, "9fe4ff", "ring", 1.5],
    ["Thunder", 1000, "ffe14a", "stars", 1.75],
    ["Shadow", 4000, "5a4a7a", "smoke", 2],
    ["Magma", 20000, "ff3b2e", "flames", 2.5],
    ["Aurora", 100000, "7affc8", "stars", 3],
    ["Eclipse", 1000000, "c07aff", "flames", 4],
  ] as const;
  return {
    name: "Aura",
    kinds: list.map(([name, odds, color, look, coins]) => ({
      key: name.toLowerCase(),
      name,
      odds,
      color,
      look,
      coins,
    })),
  };
}

/** What the idea itself says about each part: wanted, ruled out or nothing. */
export function readWishes(prompt: string) {
  const text = prompt.normalize("NFKC").toLowerCase();
  // "without a shop, codes or events" rules out all three, "with" ends the list.
  const filler =
    "(?:(?!mit\\b|with\\b|aber\\b|but\\b|dafür\\b)[\\p{L}-]+,? +){0,5}";
  const out: Partial<Extras> = {};
  for (const [key, word] of Object.entries(words) as [keyof Extras, string][]) {
    const one = `(?<![\\p{L}])(?:${word})(?![\\p{L}])`;
    if (
      new RegExp(
        `(?<![\\p{L}])(?:ohne|kein(?:e|en|em|er)?|no|without|never)(?: |-)+${filler}${one}`,
        "u",
      ).test(text)
    )
      out[key] = false;
    else if (new RegExp(one, "u").test(text)) out[key] = true;
  }
  if (out.goals === false) out.daily ??= false;
  return out;
}

type Voice = "fear" | "play" | "future" | "old" | "plain";
const voiceOf = ({ tone }: Feeling): Voice =>
  isFear(tone)
    ? "fear"
    : tone.old > 0.55
      ? "old"
      : tone.future > 0.45
        ? "future"
        : tone.play > 0.3
          ? "play"
          : "plain";
/** Names for goods and events: speed 1 and 2, coins 1 to 3, trail 1 and 2, events. */
const names: Record<Voice, string[]> = {
  fear: [
    "Soft soles",
    "Quiet boots",
    "Old coin",
    "Silver locket",
    "Black ledger",
    "Ash trail",
    "Pale trail",
    "Blood moon",
    "Cold wind",
    "Last light",
  ],
  play: [
    "Bouncy sneakers",
    "Rocket shoes",
    "Lucky sock",
    "Rubber piggy bank",
    "Money magnet",
    "Bubble trail",
    "Rainbow trail",
    "Coin rain",
    "Lucky minute",
    "Sugar rush",
  ],
  future: [
    "Booster soles",
    "Mag boots",
    "Trade chip",
    "Profit core",
    "Quantum wallet",
    "Ion trail",
    "Plasma trail",
    "Credit surge",
    "Signal storm",
    "Overclock",
  ],
  old: [
    "Leather boots",
    "Winged sandals",
    "Merchant's ring",
    "Royal seal",
    "Dragon hoard",
    "Ember trail",
    "Golden trail",
    "Market day",
    "Fortune's eye",
    "Heroic hour",
  ],
  plain: [
    "Running shoes",
    "Sprint shoes",
    "Good deal",
    "Golden handshake",
    "Big business",
    "Ribbon trail",
    "Comet trail",
    "Payday",
    "Lucky hour",
    "Power hour",
  ],
};

/** What people are called from level 1, 5, 10, 20 and 35 on. */
const ranks: Record<Voice, string[]> = {
  fear: ["Stranger", "Night owl", "Survivor", "Fearless", "Legend"],
  play: ["Newbie", "Rookie", "Pro", "Champion", "Legend"],
  future: ["Cadet", "Pilot", "Commander", "Star captain", "Legend"],
  old: ["Squire", "Knight", "Baron", "Duke", "Legend"],
  plain: ["Newcomer", "Regular", "Expert", "Master", "Legend"],
};
/** The first and the last badge of what is counted, and their picture. */
const honours: Record<string, [string, string, string]> = {
  Launches: ["Warmed up", "Endless throws", "rocket"],
  Finds: ["Collector", "Full collection", "paw"],
  Runs: ["First finish", "Never tired", "crown"],
  Steps: ["On the move", "Never stands still", "shoe"],
  Rebirths: ["Fresh start", "Like a phoenix", "star"],
  Gathered: ["Full pockets", "Endless harvest", "bag"],
  Upgrades: ["Builder", "Big business", "gear"],
  Flights: ["First flight", "Captain", "rocket"],
  Gates: ["Good start", "Knows every gate", "star"],
  Wins: ["First win", "Unbeaten", "crown"],
  Rules: ["Curious", "Machine expert", "gear"],
  Defeats: ["First blows", "Nobody is left standing", "sword"],
  Bosses: ["Giant slayer", "Living legend", "crown"],
  Escapes: ["Narrow escape", "Nobody catches you", "shoe"],
  Secrets: ["Sharp eyes", "Nothing stays hidden", "key"],
};
/** Heading of the board, by what it compares. */
const boards: Record<string, string> = {
  Earned: "Most coins earned",
  Secrets: "Best explorers",
  Bosses: "Most bosses beaten",
  Escapes: "Most escapes",
  Runs: "Most finishes",
  Gates: "Most checkpoints",
  Wins: "Most wins",
  Rules: "Busiest players",
  Launches: "Most launches",
};

/**
 * What a place sells instead: speed 1 and 2, coins 1 to 3, trail 1 and 2. A
 * beach has other shoes than a volcano. Fear keeps its own quiet goods.
 */
const local: Record<string, string[]> = {
  Space: [
    "Moon boots",
    "Rocket shoes",
    "Star coin",
    "Alien wallet",
    "Asteroid gem",
    "Comet trail",
    "Nebula trail",
  ],
  Candy: [
    "Jelly sneakers",
    "Sugar rush soda",
    "Chocolate coin",
    "Gummy piggy bank",
    "Rock candy gem",
    "Sprinkle trail",
    "Syrup trail",
  ],
  Lava: [
    "Fireproof boots",
    "Magma rocket",
    "Hot coin",
    "Obsidian gem",
    "Volcano core",
    "Smoke trail",
    "Lava trail",
  ],
  Magic: [
    "Pixie shoes",
    "Haste potion",
    "Fairy ring coin",
    "Lucky clover",
    "Wizard's spell book",
    "Pixie dust trail",
    "Moonlight trail",
  ],
  Snow: [
    "Warm boots",
    "Ice skate shoes",
    "Frozen coin",
    "Snow globe gem",
    "Winter treasure chest",
    "Snowflake trail",
    "Aurora trail",
  ],
  Desert: [
    "Sand sandals",
    "Cactus energy drink",
    "Buried coin",
    "Pharaoh's seal",
    "Tomb treasure chest",
    "Dust trail",
    "Sunset trail",
  ],
  Island: [
    "Beach sandals",
    "Coconut energy drink",
    "Lucky seashell",
    "Pearl locket",
    "Pirate treasure chest",
    "Sea foam trail",
    "Coral trail",
  ],
  Jungle: [
    "Vine sandals",
    "Jaguar paw",
    "Lost coin",
    "Temple seal",
    "Emerald gem",
    "Leaf trail",
    "Firefly trail",
  ],
  City: [
    "Street sneakers",
    "Turbo energy drink",
    "Metro ticket",
    "Fat wallet",
    "Bank vault",
    "Neon trail",
    "Skyline trail",
  ],
  Farm: [
    "Mud boots",
    "Fresh milk bottle",
    "Lucky clover",
    "Golden egg",
    "Harvest basket",
    "Flower trail",
    "Honey trail",
  ],
};

/** One pretty number near the wished one: 1, 2, 2.5 or 5 and zeros. */
export function neat(n: number) {
  const zeros = 10 ** Math.floor(Math.log10(Math.max(1, n)));
  const step = [1, 2, 2.5, 5, 10].reduce((a, b) =>
    Math.abs(b * zeros - n) < Math.abs(a * zeros - n) ? b : a,
  );
  return Math.max(1, Math.round(step * zeros));
}
const short = (n: number) =>
  n >= 1e6
    ? `${Math.round(n / 1e5) / 10}M`
    : n >= 1e3
      ? `${Math.round(n / 100) / 10}K`
      : String(n);

type Stat = { stat: string; steps: number[]; label: (n: number) => string };
/** What this game counts and about how many coins its first minute brings. */
function income(spec: Draft) {
  const get = (id: string) => spec.systems.find((s) => s.id === id);
  const number = (id: string, key: string, other: number) =>
    Number(get(id)?.config?.[key] ?? other);
  const text = (id: string, key: string, other: string) =>
    String(get(id)?.config?.[key] ?? other);
  const roles = new Set(spec.world?.rooms.map((r) => r.area?.role));
  const stats: Stat[] = [];
  const pays: { stat: string; coins: number }[] = [];
  let unit = 0,
    earns = false;
  const own = (coins: number) => {
    unit = Math.max(unit, coins);
    earns = true;
  };
  const pay = (stat: string, coins: number, minute: number) => {
    pays.push({ stat, coins });
    unit = Math.max(unit, minute);
  };
  const s = (n: number) => (n === 1 ? "" : "s");
  if (get("player/launch")) {
    own(slotPrice / 4);
    const act = text("player/launch", "action", "Throw");
    const find = text("economy/collection", "word", "find");
    const kinds = (get("economy/collection")?.config?.kinds ?? []) as unknown[];
    stats.push(
      {
        stat: "Launches",
        steps: [10, 100, 1000],
        label: (n) => `${act} ${short(n)} times`,
      },
      {
        stat: "Finds",
        steps: [3, Math.max(4, kinds.length >> 1), Math.max(5, kinds.length)],
        label: (n) => `Discover ${n} kinds of ${find}`,
      },
    );
  }
  const stages = get("player/stride")?.config?.stages as
    | { coins: number }[]
    | undefined;
  if (stages) {
    own(stages[0].coins * 3);
    stats.push(
      {
        stat: "Runs",
        steps: [1, 10, 100],
        label: (n) => `Finish ${n} stage${s(n)}`,
      },
      {
        stat: "Steps",
        steps: [1000, 10000, 100000],
        label: (n) => `Take ${short(n)} steps`,
      },
    );
    if (get("player/rebirth"))
      stats.push({
        stat: "Rebirths",
        steps: [1, 5, 20],
        label: (n) => `Start over ${n} time${s(n)}`,
      });
  }
  if (roles.has("collect") && get("world/areas")) {
    own(
      number("world/areas", "value", 3) * number("world/areas", "bag", 8) * 2.5,
    );
    const goods = text("world/areas", "resource", "crystals");
    stats.push({
      stat: "Gathered",
      steps: [25, 250, 2500],
      label: (n) => `Collect ${short(n)} ${goods}`,
    });
  }
  if (roles.has("plot") && get("economy/tycoon")) {
    own(number("economy/tycoon", "base", 5) * 20);
    stats.push({
      stat: "Upgrades",
      steps: [2, 8, 30],
      label: (n) => `Buy ${n} upgrades`,
    });
  }
  const kinds = (get("npc/foes")?.config?.kinds ?? []) as {
    many: string;
    coins: number;
    boss?: boolean;
  }[];
  if (kinds.length) {
    own(kinds[0].coins * 9);
    const boss = kinds.find((k) => k.boss) as { name?: string } | undefined;
    stats.push(
      {
        stat: "Defeats",
        steps: [10, 100, 1000],
        label: (n) => `Defeat ${short(n)} enemies`,
      },
      {
        stat: "Bosses",
        steps: [1, 5, 25],
        label: (n) =>
          `Beat the ${boss?.name ?? "boss"}${n > 1 ? ` ${n} times` : ""}`,
      },
    );
  }
  if (get("npc/giant"))
    stats.push({
      stat: "Escapes",
      steps: [3, 30, 300],
      label: (n) => `Get away ${short(n)} times`,
    });
  const mazes = (get("npc/hunter")?.config?.mazes ?? []) as { value: number }[];
  if (mazes.length) {
    own(mazes[0].value * 9);
    const goods = get("npc/hunter")?.config?.goods as { many: string };
    stats.push(
      {
        stat: "Gathered",
        steps: [10, 100, 1000],
        label: (n) => `Bring out ${short(n)} ${goods.many}`,
      },
      {
        stat: "Escapes",
        steps: [3, 25, 200],
        label: (n) => `Get away ${short(n)} times`,
      },
    );
  }
  const hunt = get("world/secrets")?.config;
  if (hunt) {
    if (hunt.sealed) own(24);
    const word = String(hunt.word ?? "secrets");
    // Before they are hidden nobody knows how many fit on the map.
    const finds = (hunt.finds ?? []) as { tier: number }[];
    const n = finds.length || 8;
    const first = finds.filter((f) => f.tier === 1).length;
    stats.push({
      stat: "Secrets",
      steps: [2, first < n ? first : Math.ceil(n * 0.6), n],
      label: (k) => (k === n ? `Find all ${k} ${word}` : `Find ${k} ${word}`),
    });
  }
  if (get("vehicle/flights")) {
    own(number("vehicle/flights", "base", 20) * 2);
    stats.push({
      stat: "Flights",
      steps: [1, 10, 50],
      label: (n) => `Deliver ${n} flight${s(n)}`,
    });
  }
  const checks = get("world/checkpoints");
  const routes = spec.world?.site?.routes.filter((r) => r.gates > 1) ?? [];
  if (checks && routes.length && !stages) {
    pay("Gates", 5, 30);
    pays.push({ stat: "Runs", coins: 40 });
    stats.push(
      {
        stat: "Gates",
        steps: [10, 100, 500],
        label: (n) => `Pass ${n} checkpoints`,
      },
      {
        stat: "Runs",
        steps: [1, 10, 50],
        label: (n) => `Finish ${n} run${s(n)}`,
      },
    );
  }
  for (const id of ["core/contest", "core/survive"])
    if (get(id)) {
      // The prize of a round is paid as soon as the game knows coins.
      own(number(id, "prize", id === "core/contest" ? 25 : 40));
      stats.push({
        stat: "Wins",
        steps: [1, 5, 25],
        label: (n) =>
          id === "core/contest"
            ? `Win ${n} round${s(n)}`
            : `Survive ${n} time${s(n)}`,
      });
    }
  const rules = get("core/rules");
  if (rules) {
    const paid = JSON.stringify(rules.config ?? {}).includes('"Coins"');
    if (paid) earns = true;
    else pay("Rules", 10, 20);
    unit = Math.max(unit, 20);
    stats.push({
      stat: "Rules",
      steps: [3, 25, 150],
      label: (n) => `Set something off ${n} times`,
    });
  }
  return { stats, pays, unit: Math.round(unit), earns };
}

/** The sentence under the picture of the main place, only what is true. */
function tagline(spec: Draft) {
  const has = (id: string) => spec.systems.some((s) => s.id === id);
  const role = (r: string) => spec.world?.rooms.some((x) => x.area?.role === r);
  const launch = spec.systems.find((s) => s.id === "player/launch")?.config;
  if (launch) return `${launch.action} farther, find rarer ones.`;
  if (has("player/stride")) return "Every step makes you faster.";
  const night = spec.systems.find((s) => s.id === "core/survive")?.config;
  if (night?.heart)
    return `Keep the ${night.heart} running through the ${night.danger}.`;
  if (has("core/contest")) return "Hold the rings with your team.";
  if (isHunt(spec)) return "Look where nobody looks.";
  if (role("plot") && has("economy/tycoon"))
    return "Start small and build it up.";
  if (role("collect")) return "Fill your bag and unlock what is next.";
  if (has("vehicle/flights")) return "Take off, deliver, land gently.";
  if (has("world/checkpoints")) return "Every checkpoint counts.";
  return undefined;
}

export function codesFor(title: string, unit: number) {
  const [word = "BUILDER"] = title
    .normalize("NFKD")
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter((w) => w.length > 3 && w.length < 13)
    .sort((a, b) => b.length - a.length);
  return [
    { code: "WELCOME", coins: neat(unit * 2) },
    { code: word + "1", coins: neat(unit * 5) },
    { code: "THANKYOU", coins: neat(unit * 3) },
  ];
}

/** Searching is what one does here, not a treat on the side. */
const isHunt = (spec: Draft) =>
  spec.systems.some((s) => s.id === "world/secrets" && s.config?.sealed);
/** A game made from a concept only gets what its blueprint names. */
export type Told = { only: (keyof Extras)[]; line?: string };
export function planExtras(
  spec: Draft,
  prompt: string,
  mood: Feeling,
  told?: Told,
) {
  const wish = readWishes(prompt);
  const has = (id: string) => spec.systems.some((s) => s.id === id);
  const { stats, unit } = income(spec);
  const fear = isFear(mood.tone);
  const calm = mood.tone.pace < -0.3;
  // A told story or a session account has its own order and its own money.
  const play =
    stats.length > 0 && !spec.story?.length && !has("economy/logistics");
  const wanted = (key: keyof Extras, fits: boolean) =>
    wish[key] === false ? false : (wish[key] === true && play) || fits;
  const extras: Extras = {
    opening: wish.opening !== false && !!spec.world,
    shop: wanted("shop", play),
    passes: play && !fear && wish.passes !== false && wish.shop !== false,
    goals: wanted("goals", play && !fear),
    daily: wanted("daily", play && !fear),
    codes: wanted("codes", play && !fear),
    events: wanted("events", play && !fear && !calm),
    trade: has("economy/collection") && wanted("trade", play && !fear),
    // Training and pilots have a level of their own, two would only confuse.
    levels: wanted("levels", play && !fear),
    badges: wanted("badges", play && !fear),
    board: !!spec.world?.site && wanted("board", play && !fear),
    // Whoever runs, throws or fights does not look behind a wall.
    secrets:
      !!spec.world?.site &&
      wanted(
        "secrets",
        play &&
          !fear &&
          !has("player/launch") &&
          !has("player/stride") &&
          !has("vehicle/garage") &&
          !has("core/contest") &&
          !has("core/survive"),
      ),
  };
  if (told)
    for (const key of Object.keys(extras) as (keyof Extras)[])
      extras[key] = told.only.includes(key);
  if (!has("economy/collection")) extras.trade = false;
  if (has("player/training") || has("vehicle/flights")) extras.levels = false;
  if (!spec.world?.site) extras.board = extras.secrets = false;
  if (isHunt(spec)) extras.secrets = true;
  return { extras, unit };
}

/** Adds everything the draft does not have yet. What is there stays as it is. */
export function complete<
  T extends { systems: { id: string; config?: Record<string, unknown> }[] },
>(input: T, prompt: string, mood = feeling(prompt), told?: Told): T {
  const spec = input as unknown as Draft;
  const has = (id: string) => spec.systems.some((s) => s.id === id);
  const { extras, unit } = planExtras(spec, prompt, mood, told);
  const wish = told ? {} : readWishes(prompt);
  let { stats } = income(spec);
  const { pays, earns } = income(spec);
  const voice = names[voiceOf(mood)];
  const add = (id: string, config: Record<string, unknown> = {}) => {
    const there = spec.systems.find((s) => s.id === id);
    if (!there) spec.systems.push({ id, config } as Use);
    return !there;
  };
  const color = (value: string) => value.replace("#", "");
  // Planned last, when everything stands.
  const open = () => {
    if (extras.opening && spec.world) {
      const scenes = spec.systems.find((s) => s.id === "camera/sequence");
      const known = (scenes?.config?.cutscenes ?? []) as { name: string }[];
      // A flight made here is planned again, the world may have changed since.
      if (known.every((c) => c.name === "Opening")) {
        const shots = planOpening(
          // Drafts leave defaults out.
          { ...spec, world: World.parse(spec.world) },
          mood.opening,
        );
        if (shots.length) {
          const line = told
            ? told.line
            : isFear(mood.tone)
              ? undefined
              : tagline(spec);
          const config = openingConfig(shots, line);
          if (scenes) scenes.config = { ...scenes.config, ...config };
          else add("camera/sequence", config);
          add("ui/menu");
        }
      }
    }
  };
  // The light of a told story belongs to its chapters.
  if (!told && !spec.story?.length && !has("story/chapters") && earns) {
    const cycle = planCycle(prompt, mood, has("npc/foes"));
    if (cycle) add("world/cycle", cycle);
    const rolls = planRolls(prompt);
    if (rolls) add("economy/rolls", rolls);
  }
  const money =
    extras.shop ||
    extras.goals ||
    extras.daily ||
    extras.codes ||
    extras.events ||
    extras.levels ||
    extras.badges ||
    extras.board ||
    extras.secrets;
  // Coins nobody can spend are no reward.
  if (
    !money ||
    (!extras.shop && !earns && !(wish.goals || wish.codes || wish.daily))
  ) {
    open();
    return input;
  }
  add("ui/menu");
  add("ui/hud");
  add("economy/currency");

  // Whoever drives, fights or sneaks gets no speed from the shop.
  const rules = readRules(prompt).rules;
  const onFoot =
    !has("player/abilities") &&
    !has("core/contest") &&
    !isFear(mood.tone) &&
    !rules.some((r) => r.effects.some((e) => /speed/i.test(String(e.what)))) &&
    stats.some((s) => !["Flights", "Gates", "Runs"].includes(s.stat));
  // Where steps are the progress, bought speed makes each of them count more.
  const stride = has("player/stride");
  const climbs = spec.world?.site?.routes.some((r) => r.kind === "course");
  const jump = has("player/launch") || stride ? 5 : 1.6;
  const named = (!isFear(mood.tone) && local[mood.place ?? ""]) || voice;
  type Offer = [
    string,
    string,
    "speed" | "coins" | "trail",
    number,
    number,
    string,
  ];
  const offers: Offer[] = [
    ["SpeedOne", named[0], "speed", stride ? 1.5 : 1.15, 4, ""],
    ["TrailOne", named[5], "trail", 1, 7, color(mood.style.accent)],
    ["CoinsOne", named[2], "coins", 1.25, 10, ""],
    ["SpeedTwo", named[1], "speed", stride ? 2.5 : climbs ? 1.25 : 1.4, 22, ""],
    ["CoinsTwo", named[3], "coins", 1.6, 45, ""],
    ["TrailTwo", named[6], "trail", 1, 70, color(mood.style.second)],
    ["CoinsThree", named[4], "coins", 2.2, 220, ""],
  ];
  const goods = offers.filter(
    ([, , effect]) =>
      (effect !== "speed" || onFoot) &&
      (effect !== "trail" || !isFear(mood.tone)),
  );
  if (extras.shop && add("economy/shop")) {
    // The shop is also a place: a counter with a keeper close to the start.
    if (spec.world?.site && !spec.world.site.models?.Stall) {
      const world = placeStall(
        World.parse(spec.world),
        stallKind(mood),
        goods.length,
        { main: color(mood.style.accent), second: color(mood.style.second) },
      );
      if (world) {
        spec.world = world;
        add("world/triggers");
        add("world/models");
      }
    }
    const about = (effect: string, value: number) =>
      effect === "coins"
        ? `${value}x coins`
        : effect === "speed" && stride
          ? `${value}x on every step`
          : effect === "speed"
            ? `+${Math.round((value - 1) * 100)}% speed`
            : "Glows behind you";
    spec.systems.find((s) => s.id === "economy/shop")!.config = {
      offers: goods.map(([key, label, effect, value, price], i) => ({
        key,
        label,
        about: about(effect, value),
        price: neat(unit * price * jump ** (i / 2)),
        kind: "upgrade",
      })),
    };
    const passes: (Pass & { effect: string; value: number; color?: string })[] =
      [
        {
          key: "DoubleCoins",
          name: "Double coins",
          description: "2x coins, for good",
          priceRobux: 199,
          grants: "coins:2",
          effect: "coins",
          value: 2,
        },
        ...(spec.world?.rooms.some((r) => r.area?.role === "collect") &&
        has("world/areas")
          ? [
              {
                key: "BigBag",
                name: "Big bag",
                description: "Carry 20 more",
                priceRobux: 99,
                grants: "bag:20",
                effect: "bag",
                value: 20,
              },
            ]
          : []),
      ];
    const bundles = [
      ["CoinsSmall", "Handful of coins", 20, 49],
      ["CoinsLarge", "Chest of coins", 140, 249],
    ] as const;
    const sold = extras.passes && !spec.monetization?.gamePasses?.length;
    if (sold)
      spec.monetization = {
        gamePasses: passes.map(
          ({ key, name, description, priceRobux, grants }) => ({
            key,
            name,
            description,
            priceRobux,
            grants,
          }),
        ),
        products: bundles.map(([key, name, times, priceRobux]) => ({
          key,
          name,
          description: `${short(neat(unit * times))} coins at once`,
          priceRobux,
          grants: `coins:${neat(unit * times)}`,
        })),
      };
    add("player/perks", {
      upgrades: goods.map(([key, , effect, value, , tint]) => ({
        key,
        effect,
        value,
        ...(tint ? { color: tint } : {}),
      })),
      passes: sold
        ? passes.map(({ key, effect, value }) => ({ key, effect, value }))
        : [],
      products: sold
        ? bundles.map(([key, , times]) => ({ key, coins: neat(unit * times) }))
        : [],
    });
  }
  const site = spec.world?.site;
  const look = {
    main: color(mood.style.accent),
    second: color(mood.style.second),
  };
  if (extras.board && spec.world && site && !site.models?.Board) {
    const world = placeBoard(World.parse(spec.world), stallKind(mood), look);
    if (world) spec.world = world;
  }
  // Hidden last, when everything they can lie behind stands.
  if (extras.secrets && spec.world) {
    const there = spec.systems.find((s) => s.id === "world/secrets");
    const lead = isHunt(spec);
    // A place at the end of a hard climb is a goal, nothing to search on.
    const high = spec.world.rooms
      .filter((r) => (r.area?.height ?? 0) > 12)
      .map((r) => r.id);
    const hiding = (there?.config?.finds as unknown[] | undefined)?.length
      ? undefined
      : hideFinds(World.parse(spec.world), {
          count: lead ? 12 : 8,
          tiers: lead ? 3 : 1,
          place: mood.place ?? "Valley",
          not: high,
          names: sightNames,
        });
    if (hiding) {
      spec.world = hiding.world;
      add("world/secrets");
      add("world/triggers");
      add("world/models");
      const system = spec.systems.find((s) => s.id === "world/secrets")!;
      system.config = {
        visit: neat(unit * 1.5),
        ...(lead ? { respawn: 75 } : {}),
        treasure: neat(unit * 6),
        ...system.config,
        ...(lead
          ? {
              need: Math.ceil(
                hiding.finds.filter((f) => f.tier === 1).length * 0.6,
              ),
            }
          : {}),
        finds: hiding.finds.map((f) => ({
          ...f,
          coins: neat(unit * (lead ? 5 : 2) * [1, 2.5, 6][f.tier - 1]),
        })),
      };
      stats = income(spec).stats;
    } else if (lead && !(there?.config?.finds as unknown[])?.length)
      throw Error("Nothing can be hidden on this map");
  }
  const worth = [2, 8, 40];
  const goals = extras.goals
    ? [
        ...stats.flatMap(({ stat, steps, label }) =>
          [...new Set(steps)].map((count, i) => ({
            stat,
            count,
            coins: neat(unit * worth[i] * (i ? jump ** i / 1.6 ** i : 1)),
            label: label(count),
          })),
        ),
        ...[10, 60].map((count, i) => ({
          stat: "Minutes",
          count,
          coins: neat(unit * [4, 25][i]),
          label: `Play for ${count} minutes`,
        })),
      ].slice(0, 24)
    : [];
  const rewards = {
    goals,
    days: extras.daily
      ? [2, 3, 5, 8, 12, 18, 40].map((n) => neat(unit * n))
      : [],
    codes: extras.codes ? codesFor(spec.meta?.title ?? "", unit) : [],
    // A game without coins of its own pays for what it already counts.
    pays: pays.filter((p) => !earns || p.stat === "Runs" || p.stat === "Gates"),
  };
  if (
    Object.values(rewards).some((list) => list.length) ||
    extras.levels ||
    extras.badges ||
    extras.board
  )
    add("economy/rewards", rewards);
  if (extras.levels)
    add("player/levels", {
      // The first goal of each kind is worth the first level.
      points: [
        ...stats.map(({ stat, steps }) => ({
          stat,
          points: Number((100 / steps[0]).toPrecision(2)),
        })),
        { stat: "Minutes", points: 25 },
      ],
      coins: neat(unit * 2),
      ranks: ranks[voiceOf(mood)].map((name, i) => ({
        level: [1, 5, 10, 20, 35][i],
        name,
      })),
    });
  if (extras.badges) {
    const badges = stats.flatMap(({ stat, steps, label }) =>
      [steps[0], steps.at(-1)!].map((count, i) => ({
        key: stat + (i ? "Last" : "First"),
        name: honours[stat]?.[i] ?? label(count).slice(0, 26),
        about: label(count),
        stat,
        count,
        icon: honours[stat]?.[2] ?? "star",
      })),
    );
    add("meta/badges", {
      badges: [
        ...badges,
        {
          key: "HourHere",
          name: "At home here",
          about: "Play for 60 minutes",
          stat: "Minutes",
          count: 60,
          icon: "clock",
        },
      ].slice(0, 20),
    });
  }
  if (extras.board) {
    const main = isHunt(spec)
      ? "Secrets"
      : spec.systems.some((s) => s.id === "npc/foes")
        ? "Bosses"
        : has("npc/hunter")
          ? "Gathered"
          : earns
            ? "Earned"
            : stats[0].stat;
    const level = extras.levels || has("player/training");
    add("meta/leaderboard", {
      title: boards[main] ?? "The best",
      stat: main,
      list: [
        ...(level ? [{ name: "Level", attribute: "Level" }] : []),
        { name: "Coins", attribute: "Coins" },
      ],
    });
  }
  if (extras.events) {
    const launch = has("player/launch");
    add("core/events", {
      every: 12,
      minutes: 3,
      list: [
        { name: voice[7], effect: "coins", factor: 2, color: "ffd23f" },
        ...(launch
          ? [
              { name: voice[8], effect: "luck", factor: 2, color: "8be36b" },
              { name: voice[9], effect: "power", factor: 2, color: "ff8a5c" },
            ]
          : stride
            ? [{ name: voice[9], effect: "power", factor: 2, color: "ff8a5c" }]
            : []),
      ],
    });
  }
  if (extras.trade) add("economy/trade");
  open();
  return input;
}
