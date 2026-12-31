/**
 * How a game looks, decided apart from how it plays. Roblox is a platform with
 * many kinds of pictures, so nothing about playing there decides a style: an art
 * director chooses it for this idea, the customer's own words about looks are
 * fixed, and what is drawn is measured against the choice. Knows no genre and no
 * single game.
 */
import { readFileSync } from "node:fs";
import { z } from "zod";
import { recall, studied, type Studied } from "./brain.ts";
import { filler, type Concept } from "./concept.ts";

const line = (min: number, max: number) => z.string().trim().min(min).max(max);
const share = z.number().min(0).max(1);
export const families = [
  "classic-studs",
  "clean-graphic",
  "bright-cartoon",
  "soft-cosy",
  "low-poly",
  "polished-stylised",
  "semi-real",
  "lifelike",
  "drawn",
  "voxel",
  "retro",
] as const;
export type Family = (typeof families)[number];
export const dials = [
  "fidelity",
  "detail",
  "curves",
  "texture",
  "saturation",
] as const;
export type Dial = (typeof dials)[number];
const span = z.tuple([share, share]);
const Knowledge = z.strictObject({
  checked: z.iso.date(),
  note: line(80, 1400),
  sources: z.array(z.url()).min(1),
  principles: z.array(line(60, 500)).min(5),
  families: z
    .array(
      z.strictObject({
        id: z.enum(families),
        /** The names under which games.json knows it. */
        styles: z.array(z.string()).min(1),
        is: line(30, 260),
        carries: line(20, 260),
        hurts: line(10, 260),
        make: line(40, 360),
        dials: z.strictObject({
          fidelity: span,
          detail: span,
          curves: span,
          texture: span,
          saturation: span,
        }),
      }),
    )
    .length(families.length),
  cheap: z.array(line(30, 220)).min(4),
});
export const artwork = Knowledge.parse(
  JSON.parse(
    readFileSync(new URL("../research/art.json", import.meta.url), "utf8"),
  ),
);
const familyOf = (id: Family) => artwork.families.find((f) => f.id === id)!;

export const Art = z.strictObject({
  asked: z
    .string()
    .nullable()
    .describe(
      "The words of the customer about looks, copied exactly. null if they said nothing about it",
    ),
  family: z
    .enum(families)
    .describe("The nearest known way of looking. A start, no template"),
  own: line(40, 320).describe(
    "What this game does with it that no other one does",
  ),
  why: line(60, 420).describe(
    "What this look gives the player who wished for this very game, and what they would miss in another one",
  ),
  against: z
    .array(z.strictObject({ family: z.enum(families), because: line(30, 240) }))
    .min(2)
    .max(4)
    .describe("Looks that were thought through and lost, with the reason"),
  dials: z.strictObject({
    fidelity: share.describe("0 a symbol, 1 like a photograph"),
    detail: share.describe("0 few plain forms, 1 worked out to the screw"),
    curves: share.describe(
      "0 everything square, 1 whatever is round in life is round",
    ),
    texture: share.describe("0 flat paint, 1 a real material everywhere"),
    saturation: share.describe("0 grey, 0.5 like a sunny day, 1 a toy box"),
  }),
  proportions: z
    .enum(["true", "tuned", "exaggerated"])
    .describe(
      "true: measures of the real thing. tuned: true with one thing slightly stressed. exaggerated: on purpose, because the idea lives from it",
    ),
  budget: z
    .strictObject({
      near: line(30, 260).describe(
        "What is worked out, and why eyes stay there",
      ),
      middle: line(20, 220),
      far: line(20, 220).describe(
        "What carries the distance: shape, haze, light",
      ),
    })
    .describe("Where the detail goes"),
  light: line(40, 280).describe(
    "Direction, warm and cool side, hour, air, what glows. Decide it, do not praise it",
  ),
  readable: line(40, 280).describe(
    "How players, goals and dangers stand out in this look on a phone, from thirty steps away",
  ),
  cheap: line(30, 260).describe(
    "What would make this look cheap here, and what is done against it",
  ),
});
export type Art = z.infer<typeof Art>;

