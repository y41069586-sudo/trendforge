import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { line, pattern, type Line } from "./models.ts";
import { meantForm, spin } from "./shapes.ts";
import { withLight } from "./far.ts";
import {
  blocksOf,
  craft,
  craftable,
  craftLimbs,
  craftRolling,
  type Crafted,
} from "./craft.ts";
import type { GameSpec } from "./spec.ts";

/**
 * Sculpted figures. A recipe is data: bones and the forms on them. Blender turns
 * it into meshes (scripts/sculpt.py), the game loads them (library/world/figures).
 * A game only gets figures somebody designed for this very idea, there is no stock
 * and no figure is made up here. Things made of lines (furniture, props) go through
 * the joiner in craft.ts instead, which needs no Blender. Without Blender only
 * figures stay the simple parts they were.
 */
const n = z.number().finite();
const spot = z.tuple([
  n.min(-300).max(300),
  n.min(-300).max(300),
  n.min(-300).max(300),
]);
const size = z.tuple([
  // Fine enough for a mark on a dial.
  n.min(0.004).max(120),
  n.min(0.004).max(120),
  n.min(0.004).max(120),
]);
const tilt = z.tuple([n, n, n]);
const hex = z.string().regex(/^[0-9a-f]{6}$/);
const color = z.union([hex, z.array(hex).min(1).max(5)]);
const boneName = z.string().regex(/^[A-Z][A-Za-z]{0,15}$/);
export const materials = [
  "SmoothPlastic",
  "Plastic",
  "Metal",
  "Glass",
  "Neon",
  "Fabric",
  "Wood",
  "WoodPlanks",
  "Leather",
  "Rubber",
  "Concrete",
  "Plaster",
  "Brick",
  "Slate",
  "Rock",
  "Marble",
  "CorrodedMetal",
  "DiamondPlate",
] as const;
const path = z
  .array(z.tuple([n, n, n, n.min(0.004).max(30)]))
  .min(2)
  .max(12);
const outline = z
  .array(z.tuple([n, n]))
  .min(3)
  .max(24);
const Form = z.strictObject({
  form: z.enum(["ball", "egg", "box", "can", "ring", "tube", "leaf"]),
  at: spot.optional(),
  size: size.optional(),
  tilt: tilt.optional(),
  color: color.optional(),
  /** How softly it flows into the forms before it. */
  melt: n.min(0.005).max(5).optional(),
  /** How sharply its colour begins. */
  edge: n.min(0).max(10).optional(),
  round: n.min(0.001).max(5).optional(),
  path: path.optional(),
  steps: z.int().min(2).max(40).optional(),
  outline: outline.optional(),
  sharp: z.boolean().optional(),
  thick: n.min(0.02).max(10).optional(),
  puff: n.min(0).max(5).optional(),
  bend: n.min(-1).max(1).optional(),
  /** Takes away instead of adding: mouths, holes. */
  cut: z.boolean().optional(),
});
/** size is as wide as the largest heads, deep how far they stand out of the form in
    parts of it, below base they only ripple, color is the shade between them. */
const Billow = z.strictObject({
  size: n.min(0.2).max(60),
  deep: n.min(0.05).max(0.6).optional(),
  base: n.optional(),
  seed: z.int().min(0).max(9999).optional(),
  color: hex.optional(),
});
const Paint = z.strictObject({
  paint: z.enum(["patch", "bands", "dots"]),
  form: z.enum(["ball", "box", "can"]).optional(),
  at: spot.optional(),
  size: size.optional(),
  tilt: tilt.optional(),
  color,
  soft: n.min(0.02).max(5).optional(),
  clear: n.min(0).max(1).optional(),
  from: n.optional(),
  wide: n.min(0.02).max(20).optional(),
  every: n.min(0.1).max(20).optional(),
  teeth: z.int().min(0).max(40).optional(),
  tooth: n.min(0).max(5).optional(),
  sharp: z.boolean().optional(),
  count: z.int().min(1).max(90).optional(),
  round: n.min(0.001).max(5).optional(),
});
const common = {
  bone: boneName,
  /** The same on the other side, a bone ending in L gets its twin in R. */
  mirror: z.boolean().optional(),
  material: z.enum(materials).optional(),
  clear: n.min(0).max(0.95).optional(),
  plain: z.boolean().optional(),
};
const tris = z.int().min(40).max(6000).optional();
const far_ = n.min(-300).max(300);
/** A field on a hull: an opening, a pane or paint, drawn as one sees it. */
const Area = z.strictObject({
  /** side [z,y], front and back [x,y], skin [z,degrees], 0 right and 90 above. */
  view: z.enum(["side", "front", "back", "skin"]).optional(),
  outline: z
    .array(z.tuple([far_, far_]))
    .min(3)
    .max(40),
  /** 1 right (+x), -1 left, 0 both. */
  side: z.union([z.literal(-1), z.literal(0), z.literal(1)]).optional(),
  count: z.int().min(1).max(60).optional(),
  every: n.min(-60).max(60).optional(),
  round: n.min(0).max(10).optional(),
  color: hex.optional(),
  clear: n.min(0).max(0.95).optional(),
  material: z.enum(materials).optional(),
  open: z.boolean().optional(),
  /** A frame around it: how wide, which colour. */
  edge: z.tuple([n.min(0.02).max(5), hex]).optional(),
  /** How far the wall shows inside of an opening. */
  deep: n.min(0.05).max(5).optional(),
  wall: hex.optional(),
});
const poses = [
  "stand",
  "phone",
  "case",
  "caller",
  "desk",
  "hips",
  "ease",
  "wave",
  "greet",
  "cross",
  "point",
  "sit",
  "drive",
] as const;
const unit = n.min(0).max(1);
/** Somebody: said in words and colours. scripts/blocky.py makes a Roblox character of
 * it, like the players themselves. `real` asks scripts/human.py for the round body of a
 * statue, a doll or a monster in the shape of a person. */
