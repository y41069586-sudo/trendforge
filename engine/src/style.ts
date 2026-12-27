/**
 * How a game feels, derived from the idea itself.
 *
 * Words and activities move a point through five axes. Fonts have a place on
 * the same axes and the nearest one wins; colours, corners, outlines, motion,
 * sound, light and how much the interface shows follow from the point. There
 * is no list of finished looks: a cosy horror bakery lands between both.
 */
import { createHash } from "node:crypto";
import { recall, type GameRecord, type Relative } from "./brain.ts";
import { intent } from "./intent.ts";

const axes = ["play", "dread", "future", "old", "pace"] as const;
type Axis = (typeof axes)[number];
export type Tone = Record<Axis, number>;

const none =
  /(?:^|[\s(])(?:no|not|without|never|ohne|kein(?:e|en|em|er|es)?|nicht)(?:\s+[\p{L}]+){0,1}\s+$/iu;
const pulls: [Axis, number, RegExp][] = [
  [
    "dread",
    0.85,
    /horror|jump ?scares?|grusel\w*|gruslig\w*|creepy|scary|haunted|verflucht\w*|cursed|spuk\w*|nightmare|alptraum|albtraum|asylum|dämon\w*|demon\w*|zombies?|friedhof|graveyard|unheimlich\w*|blood ?moon|blutmond|vampir\w*/giu,
  ],
  [
    "dread",
    0.45,
    /\bdark\b|dunkel\w*|dunkle\w*|finster\w*|abandoned|verlassen\w*|stalk\w*|ghosts?|geister\w*|monsters?|survive the night|überlebe die nacht|fog\w*|nebel\w*|eerie|ominous|düster\w*|bedroh\w*|escape from/giu,
  ],
  [
    "play",
    0.7,
    /lustig\w*|funny|silly|goofy|albern\w*|verrückt\w*|crazy|brainrot\w*|meme\w*|bunt\w*|colou?rful|candy|süßigkeit\w*|bonbon\w*|knuffig\w*|niedlich\w*|\bcute\b|cartoon\w*|kawaii|slime\w*/giu,
  ],
  [
    "play",
    0.35,
    /\beggs?\b|\beier?\b|\bpets?\b|haustier\w*|simulator|clicker|obby|parkour|party|toy\w*|spielzeug\w*|bounc\w*|hüpf\w*|enten?|ducks?|pizza|burger/giu,
  ],
  [
    "future",
    0.8,
    /cyber\w*|sci-?fi|science[ -]fiction|futuristi\w*|neon|robot\w*|roboter\w*|laser\w*|hologra\w*|raumschiff\w*|spaceship\w*|space station|raumstation\w*|android\w*|orbit\w*/giu,
  ],
  [
    "future",
    0.4,
    /weltraum|weltall|\bspace\b|\bmond\b|\bmoon\b|galax\w*|alien\w*|planet\w*|mars\b|labor\w*|laborator\w*|research|forschung\w*|\blab\b|tech\w*|u-?boot|submarine/giu,
  ],
  [
    "old",
    0.8,
    /mittelalter\w*|medieval|ritter\w*|knights?|burg(?:en)?\b|castle\w*|schloss|wikinger\w*|vikings?|antik\w*|ancient|ägypt\w*|egypt\w*|römisch\w*|roman|samurai|pirat\w*|western|cowboy\w*|steampunk|victorian\w*|viktorianisch\w*/giu,
  ],
  [
    "old",
    0.4,
    /magi\w*|zauber\w*|wizard\w*|hexen?\b|witch\w*|drachen?|dragons?|tavern\w*|taverne\w*|library|bibliothek|schmied\w*|blacksmith|bäckerei|bakery|museum|dorf|village|kloster|temple|tempel/giu,
  ],
  [
    "pace",
    0.7,
    /\brac(?:e|es|ing)\b|rennen|rennstrecke\w*|speed\w*|schnell\w*|fast[ -]paced|action|battle\w*|kampf\w*|kämpf\w*|fight\w*|\bpvp\b|arena\w*|drift\w*|turbo|explo\w*|deathmatch|chaos|chaotic|chaotisch\w*/giu,
  ],
  [
    "pace",
    -0.8,
    /calm|cozy|cosy|peaceful|relax\w*|gemütlich\w*|entspann\w*|ruhig\w*|friedlich\w*|chill\w*|meditat\w*|sanft\w*|gentle|zen\b|quiet|leise\w*/giu,
  ],
];
/** What players do pulls too, weaker than words about the feeling. */
const doing: Record<string, Partial<Tone>> = {
  launch: { play: 0.45, pace: 0.25 },
  drive: { pace: 0.45 },
  fly: { pace: 0.15, future: 0.1 },
  climb: { play: 0.35, pace: 0.2 },
  gather: { play: 0.2, pace: -0.15 },
  produce: { play: 0.2 },
  contest: { pace: 0.45 },
  survive: { dread: 0.2, pace: 0.1 },
};
/** The place itself speaks softly: a city at night is not a farm. */
const placed: Record<string, Partial<Tone>> = {
  Space: { future: 0.35 },
  Candy: { play: 0.35 },
  Lava: { pace: 0.2, dread: 0.1 },
  Magic: { old: 0.3 },
  City: { future: 0.3, pace: 0.1 },
  Desert: { old: 0.2 },
  Farm: { play: 0.1, pace: -0.1 },
};

/** How studied games look, as a point on the same axes. */
const looks: Record<string, Partial<Tone>> = {
  "bright-cartoon": { play: 0.5 },
  "studs-classic": { play: 0.4 },
  "cute-pastel": { play: 0.5, pace: -0.3 },
  anime: { play: 0.15, pace: 0.45 },
  neon: { future: 0.5, pace: 0.2 },
  retro: { old: 0.15, dread: 0.1 },
  "dark-real": { dread: 0.4 },
  night: { dread: 0.12 },
  dark: { dread: 0.2 },
  soft: { pace: -0.1 },
};
const lookOf = ({ look }: GameRecord) => {
  const at: Tone = { play: 0, dread: 0, future: 0, old: 0, pace: 0 };
  for (const by of [looks[look.style], looks[look.light]])
    for (const a of axes) at[a] += by?.[a] ?? 0;
  return at;
};

export function readTone(
  prompt: string,
  more: {
    activities?: string[];
    place?: string;
    /** Studied games the idea is close to. */
    relatives?: Relative[];
  } = {},
): Tone {
  const tone: Tone = { play: 0, dread: 0, future: 0, old: 0, pace: 0 };
  for (const [axis, by, words] of pulls) {
    const seen = new Set<string>();
    for (const m of prompt.matchAll(words)) {
      // Short words also hide inside others: "zen" in Münzen, "obby" in lobby.
      // Long ones end German compounds, as in Autorennen or Seemonster.
      if (
        /\p{L}$/u.test(prompt.slice(0, m.index)) &&
        m[0].length < 7 &&
        !/^rennen$/i.test(m[0])
      )
        continue;
      if (none.test(prompt.slice(0, m.index))) continue;
      seen.add(m[0].toLowerCase());
    }
    // The first word decides, more of them only push a little further.
    if (seen.size) tone[axis] += by * (1 + 0.15 * (seen.size - 1));
  }
  // Where the words say little, the games people compare it with speak. A look
  // alone never makes a game a horror game.
  const near = more.relatives ?? recall(prompt);
  const said = Math.max(...axes.map((a) => Math.abs(tone[a])));
  const room = near.length < 3 ? 0 : Math.max(0, 1 - said / 0.7);
  const total = near.reduce((s, r) => s + r.score, 0);
  if (room)
    for (const a of axes) {
      const pull = near.reduce(
        (s, r) => s + (lookOf(r.game.record)[a] * r.score) / total,
        0,
      );
      // A few games out of ten that lean somewhere are no tendency.
      if (Math.abs(pull) >= 0.15) tone[a] += room * pull;
    }
  const add = (by: Partial<Tone> = {}) => {
    for (const a of axes) tone[a] += by[a] ?? 0;
  };
  // What one does brings half its fun along when the words ask for fear.
  const grave = tone.dread > 0.5 ? 0.5 : 1;
  for (const a of more.activities ?? [])
    add({ ...doing[a], play: (doing[a]?.play ?? 0) * grave });
  add(placed[more.place ?? ""]);
  // Interiors and stories without a telling word still have a genre.
  const genre = intent(prompt).flow?.options[0]?.genre;
  if (
    genre === "horror" &&
    !none.test(prompt.slice(0, prompt.search(/horror/i)))
  )
    tone.dread = Math.max(tone.dread, 0.6);
  // Somebody who asks for the real thing gets no party horror.
  if (
    /(?:echt|richtig|ernst)\w* horror|(?:real|serious|true) horror/i.test(
      prompt,
    )
  )
    tone.play = Math.min(tone.play, 0.1);
  // Fear and fun compete, so a haunted house is not a candy shop.
  if (tone.dread > 0.5) tone.play -= 0.3;
  for (const a of axes)
    tone[a] = Math.max(a === "pace" ? -1 : 0, Math.min(1, tone[a]));
  return tone;
}

/** Place of each font on the axes, and its width against a bold sans serif. */
const fonts: Record<string, { at: number[]; for: "title" | "body" | "both" }> =
  {
    LuckiestGuy: { at: [0.9, 0, 0.1, 0.1, 0.55], for: "title" },
    FredokaOne: { at: [0.6, 0, 0.1, 0, 0.1], for: "both" },
    Bangers: { at: [0.75, 0.1, 0, 0.1, 1], for: "title" },
    Creepster: { at: [0.55, 0.75, 0, 0.2, 0.2], for: "title" },
    SpecialElite: { at: [0, 0.85, 0, 0.35, -0.1], for: "both" },
    GrenzeGotisch: { at: [0, 0.6, 0, 0.95, 0.2], for: "title" },
    Fondamento: { at: [0.3, 0, 0, 0.85, 0], for: "title" },
    Merriweather: { at: [0, 0.15, 0, 0.7, -0.3], for: "both" },
    Michroma: { at: [0.1, 0, 0.9, 0, 0.1], for: "title" },
    Sarpanch: { at: [0.1, 0.1, 0.75, 0, 0.8], for: "title" },
    Jura: { at: [0, 0.3, 0.8, 0, -0.3], for: "both" },
    Oswald: { at: [0, 0.35, 0.15, 0.1, 0.6], for: "both" },
    GothamBlack: { at: [0.3, 0, 0.25, 0, 0.35], for: "title" },
    GothamBold: { at: [0.3, 0, 0.3, 0, 0.45], for: "body" },
    Nunito: { at: [0.25, 0, 0.1, 0.05, -0.6], for: "both" },
    PatrickHand: { at: [0.45, 0, 0, 0.45, -0.5], for: "both" },
    TitilliumWeb: { at: [0.05, 0.1, 0.6, 0, 0.3], for: "body" },
  };
const nearest = (tone: Tone, use: "title" | "body") =>
  Object.entries(fonts)
    .filter(([, f]) => f.for === "both" || f.for === use)
    .map(([name, f]) => ({
      name,
      far: Math.hypot(...axes.map((a, i) => tone[a] - f.at[i])),
    }))
    .sort((a, b) => a.far - b.far)[0].name;

// Colour ------------------------------------------------------------------
type Hsl = [number, number, number];
const hsl = (hex: string): Hsl => {
  const [r, g, b] = [0, 2, 4].map(
    (i) => parseInt(hex.replace("#", "").slice(i, i + 2), 16) / 255,
  );
  const max = Math.max(r, g, b),
    d = max - Math.min(r, g, b),
    l = max - d / 2;
  const h = !d
    ? 0
    : max === r
      ? ((g - b) / d + 6) % 6
      : max === g
        ? (b - r) / d + 2
        : (r - g) / d + 4;
  return [h * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l];
};
const hex = ([h, s, l]: Hsl) => {
  const a = Math.max(0, Math.min(1, s)) * Math.min(l, 1 - l);
  return (
    "#" +
    [0, 8, 4]
      .map((n) => {
        const k = (n + h / 30) % 12;
        const v = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
        return Math.round(Math.max(0, Math.min(1, v)) * 255)
          .toString(16)
          .padStart(2, "0");
      })
      .join("")
  );
};
const luminance = (color: string) => {
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(color.replace("#", "").slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
/** Keeps the hue and moves the lightness until the pair is readable. */
export function readable(color: string, on: string, least: number) {
  const [h, s, l] = hsl(color);
  const up = luminance(on) < 0.18;
  for (let i = 0; i <= 20; i++) {
    const next = hex([h, s, up ? l + ((1 - l) * i) / 20 : l * (1 - i / 20)]);
    if (contrast(next, on) >= least) return next;
  }
  return up ? "#ffffff" : "#000000";
}
const named: [RegExp, number][] = [
  [/rosa|pink/, 330],
  [/lila|violett|purple|violet/, 275],
  [/blaue?[rsn]?|blue/, 212],
  [/grüne?[rsn]?|green/, 130],
  [/gelbe?[rsn]?|yellow/, 48],
  [/orange[rsn]?|orange/, 26],
  [/rote?[rsn]?|\bred\b/, 2],
];
const screen =
  "(?:hud|ui|menüs?|menus?|interface|anzeigen?|oberfläche|buttons?|knöpfe)";

export type Style = {
  title: string;
  body: string;
  panel: string;
  ink: string;
  soft: string;
  accent: string;
  second: string;
  edge: string;
  corner: number;
  outline: number;
  lettering: number;
  solid: number;
  motion: number;
  caps: boolean;
  presence: "loud" | "normal" | "quiet" | "none";
  /** Lower edge of buttons, their shine and how colourful cards may be. */
  depth: number;
  gloss: number;
  variety: number;
  frame: "tag" | "bar" | "sheet" | "brackets" | "bare" | "plain";
  catalog: "shelf" | "cards" | "book" | "board";
  /** Relief on windows and large buttons. */
  surface: "none" | "studs" | "dots" | "stripes" | "grid" | "planks";
};
export type Feeling = {
  tone: Tone;
  /** Name of the kind of place, when the plan knows it. */
  place?: string;
  style: Style;
  feel: { mood?: string; camera?: number; effects?: number; voice: string };
  /** Set when the idea asks for another light than its place would have. */
  light?: "horror" | "dusk" | "night";
  guide: { first?: boolean; delay?: number };
  opening: { seconds: number; height: number; sway: number };
};

/** A serious threat. Silly ghosts stay a party and keep their lights on. */
export const isFear = (t: Tone) => t.dread > 0.5 && t.dread - t.play > 0.62;

const crowded: Record<string, number> = {
  none: 0,
  little: 1,
  medium: 2,
  much: 3,
};
export function feeling(
  prompt: string,
  more: { activities?: string[]; place?: string; accents?: string[] } = {},
): Feeling {
  const relatives = recall(prompt);
  const tone = readTone(prompt, { ...more, relatives });
  const { play, dread, future, old, pace } = tone;
  const text = prompt.normalize("NFKC").toLowerCase();
  const seed = createHash("sha256").update(prompt).digest();
  const asked = named.find(([c]) =>
    new RegExp(
      `(?:${c.source})(?:es|er|en|em|e|n|m|s)?[\\s-]+${screen}|${screen}\\s+(?:in|auf)\\s+(?:${c.source})`,
      "u",
    ).test(text),
  )?.[1];
  const [one, two] = (more.accents ?? ["3a7fd0", "e0752e"]).map(hsl);
  if (asked !== undefined) one[0] = asked;
  const second: Hsl = two ?? [(one[0] + 150) % 360, one[1], one[2]];
  const fear = isFear(tone);
  const spooky = dread > 0.5 && !fear;
  const calm = pace < -0.3 && !fear;
  // Paper and cream carry dark letters, everything else glows on a dark plate.
  const paper = !fear && (old > 0.55 || (calm && future < 0.5));
  const vivid = !fear && !paper && play > 0.3 && play > pace - 0.2;
  // Dark orange and yellow turn into mud, so warm colours move to a cool plate.
  const cool = [second, one].find(([h]) => h > 150 && h < 330);
  const plate = spooky ? 268 : (cool?.[0] ?? 222 + (seed[1] % 45));
  const panel = hex(
    fear
      ? [one[0], 0.28, 0.075]
      : paper
        ? old > 0.55
          ? [36 + (seed[0] % 9), 0.42, 0.8]
          : [one[0], 0.3, 0.95]
        : vivid
          ? [
              plate,
              spooky ? 0.4 : 0.62,
              (spooky ? 0.15 : 0.26) + (seed[0] % 5) / 100,
            ]
          : future > 0.45
            ? [one[0], 0.45, 0.09]
            : [one[0], 0.18, 0.11],
  );
  const ink = readable(
    hex(
      fear
        ? [40, 0.14, 0.78]
        : paper
          ? [one[0], 0.4, 0.16]
          : future > 0.45
            ? [one[0], 0.6, 0.93]
            : [one[0], 0.1, 0.98],
    ),
    panel,
    7,
  );
  const accent = readable(
    hex(
      fear
        ? [one[0], one[1] * 0.4, 0.5]
        : [one[0], Math.min(1, one[1] + play * 0.25), one[2]],
    ),
    panel,
    3,
  );
  const minimal =
    /minimal\w*\s+(?:\p{L}+\s+)?(?:hud|ui|interface|anzeige)|(?:hud|ui|interface|anzeige)\s+(?:ist |is |bleibt )?minimal|immersiv/u.test(
      text,
    );
  const off = new RegExp(
    `(?:ohne|kein(?:e|en)?|no|without)\\s+${screen}`,
    "u",
  ).test(text);
  const pixel = /pixel|8-?bit|16-?bit|retro ?arcade|arcade-?look/.test(text);
  // How much the screens of related games show, from those somebody has seen.
  const screens = relatives.filter((r) => r.game.record.hud.amount in crowded);
  const crowd =
    screens.length < 3
      ? undefined
      : screens.reduce(
          (s, r) => s + crowded[r.game.record.hud.amount] * r.score,
          0,
        ) / screens.reduce((s, r) => s + r.score, 0);
  const presence = off
    ? "none"
    : minimal || fear || (crowd !== undefined && crowd < 0.9)
      ? "quiet"
      : play > 0.55 || (crowd !== undefined && crowd > 2.4)
        ? "loud"
        : "normal";
  const glass = !fear && !vivid && !paper && future > 0.45;
  const aged = paper && old > 0.55;
  const round2 = (v: number) => Math.min(1, Math.round(v * 100) / 100);
  const frame = fear
    ? "bare"
    : vivid
      ? "tag"
      : aged
        ? "sheet"
        : glass
          ? "brackets"
          : calm
            ? "plain"
            : "bar";
  // The same place decides how a click sounds and how a button looks.
  const voice = {
    bare: "dread",
    tag: "toy",
    sheet: "page",
    brackets: "beep",
    plain: "soft",
    bar: "tap",
  }[frame];
  const title = pixel ? "Arcade" : nearest(tone, "title");
  return {
    tone,
    ...(more.place ? { place: more.place } : {}),
    style: {
      title,
      body: pixel ? "Code" : nearest(tone, "body"),
      panel,
      ink,
      soft: readable(
        hex([hsl(ink)[0], 0.12, paper ? 0.36 : fear ? 0.55 : 0.74]),
        panel,
        4.5,
      ),
      accent,
      second: readable(hex(second), panel, 3),
      edge: vivid
        ? hex([plate, 0.6, 0.07])
        : paper
          ? hex([old > 0.55 ? 28 : one[0], 0.4, old > 0.55 ? 0.27 : 0.75])
          : accent,
      corner: pixel
        ? 0
        : Math.round(
            Math.max(
              0,
              fear
                ? 0
                : 7 +
                    play * 9 +
                    (calm ? 9 : 0) -
                    future * 7 -
                    old * 5 -
                    Math.max(0, pace) * 3,
            ),
          ),
      outline: fear ? 0 : vivid ? 3 : old > 0.55 ? 2 : calm ? 0 : 1,
      lettering: vivid || (play > 0.4 && !paper) ? 2 : 0,
      solid: fear ? 0.25 : vivid || paper ? 1 : future > 0.45 ? 0.72 : 0.88,
      motion: Math.max(
        0,
        Math.min(1, fear ? 0 : 0.35 + play * 0.6 + pace * 0.25),
      ),
      caps: !fear && !calm && (pace > 0.4 || play > 0.75) && !paper,
      presence,
      depth: fear || glass ? 0 : vivid ? 6 : 4,
      gloss: fear
        ? 0
        : round2(vivid ? 0.7 + play * 0.3 : paper ? 0.2 : glass ? 0.3 : 0.45),
      variety: fear
        ? 0
        : round2(vivid ? 0.75 + play * 0.25 : calm ? 0.4 : paper ? 0.1 : 0.3),
      frame,
      catalog: fear ? "board" : aged ? "book" : calm ? "cards" : "shelf",
      surface:
        fear || aged
          ? future > 0.35
            ? "grid"
            : "planks"
          : calm
            ? "dots"
            : glass
              ? "grid"
              : pace > 0.35
                ? "stripes"
                : "studs",
    },
    feel: {
      voice,
      ...(fear
        ? { mood: "tense", camera: 0.5 }
        : calm
          ? { mood: "calm", camera: 0 }
          : spooky
            ? { mood: "tense" }
            : {}),
    },
    ...(fear
      ? { light: "horror" as const }
      : dread > 0.35
        ? { light: "dusk" as const }
        : /\b(?:night|nachts?|midnight|mitternacht)\b/.test(text)
          ? { light: "night" as const }
          : {}),
    // Fear needs doubt: help comes late instead of a trail on the floor.
    guide: fear || minimal ? { first: false, delay: 40 } : {},
    opening: {
      seconds:
        Math.round(
          10 * (fear ? 3.4 : calm ? 4 : 2.6 - Math.max(0, pace) * 0.6),
        ) / 10,
      height: fear ? 0.35 : calm ? 0.8 : 1,
      sway: fear ? 0.2 : calm ? 0.4 : 1,
    },
  };
}

/**
 * Gives a finished plan its look. What the plan already says stays, only the
 * missing parts follow the idea.
 */
export function dress<
  T extends { systems: { id: string; config?: Record<string, unknown> }[] },
>(spec: T, prompt: string, over = false): T {
  const mood = feeling(prompt);
  const has = (id: string) => spec.systems.some((s) => s.id === id);
  const interfaces = /^(?:ui|economy|fx|player|camera|story)\//;
  if (!has("ui/style") && spec.systems.some((s) => interfaces.test(s.id)))
    spec.systems.push({ id: "ui/style", config: { ...mood.style } });
  if (over)
    for (const s of spec.systems) {
      if (s.id === "world/atmosphere" && mood.light)
        s.config = { ...s.config, preset: mood.light };
      if (s.id === "fx/feel") s.config = { ...s.config, ...mood.feel };
      if (s.id === "ui/guide") s.config = { ...s.config, ...mood.guide };
      if (s.id === "ui/hud")
        s.config = { ...s.config, accent: mood.style.accent };
    }
  return spec;
}