type Bound = Partial<Record<Dial, [number, number]>>;
type Want = { words: RegExp; want: Bound; not: Bound; families?: Family[] };
/** What people say about looks and what it fixes. `not` is what "no …" fixes. */
const wants: Want[] = [
  {
    words:
      /(?:semi|halb|leicht|slightly|etwas)[- ]?(?:real\w*|echt\w*)|stylis\w+ real\w+/iu,
    want: { fidelity: [0.45, 0.9] },
    not: {},
  },
  {
    words:
      /(?:foto|photo)[- ]?real\w*|(?:hyper|ultra|super)[- ]?real\w*|lebensecht\w*|lifelike/iu,
    want: { fidelity: [0.8, 1], texture: [0.6, 1], saturation: [0, 0.5] },
    not: { fidelity: [0, 0.8] },
  },
  {
    words: /realis\w*|believable|glaubwürdig\w*|echt aussehen\w*/iu,
    want: { fidelity: [0.5, 1], detail: [0.5, 1] },
    not: { fidelity: [0, 0.6] },
  },
  {
    words:
      /\bstuds?\b|noppen|lego|klotz\w*|klötz\w*|klotzig\w*|block(?:y|ig\w*)|classic roblox|klassisch\w* roblox/iu,
    want: { curves: [0, 0.45] },
    not: { curves: [0.45, 1] },
    families: ["classic-studs", "voxel", "clean-graphic", "retro", "low-poly"],
  },
  {
    words: /voxel\w*|pixel\w*|minecraft\w*|würfel(?:welt|look|stil)/iu,
    want: { curves: [0, 0.2] },
    not: { curves: [0.2, 1] },
    families: ["voxel", "retro"],
  },
  {
    words: /low[- ]?poly/iu,
    want: { texture: [0, 0.4] },
    not: {},
    families: ["low-poly"],
  },
  {
    words:
      /cartoon\w*|comic\w*|kindlich\w*|childish|toy[- ]?like|spielzeug(?:haft|look|artig)\w*/iu,
    want: { fidelity: [0, 0.6] },
    not: { fidelity: [0.45, 1], saturation: [0, 0.75] },
  },
  {
    words: /anime\w*|manga\w*|cel[- ]?shad\w*/iu,
    want: {},
    not: {},
    families: ["drawn", "bright-cartoon", "polished-stylised"],
  },
  {
    words:
      /high[- ]?end|high[- ]quality|detail(?:ed|liert\w*|reich\w*)|poliert\w*|polished|hochwertig\w*|modern\w* (?:look|grafik|graphics|stylis\w*)|(?:gute|krasse|schöne|beautiful|great) (?:grafik|graphics)/iu,
    want: { detail: [0.55, 1] },
    not: { detail: [0, 0.5] },
  },
  {
    words:
      /smooth (?:models?|shapes?|geometry)|geschwungen\w*|curved|rund\w* formen|glatte?\w* (?:modelle|formen)/iu,
    want: { curves: [0.5, 1] },
    not: {},
  },
  {
    words: /pastell?\w*|entsättigt\w*|muted|gedämpft\w*|graue? farben/iu,
    want: { saturation: [0, 0.6] },
    not: {},
  },
  {
    words: /\bbunt\w*|colou?rful|knallig\w*|vibrant/iu,
    want: { saturation: [0.45, 1] },
    not: { saturation: [0, 0.55] },
  },
];
const refused =
  /(?:\bnicht|\bkein\w*|\bohne|\bnie\w*|\bnot|\bno|\bnever|\bwithout|\bavoid|\bless|\bweniger|n't)(?:\s+(?:so|zu|mehr|too|very|sehr|extreme(?:ly)?|extrem|make|making|be|like|wie|look|looking|everything|alles|a|the|current|miniature)){0,4}\s*$/iu;
export type Wish = { says: string; want: Bound; families?: Family[] };
/** What the customer fixed about looks, in their own words. */
export function looksWished(said: string[]): Wish[] {
  const out: Wish[] = [];
  for (const text of said) {
    const taken: [number, number][] = [];
    for (const w of wants)
      for (const m of text.matchAll(new RegExp(w.words.source, "giu"))) {
        const from = m.index;
        const to = from + m[0].length;
        // "slightly realistic" is one wish, not two.
        if (taken.some(([a, b]) => from < b && to > a)) continue;
        taken.push([from, to]);
        const no = refused.test(text.slice(0, from));
        out.push({
          says: (no ? "not " : "") + m[0],
          want: no ? w.not : w.want,
          ...(w.families && !no ? { families: w.families } : {}),
        });
      }
  }
  return out;
}

/** The studied games near an idea, by how they look. No title goes along. */
export function looksNear(
  ideas: string | string[],
  games: Studied[] = studied(),
) {
  // A sentence and a pitch in one hide each other, apart both are understood.
  const near = [ideas]
    .flat()
    .flatMap((idea) => recall(idea, 16, games))
    .filter((r, i, all) => all.findIndex((x) => x.game === r.game) === i)
    .slice(0, 24);
  const counted = (list: Studied[]) => {
    const n = new Map<string, number>();
    for (const g of list) {
      const s = g.record.look.style;
      if (s !== "unknown") n.set(s, (n.get(s) ?? 0) + 1);
    }
    return Object.fromEntries([...n].sort((a, b) => b[1] - a[1]));
  };
  // One example of each style near the idea says more than six of the commonest.
  const shown = new Map<string, string>();
  for (const { game } of near) {
    const { style, notes } = game.record.look;
    if (style !== "unknown" && !shown.has(style)) shown.set(style, notes);
  }
  return {
    near: counted(near.map((r) => r.game)),
    all: counted(games),
    examples: [...shown]
      .slice(0, 7)
      .map(([style, notes]) => ({ style, notes })),
  };
}

export function artRequest(
  c: Concept,
  said: string[],
  o: {
    found?: unknown;
    last?: { answer: unknown; findings: string[] };
  } = {},
) {
  const wished = looksWished(said);
  return {
    task: o.last
      ? "Correct your art direction. Change only what the findings name and return all of it."
      : "You are the art director. The game is decided, how it looks is not. Choose the way of looking this very idea deserves, as if you had to defend it before the person who wished for it. Playing well on Roblox does not ask for any style.",
    customer: said,
    ...(wished.length ? { fixed: wished } : {}),
    concept: {
      title: c.title,
      pitch: c.pitch,
      mood: c.mood,
      core: c.core,
      special: c.special,
      camera: c.camera,
      look: c.look,
    },
    ...(o.found ? { found: o.found } : {}),
    principles: artwork.principles,
    families: artwork.families,
    cheap: artwork.cheap,
    seen: looksNear([...said, c.pitch, c.core.action]),
    rules: [
      "What the customer said about looks is fixed, word by word: copy it into asked and keep to it. Everything else is your decision and may be bold.",
      "seen counts how studied games near this idea look and how all 500 do. It says what players know, never what is right: numbers of games are no reason in why.",
      "Set the dials from what the player holds, enters and looks at in this game. The ranges of a family are where it usually stands, leave them when the idea gains and say so in own.",
      "The words of look in the concept were written before you. Where they push a style nobody asked for, thick, toy, blocky or huge, you decide anew. Places, colours and what happens stay.",
      "proportions exaggerated needs a reason that lies in the play or the joke of the idea.",
      "Write in English.",
    ],
    ...(o.last ?? {}),
    schema: z.toJSONSchema(Art, { io: "input" }),
  };
}

/** What of a direction breaks a wish, contradicts itself or decides nothing. */
export function reviewArt(
  answer: unknown,
  said: string[],
): { findings: string[]; art?: Art } {
  const parsed = Art.safeParse(answer);
  if (!parsed.success)
    return {
      findings: parsed.error.issues
        .slice(0, 12)
        .map((i) => i.path.join(".") + ": " + i.message),
    };
  const a = parsed.data;
  const out: string[] = [];
  const wished = looksWished(said);
  const whole = said.join("\n").replace(/\s+/g, " ").toLowerCase();
  if (a.asked && !whole.includes(a.asked.replace(/\s+/g, " ").toLowerCase()))
    out.push(
      "asked: the customer never said this, copy their words or say null",
    );
  if (!a.asked && wished.length)
    out.push(
      `asked: the customer spoke about looks (${wished.map((w) => w.says).join(", ")}), copy the sentence`,
    );
  for (const w of wished) {
    for (const [dial, [low, high]] of Object.entries(w.want) as [
      Dial,
      [number, number],
    ][])
      if (a.dials[dial] < low - 1e-6 || a.dials[dial] > high + 1e-6)
        out.push(
          `dials.${dial}: ${a.dials[dial]} goes against "${w.says}", between ${low} and ${high} keeps it`,
        );
    if (w.families && !w.families.includes(a.family))
      out.push(
        `family: "${w.says}" was wished for, take one of ${w.families.join(", ")}`,
      );
  }
  if (a.against.some((x) => x.family === a.family))
    out.push("against: names the look you chose");
  if (new Set(a.against.map((x) => x.family)).size < a.against.length)
    out.push("against: names one look twice");
  // A family is a start. Far outside of it the name says something untrue.
  for (const d of dials) {
    const [low, high] = familyOf(a.family).dials[d];
    if (a.dials[d] < low - 0.25 || a.dials[d] > high + 0.25)
      out.push(
        `dials.${d}: ${a.dials[d]} is no ${a.family} any more (${low} to ${high}), choose the family it really is`,
      );
  }
  if (a.dials.fidelity >= 0.6 && a.proportions === "exaggerated")
    out.push(
      "proportions: something believable with exaggerated measures is a toy, decide for one of both",
    );
  const hollow = [
    a.own,
    a.why,
    a.budget.near,
    a.budget.middle,
    a.budget.far,
    a.light,
    a.readable,
    a.cheap,
  ]
    .join("\n")
    .match(filler);
  if (hollow)
    out.push(
      `Words that decide nothing: ${[...new Set(hollow)].slice(0, 6).join(", ")}`,
    );
  return { findings: out, art: a };
}
/** Asks for the direction until it holds. */
export async function directArt(o: {
  concept: Concept;
  said: string[];
  found?: unknown;
  ask: (data: unknown) => Promise<unknown>;
}): Promise<Art> {
  let last: { answer: unknown; findings: string[] } | undefined;
  for (let i = 0; i < 4; i++) {
    const answer = await o.ask(artRequest(o.concept, o.said, { ...o, last }));
    const { findings, art } = reviewArt(answer, o.said);
    if (!findings.length) return art!;
    last = { answer, findings: findings.slice(0, 12) };
  }
  throw Error("No art direction: " + last!.findings.slice(0, 3).join("; "));
}

/** What whoever draws has to do for this look. Nothing of it holds for every game. */
export function artHow(a: Art): string[] {
  const { fidelity, detail, curves, texture, saturation } = a.dials;
  const f = familyOf(a.family);
  const out = [
    `The art direction is decided, look.sheet.art is its page: ${f.make} Whatever else you read here about looks gives way to it.`,
  ];
  if (a.family === "classic-studs")
    out.push(
      "Ground and large blocks are of the material Plastic, which shows studs, small details of SmoothPlastic, trees and hills of stacked blocks.",
    );
  else
    out.push(
      "No studs: the material Plastic does not appear. Land rises in slopes, banks and leaning rocks, never in steps, unless somebody built the steps.",
    );
  if (curves >= 0.45)
    out.push(
      "Whatever is round, swept or moulded in life is a figure, not lines: hull for bodies, wings, boats, cowls and fuselages (many rings where it bends), lathe for whatever is turned, soft for what is moulded, grown or upholstered, blocks with round for housings. Lines are for what is built from boards, beams, walls and slabs. A stack of boxes or one round line is no curve.",
    );
  else if (curves <= 0.2)
    out.push("Forms are square on purpose. Edges are exact, sizes repeat.");
  out.push(
    {
      true: "Proportions are true. Look up the measures of the real thing and keep their ratios: length to height to width, thickness of edges, size of wheels, doors and windows against the body. A metre is about 3 studs, a person 5.5 high. Nothing is fatter or shorter than it is.",
      tuned:
        "Proportions are those of the real thing: look up length, height, width, thickness of edges, size of wheels, doors and windows and keep their ratios within a tenth. A metre is about 3 studs, a person 5.5 high. One feature may be stressed a little, the page says which.",
      exaggerated:
        "Proportions are exaggerated on purpose: one part far too large, the rest small, always the same rule.",
    }[a.proportions],
  );
  if (detail >= 0.5)
    out.push(
      `Work out what one uses, enters or stands before: ${a.budget.near} Large form, then what it is assembled from (panels, doors, frames, hinges, struts), then seams, handles, vents, labels, wear. ${detail >= 0.75 ? "40 to 90 pieces or areas" : "25 to 60"} for the stars, 8 to 25 for what stands around, fewer behind.`,
      "Buildings have depth: a plinth, corners, a cornice or an overhanging roof with an edge and a gutter, windows set back in their frames, doors with a step and a handle, a side for deliveries. The proportion of the storeys is that of a real one.",
    );
  else
    out.push(
      "Few forms, each one decided: what does not help to know the thing or to use it is left out. Edges and joints still show how it is made.",
    );
  out.push(
    texture >= 0.5
      ? "Every surface has the material it has in life (Asphalt, Concrete, Metal, Grass, Ground, Rock, Wood, Fabric, Glass), chosen for its grain. Large ones change: joints, patches, a darker rim, tracks where people go."
      : texture >= 0.25
        ? "Large surfaces carry a real, quiet material (Concrete, Asphalt, Grass, Sand, Metal), painted things are SmoothPlastic with broken edges. Break large surfaces with joints, borders and a second tone."
        : "Surfaces are flat paint. A border, a second tone and light give them life, no grain.",
    saturation >= 0.65
      ? "Strong clean colours, the strongest on what matters."
      : saturation >= 0.35
        ? "Colours like on a clear day: land, sky and buildings a little muted, one or two clean strong tones on what matters. Never pure green grass or pure blue water."
        : "Muted colours close to each other. A strong tone appears only where it means something.",
    `Light and distance: ${a.light} ${a.budget.far}`,
    `Readable: ${a.readable}`,
    `Cheap would be: ${a.cheap}`,
  );
  if (fidelity >= 0.45)
    out.push(
      "Before drawing a real thing say to yourself how one is built, in which order and from what, and which kind it is. A thing nobody could build or use is wrong, however nice.",
    );
  return out;
}

/** Looks in which the ground is a plate or a block on purpose. */
const plated = new Set(["classic-studs", "voxel", "retro"]);
/** Outside, a flat sheet with a straight edge makes a toy of everything on it. */
export function landWanted(
  art: Art,
  site?: { land?: unknown; surround?: string; city?: unknown },
): string[] {
  if (!site || site.land || plated.has(art.family)) return [];
  const around = site.surround ?? "hills";
  return ["hills", "forest", "sea", "open"].includes(around) && !site.city
    ? [
        `site.land is missing: with surround ${around} the world would be one flat sheet, which this art direction never wants. Give it top, steep, shore, reach and the rises that belong to this very place`,
      ]
    : [];
}

const parts = (line: string) => {
  const [form, , size, color, material, tilt] = line.split("|");
  const [w, h, d] = size.split(",").map(Number);
  return { form, w, h, d, color, material, tilt };
};
/** What was drawn, in numbers: how round, how studded, how strongly coloured. */
export function measureArt(models: Record<string, unknown>) {
  const sorts = { studs: [] as string[], square: [] as string[], curved: 0 };
  let paint = 0;
  let area = 0;
  let counted = 0;
  for (const [name, model] of Object.entries(models)) {
    if (model && typeof model === "object" && !Array.isArray(model)) {
      counted++;
      sorts.curved++;
      continue;
    }
    if (!Array.isArray(model)) continue;
    const all = (model as string[]).map(parts);
    if (all.some((p) => p.material === "Plastic")) sorts.studs.push(name);
    if (all.length >= 6) {
      counted++;
      const bent = all.filter((p) => p.form !== "box" || p.tilt).length;
      if (bent / all.length >= 0.15) sorts.curved++;
      else sorts.square.push(name);
    }
    for (const p of all) {
      if (p.material === "Neon" || p.material.startsWith("Glass")) continue;
      const [r, g, b] = [0, 2, 4].map((i) =>
        parseInt(p.color.slice(i, i + 2), 16),
      );
      const top = Math.max(r, g, b);
      const face = p.w * p.h + p.h * p.d + p.w * p.d;
      if (!Number.isFinite(face) || Number.isNaN(top)) continue;
      area += face;
      paint += top ? face * ((top - Math.min(r, g, b)) / top) * (top / 255) : 0;
    }
  }
  return {
    models: counted,
    studs: sorts.studs,
    square: sorts.square,
    curved: counted ? sorts.curved / counted : 1,
    saturation: area ? paint / area : 0,
  };
}
/** Where the drawing leaves the direction. Measured, not a question of taste. */
export function offArt(a: Art, models: Record<string, unknown>): string[] {
  const m = measureArt(models);
  const out: string[] = [];
  if (a.family !== "classic-studs" && m.studs.length)
    out.push(
      `${m.studs.slice(0, 8).join(", ")}: made of Plastic, which shows studs. This look has none, give each part the material it really has`,
    );
  // Halls and crates are square in life, so far fewer than the dial is enough.
  const least = a.dials.curves >= 0.45 ? a.dials.curves * 0.5 : 0;
  if (m.models >= 5 && m.curved < least)
    out.push(
      `Only ${Math.round(m.curved * 100)} % of the things have a curve or a leaning part, this look needs ${Math.round(least * 100)} %. Make those that are round in life a figure with hull, lathe or soft pieces: ${m.square.slice(0, 8).join(", ")}`,
    );
  if (m.models >= 5 && m.saturation > a.dials.saturation * 0.6 + 0.3)
    out.push(
      `The painted surfaces are ${Math.round(m.saturation * 100)} % saturated on average, that is a toy box and not this look. Mute land, walls and large areas and keep the strong tones for what matters`,
    );
  return out;
}

/** What the light of the game takes from the direction. */
export const artLight = (a: Art) => ({
  style: (a.family === "classic-studs" ||
  a.family === "retro" ||
  a.dials.fidelity < 0.2
    ? "soft"
    : "realistic") as "soft" | "realistic",
  depth: Math.round(a.dials.fidelity * 100) / 100,
});