const Person = z.strictObject({
  kind: z.literal("person"),
  real: z.boolean().optional(),
  /** Decides the small things nobody named: another number is somebody else. */
  seed: z.int().min(1).max(9999),
  skin: hex,
  /** 0 straight to 1 curvy. */
  curvy: unit.optional(),
  wide: n.min(0.8).max(1.45).optional(),
  belly: n.min(0).max(0.4).optional(),
  /** Height in studs, a grown up is 5.6. */
  tall: n.min(2).max(9).optional(),
  young: unit.optional(),
  pose: z.enum(poses).optional(),
  /** Where the head looks: aside, down, tilted, in degrees. */
  look: z
    .tuple([n.min(-40).max(40), n.min(-25).max(25), n.min(-20).max(20)])
    .optional(),
  hair: z
    .strictObject({
      cut: z.enum([
        "short",
        "crop",
        "bob",
        "long",
        "waves",
        "bun",
        "tail",
        "curly",
        "afro",
        "bald",
      ]),
      color: hex,
      full: n.min(0.6).max(1.6).optional(),
      part: n.min(0).max(0.6).optional(),
      fringe: z.boolean().optional(),
    })
    .optional(),
  beard: n.min(0.4).max(3).optional(),
  iris: hex.optional(),
  eyes: n.min(0.7).max(1.5).optional(),
  brows: n.min(0.5).max(2).optional(),
  nose: unit.optional(),
  jaw: unit.optional(),
  cheeks: unit.optional(),
  lips: hex.optional(),
  smile: n.min(-1).max(1).optional(),
  glasses: hex.optional(),
  wear: z
    .array(
      z.strictObject({
        wear: z.enum([
          "jacket",
          "coat",
          "uniform",
          "hoodie",
          "sweater",
          "tee",
          "shirt",
          "blouse",
          "dress",
          "trousers",
          "jeans",
          "shorts",
          "skirt",
          "shoes",
          "sneakers",
          "boots",
          "heels",
        ]),
        color: hex,
        trim: hex.optional(),
        /** The shirt in a jacket. */
        under: hex.optional(),
        stripes: hex.optional(),
        sleeves: z.enum(["long", "rolled", "short", "none"]).optional(),
        tucked: z.boolean().optional(),
        flare: n.min(0).max(0.7).optional(),
        /** How far down it goes, in studs above the ground. */
        hem: n.min(0.5).max(3.3).optional(),
        /** Where a jacket closes. */
        open: n.min(3.2).max(4.3).optional(),
        rings: z.int().min(0).max(4).optional(),
      }),
    )
    .min(2)
    .max(5),
  tie: hex.optional(),
  scarf: hex.optional(),
  belt: hex.optional(),
  tights: hex.optional(),
  hat: z
    .strictObject({
      kind: z.enum(["cap", "officer", "beanie"]),
      color: hex,
      trim: hex.optional(),
    })
    .optional(),
});
type Person = z.infer<typeof Person>;
const Piece = z.discriminatedUnion("kind", [
  Person,
  z.strictObject({
    bone: boneName,
    material: z.enum(materials).optional(),
    kind: z.literal("hull"),
    /** From the front to the back: z, y, half width, up and down from y, x. */
    rings: z
      .array(
        z
          .array(far_)
          .min(5)
          .max(6)
          .refine((r) => r.slice(2, 5).every((v) => v >= 0), "no size below 0"),
      )
      .min(3)
      .max(40),
    color: hex,
    /** 2 is an ellipse, 3 a train, 5 nearly a box. */
    full: n.min(1.5).max(8).optional(),
    sides: z.int().min(12).max(72).optional(),
    stretch: n.min(0.5).max(40).optional(),
    /** Finer cells over so many studs at the front. */
    fine: n.min(0).max(80).optional(),
    areas: z.array(Area).max(60).optional(),
    /** What is seen from inside: colour and how thick the wall is. */
    inside: z.tuple([hex, n.min(0.05).max(5)]).optional(),
    lining: z.enum(materials).optional(),
    at: z.tuple([far_, far_, far_]).optional(),
    tilt: tilt.optional(),
    mirror: z.boolean().optional(),
    /** Seen from outside only, light passes through. */
    thin: z.boolean().optional(),
  }),
  z.strictObject({
    ...common,
    kind: z.literal("soft"),
    shapes: z.array(Form).min(1).max(40),
    paints: z.array(Paint).max(16).optional(),
    cells: z.int().min(8).max(110).optional(),
    fold: n.min(0.05).max(5).optional(),
    /** Heads on heads on heads: clouds, steam, smoke, foam, treetops. */
    billow: Billow.optional(),
    tris,
  }),
  z.strictObject({
    ...common,
    kind: z.enum(["block", "wedge", "can"]),
    thin: z.boolean().optional(),
    at: spot,
    size,
    tilt: tilt.optional(),
    color,
    round: n.min(0.001).max(5).optional(),
    steps: z.int().min(1).max(3).optional(),
    taper: n.min(-1).max(0.95).optional(),
    sides: z.int().min(5).max(40).optional(),
  }),
  z.strictObject({
    ...common,
    kind: z.literal("gem"),
    at: spot,
    size,
    tilt: tilt.optional(),
    color,
    sides: z.int().min(4).max(12).optional(),
    cut: z.boolean().optional(),
  }),
  z.strictObject({
    ...common,
    kind: z.literal("lathe"),
    at: spot.optional(),
    tilt: tilt.optional(),
    /** Radius and height from the bottom to the top. */
    profile: z
      .array(z.tuple([n.min(0).max(30), n]))
      .min(2)
      .max(24),
    color,
    sides: z.int().min(5).max(48).optional(),
  }),
  z.strictObject({
    ...common,
    kind: z.literal("eye"),
    at: spot,
    size,
    tilt: tilt.optional(),
    look: z.enum(["open", "bead", "burn"]).optional(),
    iris: hex.optional(),
    dark: hex.optional(),
    white: hex.optional(),
    pupil: n.min(0.2).max(0.85).optional(),
    gaze: z.tuple([n.min(-0.5).max(0.5), n.min(-0.5).max(0.5)]).optional(),
  }),
  z.strictObject({
    ...common,
    kind: z.literal("shell"),
    at: spot,
    size,
    color,
    inside: hex.optional(),
    paints: z.array(Paint).max(12).optional(),
    count: z.int().min(4).max(10).optional(),
    cells: z.int().min(20).max(90).optional(),
    tris,
  }),
]);
export const Recipe = z.strictObject({
  /** A person brings Body, Head, ArmL, ArmR, LegL and LegR along. */
  bones: z
    .record(boneName, z.strictObject({ at: spot, parent: boneName.optional() }))
    .default({}),
  pieces: z.array(Piece).min(1).max(200),
  /** Habits of its own, on top of walking, flying and so on. */
  moves: z
    .array(
      z.strictObject({
        bone: boneName,
        kind: z.enum(["swing", "spin"]),
        axis: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
        move: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
        by: n.min(-90).max(90),
        speed: n.min(-900).max(900),
        phase: n.optional(),
      }),
    )
    .max(16)
    .optional(),
  tris: z.int().min(200).max(12000).optional(),
  /** A thing and no creature: only its own habits move it. */
  stiff: z.boolean().optional(),
});
export type Recipe = z.infer<typeof Recipe>;
type Piece = Recipe["pieces"][number];
type V = [number, number, number];

