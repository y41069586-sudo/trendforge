import { readRules } from "./rules.ts";
import { openingConfig, planOpening } from "./opening.ts";
import { feeling, isFear, type Feeling } from "./style.ts";
import { placeStall, stallKind } from "./stall.ts";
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
} satisfies Record<keyof Extras, string>;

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
  };
  if (told)
    for (const key of Object.keys(extras) as (keyof Extras)[])
      extras[key] = told.only.includes(key);
  if (!has("economy/collection")) extras.trade = false;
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
  const { stats, pays, earns } = income(spec);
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
  const money =
    extras.shop ||
    extras.goals ||
    extras.daily ||
    extras.codes ||
    extras.events;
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
  if (Object.values(rewards).some((list) => list.length))
    add("economy/rewards", rewards);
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
