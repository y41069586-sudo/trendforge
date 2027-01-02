/**
 * The style sheet of one game: one page everybody who draws, writes or listens
 * holds on to. A model writes it from the chosen concept, the engine checks what
 * can be checked, puts it on the screen, into the light and the materials, and
 * measures every picture against it. Knows no genre and no single game.
 */
import { readFileSync } from "node:fs";
import { Art, artLight } from "./art.ts";
import sharp from "sharp";
import { z } from "zod";
import {
  apart,
  faceOf,
  labHex,
  labOf,
  tooAlike,
  alike,
  twins,
  type Face,
  type Faces,
  type Lab,
} from "./alike.ts";
import { filler, limits, type Concept } from "./concept.ts";
import type { GameSpec } from "./spec.ts";
import { materials } from "./shapes.ts";
import { contrast, readable, type Feeling } from "./style.ts";
import { loadLibrary } from "./library.ts";

const line = (min: number, max: number) => z.string().trim().min(min).max(max);
const hex = z.string().regex(/^#[0-9a-f]{6}$/);
const share = z.number().min(0).max(1);
/** What the window system can do, so nobody picks a font it does not have. */
const options = (id: string, key: string) =>
  (loadLibrary().get(id)!.config[key] as { values: string[] }).values as [
    string,
    ...string[],
  ];
const thing = z
  .string()
  .regex(/^[A-Z][A-Za-z0-9]{2,30}$/)
  .describe("Short English name of the model, like HalfEatenSoup");

/** What the stylist writes. How the game looks at all is decided before. */
const Written = z.strictObject({
  idea: line(40, 260).describe(
    "What one of its pictures looks like when title and windows are covered, so nobody mixes it up",
  ),
  shapes: z.strictObject({
    kind: z.enum(["round", "crooked", "strict", "heavy", "slender", "layered"]),
    how: line(40, 320).describe(
      "The rule every outline follows: corners, how things lean, how thick, how tall against wide",
    ),
    never: line(10, 160).describe("The outline that would look wrong here"),
  }),
  colours: z
    .array(
      z.strictObject({
        hex,
        name: line(3, 40),
        job: line(15, 160).describe(
          "What this colour alone marks. Seeing it, a player knows what it means",
        ),
      }),
    )
    .length(3)
    .describe("The three colours of the concept, each with a job of its own"),
  quiet: z
    .array(z.strictObject({ hex, name: line(3, 40) }))
    .min(2)
    .max(5)
    .describe("The calm tones of walls, ground and distance between them"),
  materials: z
    .array(
      z.strictObject({
        what: line(3, 60),
        roblox: z.enum(materials),
        wear: line(12, 200).describe(
          "Where it is worn, by what and by whom, or why it is brand new",
        ),
      }),
    )
    .min(2)
    .max(6),
  light: z.strictObject({
    from: line(15, 200).describe("Where it comes from, which lamps or sky"),
    always: line(10, 200).describe("What is always bright"),
    never: line(10, 200).describe("What never gets light, and why"),
    preset: z.enum(options("world/atmosphere", "preset")),
    brightness: z.number().min(0.4).max(1.8),
    fog: share,
    tint: hex.describe("Tint of the whole scene, white for none"),
    air: hex
      .optional()
      .describe(
        "Colour of sky, haze and shadows, the one a night or a morning of this game has and no other. Leave it out for a plain blue day",
      ),
  }),
  hero: z.strictObject({
    what: line(5, 120),
    outline: line(20, 220).describe(
      "Its shape as a black cut-out, still known at once",
    ),
    seen: line(10, 160).describe("From where one sees it, how large"),
  }),
  screen: z
    .strictObject({
      thing: line(10, 200).describe(
        "Which object of this world the display is: the menu card, the boarding pass, the chalk board",
      ),
      title: z.enum(options("ui/style", "title")),
      body: z.enum(options("ui/style", "body")),
      panel: hex,
      ink: hex,
      edge: hex,
      corner: z.int().min(0).max(24),
      outline: z.int().min(0).max(5),
      lettering: z.int().min(0).max(4),
      solid: share,
      depth: z.int().min(0).max(8),
      gloss: share,
      variety: share,
      caps: z.boolean(),
      presence: z.enum(options("ui/style", "presence")),
      frame: z.enum(options("ui/style", "frame")),
      catalog: z.enum(options("ui/style", "catalog")),
      surface: z.enum(options("ui/style", "surface")),
      material: z.enum(options("ui/style", "material")),
      numbers: z.enum(options("ui/hud", "stats")),
      buttons: z.enum(options("ui/dock", "side")),
    })
    .describe("Letters, numbers, buttons, shop and menus"),
  motion: z.strictObject({
    kind: z.enum(["heavy", "springy", "jerky", "floating", "precise"]),
    how: line(20, 220).describe("How things start, stop, fall and answer"),
  }),
  sound: z.strictObject({
    ground: line(15, 200).describe("What one hears when nothing happens"),
    five: z
      .array(z.strictObject({ when: line(5, 100), how: line(10, 160) }))
      .length(5)
      .describe("The five most important sounds"),
    silence: line(10, 200).describe("When it gets quiet and why"),
  }),
  traces: z
    .array(
      z.strictObject({
        where: line(3, 100),
        thing,
        what: line(15, 200).describe("What one sees"),
        who: line(8, 160).describe("Who left it there and what happened"),
      }),
    )
    .min(4)
    .max(8)
    .describe(
      "Marks people left: wear, clutter, work half done. Each is a model that really stands there",
    ),
  views: z
    .array(
      z.strictObject({
        at: line(5, 120).describe("Where one stands"),
        goal: line(5, 140).describe("The one thing the eye goes to"),
        calm: line(8, 140).describe("The quiet surface around it"),
        front: line(5, 140).describe("What stands close, at the rim"),
        far: line(5, 140).describe("What one sees in the distance"),
      }),
    )
    .min(2)
    .max(5)
    .describe("The looks that are composed, the first one is the join"),
  never: z
    .array(line(8, 160))
    .min(3)
    .max(8)
    .describe("What never appears in this game"),
});
export const StyleSheet = Written.extend({
  /** The direction of the art director, older sheets have none. */
  art: Art.optional(),
});
export type StyleSheet = z.infer<typeof StyleSheet>;

/** Words that sound like a decision and leave it to somebody else. */
const vague =
  /\b(?:passend\w*|stimmig\w*|stimmungsvoll\w*|harmonisch\w*|hochwertig\w*|ansprechend\w*|atmosphärisch\w*|modern\w*|schön\w*|cool\w*|appropriate\w*|fitting|suitable|atmospheric|high[- ]quality|stylish|beautiful\w*|nice|modern|immersive)\b/giu;
const words = (s: StyleSheet): string =>
  [
    s.idea,
    s.shapes.how,
    ...s.colours.map((c) => c.job),
    ...s.materials.map((m) => m.wear),
    s.light.from,
    s.light.always,
    s.light.never,
    s.hero.what,
    s.hero.outline,
    s.hero.seen,
    s.screen.thing,
    s.motion.how,
    s.sound.ground,
    ...s.sound.five.flatMap((x) => [x.when, x.how]),
    s.sound.silence,
    ...s.traces.flatMap((t) => [t.what, t.who]),
    ...s.views.flatMap((v) => [v.goal, v.calm, v.front, v.far]),
  ].join("\n");
const kernel = (text: string) =>
  new Set(
    text
      .toLowerCase()
      .split(/[^\p{L}]+/u)
      .filter((w) => w.length > 4),
  );
const same = (a: string, b: string) => {
  const [p, q] = [kernel(a), kernel(b)];
  const both = [...p].filter((w) => q.has(w)).length;
  return both / Math.max(1, Math.min(p.size, q.size));
};
/** Two entries of a list that say the same thing. */
const doubled = (list: string[]) =>
  list.flatMap((a, i) =>
    list.slice(i + 1).some((b) => same(a, b) >= 0.75) ? [a] : [],
  );

/** How the screen of a sheet looks, before there is a game around it. */
const faceOfSheet = (s: StyleSheet): Face =>
  faceOf({
    systems: Object.entries(configs(s)).map(([id, config]) => ({ id, config })),
  } as unknown as GameSpec);
const plain = (h: string) => h.replace("#", "").toLowerCase();

/** What of a sheet cannot be, says nothing, or belongs to another game. */
export function reviewSheet(
  answer: unknown,
  concept: Concept,
  said: string[] = [],
  others: Faces = [],
  art?: Art,
): { findings: string[]; sheet?: StyleSheet } {
  const parsed = StyleSheet.safeParse(answer);
  if (!parsed.success)
    return {
      findings: parsed.error.issues
        .slice(0, 14)
        .map((i) => i.path.join(".") + ": " + i.message),
    };
  const s: StyleSheet = art ? { ...parsed.data, art } : parsed.data;
  const findings: string[] = [];
  if (art && art.family !== "classic-studs") {
    if (s.materials.some((m) => m.roblox === "Plastic"))
      findings.push(
        `materials: Plastic shows studs, the art direction is ${art.family} and has none`,
      );
    if (s.screen.surface === "studs")
      findings.push(
        "screen.surface: studs belong to another art direction than the one decided",
      );
  }
  const ours = concept.look.colours.map((c) => plain(c.hex));
  const lost = ours.filter((h) => !s.colours.some((c) => plain(c.hex) === h));
  if (lost.length)
    findings.push(
      `colours: the concept has ${lost.map((h) => "#" + h).join(", ")}, take its three colours exactly and give each a job`,
    );
  if (doubled(s.colours.map((c) => c.job)).length)
    findings.push(
      "colours: two colours have the same job, one of them is idle",
    );
  for (const [i, a] of s.colours.entries())
    for (const b of s.colours.slice(i + 1))
      if (apart(labHex(a.hex), labHex(b.hex)) < 18)
        findings.push(
          `colours: ${a.name} and ${b.name} look alike from some distance, a player cannot read their jobs`,
        );
  for (const q of s.quiet)
    for (const c of s.colours)
      if (apart(labHex(q.hex), labHex(c.hex)) < 12)
        findings.push(
          `quiet: ${q.name} is nearly ${c.name}, what that colour marks would drown in it`,
        );
  const ink = contrast(s.screen.ink, s.screen.panel);
  if (ink < 7)
    findings.push(
      `screen.ink: ${s.screen.ink} on ${s.screen.panel} has a contrast of ${ink.toFixed(1)}, 7 is needed. ${readable(s.screen.ink, s.screen.panel, 7)} would do`,
    );
  const fear = concept.mood === "scary";
  if (fear && s.screen.presence === "loud")
    findings.push("screen.presence: loud takes the fear away, take quiet");
  if (s.light.preset === "horror" && s.light.brightness < 0.8)
    findings.push(
      "light.brightness: horror is dark already, below 0.8 nobody finds the way on a phone",
    );
  const text = words(s);
  const hollow = [
    ...new Set([
      ...(text.match(filler) ?? []),
      ...(text.match(vague) ?? []).map((w) => w.toLowerCase()),
    ]),
  ];
  if (hollow.length)
    findings.push(
      `Words that decide nothing: ${hollow.slice(0, 8).join(", ")}. Say what one sees or hears instead`,
    );
  for (const [where, list] of [
    ["sound.five", s.sound.five.map((x) => x.how)],
    ["traces", s.traces.map((t) => t.what)],
    ["views", s.views.map((v) => v.goal + " " + v.far)],
    ["never", s.never],
  ] as const)
    for (const what of doubled(list).slice(0, 2))
      findings.push(`${where}: "${what.slice(0, 60)}" says the same twice`);
  if (new Set(s.traces.map((t) => t.thing)).size < s.traces.length)
    findings.push("traces: every trace needs a thing of its own");
  const no = said.length ? [...limits({ said }).no] : [];
  for (const w of no)
    if (new RegExp(`(?<!\\p{L})${w}`, "iu").test(text))
      findings.push(
        `The customer does not want "${w}", it stands in the sheet`,
      );
  for (const t of twins(faceOfSheet(s), others).slice(0, 2))
    findings.push(
      `screen: another of our games looks the same already (${t.what.join(", ")}). Take what the display of THIS world would be made of and change at least three of these`,
    );
  return { findings, sheet: s };
}

/** What the sheet sets in the systems of a game. */
export function configs(
  s: StyleSheet,
): Record<string, Record<string, unknown>> {
  const { thing: _, numbers, buttons, ...screen } = s.screen;
  const [accent, second] = s.colours.map((c) => c.hex);
  const bounce = {
    springy: 0.9,
    floating: 0.5,
    jerky: 0.35,
    precise: 0.2,
    heavy: 0.12,
  }[s.motion.kind];
  const on = readable(accent, screen.panel, 3);
  return {
    "ui/style": {
      ...screen,
      accent: on,
      second: readable(second, screen.panel, 3),
      soft: readable(mix(screen.ink, screen.panel, 0.3), screen.panel, 4.5),
      motion: screen.presence === "quiet" ? Math.min(0.2, bounce) : bounce,
    },
    "ui/hud": { stats: numbers, accent: on },
    "ui/dock": { side: buttons },
    "world/atmosphere": {
      preset: s.light.preset,
      brightness: s.light.brightness,
      fog: s.light.fog,
      tint: s.light.tint,
      ...(s.light.air ? { air: s.light.air } : {}),
      ...(s.art ? artLight(s.art) : {}),
    },
    "fx/feel": {
      voice: {
        bare: "dread",
        tag: "toy",
        sheet: "page",
        brackets: "beep",
        plain: "soft",
        bar: "tap",
      }[screen.frame as string],
    },
  };
}
function mix(a: string, b: string, by: number) {
  const at = (h: string, i: number) => parseInt(plain(h).slice(i, i + 2), 16);
  return (
    "#" +
    [0, 2, 4]
      .map((i) =>
        Math.round(at(a, i) * (1 - by) + at(b, i) * by)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
/** The feeling of an idea with the decisions of its sheet on top. */
export const worn = (mood: Feeling, sheet?: StyleSheet): Feeling =>
  sheet
    ? {
        ...mood,
        style: { ...mood.style, ...configs(sheet)["ui/style"] },
        feel: { ...mood.feel, ...configs(sheet)["fx/feel"] },
      }
    : mood;

/** The page as the roles read it: decisions about the world, not values of windows. */
export const pageOf = ({ screen, light, ...s }: StyleSheet) => ({
  ...s,
  light: { from: light.from, always: light.always, never: light.never },
  screen: screen.thing,
});

export function sheetRequest(
  concept: Concept,
  said: string[],
  o: {
    found?: unknown;
    art?: Art;
    last?: { answer: unknown; findings: string[] };
  } = {},
) {
  return {
    task: o.last
      ? "Correct your style sheet. Change only what the findings name and return all of it."
      : "Write the style sheet of this game before anything is drawn. Everybody who builds it, the map, the things, the figures, the windows, the sound, works from this one page and never sees each other. It has to be so exact that their work looks like one hand.",
    customer: said,
    concept: {
      title: concept.title,
      pitch: concept.pitch,
      mood: concept.mood,
      core: concept.core,
      special: concept.special,
      look: concept.look,
    },
    ...(o.found ? { found: o.found } : {}),
    ...(o.art ? { art: o.art } : {}),
    rules: [
      ...(o.art
        ? [
            "art is the decision of the art director and fixed: how believable, how detailed, how round, how strongly coloured, which proportions, which light. Your page makes it exact for this game. Where words of the concept push another style, thick, toy or blocky, art wins.",
          ]
        : []),
      "Decide from large to small: outline, big forms, light, then things, then details. Details never save a bad form.",
      "Look at the real world this game comes from and take over how things are made there: how thick, how heavy, how worn, which lamps." +
        (!o.art || o.art.proportions === "exaggerated"
          ? " Then exaggerate one thing."
          : " Keep those measures, what makes it this game is a detail, a colour, a use."),
      "Every sentence decides something somebody can draw or play. Nobody can draw fitting or atmospheric.",
      "The three colours are those of the concept. Each has one job in the world and on the screen, and nothing else wears it.",
      "The display is an object of this world. Whoever sees only the menu knows which game it is.",
      "Darkness is a mood. The way, the next door and the thing one needs stay readable, also on a phone.",
      "Traces tell who was here a minute ago. No blood, no gore.",
      "A view has one goal, a calm surface around it, something close and something far away.",
      "never is as important as the rest: name what this kind of game usually shows and what this one leaves out.",
      "Write in the language of the concept, names of things in English.",
    ],
    ...(o.last ?? {}),
    schema: z.toJSONSchema(Written, { io: "input" }),
  };
}
/** Asks for the sheet until it holds. */
export async function writeSheet(o: {
  concept: Concept;
  said: string[];
  found?: unknown;
  others?: Faces;
  art?: Art;
  ask: (data: unknown) => Promise<unknown>;
}): Promise<StyleSheet> {
  let last: { answer: unknown; findings: string[] } | undefined;
  for (let i = 0; i < 4; i++) {
    const answer = await o.ask(
      sheetRequest(o.concept, o.said, { found: o.found, art: o.art, last }),
    );
    const { findings, sheet } = reviewSheet(
      answer,
      o.concept,
      o.said,
      o.others,
      o.art,
    );
    if (!findings.length) return sheet!;
    last = { answer, findings: findings.slice(0, 16) };
  }
  throw Error(
    "No usable style sheet: " + last!.findings.slice(0, 3).join("; "),
  );
}

// Pictures against the sheet ----------------------------------------------
export type Measured = {
  /** How much of the picture is covered by shades of one single tone. */
  tone?: number;
  picture: string;
  /** Share of pixels nobody can make out. */
  black: number;
  bright: number;
  /** How much of each of the three colours one sees. */
  colours: Record<string, number>;
  /** Strong colours that stand in no line of the sheet. */
  foreign: { share: number; hex: string }[];
  /** How much of the picture is a calm surface. */
  calm: number;
};
const two = (v: number) => Math.round(v * 100) / 100;
/**
 * Darkness is a mood, not a wall. Measured on night pictures people could still
 * play in (up to 0.46 black) and on ones nobody could (from 0.6). A scene may
 * go darker, it lasts two seconds and nobody has to find anything in it.
 */
const tooBlack = (name: string) => (name.startsWith("scene-") ? 0.8 : 0.55);
/** Something one could use in a picture: middle, radius in heights, how far. */
export type Use = {
  name: string;
  x: number;
  y: number;
  r: number;
  far: number;
};
/**
 * How well a thing stands out from what is around it: mean difference of colour
 * against its rim, and how bright its bright places are. Both in Lab, 0 to 100.
 */
export async function standsOut(file: string, uses: Use[]) {
  const [W, H] = [480, 270];
  const px = await sharp(readFileSync(file), { limitInputPixels: 2e7 })
    .resize(W, H, { fit: "fill" })
    .removeAlpha()
    .toColourspace("srgb")
    .raw()
    .toBuffer();
  return uses.map((u) => {
    const r = Math.max(3, u.r * H);
    const [cx, cy] = [u.x * W, u.y * H];
    const inner: Lab[] = [];
    const rim: Lab[] = [];
    for (let y = Math.floor(cy - r * 2.6); y <= cy + r * 2.6; y++)
      for (let x = Math.floor(cx - r * 2.6); x <= cx + r * 2.6; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const d = Math.hypot(x - cx, y - cy);
        const i = (y * W + x) * 3;
        if (d <= r) inner.push(labOf(px[i], px[i + 1], px[i + 2]));
        else if (d > r * 1.5) rim.push(labOf(px[i], px[i + 1], px[i + 2]));
      }
    const mid = ([0, 1, 2] as const).map(
      (k) => rim.reduce((n, l) => n + l[k], 0) / Math.max(1, rim.length),
    ) as unknown as Lab;
    const light = inner.map((l) => l[0]).sort((a, b) => b - a);
    return {
      ...u,
      apart: inner.reduce((n, l) => n + apart(l, mid), 0) / inner.length,
      light: light[Math.floor(light.length / 10)],
    };
  });
}
/**
 * What nobody notices. The limits come from one picture of a night, darkened step
 * by step: at 8 and 20 one just still sees every thing at once, below one searches.
 */
export const unnoticed = (
  name: string,
  seen: Awaited<ReturnType<typeof standsOut>>,
): string[] =>
  seen
    .filter((u) => u.far <= 60 && (u.apart < 8 || u.light < 20))
    .map(
      (u) =>
        `${name}: one does not notice "${u.name}" ${Math.round(u.far)} studs away, ${u.light < 20 ? `its brightest places have ${Math.round(u.light)} of 100` : `it differs from its surroundings by ${u.apart.toFixed(0)}, 8 is the least`}. Give it a light, a paler side or a colour of its own, darkness is never what makes a game hard`,
    );
/** Holds one picture against the sheet, in numbers. */
export async function measureSheet(
  s: StyleSheet,
  file: string,
  name: string,
): Promise<Measured> {
  const [W, H] = [96, 54];
  const px = await sharp(readFileSync(file), { limitInputPixels: 2e7 })
    .resize(W, H, { fit: "fill" })
    .removeAlpha()
    .toColourspace("srgb")
    .raw()
    .toBuffer();
  const labs: Lab[] = [];
  for (let i = 0; i + 2 < px.length; i += 3)
    labs.push(labOf(px[i], px[i + 1], px[i + 2]));
  const jobs = s.colours.map((c) => ({ ...c, lab: labHex(c.hex) }));
  const known = [
    ...jobs.map((c) => c.lab),
    ...s.quiet.map((q) => labHex(q.hex)),
  ];
  const angle = ([, a, b]: Lab) => Math.atan2(b, a);
  const strong = ([, a, b]: Lab) => Math.hypot(a, b);
  /** Light and shadow change how bright a colour is, hardly its hue. */
  const kin = (a: Lab, b: Lab) => {
    const turn = Math.abs(angle(a) - angle(b));
    return strong(b) > 10 && Math.min(turn, 2 * Math.PI - turn) < 0.4;
  };
  const seen = jobs.map(() => 0);
  const strange = new Map<string, number>();
  let black = 0;
  let bright = 0;
  for (const [i, l] of labs.entries()) {
    bright += l[0] / 100;
    if (l[0] < 8) black++;
    // Dark and pale colours have a job as well, they only count when exact.
    const exact = jobs.findIndex((c) => apart(l, c.lab) < 9);
    if (exact >= 0) seen[exact]++;
    if (exact >= 0) continue;
    // At night the same paint is darker and weaker, in the same measure.
    const shade = jobs.findIndex((c) => {
      const lit = l[0] / c.lab[0];
      return (
        l[0] >= 6 &&
        strong(l) >= 8 &&
        lit < 1 &&
        strong(l) > strong(c.lab) * lit * 0.55 &&
        kin(l, c.lab)
      );
    });
    if (shade >= 0) {
      seen[shade]++;
      continue;
    }
    if (strong(l) < 28 || l[0] < 18) continue;
    const mine = jobs.findIndex((c) => kin(l, c.lab) && apart(l, c.lab) < 45);
    if (mine >= 0) seen[mine]++;
    else if (!known.some((k) => kin(l, k))) {
      const key = [0, 1, 2]
        .map((c) =>
          (Math.min(5, Math.round(px[i * 3 + c] / 51)) * 51)
            .toString(16)
            .padStart(2, "0"),
        )
        .join("");
      strange.set(key, (strange.get(key) ?? 0) + 1);
    }
  }
  let calm = 0;
  for (let y = 0; y < H; y += 6)
    for (let x = 0; x < W; x += 6) {
      let edges = 0;
      for (let v = y; v < y + 6; v++)
        for (let u = x; u < x + 5; u++)
          if (apart(labs[v * W + u], labs[v * W + u + 1]) > 9) edges++;
      if (edges <= 3) calm++;
    }
  // Fifty degrees of the colour wheel are one tone: red clay, wood and warm lamp light.
  const wheel = new Array<number>(36).fill(0);
  let vivid = 0;
  for (let i = 0; i + 2 < px.length; i += 3) {
    const [r, g, b] = [px[i], px[i + 1], px[i + 2]];
    const [top, low] = [Math.max(r, g, b), Math.min(r, g, b)];
    const wide = top - low;
    if (top < 31 || wide / top < 0.18) continue;
    vivid++;
    const turn =
      top === r
        ? (g - b) / wide + 6
        : top === g
          ? (b - r) / wide + 2
          : (r - g) / wide + 4;
    wheel[Math.floor((turn % 6) * 6) % 36] += wide;
  }
  const paint = wheel.reduce((a, b) => a + b, 0);
  const tone = Math.max(
    ...wheel.map((_, i) =>
      [0, 1, 2, 3, 4].reduce((a, k) => a + wheel[(i + k) % 36], 0),
    ),
  );
  const n = labs.length;
  return {
    picture: name,
    tone: two(paint ? (tone / paint) * (vivid / n) : 0),
    black: two(black / n),
    bright: two(bright / n),
    colours: Object.fromEntries(jobs.map((c, i) => [c.name, two(seen[i] / n)])),
    foreign: [...strange]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([h, v]) => ({ hex: "#" + h, share: two(v / n) }))
      .filter((f) => f.share >= 0.02),
    calm: two(calm / ((W / 6) * (H / 6))),
  };
}
/** What the numbers of all pictures say about the sheet. */
export function offSheet(s: StyleSheet, all: Measured[]): string[] {
  if (!all.length) return [];
  const out: string[] = [];
  for (const c of s.colours)
    if (all.every((m) => m.colours[c.name] < 0.005))
      out.push(`${c.name} (${c.hex}) is in no picture, its job is: ${c.job}`);
  for (const m of all) {
    if (m.black > tooBlack(m.picture))
      out.push(
        `${m.picture}: ${Math.round(m.black * 100)} % is black, nobody can play in it. Give the place a lamp, let light fall on the edges of things or stand the player where it is brighter`,
      );
    const strange = m.foreign.filter((f) => f.share >= 0.12);
    if (strange.length)
      out.push(
        `${m.picture}: ${strange.map((f) => `${f.hex} covers ${Math.round(f.share * 100)} %`).join(", ")} and stands in no line of the sheet. Take a quiet tone or one of the three colours`,
      );
    // Pictures of hits of the same kind stay below seven tenths.
    if ((m.tone ?? 0) > 0.82 && !/load|scene/.test(m.picture))
      out.push(
        `${m.picture}: ${Math.round(m.tone! * 100)} % of it are shades of one tone, floor, walls, furniture and light alike, so nothing stands out. Paint one large surface, like the lower half of the walls, tiles or the floor, in the cold or pale colour of the sheet and let one light be white`,
      );
    if (m.calm < 0.12)
      out.push(
        `${m.picture}: hardly any calm surface (${Math.round(m.calm * 100)} %), the eye finds no goal`,
      );
  }
  return out;
}

/** Things of the sheet that have to stand in the drawn world. */
export function reviewWorn(s: StyleSheet, spec: GameSpec): string[] {
  const site = spec.world?.site;
  if (!site) return [];
  const placed = new Set(
    spec.world!.rooms.flatMap((r) => (r.area?.set ?? []).map((x) => x.model)),
  );
  const out = s.traces
    .filter((t) => !placed.has(t.thing))
    .map(
      (t) =>
        `The trace ${t.thing} of the style sheet stands nowhere: ${t.what} (${t.where})`,
    );
  return out;
}
export { alike, tooAlike };