/** What a model has to know to sculpt. */
export const figureHow = [
  'Whatever lives, is carried, hatches, fights or is the star of the game is sculpted: instead of lines the model is { "figure": { "bones": …, "pieces": … } }. Houses, blocks, tiles, ground, lamps and what is seen from afar stay lines. Furniture starts as lines too; whoever is asked for a piece of it sculpts it.',
  "Bones name what turns and where: Body first, then Head, Jaw, LegL, ArmL, WingL, TipL, Tail, Fluke, FinL, HornL, EarL, Prop or Halo with parent, WheelFL and WheelBL (at their axles, they turn by the way it goes). Four legs are LegFL and LegBL, six LegFL, LegML and LegBL, their joint at the hip: the engine swings them from there so that no foot slides. A bone or a mirrored piece ending in L gets its twin in R by itself, +x is L. Legs hang on nothing or on Body. The engine walks, runs, flies, swims, hops, attacks, cheers and sleeps with these names, so use them.",
  "One soft piece per bone: its shapes flow into each other by melt (0.1 to 0.6), colours run from below to above when color is a list of three (darker, main, lighter). paints lie on the skin: patch for bellies and cheeks, bands with teeth for stripes, dots. A mouth is a shape with cut.",
  "Eyes decide if it is loved: kind eye, large (a fifth of the head or more), at the front (-z), a little below the middle of the head, mirrored. look bead for small animals, burn for evil ones.",
  'People are Roblox characters like the players: square shoulders, straight arms and legs, the round tin of a head with a drawn face, thick locks of hair, clothes in layers. They are never put together from forms. Somebody is one piece { "kind": "person", "seed": 7, "skin": …, "curvy": 0 to 1, "wide": …, "pose": …, "hair": { "cut": …, "color": … }, "iris": …, "wear": [ { "wear": "jacket", "color": …, "under": … }, { "wear": "trousers", … }, { "wear": "shoes", … } ] } without bone and without bones: body, face, hands and clothes come from the kit, all people of a game from the same. real true gives the round lifelike body, only for statues, dolls and monsters in the shape of a person. Say who it is: age, build, hair, clothes and colours that fit the job and this world, a pose that does something. No two alike, seed is another number for each. Further pieces on Head, Body, ArmL or LegL add what only this one has (a mask, a badge, a tool), the ground is y 0, an adult 5.6 high. Never stiff. Whoever the game lets sit down or walk stands in the pose stand and wears a jacket, a long coat would hang through the chair.',
  "Dolls, mannequins, statues and beings with only the shape of a person are sculpted, never blocks with a ball on top: head 1/6 to 1/7 of the height, 1/3 only for toys, a brow, sockets cut out with a wide melt, a nose, slim arms that bend, hands with fingers. Hair as a dark bed with 20 to 30 tubes over it, thick 0.15 to 0.03, melt 0.02, each in another tone. Such a piece may use cells 110 and 3000 to 4000 tris.",
  "The body of a plane, ship, train, car, rocket or submarine is one piece of kind hull: rings from the front to the back [z, y, half width, up, down] with many rings where it curves (a nose ends in a ring of width 0, the three before it 0.5, 2 and 5 studs behind it), areas for windows (clear 0.4 to 0.9, edge as frame, deep as thickness), doors (open), paint and stripes, drawn as seen from side, front or back, repeated with count and every. inside [colour, thickness] if somebody is in it. A wing, fin or blade is a hull too: rings along its length, a sixth number moves the middle sideways for the sweep, tilt [0,90,0] lays its length to +x (its front is then +x of the drawing), mirror makes the other one. Look at how real ones are built: windows are small against the body, noses round and lower than the middle.",
  "Furniture is joined like the real one, never boxes side by side. A door or panel: two stiles and two or three rails as blocks (round 0.06), a field set back between them, a raised panel with round 0.09 on it, slats tilted by 36 degrees where one looks through. Under it a plinth and turned feet, on top a cornice of two or three blocks that reach out further each time. Legs, columns, knobs, feet, vases and bells are lathes with 6 to 11 rings that swell and narrow. Knobs, hinges, plates and corners are Metal in another colour.",
  "Upholstery is soft: a box (round 0.28) with an egg on it (melt 0.3) for each cushion, a back of 6 to 16 eggs in rows (melt 0.07) with a brass knob between them, arms that end in a roll. Cloth hangs over an edge as one soft piece. Cast iron and wire are tubes with 3 to 7 points. Crates are single boards in three or four browns with a post, a diagonal and iron corners, steps 1. A ribbon or a tape is a row of short flat blocks along a spiral. Plants: one tube for the stem of a leaf and nine thin tubes on each side. A cloud, steam, smoke, foam or a full treetop is one soft piece with billow, never a heap of balls: 4 to 9 broad eggs of unequal size that melt widely (a third of their height) make the outline, billow grows the heads on it (size a fifth to a third of the height, deep 0.35 to 0.5, base just above a flat bottom, color the shade in the folds), cells 110 and tris 5000 or more, each egg darker below and paler above. What kind it is shows in the outline: fair weather is low and broad with a flat bottom, a storm towers up on a dark base and spreads flat and wide at the top, mist is a long thin bank.",
  "A wall, table or panel with a hole is one flat soft form with a cut form in it (cells 100 or more, plain true), never strips side by side: pieces that share a plane flicker and turn black where they overlap.",
  "A strong outline comes first. Where the art direction exaggerates, one part is far too big (head, claws, wings, jaw) and the rest small, where it is true to life the outline comes from right proportions and one telling detail. 6 to 20 pieces for creatures and up to 120 for a thing people sit in, tris 2000 to 4000 for creatures, 12000 for people seen up close and 6000 for a crowd, less for things. Neon only for what really glows. stiff true for things.",
];
/** One small creature, complete. Shows the order of things, not a look to copy. */
export const figureExample = {
  figure: {
    bones: {
      Body: { at: [0, 0.8, 0] },
      Head: { at: [0, 1.9, -0.1], parent: "Body" },
      EarL: { at: [0.6, 3.3, 0], parent: "Head" },
      LegL: { at: [0.5, 0.6, 0] },
      Tail: { at: [0, 1, 0.9], parent: "Body" },
    },
    pieces: [
      {
        bone: "Body",
        kind: "soft",
        shapes: [
          {
            form: "egg",
            at: [0, 1.2, 0],
            size: [2, 2, 1.8],
            color: ["c9701f", "ff9d3c", "ffc978"],
          },
        ],
        paints: [
          {
            paint: "patch",
            at: [0, 1, -0.9],
            size: [1.3, 1.5, 0.9],
            color: "fff0d4",
          },
        ],
      },
      {
        bone: "Head",
        kind: "soft",
        shapes: [
          {
            form: "ball",
            at: [0, 2.7, -0.1],
            size: [2.8, 2.3, 2.3],
            color: ["e0852c", "ff9d3c", "ffc978"],
          },
          {
            form: "ball",
            at: [0, 2.3, -1.15],
            size: [1, 0.7, 0.7],
            color: "fff0d4",
            melt: 0.25,
          },
          {
            form: "ball",
            at: [0, 2.12, -1.6],
            size: [0.5, 0.24, 0.5],
            cut: true,
            color: "5a2230",
          },
        ],
      },
      {
        bone: "EarL",
        kind: "soft",
        mirror: true,
        shapes: [
          {
            form: "egg",
            at: [0.75, 3.8, 0],
            size: [0.7, 1.2, 0.35],
            tilt: [0, 0, -18],
            color: ["ff9d3c", "7a3d14"],
          },
        ],
      },
      {
        bone: "Head",
        kind: "eye",
        mirror: true,
        at: [0.62, 2.8, -1.15],
        size: [0.72, 0.86, 0.12],
        iris: "2f8f5b",
      },
      {
        bone: "LegL",
        kind: "soft",
        mirror: true,
        shapes: [
          {
            form: "ball",
            at: [0.5, 0.3, -0.1],
            size: [0.7, 0.6, 0.95],
            color: "7a3d14",
          },
        ],
      },
      {
        bone: "Tail",
        kind: "soft",
        shapes: [
          {
            form: "tube",
            path: [
              [0, 1, 0.8, 0.5],
              [0, 1.4, 1.5, 0.8],
              [0, 2.2, 1.9, 0.3],
            ],
            color: ["ff9d3c", "fff0d4"],
          },
        ],
      },
    ],
    tris: 2600,
  },
} satisfies { figure: Recipe };

/** What a schema cannot say. Empty means it can be sculpted. */
export function recipeProblems(name: string, value: unknown): string[] {
  const parsed = Recipe.safeParse(value);
  if (!parsed.success)
    return parsed.error.issues
      .slice(0, 6)
      .map((i) => `Figure ${name}: ${i.path.join(".")} ${i.message}`);
  const { bones, pieces, moves } = parsed.data;
  const out: string[] = [];
  const people = pieces.filter((p) => p.kind === "person");
  const known = new Set([
    ...Object.keys(bones),
    ...(people.length ? ["Body", "Head", "ArmL", "LegL", "ShinL"] : []),
  ]);
  if (people.length > 1)
    out.push(`Figure ${name}: one person each, two are two figures`);
  for (const b of [...known])
    if (b.endsWith("L")) known.add(b.slice(0, -1) + "R");
  for (const [b, v] of Object.entries(bones)) {
    let at: string | undefined = v.parent;
    for (let i = 0; at; i++) {
      if (!bones[at]) out.push(`Figure ${name}: bone ${b} hangs on nothing`);
      if (!bones[at] || i > 12) break;
      if (at === b) out.push(`Figure ${name}: bone ${b} hangs on itself`);
      at = bones[at].parent;
    }
  }
  const shell = pieces.some((p) => p.kind === "shell");
  pieces.forEach((p, i) => {
    const where = `Figure ${name}: piece ${i + 1}`;
    if (p.kind === "person") {
      const has = (...all: string[]) =>
        p.wear.some((w) => all.includes(w.wear));
      if (!has("trousers", "jeans", "shorts", "skirt", "dress"))
        out.push(`${where} wears nothing on the legs`);
      if (
        !has(
          "jacket",
          "coat",
          "uniform",
          "hoodie",
          "sweater",
          "tee",
          "shirt",
          "blouse",
          "dress",
        )
      )
        out.push(`${where} wears nothing above`);
      return;
    }
    if (!known.has(p.bone) && !(shell && p.bone === "Shell"))
      out.push(`${where} sits on the unknown bone ${p.bone}`);
    for (const s of p.kind === "soft" ? p.shapes : []) {
      if (
        s.form === "tube" ? !s.path : s.form === "leaf" ? !s.outline : !s.size
      )
        out.push(
          `${where}: ${s.form} needs ${s.form === "tube" ? "path" : s.form === "leaf" ? "outline" : "size"}`,
        );
    }
    if (p.kind === "soft" && p.shapes.every((s) => s.cut))
      out.push(`${where} only takes away`);
    for (const c of p.kind === "soft" || p.kind === "shell"
      ? (p.paints ?? [])
      : [])
      if (
        c.paint === "patch"
          ? !c.size
          : c.paint === "dots"
            ? !(c.size && c.count && c.wide)
            : !c.wide
      )
        out.push(
          `${where}: ${c.paint} needs ${c.paint === "patch" ? "size" : c.paint === "dots" ? "size, count and wide" : "wide"}`,
        );
  });
  for (const m of moves ?? [])
    if (!known.has(m.bone))
      out.push(`Figure ${name}: a habit moves the unknown bone ${m.bone}`);
  return out;
}

