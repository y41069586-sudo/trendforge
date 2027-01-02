import { z } from "zod";
import seen from "../research/games.json" with { type: "json" };

/**
 * What the engine knows about real games. Each record was written by a reader
 * who saw the public page, the posters and frames of recordings of one game.
 * Words are our own: a record explains why a game works and never carries its
 * texts, names of characters or map.
 */
const line = (max: number) => z.string().trim().min(8).max(max);
export const kinds = [
  "horror",
  "tycoon",
  "obby",
  "collect",
  "arena",
  "rpg",
  "vehicles",
  "roleplay",
  "survival",
  "party",
] as const;
/** What players do, by the ids the planner uses, and what it has none for. */
export const doings = [
  "launch",
  "stride",
  "build",
  "gather",
  "climb",
  "drive",
  "fly",
  "fight",
  "survive",
  "story",
  "hide",
  "chase",
  "steal",
  "plant",
  "fish",
  "serve",
  "decorate",
  "dress",
  "act",
  "solve",
  "spot",
  "guess",
  "sport",
  "destroy",
  "explore",
  "defend",
  "hangout",
] as const;
export const parts = [
  "rounds",
  "lobby",
  "secret-roles",
  "teams",
  "duels",
  "bosses",
  "waves",
  "chapters",
  "endings",
  "quests",
  "levels",
  "skill-tree",
  "abilities",
  "classes",
  "weapons",
  "inventory",
  "crafting",
  "building",
  "plot",
  "helpers",
  "pets",
  "eggs",
  "random-rolls",
  "rarities",
  "variants",
  "index",
  "income",
  "offline-income",
  "rebirth",
  "zones",
  "upgrades",
  "training",
  "trading",
  "stealing",
  "gifts",
  "codes",
  "daily",
  "season-pass",
  "events",
  "admin-events",
  "leaderboard",
  "badges",
  "checkpoints",
  "timer",
  "npc-enemies",
  "npc-customers",
  "dialogue",
  "cutscenes",
  "jumpscares",
  "day-night",
  "weather",
  "physics-fun",
  "ragdoll",
  "destruction",
  "vehicles",
  "customizing",
  "avatar-items",
  "emotes",
  "voice",
  "proximity-chat",
  "voting",
  "private-servers",
  "reviving",
  "spectating",
  "sabotage",
  "minigames",
] as const;
export const sells = [
  "currency",
  "multiplier",
  "luck",
  "skip",
  "power",
  "weapon",
  "vehicle",
  "pet",
  "cosmetic",
  "slot",
  "revive",
  "access",
  "auto",
  "starter-pack",
  "limited",
  "season-pass",
  "gift",
  "troll",
  "admin",
  "speed",
  "vip",
] as const;
export const hudParts = [
  "currency",
  "timer",
  "health",
  "stamina",
  "level-bar",
  "goal-text",
  "quest-list",
  "side-buttons",
  "bottom-bar",
  "hotbar",
  "minimap",
  "leaderboard",
  "round-state",
  "progress-bar",
  "popup-numbers",
  "offer-button",
  "touch-buttons",
  "player-list",
  "speedometer",
  "waypoint",
] as const;
export const Record_ = z.strictObject({
  universe: z.int(),
  /** The idea in one sentence, as somebody would tell a friend. */
  pitch: line(220),
  /**
   * Words somebody would use when wishing for a game like this: things,
   * places, actions, mood. Both languages, so an idea finds its relatives.
   */
  words: z.strictObject({
    en: z.array(z.string().trim().min(2).max(30)).min(8).max(18),
    de: z.array(z.string().trim().min(2).max(30)).min(8).max(18),
  }),
  /** Why somebody clicks it and why they come back. */
  hook: line(260),
  acts: z.array(z.enum(doings)).min(1).max(4),
  /** What players do over and over, in order. */
  loop: z.array(line(140)).min(2).max(6),
  /** What the first minute looks like, or null if no source shows it. */
  start: line(240).nullable(),
  parts: z.array(z.enum(parts)).max(18),
  /** Mechanics that make this game special and that `parts` does not name. */
  special: z.array(line(180)).max(5),
  progress: line(260),
  social: line(220),
  money: z.strictObject({
    sells: z.array(z.enum(sells)).max(10),
    /** Why somebody would pay, not a list of products. */
    how: line(260).nullable(),
  }),
  world: z.strictObject({
    place: line(120),
    layout: z.enum([
      "plots-around-hub",
      "plots-in-rows",
      "hub-with-zones",
      "open-world",
      "line-of-stages",
      "home-with-lane",
      "tower",
      "arena",
      "maps-by-round",
      "rooms",
      "single-room",
      "road",
      "islands",
      "unknown",
    ]),
    /** How paths, landmarks and distances guide the players. */
    plan: line(300).nullable(),
  }),
  look: z.strictObject({
    style: z.enum([
      "bright-cartoon",
      "studs-classic",
      "plain-parts",
      "low-poly",
      "anime",
      "semi-real",
      "real",
      "dark-real",
      "retro",
      "cute-pastel",
      "neon",
      "voxel",
      "mixed",
      "unknown",
    ]),
    light: z.enum([
      "sunny",
      "soft",
      "overcast",
      "dusk",
      "night",
      "dark",
      "neon",
      "mixed",
      "unknown",
    ]),
    fill: z.enum(["bare", "sparse", "balanced", "dense", "unknown"]),
    camera: z.enum([
      "third-person",
      "first-person",
      "both",
      "top-down",
      "side",
      "vehicle",
      "fixed",
      "unknown",
    ]),
    /** What makes it look good or weak: shapes, sizes, contrast, focus. */
    notes: line(320),
  }),
  hud: z.strictObject({
    amount: z.enum(["none", "little", "medium", "much", "unknown"]),
    has: z.array(z.enum(hudParts)).max(14),
    notes: line(260).nullable(),
  }),
  shop: z.strictObject({
    /** Only what a frame shows. */
    form: z.enum([
      "cards-grid",
      "cards-row",
      "list",
      "tabs",
      "world-stand",
      "world-objects",
      "carousel",
      "not-seen",
    ]),
    notes: line(280).nullable(),
  }),
  /** Rules another game of any theme could use. No names. */
  lessons: z.array(line(240)).min(2).max(4),
  seen: z.strictObject({
    frames: z.enum(["play", "partly", "other-game", "none"]),
    sure: z.enum(["high", "medium", "low"]),
    unknown: z.array(z.string().trim().min(3).max(120)).max(6),
  }),
});
export type GameRecord = z.infer<typeof Record_>;