// From lines to a recipe ---------------------------------------------------
type Part = {
  form: string;
  at: V;
  size: V;
  color: string;
  material: string;
  tilt: V;
  i: number;
};
const partOf = (text: Line, i: number): Part => {
  const [form, at, size, color, material, tilt] = text.split("|");
  const three = (v: string) => v.split(",").map(Number) as V;
  return {
    form: meantForm(form, three(size)),
    at: three(at),
    size: three(size),
    color,
    material,
    tilt: tilt ? three(tilt) : [0, 0, 0],
    i: i + 1,
  };
};
const light = (c: string) =>
  [0, 2, 4].reduce(
    (v, k, j) =>
      v + (parseInt(c.slice(k, k + 2), 16) / 255) * [0.3, 0.59, 0.11][j],
    0,
  );
const mixed = (a: string, b: string, t: number) =>
  [0, 2, 4]
    .map((k) => {
      const [p, q] = [a, b].map((c) => parseInt(c.slice(k, k + 2), 16));
      return Math.round(Math.max(0, Math.min(255, p + (q - p) * t)))
        .toString(16)
        .padStart(2, "0");
    })
    .join("");
/** Lit from above: a little darker below, a little warmer on top. */
const shaded = (c: string) =>
  light(c) < 0.12 || light(c) > 0.97
    ? c
    : [mixed(c, "2a1140", 0.16), c, mixed(c, "fff6d0", 0.2)];
const round = (p: Part) => p.form === "ball" || p.form === "egg";
const glows = (p: Part) =>
  ["Neon", "Glass", "Metal", "ForceField", "DiamondPlate"].includes(p.material);
const far = (a: V, b: V) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Share of the way from the middle of a ball to its skin, below 1 is inside. */
const depth = (at: V, m: Part) =>
  Math.hypot(...at.map((v, k) => ((v - m.at[k]) * 2) / m.size[k]));
const r2 = (v: number) => Math.round(v * 1000) / 1000 + 0;
const r3 = (v: V) => v.map(r2) as V;

type Joint = { name: string; from: number; to: number; at: V };
export const jointsOf = (limbs: string): Joint[] =>
  limbs.split(";").map((text) => {
    const [name, range, at] = text.trim().split(" ");
    const [from, to] = range.split("-").map(Number);
    return { name, from, to, at: at.split(",").map(Number) as V };
  });

/** Finds eyes: something very dark right in front of something white. */
function eyesOf(parts: Part[]) {
  const eyes: { white?: Part; dark: Part; all: Part[] }[] = [];
  const used = new Set<Part>();
  const whites = parts.filter(
    (p) => round(p) && p.color === "ffffff" && !glows(p),
  );
  const darks = parts.filter(
    (p) => round(p) && light(p.color) < 0.16 && !glows(p),
  );
  for (const dark of darks.sort((a, b) => b.size[1] - a.size[1])) {
    if (used.has(dark)) continue;
    const white = whites
      .filter((w) => !used.has(w) && w.size[1] > dark.size[1] * 1.05)
      .sort((a, b) => far(a.at, dark.at) - far(b.at, dark.at))[0];
    const near =
      white && far(white.at, dark.at) < Math.max(...white.size) * 0.75;
    const twin = darks.find(
      (o) =>
        o !== dark &&
        Math.abs(o.at[0] + dark.at[0]) <
          0.12 * Math.max(1, Math.abs(dark.at[0])) &&
        Math.abs(o.at[1] - dark.at[1]) < 0.1 &&
        Math.abs(o.size[1] - dark.size[1]) < 0.1,
    );
    if (!near && !twin) continue;
    const outer = near ? white : dark;
    // The small lights in an eye belong to it.
    const all = [
      ...(near ? [white] : []),
      dark,
      ...parts.filter(
        (p) =>
          p !== dark &&
          p !== outer &&
          !used.has(p) &&
          Math.max(...p.size) < Math.max(...outer.size) * 0.7 &&
          far(p.at, outer.at) < Math.max(...outer.size) * 0.8 &&
          (p.color === "ffffff" || light(p.color) < 0.16),
      ),
    ];
    all.forEach((p) => used.add(p));
    eyes.push({ white: near ? white : undefined, dark, all });
  }
  return { eyes, used };
}

/** Which part turns with which joint, for figures nobody described. */
function rigOf(parts: Part[], eyes: ReturnType<typeof eyesOf>) {
  const bones: Recipe["bones"] = {};
  const of = new Map<Part, string>();
  const low = (p: Part) => p.at[1] - p.size[1] / 2;
  const top = (p: Part) => p.at[1] + p.size[1] / 2;
  const tall = Math.max(...parts.map(top));
  const wide = Math.max(...parts.map((p) => Math.abs(p.at[0]) + p.size[0] / 2));
  bones.Body = { at: [0, r2(tall * 0.3), 0] };
  parts.forEach((p) => of.set(p, "Body"));
  if (!eyes.eyes.length) return { bones, of };
  const mass = (p: Part) => p.size[0] * p.size[1] * p.size[2];
  const solids = parts.filter(
    (p) => !eyes.used.has(p) && Math.min(...p.size) > tall * 0.12,
  );
  const trunk = [...solids].sort((a, b) => mass(b) - mass(a))[0];
  const face = eyes.eyes[0].white ?? eyes.eyes[0].dark;
  const head = [...solids].sort(
    (a, b) => Math.abs(depth(face.at, a) - 1) - Math.abs(depth(face.at, b) - 1),
  )[0];
  if (!trunk || !head) return { bones, of };
  const put = (name: string, list: Part[], at: V, parent = "Body") => {
    if (!list.length) return;
    bones[name] = { at: r3(at), ...(parent ? { parent } : {}) };
    list.forEach((p) => of.set(p, name));
  };
  const free = () => parts.filter((p) => of.get(p) === "Body" && p !== trunk);
  if (head !== trunk && head.at[1] > trunk.at[1]) {
    const neck =
      Math.max(low(head), Math.min(top(trunk), head.at[1])) - 0.05 * tall;
    put(
      "Head",
      free().filter(
        (p) =>
          p === head ||
          eyes.used.has(p) ||
          (depth(p.at, head) < 1.75 && p.at[1] > neck) ||
          (p.at[1] > head.at[1] && low(p) > neck),
      ),
      [head.at[0], neck, head.at[2] + head.size[2] * 0.12],
    );
  } else
    // The head is the body, its eyes and mouth stay on it.
    parts.filter((p) => eyes.used.has(p)).forEach((p) => of.set(p, "Body"));
  const pair = (
    name: string,
    list: Part[],
    joint: (l: Part[], s: number) => V,
    parent?: string,
  ) => {
    for (const s of [-1, 1]) {
      const own = list.filter((p) => Math.sign(p.at[0]) === s);
      if (own.length)
        put(name + (s < 0 ? "R" : "L"), own, joint(own, s), parent);
    }
  };
  const inner = (l: Part[], s: number): V => {
    const p = [...l].sort((a, b) => Math.abs(a.at[0]) - Math.abs(b.at[0]))[0];
    return [
      s * Math.max(0.05, Math.abs(p.at[0]) - p.size[0] * 0.35),
      p.at[1] + p.size[1] * 0.2,
      p.at[2],
    ];
  };
  const feet = free().filter(
    (p) =>
      !eyes.used.has(p) &&
      low(p) < tall * 0.12 &&
      top(p) < tall * 0.45 &&
      Math.abs(p.at[0]) > wide * 0.06 &&
      p.size[0] < wide * 1.1,
  );
  const hip = (l: Part[], s: number): V => {
    const p = [...l].sort((a, b) => top(b) - top(a))[0];
    return [s * Math.abs(p.at[0]), top(p) - p.size[1] * 0.1, p.at[2]];
  };
  const zs = feet.map((p) => p.at[2]);
  if (feet.length && Math.max(...zs) - Math.min(...zs) > trunk.size[2] * 0.45) {
    const middle = (Math.max(...zs) + Math.min(...zs)) / 2;
    pair(
      "LegF",
      feet.filter((p) => p.at[2] < middle),
      hip,
      "",
    );
    pair(
      "LegB",
      feet.filter((p) => p.at[2] >= middle),
      hip,
      "",
    );
  } else pair("Leg", feet, hip, "");
  const beside = free().filter(
    (p) =>
      !eyes.used.has(p) &&
      Math.abs(p.at[0]) + p.size[0] / 2 > trunk.size[0] * 0.52 &&
      Math.abs(p.at[0]) > trunk.size[0] * 0.33,
  );
  if (beside.length) {
    const reach = Math.max(
      ...beside.map((p) => Math.abs(p.at[0]) + p.size[0] / 2),
    );
    const flat = beside.filter(
      (p) => Math.min(...p.size) < Math.max(...p.size) * 0.3,
    ).length;
    pair(
      flat * 2 >= beside.length && reach > trunk.size[0] * 0.75
        ? "Wing"
        : "Arm",
      beside,
      inner,
    );
  }
  const behind = free().filter(
    (p) => p.at[2] > trunk.at[2] + trunk.size[2] * 0.42 && low(p) > tall * 0.04,
  );
  if (behind.length)
    put("Tail", behind, [
      0,
      behind[0].at[1],
      trunk.at[2] + trunk.size[2] * 0.42,
    ]);
  return { bones, of };
}

/**
 * The same thing, sculpted: round parts flow into each other, thin spots become
 * paint, blocks get soft edges, eyes get an iris and a light.
 */
export function recipeOf(lines: readonly Line[], limbs?: string): Recipe {
  const parts = lines.map(partOf);
  const eyes = eyesOf(parts);
  const alive = !!limbs || eyes.eyes.length > 0;
  let { bones, of } = rigOf(
    parts,
    alive ? eyes : { eyes: [], used: new Set() },
  );
  if (limbs) {
    const joints = jointsOf(limbs);
    const tall = Math.max(...parts.map((p) => p.at[1] + p.size[1] / 2));
    bones = {};
    for (const j of joints)
      bones[j.name] = {
        at: j.at,
        ...(j.name === "Body" ||
        /^Leg/.test(j.name) ||
        !joints.some((o) => o.name === "Body")
          ? {}
          : { parent: "Body" }),
      };
    bones.Body ??= { at: [0, r2(tall * 0.3), 0] };
    of = new Map(
      parts.map((p) => [
        p,
        joints.find((j) => p.i >= j.from && p.i <= j.to)?.name ?? "Body",
      ]),
    );
  }
  const pieces: Piece[] = [];
  const tall = Math.max(...parts.map((p) => p.at[1] + p.size[1] / 2));
  const deepest = [...parts]
    .filter((p) => !eyes.used.has(p) && !glows(p))
    .sort(
      (a, b) =>
        b.size[0] * b.size[1] * b.size[2] - a.size[0] * a.size[1] * a.size[2],
    )[0];
  for (const bone of Object.keys(bones)) {
    const own = parts.filter((p) => of.get(p) === bone && !eyes.used.has(p));
    const masses = own.filter(
      (p) =>
        round(p) &&
        !glows(p) &&
        Math.min(...p.size) > Math.max(...p.size) * 0.34 &&
        Math.max(...p.size) > tall * 0.09,
    );
    const soft: Part[] = [];
    const paint: Part[] = [];
    const rest: Part[] = [];
    for (const p of own) {
      const inside = masses.some((m) => m !== p && depth(p.at, m) < 1.06);
      const thin = Math.min(...p.size) < Math.max(...p.size) * 0.38;
      if (
        round(p) &&
        !glows(p) &&
        inside &&
        (thin || Math.max(...p.size) < tall * 0.09)
      )
        paint.push(p);
      else if (round(p) && !glows(p) && alive) soft.push(p);
      else rest.push(p);
    }
    if (soft.length) {
      const reach = Math.max(...soft.map((p) => Math.max(...p.size)));
      pieces.push({
        bone,
        kind: "soft",
        cells: Math.round(Math.min(84, 40 + (reach / tall) * 44)),
        tris: Math.round(300 + 1700 * Math.min(1, reach / tall)),
        shapes: soft.map((p) => ({
          form: p.form as "ball" | "egg",
          at: p.at,
          size: p.size,
          tilt: p.tilt,
          color: shaded(p.color),
          melt: r2(Math.max(0.03, Math.min(...p.size) * 0.22)),
          edge: 3,
        })),
        ...(paint.length
          ? {
              paints: paint.slice(0, 16).map((p) => ({
                paint: "patch" as const,
                at: p.at,
                // Through the skin, however it has moved while it melted.
                size: p.size.map((v) => r2(Math.max(v, tall * 0.07))) as V,
                tilt: p.tilt,
                color: p.color,
              })),
            }
          : {}),
      });
    } else rest.push(...paint);
    for (const p of rest) {
      const material = (materials as readonly string[]).includes(p.material)
        ? (p.material as (typeof materials)[number])
        : p.material === "ForceField"
          ? "Glass"
          : "SmoothPlastic";
      const base = {
        bone,
        at: p.at,
        size: p.size,
        tilt: p.tilt,
        color: glows(p) ? p.color : shaded(p.color),
        ...(material === "SmoothPlastic" ? {} : { material }),
        ...(material === "Glass" ? { clear: 0.35 } : {}),
      };
      const small = Math.min(...p.size);
      if (round(p))
        pieces.push({
          bone,
          kind: "soft",
          material,
          ...(material === "Glass" ? { clear: 0.35 } : {}),
          cells: 22,
          tris: Math.max(
            60,
            Math.min(320, Math.round((Math.max(...p.size) / tall) * 900)),
          ),
          shapes: [
            {
              form: p.form as "ball" | "egg",
              at: p.at,
              size: p.size,
              tilt: p.tilt,
              color: base.color,
            },
          ],
        });
      else if (p.form.startsWith("round")) {
        // A lying post is an upright one, turned.
        const [w, h, d] = p.size;
        const lying = p.form === "roundX" ? 1 : p.form === "roundZ" ? 2 : 0;
        const turned = p.tilt.some((v) => v);
        if (lying && turned)
          pieces.push({
            ...base,
            kind: "block",
            round: r2(small * 0.3),
            steps: 3,
          });
        else
          pieces.push({
            ...base,
            kind: "can",
            size: lying === 1 ? [h, w, d] : lying === 2 ? [w, d, h] : p.size,
            tilt: lying === 1 ? [0, 0, 90] : lying === 2 ? [90, 0, 0] : p.tilt,
            round: r2(Math.max(0.01, small * 0.14)),
            sides: Math.max(...p.size) < tall * 0.12 ? 10 : 18,
          });
      } else if (p.form.startsWith("slope")) {
        const quarter = Number(p.form.slice(5));
        const [w, h, d] = p.size;
        pieces.push({
          ...base,
          kind: "wedge",
          size: quarter % 2 ? [d, h, w] : [w, h, d],
          tilt: p.tilt.some((v) => v)
            ? [p.tilt[0], p.tilt[1] - 90 * quarter, p.tilt[2]]
            : [0, -90 * quarter, 0],
          round: r2(Math.max(0.01, small * 0.1)),
        });
      } else
        pieces.push({
          ...base,
          kind: "block",
          round: r2(Math.max(0.01, Math.min(small * 0.24, 0.22))),
          steps: Math.max(...p.size) > tall * 0.2 ? 2 : 1,
        });
    }
  }
  for (const e of eyes.eyes) {
    const outer = e.white ?? e.dark;
    const tone = deepest?.color ?? "3b6fff";
    const [x, y, z] = outer.at;
    pieces.push({
      bone: of.get(outer) ?? "Body",
      kind: "eye",
      at: [x, y, r2(z - outer.size[2] * 0.2)],
      size: [
        outer.size[0],
        outer.size[1],
        r2(Math.min(0.12, outer.size[0] * 0.12)),
      ],
      tilt: [0, r2(-Math.sign(x) * Math.min(26, Math.abs(x) * 14)), 0],
      ...(e.white
        ? {
            iris: mixed(tone, "1a2a8a", 0.55),
            pupil: r2(
              Math.min(0.8, Math.max(0.5, e.dark.size[1] / outer.size[1])),
            ),
          }
        : { look: "bead" as const, dark: e.dark.color }),
    });
  }
  return {
    bones,
    pieces: pieces.slice(0, 70),
    tris: alive ? 2400 : 1200,
    ...(alive ? {} : { stiff: true }),
  };
}