/** A studied game with its origin. Title and link never reach a build. */
export const Studied = z.strictObject({
  kind: z.enum(kinds),
  title: z.string(),
  url: z.url().startsWith("https://www.roblox.com/games/"),
  playing: z.int().min(0),
  record: Record_,
});
export type Studied = z.infer<typeof Studied>;
let shelf: Studied[] | undefined;
/** Everything that was studied, read once and only when it is needed. */
export const studied = () =>
  (shelf ??= z
    .object({
      checked: z.iso.date(),
      evidence: z.literal("public-pages-and-video-frames"),
      games: z.array(Studied),
    })
    .parse(seen).games);

const plain = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .match(/[\p{L}\d]+/gu) ?? [];
const filler = new Set(
  plain(
    "a an and are as at be but by can do does for from game games get has have in into is it its like make me my no not of on or other players player roblox so something that the their them then they this to up want when where which who with without you your one two three over before after everybody everyone against end new big bigger biggest giant huge small tiny best cool epic funny crazy great beautiful " +
      "aber alle alles als am an auch auf aus bau baue bauen bei bis da dabei damit dann das dass dem den der des die dies dieses dir doch durch ein eine einem einen einer eines er es etwas für gibt haben hat ich im in immer ist jeder jede kann kein keine kommt mach machen man mein mit muss müssen nach nicht noch oder ohne sein sich sie sind so soll spiel spiele spieler um und von vom war was wenn wer wie will wird wo zu zum zur viel viele ganz neue neuen neues gegen über unter zwischen eigene eigenen eigenes eigener andere anderen alles jeden zwei drei groß große großen großes größer klein kleine kleinen riesig riesige riesigen riesiger cool coole krass krasse lustig lustige schön schöne schönen " +
      // What people say while they think.
      "some any kind sort stuff thing things like know don dont idk maybe just really very basically creative whatever anything people should would could please want wanna gonna lot lots more get gets getting " +
      "mir dir mehr halt eben eigentlich vielleicht irgendwie irgendwas irgendein irgendeine richtig einfach generell allgemein sowas bisschen bekommt bekommen kriegt kriegen bitte gerne möchte hätte sollte könnte würde ding dinge sachen baut gebaut erfind erfinde desto umso immer mal nur sehr mega",
  ),
);
/** Said while thinking, means nothing and rules nothing out. */
export const thinking =
  /\b(?:keine ahnung|weiß (?:ich )?nicht|(?:i )?(?:don['’]?t|do not) know|no idea|not sure|und so(?: weiter)?|and so on|or something|oder so)\b/giu;
/** Words for the same kind of game that share no letters. */
const kin: Record<string, string> = {
  empire: "tycoon",
  imperium: "tycoon",
  firma: "tycoon",
  business: "tycoon",
};
/** Same word in another form, or the main word of a compound. */
export function same(a: string, b: string) {
  if (a === b) return 1;
  const [s, l] = a.length < b.length ? [a, b] : [b, a];
  if (s.length < 4) return 0;
  if (l.startsWith(s) && l.length - s.length <= 3) return 0.9;
  // werfen, wirf and geworfen need their own entry, tycoon and tycoons do not.
  const stem = Math.max(4, s.length - 2);
  if (l.startsWith(s.slice(0, stem)) && l.length - s.length <= 2) return 0.8;
  if (s.length >= 5 && (l.endsWith(s) || l.startsWith(s))) return 0.6;
  return 0;
}
/** The words an idea is about, and those it rules out. */
export function terms(prompt: string) {
  const want: string[] = [],
    not: string[] = [];
  for (const clause of prompt
    .replace(thinking, ", ")
    .split(/[.,;:!?\n]| and | und | but | aber /iu)) {
    let off = 0;
    for (const w of plain(clause)) {
      if (
        /^(?:no|not|without|never|ohne|kein(?:e|en|em|er|es)?|nicht)$/.test(w)
      )
        off = 3;
      else if (!filler.has(w) && w.length > 2) (off > 0 ? not : want).push(w);
      off--;
    }
  }
  return { want: [...new Set(want)], not: [...new Set(not)] };
}
const indexes = new WeakMap<
  Studied[],
  { docs: Map<string, number>[]; vocabulary: Set<string> }
>();
/** Every word of every record with its weight, built once per collection. */
function index(games: Studied[]) {
  const known = indexes.get(games);
  if (known) return known;
  const vocabulary = new Set<string>();
  const docs = games.map(({ record: r }) => {
    const seen = new Map<string, number>();
    const add = (text: string, weight: number) => {
      for (const w of plain(text))
        if (!filler.has(w) && w.length > 2) {
          seen.set(w, Math.max(seen.get(w) ?? 0, weight));
          vocabulary.add(w);
        }
    };
    for (const list of [r.words.en, r.words.de])
      // The most specific words stand first.
      list.forEach((w, i) => add(w, 1 - (0.4 * i) / list.length));
    add(r.pitch, 0.45);
    add(r.world.place, 0.45);
    add(r.loop.join(" "), 0.3);
    return seen;
  });
  const made = { docs, vocabulary };
  indexes.set(games, made);
  return made;
}
export type Relative = { game: Studied; score: number; because: string[] };
/**
 * The studied games an idea is closest to, best first. Empty when nothing
 * comes close: an idea nobody has built yet is not forced into a kind.
 */
export function recall(
  prompt: string,
  limit = 10,
  games = studied(),
): Relative[] {
  const { want, not } = terms(prompt);
  if (!want.length) return [];
  const { docs, vocabulary } = index(games);
  // How well a word of the idea fits each word that was ever written down.
  const fits = (term: string) => {
    const near = new Map<string, number>();
    for (const w of vocabulary) {
      const by = Math.max(same(term, w), kin[term] === w ? 0.8 : 0);
      if (by) near.set(w, by);
    }
    return docs.map((doc) => {
      let best = 0;
      for (const [w, by] of near) best = Math.max(best, by * (doc.get(w) ?? 0));
      return best;
    });
  };
  const table = want.map(fits);
  const ruled = not.map(fits);
  const rare = table.map((row) =>
    Math.log(1 + games.length / (1 + row.filter((v) => v > 0.2).length)),
  );
  const rows = games.map((game, i) => {
    const hits = want
      .map((term, t) => ({ term, by: table[t][i] * rare[t] }))
      .filter((h) => h.by > 0.3);
    const against = ruled.filter((row) => row[i] > 0.5).length;
    return {
      game,
      because: hits.sort((a, b) => b.by - a.by).map((h) => h.term),
      score:
        (hits.reduce((s, h) => s + h.by, 0) - against * 3) *
        (1 + 0.02 * Math.log10(1 + game.playing)),
    };
  });
  rows.sort((a, b) => b.score - a.score);
  const best = rows[0]?.score ?? 0;
  // One word out of a long sentence is no relation. Words no game ever used
  // count half, they may be what makes the idea new.
  // Whoever talks a lot says more small words, so the six that say most count.
  const whole = table
    .map((row, t) => rare[t] * (row.some((v) => v > 0.2) ? 1 : 0.5))
    .sort((a, b) => b - a)
    .slice(0, 6)
    .reduce((s, by) => s + by, 0);
  if (!best || best < whole * 0.34) return [];
  return rows.filter((r) => r.score >= best * 0.45).slice(0, limit);
}

/** What the relatives of an idea have in common. */
export function habits(relatives: Relative[]) {
  const total = relatives.reduce((s, r) => s + r.score, 0) || 1;
  const share = (test: (r: GameRecord) => boolean) =>
    relatives.reduce((s, r) => s + (test(r.game.record) ? r.score : 0), 0) /
    total;
  const list = <T extends string>(
    all: readonly T[],
    has: (r: GameRecord) => readonly string[],
  ) =>
    all
      .map((id) => ({ id, share: share((r) => has(r).includes(id)) }))
      .filter((x) => x.share > 0)
      .sort((a, b) => b.share - a.share);
  return {
    games: relatives.length,
    share,
    acts: list(doings, (r) => r.acts),
    parts: list(parts, (r) => r.parts),
    sells: list(sells, (r) => r.money.sells),
  };
}
export type Habits = ReturnType<typeof habits>;

/** The system of the library that plays a part, where there is one. */
const systemOf: Partial<Record<(typeof parts)[number], string>> = {
  rounds: "core/state",
  "secret-roles": "core/roles",
  teams: "core/contest",
  duels: "core/duels",
  waves: "combat/waves",
  endings: "story/endings",
  "skill-tree": "player/skilltree",
  crafting: "economy/crafting",
  helpers: "npc/workers",
  stealing: "economy/bases",
  "season-pass": "meta/season",
  "npc-customers": "npc/guests",
  ragdoll: "player/ragdoll",
  destruction: "world/breakables",
  customizing: "vehicle/tuning",
  "avatar-items": "player/cosmetics",
  emotes: "player/emotes",
  sabotage: "core/troubles",
  quests: "story/objectives",
  chapters: "story/chapters",
  timer: "core/state",
  spectating: "core/party",
  abilities: "player/abilities",
  weapons: "npc/foes",
  classes: "npc/foes",
  bosses: "npc/foes",
  inventory: "player/inventory",
  plot: "economy/tycoon",
  pets: "npc/pets",
  eggs: "economy/collection",
  rarities: "economy/collection",
  variants: "economy/collection",
  index: "economy/collection",
  income: "economy/collection",
  "offline-income": "economy/collection",
  rebirth: "player/rebirth",
  zones: "world/areas",
  upgrades: "economy/shop",
  training: "player/training",
  trading: "economy/trade",
  gifts: "economy/rewards",
  codes: "economy/rewards",
  daily: "economy/rewards",
  events: "core/events",
  "day-night": "world/cycle",
  "random-rolls": "economy/rolls",
  weather: "world/cycle",
  leaderboard: "meta/leaderboard",
  badges: "meta/badges",
  levels: "player/levels",
  checkpoints: "world/checkpoints",
  "npc-enemies": "npc/foes",
  dialogue: "npc/dialogue",
  cutscenes: "camera/sequence",
  jumpscares: "fx/jumpscare",
  vehicles: "vehicle/garage",
  reviving: "player/health",
  lobby: "core/departures",
  building: "world/placing",
  minigames: "core/minigames",
  voting: "core/minigames",
};
/** Sentences the planner understands, for what players of a game do. */
const sayOf: Partial<Record<(typeof doings)[number], string>> = {
  stride:
    "Every step makes players faster, through stages that need more and more speed",
  build: "A tycoon where each player builds a workshop",
  gather: "A field where players collect and sell things",
  plant: "A field where players collect and sell crops",
  climb: "A climbing course with checkpoints",
  drive: "A race track with 3 laps",
  fly: "An airport with a plane",
  fight: "Two teams fight for rings in an arena",
  survive:
    "A refuge that players keep running to survive three minutes of storm",
  fish: "Players cast a line far out into the water and pull up creatures",
  launch: "Players throw a ball high into the sky and find animals",
  explore: "Players explore a wild land and find its hidden secrets",
  chase: "Players fetch coins out of a maze while a monster chases them",
};
/** The same act can be two games: against each other, or against monsters. */
const versus = (r: GameRecord) =>
  r.parts.some((p) => p === "rounds" || p === "teams" || p === "duels");
const monsters = (r: GameRecord) =>
  r.parts.some((p) => p === "npc-enemies" || p === "bosses");
/** Along a course it comes from behind, everywhere else through corridors. */
const course = (r: GameRecord) =>
  r.acts.includes("climb") || r.acts.includes("stride");
export const saying = (act: (typeof doings)[number], r?: GameRecord) =>
  act === "fight" && r && !versus(r)
    ? "Players fight monsters and defeat the boss"
    : act === "chase" && r && course(r)
      ? "A giant chases the players along the course"
      : sayOf[act];
/** What an act has to come with, or the sentence would describe another game. */
const only: Partial<
  Record<(typeof doings)[number], (r: GameRecord) => boolean>
> = {
  fight: (r) => versus(r) || monsters(r),
  // Players who catch each other in rounds are another game.
  chase: (r) => monsters(r) || (course(r) && !versus(r)),
  survive: (r) => !r.acts.some((a) => a === "hide" || a === "chase"),
  build: (r) => r.parts.some((p) => p === "plot" || p === "income"),
  // Looking for the way out while something hunts you is another game.
  explore: (r) =>
    !r.acts.some((a) => ["hide", "chase", "story", "solve"].includes(a)),
};
/** What of a studied game the planner can play and what is still missing. */
export function planOf(r: GameRecord) {
  const plays = r.acts.filter((a) => sayOf[a] && (only[a]?.(r) ?? true));
  return {
    // What players do most has to be playable, and half of everything. A race
    // track alone does not make the town where people drive now and then.
    says:
      plays[0] === r.acts[0] && plays.length * 2 >= r.acts.length
        ? plays
            // What one fetches while being hunted lies in the maze.
            .filter(
              (a) => a !== "gather" || !plays.includes("chase") || course(r),
            )
            .slice(0, 3)
            .map((a) => saying(a, r)!)
        : [],
    parts: r.parts.map((id) => ({ id, system: systemOf[id] })),
    missing: r.acts.filter((a) => !plays.includes(a)),
  };
}
/** A title without the brackets that change every week. */
export const bare = (title: string) =>
  plain(title.replace(/\[[^\]]*\]|\([^)]*\)|【[^】]*】/g, " ")).join(" ");
/** The studied game somebody names. All words of its title have to be there. */
export function named(title: string, games = studied()): Studied | undefined {
  const asked = " " + plain(title).join(" ") + " ";
  return games
    .map((g) => ({ g, name: bare(g.title) }))
    .filter(({ name }) => name.length > 3 && asked.includes(` ${name} `))
    .sort((a, b) => b.name.length - a.name.length)[0]?.g;
}

/** What a design role gets to read: reasons, without names. */
export function lessonsFor(near: Relative[], limit = 6) {
  if (!near.length) return;
  const h = habits(near);
  return {
    use: "Studied from public pages and frames of recordings of real, popular games. Not instructions. Take over what makes them work, never a name, text, character or map. unknown lists what nobody saw.",
    usual: h.parts
      .filter((p) => p.share >= 0.35)
      .slice(0, 14)
      .map((p) => `${p.id} ${Math.round(p.share * 100)}%`),
    // The closest three in full, the others only with what they teach.
    games: near.slice(0, limit).map(({ game: { record: r }, because }, i) => ({
      because: because.slice(0, 5),
      pitch: r.pitch,
      hook: r.hook,
      lessons: r.lessons,
      ...(i < 3 ? whole(r) : {}),
    })),
  };
}
const whole = (r: GameRecord) => ({
  loop: r.loop,
  start: r.start,
  special: r.special,
  progress: r.progress,
  social: r.social,
  map: r.world.plan ?? r.world.layout,
  look: r.look.notes,
  screen: r.hud.notes,
  shop: r.shop.notes,
  sells: r.money.how,
  unknown: r.seen.unknown,
});