/** Somebody from afar, or where meshes are not allowed. */
function roughPerson(p: Person): { bone: string; line: Line }[] {
  const k = (p.tall ?? 5.6) / 5.6;
  const sit = p.pose === "sit" || p.pose === "drive";
  const dy = sit ? -0.76 : 0;
  const w = 0.84 * (0.6 + 0.4 * (p.wide ?? 1));
  const worn = (...all: string[]) => p.wear.find((o) => all.includes(o.wear));
  const top =
    worn("jacket", "coat", "uniform") ??
    worn("hoodie", "sweater", "tee", "shirt", "blouse", "dress");
  const low = worn("trousers", "jeans", "shorts", "skirt", "dress");
  const shoe = worn("shoes", "sneakers", "boots", "heels")?.color ?? "22262d";
  const above = top?.color ?? "5a6472";
  const below = low?.color ?? "2c3442";
  const out: { bone: string; line: Line }[] = [];
  const add = (bone: string, form: string, at: V, size: V, color: string) =>
    out.push({
      bone,
      line: line(
        form as Parameters<typeof line>[0],
        at.map((v) => v * k) as V,
        size.map((v) => v * k) as V,
        color,
        "SmoothPlastic",
      ),
    });
  // The same character in plain blocks: what a player sees without meshes.
  add("Body", "box", [0, 3.2 + dy, 0], [w * 2, 2, 0.9], above);
  add("Body", "box", [0, 2.3 + dy, 0], [w * 2 + 0.03, 0.24, 0.93], below);
  add("Head", "round", [0, 4.88 + dy, 0], [1.2, 1.24, 1.2], p.skin);
  for (const s of [1, -1]) {
    add(
      "Head",
      "box",
      [s * 0.18, 4.96 + dy, -0.58],
      [0.12, 0.21, 0.06],
      "17161a",
    );
  }
  add("Head", "box", [0, 4.64 + dy, -0.59], [0.24, 0.04, 0.04], "4a2420");
  const hair = p.hair && p.hair.cut !== "bald" ? p.hair : undefined;
  if (hair) {
    add("Head", "round", [0, 5.38 + dy, 0.03], [1.3, 0.38, 1.3], hair.color);
    const long = ["long", "waves", "bob", "curly"].includes(hair.cut);
    add(
      "Head",
      "box",
      [0, (long ? 4.7 : 5) + dy, 0.5],
      [1.16, long ? 1.4 : 0.8, 0.34],
      hair.color,
    );
  }
  if (p.hat) {
    add("Head", "round", [0, 5.56 + dy, 0.02], [1.4, 0.42, 1.4], p.hat.color);
    if (p.hat.kind !== "beanie")
      add("Head", "box", [0, 5.36 + dy, -0.76], [0.8, 0.07, 0.5], p.hat.color);
  }
  if (p.beard && p.hair)
    add("Head", "box", [0, 4.5 + dy, -0.42], [0.9, 0.34, 0.44], p.hair.color);
  const bare = top?.wear === "tee" || !top;
  for (const s of [1, -1]) {
    const side = s > 0 ? "L" : "R";
    const x = s * (w + 0.37);
    add("Arm" + side, "box", [x, 3.72 + dy, 0], [0.7, 0.9, 0.72], above);
    add(
      "Arm" + side,
      "box",
      [x, 2.86 + dy, -0.02],
      [0.67, 0.84, 0.7],
      bare ? p.skin : above,
    );
    add("Arm" + side, "box", [x, 2.28 + dy, -0.04], [0.56, 0.36, 0.5], p.skin);
    const leg = s * (w / 2 + 0.005);
    if (sit) {
      add("Leg" + side, "box", [leg, 1.8, -0.45], [w - 0.03, 0.74, 1.6], below);
      add("Leg" + side, "box", [leg, 0.9, -1.2], [w - 0.05, 1.5, 0.7], below);
      add("Leg" + side, "box", [leg, 0.14, -1.35], [w, 0.28, 0.96], shoe);
    } else {
      add("Leg" + side, "box", [leg, 1.25, 0], [w - 0.03, 1.95, 0.84], below);
      add("Leg" + side, "box", [leg, 0.14, -0.12], [w, 0.28, 1], shoe);
    }
  }
  return out;
}
/** Where a person turns, the same places scripts/blocky.py uses. */
const jointsOfPerson = (p: Person): Recipe["bones"] => {
  const k = (p.tall ?? 5.6) / 5.6;
  const dy = p.pose === "sit" || p.pose === "drive" ? -0.76 : 0;
  const w = 0.84 * (0.6 + 0.4 * (p.wide ?? 1));
  const at = (x: number, y: number, z: number): V =>
    [x * k, (y + dy) * k, z * k].map(r2) as V;
  return {
    Body: { at: at(0, 2.5, 0) },
    Head: { at: at(0, 4.2, 0), parent: "Body" },
    ArmL: { at: at(w + 0.375, 3.86, 0), parent: "Body" },
    LegL: { at: at(w / 2, 2.3, 0) },
  };
};

/** The other way round: parts for wherever meshes are not allowed. */
export const linesOf = (recipe: Recipe): Line[] => partsWithLimbs(recipe).lines;
/** The same parts sorted by bone, with the joints older systems move them by. */
export function partsWithLimbs(recipe: Recipe): {
  lines: Line[];
  limbs: string;
} {
  const all: { bone: string; line: Line }[] = [];
  let bone = "Body";
  const out = { push: (l: Line) => all.push({ bone, line: l }) };
  const first = (c?: string | string[]) =>
    Array.isArray(c) ? c[Math.floor(c.length / 2)] : (c ?? "ffffff");
  const legal = (m?: string) =>
    m === "Metal" || m === "Neon" || m === "Glass" ? m : "SmoothPlastic";
  const who = recipe.pieces.find((p) => p.kind === "person");
  if (who) {
    recipe = { ...recipe, bones: { ...jointsOfPerson(who), ...recipe.bones } };
    all.push(...roughPerson(who));
  }
  for (const p of recipe.pieces) {
    if (p.kind === "person") continue;
    for (const s of p.mirror ? [1, -1] : [1]) {
      bone = s < 0 && p.bone.endsWith("L") ? p.bone.slice(0, -1) + "R" : p.bone;
      const at = (v: readonly number[] = [0, 0, 0]) => [v[0] * s, v[1], v[2]];
      const lean = (v?: V): V | undefined => v && [v[0], v[1] * s, v[2] * s];
      const m = legal(p.material);
      if (p.kind === "soft")
        for (const f of p.shapes) {
          if (f.cut) continue;
          const c = first(f.color);
          if (f.form === "tube")
            f.path!.forEach((q, i, all) => {
              const next = all[i + 1];
              if (!next) return;
              const wide = (q[3] + next[3]) / 2;
              const d = [next[0] - q[0], next[1] - q[1], next[2] - q[2]];
              const long = Math.hypot(...d);
              out.push(
                line(
                  "egg",
                  at([
                    (q[0] + next[0]) / 2,
                    (q[1] + next[1]) / 2,
                    (q[2] + next[2]) / 2,
                  ]),
                  [wide, long + wide * 0.7, wide],
                  c,
                  m,
                  [
                    (Math.atan2(Math.hypot(d[0], d[2]), d[1]) * 180) / Math.PI,
                    (Math.atan2(d[0] * s, d[2]) * 180) / Math.PI,
                    0,
                  ],
                ),
              );
            });
          else if (f.form === "leaf") {
            const xs = f.outline!.map((v) => v[0]);
            const ys = f.outline!.map((v) => v[1]);
            const [x0, x1, y0, y1] = [
              Math.min(...xs),
              Math.max(...xs),
              Math.min(...ys),
              Math.max(...ys),
            ];
            out.push(
              line(
                "egg",
                at([
                  (f.at?.[0] ?? 0) + (x0 + x1) / 2,
                  (f.at?.[1] ?? 0) + (y0 + y1) / 2,
                  f.at?.[2] ?? 0,
                ]),
                [x1 - x0, y1 - y0, f.thick ?? 0.2],
                c,
                m,
                lean(f.tilt),
              ),
            );
          } else if (f.form === "ring") {
            const [w, t] = f.size!;
            out.push(line("round", at(f.at), [w, t, w], c, m, lean(f.tilt)));
          } else
            out.push(
              line(
                f.form === "can" ? "round" : f.form,
                at(f.at),
                f.size!,
                c,
                m,
                lean(f.tilt),
              ),
            );
        }
      else if (p.kind === "eye") {
        out.push(
          line(
            "egg",
            at(p.at),
            [p.size[0], p.size[1], 0.3],
            p.look === "bead" ? (p.dark ?? "15131f") : "ffffff",
          ),
        );
        if (p.look !== "bead")
          out.push(
            line(
              "egg",
              at([p.at[0], p.at[1], p.at[2] - 0.12]),
              [p.size[0] * 0.6, p.size[1] * 0.66, 0.24],
              p.dark ?? "15131f",
            ),
          );
      } else if (p.kind === "hull") {
        // A few rough pieces along its length, without its openings.
        const [mx, my, mz] = p.at ?? [0, 0, 0];
        const R = p.tilt ? spin(p.tilt) : undefined;
        const cuts = Math.min(8, p.rings.length - 1);
        for (let i = 0; i < cuts; i++) {
          const [a, b] = [i, i + 1].map(
            (k) => p.rings[Math.round((k / cuts) * (p.rings.length - 1))],
          );
          const half = (k: number) => (a[k] + b[k]) / 2;
          const [up, down] = [half(3), half(4)];
          const size: V = [
            Math.max(0.05, half(2) * 2),
            Math.max(0.05, up + down),
            Math.max(0.05, b[0] - a[0]),
          ];
          const mid = [
            ((a[5] ?? 0) + (b[5] ?? 0)) / 2,
            half(1) + (up - down) / 2,
            half(0),
          ];
          const [x, y, z] = R
            ? [0, 1, 2].map(
                (r) =>
                  R[r * 3] * mid[0] +
                  R[r * 3 + 1] * mid[1] +
                  R[r * 3 + 2] * mid[2],
              )
            : mid;
          const flat =
            Math.max(size[0], size[1]) > Math.min(size[0], size[1]) * 2;
          out.push(
            line(
              flat ? "box" : "roundZ",
              at([mx + x, my + y, mz + z]),
              size,
              first(p.color),
              m,
              lean(p.tilt),
            ),
          );
        }
      } else if (p.kind === "lathe") {
        const wide = Math.max(...p.profile.map((v) => v[0])) * 2;
        const [a, b] = [p.profile[0][1], p.profile.at(-1)![1]];
        out.push(
          line(
            "round",
            at([
              p.at?.[0] ?? 0,
              (p.at?.[1] ?? 0) + (a + b) / 2,
              p.at?.[2] ?? 0,
            ]),
            [wide, Math.max(0.1, b - a), wide],
            first(p.color),
            m,
            lean(p.tilt),
          ),
        );
      } else
        out.push(
          line(
            p.kind === "shell"
              ? "egg"
              : p.kind === "can"
                ? "round"
                : p.kind === "wedge"
                  ? "slope0"
                  : "box",
            p.kind === "gem"
              ? at([p.at[0], p.at[1] + p.size[1] / 2, p.at[2]])
              : at(p.at),
            p.size,
            first(p.color),
            m,
            "tilt" in p ? lean(p.tilt) : undefined,
          ),
        );
    }
  }
  const twin = (name: string) => name.slice(0, -1) + "L";
  const at = (name: string): V => {
    const own = recipe.bones[name];
    if (own) return own.at;
    const [x, y, z] = recipe.bones[twin(name)]?.at ?? [0, 0, 0];
    return [-x, y, z];
  };
  const parent = (name: string) => {
    const up = recipe.bones[name]?.parent ?? recipe.bones[twin(name)]?.parent;
    return up && name.endsWith("R") && up.endsWith("L")
      ? up.slice(0, -1) + "R"
      : up;
  };
  // Older systems move one level of limbs: what hangs on a limb goes with it.
  const limb = (name: string): string => {
    const up = parent(name);
    return up && up !== "Body" ? limb(up) : name === "Shell" ? "Body" : name;
  };
  // Locks, folds and stitches are for the mesh. As parts only what one sees from
  // afar stays, and a thing that stands around dozens of times needs even less.
  const most = recipe.stiff ? 40 : 80;
  const right = all.filter((p) => pattern.test(p.line));
  const seen = (p: { line: Line }) => {
    const [a, b] = p.line
      .split("|")[2]
      .split(",")
      .map(Number)
      .sort((x, y) => y - x);
    return a * b;
  };
  const large = new Set(
    [...right].sort((a, b) => seen(b) - seen(a)).slice(0, most),
  );
  const kept = right.filter((p) => large.has(p));
  const names = [...new Set(kept.map((p) => limb(p.bone)))];
  const lines: Line[] = [];
  const limbs: string[] = [];
  for (const name of names) {
    const own = kept.filter((p) => limb(p.bone) === name);
    limbs.push(
      `${name.replace(/[^A-Za-z]/g, "")} ${lines.length + 1}-${lines.length + own.length} ${at(name).map(r2).join(",")}`,
    );
    lines.push(...own.map((p) => p.line));
  }
  return { lines, limbs: limbs.join(";") };
}

// Sculpting ----------------------------------------------------------------
export type Packed = {
  bones: [string, number, number, number, number][];
  meshes: {
    bone: number;
    faces: number;
    points: number;
    material: string;
    clear: number;
    low: number[];
    high: number[];
  }[];
  moves: unknown[];
  stiff: boolean;
  /** The arms already hold something or rest, so they hardly sway. */
  posed?: boolean;
  data: string;
};
/** Back to points and faces, for pictures of what the game would show. */
export function unpack(p: Packed) {
  const d = Buffer.from(p.data, "base64");
  let o = 0;
  const bones = Object.fromEntries(
    p.bones.map(([name, parent, ...at]) => [
      name,
      { at, ...(parent ? { parent: p.bones[parent - 1][0] } : {}) },
    ]),
  );
  const meshes = p.meshes.map((m) => {
    const at: number[] = [];
    const normal: number[] = [];
    const color: number[] = [];
    const faces: number[] = [];
    for (let i = 0; i < m.points; i++) {
      for (let k = 0; k < 3; k++, o += 2)
        at.push(
          m.low[k] + ((m.high[k] - m.low[k]) * d.readUInt16LE(o)) / 65535,
        );
      for (let k = 0; k < 3; k++) normal.push(d.readInt8(o++) / 127);
      for (let k = 0; k < 3; k++) color.push(d[o++]);
    }
    for (let i = 0; i < m.faces * 3; i++, o += 2) faces.push(d.readUInt16LE(o));
    const { material, clear } = m;
    return {
      bone: p.bones[m.bone - 1][0],
      material,
      clear,
      at,
      normal,
      color,
      faces,
    };
  });
  return { bones, meshes };
}
const script = fileURLToPath(new URL("../scripts/sculpt.py", import.meta.url));
const human = ["human.py", "blocky.py"].map((name) =>
  fileURLToPath(new URL(`../scripts/${name}`, import.meta.url)),
);
const shelf = () =>
  process.env.RISEBRICK_FIGURES ??
  fileURLToPath(new URL("../out/figures/", import.meta.url));
let tool: string | undefined;
let kit: string | undefined;
const keyOf = (recipe: Recipe) => {
  tool ??= readFileSync(script, "utf8");
  kit ??= human.map((file) => readFileSync(file, "utf8")).join("");
  return createHash("sha256")
    .update(tool)
    .update(recipe.pieces.some((p) => p.kind === "person") ? kit : "")
    .update(JSON.stringify(recipe))
    .digest("hex")
    .slice(0, 24);
};
export type Sculpted = { figures: Record<string, Packed>; missing?: string };
let absent: string | undefined;
/** Sculpts what is not on the shelf yet, a few at a time. */
export function sculptAll(
  recipes: Record<string, Recipe>,
  {
    python = process.env.RISEBRICK_PYTHON ?? "python3",
    jobs = Math.max(1, Math.min(3, availableParallelism() - 1)),
  } = {},
): Sculpted {
  const dir = shelf();
  const place = (name: string) => join(dir, keyOf(recipes[name]) + ".json");
  const open = Object.keys(recipes).filter((k) => !existsSync(place(k)));
  // A crowd is made in small groups: each one is kept as soon as it is done, and
  // twenty people do not share the time that is meant for a few.
  if (open.length > 4) {
    for (let i = 0; i < open.length; i += 4)
      sculptAll(
        Object.fromEntries(open.slice(i, i + 4).map((k) => [k, recipes[k]])),
        { python, jobs },
      );
    if (open.every((k) => existsSync(place(k))))
      return sculptAll(recipes, { python, jobs });
  }
  let missing = open.length ? absent : undefined;
  if (open.length && !missing) {
    mkdirSync(dir, { recursive: true });
    const work = mkdtempSync(join(tmpdir(), "figures-"));
    try {
      const [from, to] = [join(work, "in.json"), join(work, "out.json")];
      writeFileSync(
        from,
        JSON.stringify(Object.fromEntries(open.map((k) => [k, recipes[k]]))),
      );
      const run = spawnSync(
        python,
        [script, from, to, "--packed", "--jobs", String(jobs)],
        { encoding: "utf8", timeout: 900_000, maxBuffer: 1e8 },
      );
      if (run.error || /No module named '(bpy|numpy)'/.test(run.stderr))
        // Asking again would not bring it here.
        missing = absent = "Blender for Python (bpy) is not installed";
      else if (run.status !== 0)
        missing =
          run.stderr.trim().split("\n").at(-1) || "sculpting ended early";
      if (existsSync(to))
        for (const [k, v] of Object.entries(
          JSON.parse(readFileSync(to, "utf8")) as Record<string, Packed>,
        )) {
          // Whole or not at all, other builds read here too.
          const half = place(k) + "." + process.pid;
          writeFileSync(half, JSON.stringify(v));
          renameSync(half, place(k));
        }
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
  }
  return {
    figures: Object.fromEntries(
      Object.keys(recipes)
        .filter((k) => existsSync(place(k)))
        .map((k) => [k, JSON.parse(readFileSync(place(k), "utf8")) as Packed]),
    ),
    ...(missing ? { missing } : {}),
  };
}

// For a whole game ---------------------------------------------------------
type Wanted = { recipes: Record<string, Recipe>; drawn: number };
/** Only what was sculpted for this very game. Nothing is added or converted by itself. */
export function figuresOf(spec: GameSpec): Wanted {
  const recipes = (spec.world?.site?.figures ??
    spec.drawn?.figures ??
    {}) as Record<string, Recipe>;
  return { recipes, drawn: Object.keys(recipes).length };
}
export type Figures = {
  made: number;
  drawn: number;
  triangles: number;
  kilobytes: number;
  missing?: string;
};
const chunk = 180_000;
/** Puts the figures of a game into its project, next to its other data. */
/** Which models a system moves limb by limb, wherever in its settings that stands. */
export function limbsIn(settings: unknown, out: Record<string, string> = {}) {
  if (Array.isArray(settings)) for (const x of settings) limbsIn(x, out);
  else if (settings && typeof settings === "object") {
    const o = settings as Record<string, unknown>;
    if (typeof o.model === "string" && typeof o.limbs === "string" && o.limbs)
      out[o.model] = o.limbs;
    for (const x of Object.values(o)) limbsIn(x, out);
  }
  return out;
}
/** Which models drive or are moved about: what those systems name in their settings. */
export function drivenIn(settings: Record<string, unknown>) {
  const out = new Set<string>();
  const find = (v: unknown): void => {
    if (typeof v === "string") out.add(v);
    else if (v && typeof v === "object") Object.values(v).forEach(find);
  };
  for (const [id, own] of Object.entries(settings))
    if (
      /^(?:vehicle|custom|npc|player)\/|^world\/(?:traffic|movers|passing)$/.test(
        id,
      )
    )
      find(own);
  return out;
}
export function addFigures(
  spec: GameSpec,
  projectDir: string,
  joined: Record<string, Crafted> = {},
  settings: Record<string, unknown> = Object.fromEntries(
    spec.systems.map((s) => [s.id, s.config]),
  ),
): Figures {
  const { recipes, drawn } = figuresOf(spec);
  const { figures, missing } =
    process.env.RISEBRICK_FIGURES === "off"
      ? { figures: {}, missing: "switched off" }
      : sculptAll(recipes);
  // Everything nobody sculpted is made by the joiner from its own lines.
  const things: Record<string, Crafted> = {};
  const moved = limbsIn(settings);
  const driven = drivenIn(settings);
  if (process.env.RISEBRICK_FIGURES !== "off")
    for (const [name, lines] of Object.entries(
      spec.world?.site?.models ?? spec.drawn?.models ?? {},
    ))
      if (!figures[name] && craftable(lines))
        things[name] = moved[name]
          ? craftLimbs(blocksOf(lines), jointsOf(moved[name]))
          : (driven.has(name) ? craftRolling : craft)(blocksOf(lines));
  return {
    ...writeFigures(
      withLight({ ...things, ...joined, ...figures }),
      projectDir,
    ),
    drawn,
    ...(missing ? { missing } : {}),
  };
}
export function writeFigures(
  figures: Record<string, Packed>,
  projectDir: string,
) {
  const dir = join(projectDir, "src", "shared", "Figures");
  rmSync(dir, { recursive: true, force: true });
  const out = { made: 0, triangles: 0, kilobytes: 0 };
  for (const [name, { data, ...head }] of Object.entries(figures)) {
    mkdirSync(dir, { recursive: true });
    const parts = Math.ceil(data.length / chunk);
    writeFileSync(
      join(dir, name + ".json"),
      JSON.stringify({ ...head, parts }),
    );
    // Roblox keeps at most 200,000 letters in one value.
    for (let i = 0; i < parts; i++)
      writeFileSync(
        join(dir, `${name}_${i + 1}.txt`),
        data.slice(i * chunk, (i + 1) * chunk),
      );
    if (!name.endsWith("_far")) {
      out.made++;
      out.triangles += head.meshes.reduce((sum, m) => sum + m.faces, 0);
    }
    out.kilobytes += Math.round(data.length / 1024);
  }
  return out;
}
