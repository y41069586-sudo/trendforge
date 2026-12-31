/**
 * Lets whoever designs a game see it: pictures of the RUNNING game with its
 * interface, and what a critic says about them. Without the free tools for
 * pictures (bpy, Playwright) nothing is looked at and the report says so.
 */
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";
import { z } from "zod";
import { essenceFor } from "./essence.ts";
import { paint } from "./paint.ts";
import type { Concept } from "./concept.ts";
import { pointsOf } from "./blueprint.ts";
import { fileURLToPath } from "node:url";
import { barRule, verdicts, type Bar } from "./bar.ts";
import { stiff } from "./arranged.ts";
import { thingAt } from "./detail.ts";
import { runsOf } from "./moments.ts";
import type { GameSpec } from "./spec.ts";

const engineRoot = fileURLToPath(new URL("..", import.meta.url));
const run = promisify(execFile);
/** Rounds of changes after looking at it. More rarely makes it better. */
export const maxLooks = 3;
export type Picture = {
  name: string;
  shows: string;
  file: string;
  /** Everything in the world at this moment, to look at it from elsewhere. */
  scene?: string;
};
export type Shot = {
  name: string;
  shows: string;
  moment: string;
  zone?: number;
  /** Rarity of the find, otherwise chance decides. */
  tier?: number;
};

type Scene = { name: string; seconds: number; cast?: { model?: string }[] };
/** The scenes of whoever this game is about, at two moments each. */
function turns(spec: GameSpec): [Scene, number][] {
  const scenes = (spec.systems.find((s) => s.id === "fx/scenes")?.config
    ?.scenes ?? []) as Scene[];
  const seen = new Map<string, number>();
  for (const s of scenes)
    for (const m of new Set(s.cast?.map((c) => c.model ?? "")))
      if (m) seen.set(m, (seen.get(m) ?? 0) + 1);
  const [star] = [...seen].sort((a, b) => b[1] - a[1])[0] ?? [];
  return scenes
    .filter((s) => s.cast?.some((c) => c.model === star))
    .slice(0, 3)
    .flatMap((s) => [45, 85].map((share): [Scene, number] => [s, share]));
}

/**
 * What players see from close, with their own eyes: the seat of whoever steers
 * and the spots where a step of the story asks them to do something.
 */
export function closeShots(spec: GameSpec): Shot[] {
  const out: Shot[] = [];
  const deck = spec.systems.find((s) => s.id === "vehicle/deck")?.config;
  if (deck?.view === "inside" && deck.wheel)
    out.push({
      name: "seat",
      shows:
        "What whoever steers sees from the seat, most of the game is played in this picture",
      moment: `seat:${deck.wheel}`,
    });
  const seen = new Set<string>();
  const steps = (
    (spec.systems.find((s) => s.id === "story/chapters")?.config?.chapters ??
      []) as { steps?: { text?: string; spots?: string[] }[]; area?: string }[]
  ).flatMap((c) => (c.steps ?? []).map((s) => ({ ...s, area: c.area ?? "" })));
  const close = steps.flatMap(({ text = "", spots = [], area }) => {
    const [spot] = spots;
    if (!spot || seen.has(spot)) return [];
    seen.add(spot);
    const thing = thingAt(spec, area, spot);
    // Without a thing there is a door or a way, areas show those.
    return thing
      ? [
          {
            name: "at-" + spot,
            shows: `Players walk up to ${thing.flat ? spot : thing.name} here: "${text}"`,
            moment: atThing(spot, thing),
          },
        ]
      : [];
  });
  // Without a story people still walk up to things and use them.
  if (!close.length)
    for (const room of spec.world?.rooms ?? [])
      for (const spot of Object.keys(room.area?.spots ?? {})) {
        const thing = thingAt(spec, room.id, spot);
        if (!thing || close.some((s) => s.shows.includes(` ${thing.name} `)))
          continue;
        close.push({
          name: "at-" + spot,
          shows: `Players walk up to ${thing.name} here and use it`,
          moment: atThing(spot, thing),
        });
      }
  // Spread over the whole game when there are more than fit.
  const n = Math.min(maxClose, close.length);
  for (let i = 0; i < n; i++)
    out.push(close[Math.floor((i * close.length) / n)]);
  return out;
}
export const maxClose = 6;

/** From the side the thing lies on. What lies on the ground says nothing about it. */
const atThing = (spot: string, thing: { side: number; flat: boolean }) =>
  thing.flat ? `at:${spot}` : `at:${spot}@${thing.side}`;

/** Before anybody plays: the loading screen, the first picture, the lobby. */
function arrivalShots(spec: GameSpec): Shot[] {
  const has = (id: string) => spec.systems.find((s) => s.id === id);
  const out: Shot[] = [];
  const both = (name: string, shows: string, moment: string) =>
    out.push(
      { name, shows, moment },
      {
        name: "phone-" + name,
        shows: shows + ", on a small phone",
        moment: "phone:" + moment,
      },
    );
  if (has("ui/loading"))
    both("load", "What stands on the screen while the game loads", "load:50");
  if (has("ui/menu"))
    both(
      "front",
      "The first picture with its button, before anybody plays",
      "front",
    );
  const lobby = has("core/departures")?.config as
    | { places?: { spot: string; name: string }[] }
    | undefined;
  const [first] = lobby?.places ?? [];
  if (first)
    out.push({
      name: "lobby",
      shows: `The place ${first.name} in the lobby, where one starts`,
      moment: `at:${first.spot}`,
    });
  return out;
}
/** Buttons at things as they appear in the game, on the screen and on a phone. */
function buttonShots(spec: GameSpec): Shot[] {
  const chapters = (spec.systems.find((s) => s.id === "story/chapters")?.config
    ?.chapters ?? []) as {
    area?: string;
    steps?: { kind?: string; text?: string; spots?: string[] }[];
  }[];
  // Where one only has to arrive there is no button.
  const told = chapters.flatMap((c) =>
    (c.steps ?? [])
      .filter((s) => s.kind !== "reach")
      .flatMap((s) =>
        (s.spots ?? [])
          .slice(0, 1)
          .map((spot) => ({ spot, text: s.text ?? "", room: c.area ?? "" })),
      ),
  );
  const free = (spec.world?.rooms ?? []).flatMap((r) =>
    Object.keys(r.area?.spots ?? {})
      .filter((spot) => thingAt(spec, r.id, spot))
      .map((spot) => ({ spot, text: "", room: r.id })),
  );
  const seen = new Set<string>();
  return [...told, ...free]
    .filter(({ spot }) => !seen.has(spot) && seen.add(spot))
    .slice(0, maxButtons)
    .flatMap(({ spot, text, room }) => {
      // From the side the thing shows its front to.
      const thing = thingAt(spec, room, spot);
      const at = thing && !thing.flat ? `${spot}@${thing.side}` : spot;
      const shows = `The button at ${spot}${text ? `: "${text}"` : ""}`;
      return [
        { name: "touch-" + spot, shows, moment: "touch:" + at },
        {
          name: "phone-touch-" + spot,
          shows: shows + ", on a small phone",
          moment: "phone:touch:" + at,
        },
      ];
    });
}
export const maxButtons = 10;
/** Rooms with little light. Dark is a mood, whether one still finds the way shows here. */
function darkShots(spec: GameSpec): Shot[] {
  return (spec.world?.rooms ?? [])
    .flatMap((r) => {
      const b = r.area?.building;
      if (!b) return [];
      return b.rooms
        .filter((q) => (q.light ?? 1) <= dim || q.lamps === "none")
        .flatMap((q) => {
          const [x0, z0, x1, z1] = q.box;
          const inside = Object.entries(b.spots ?? {}).find(
            ([, [x, z]]) => x > x0 && x < x1 && z > z0 && z < z1,
          );
          return inside ? [{ room: q.id, spot: inside[0] }] : [];
        });
    })
    .slice(0, 6)
    .flatMap(({ room, spot }) => [
      {
        name: "dark-" + room,
        shows: `${room} has little light, seen from where one stands in it`,
        moment: "at:" + spot,
      },
      {
        name: "phone-dark-" + room,
        shows: `${room} on a small phone`,
        moment: "phone:at:" + spot,
      },
    ]);
}
const dim = 0.7;

/** Whether the game stands on a mechanic of its own. */
const invented = (spec: GameSpec) =>
  !!spec.world && !!spec.custom?.length && !spec.systems.some((s) => s.id === "player/launch");

/** What somebody has to have seen of a game before it is handed over. */
export function shotsOf(spec: GameSpec): Shot[] {
  const out: Shot[] = [
    {
      name: "start",
      shows: "The first look of a player who just joined, with the interface",
      moment: "play",
    },
    {
      name: "phone",
      shows: "The same first look on a small phone held sideways",
      moment: "phone:play",
    },
  ];
  // Floors that lie far apart look like nothing from above.
  if (
    spec.world?.rooms.length &&
    !spec.world.rooms.some((r) => r.area?.building)
  )
    out.push({
      name: "top",
      shows: "The whole map from above, ways and empty corners show here",
      moment: "top",
    });
  // The areas with the most in them, the start is seen already.
  const areas = (spec.world?.rooms ?? [])
    .filter((r) => r.area && r.area.role !== "start")
    .sort((a, b) => (b.area!.set?.length ?? 0) - (a.area!.set?.length ?? 0));
  const roles = new Set<string>();
  let floors = 0;
  for (const r of areas) {
    // Every floor of a building is a place of its own.
    if (r.area!.building) {
      if (++floors > 3) continue;
    } else if (roles.size >= 4 || roles.has(r.area!.role)) continue;
    roles.add(r.area!.role);
    out.push({
      name: "area-" + r.id,
      shows: `The area ${r.id} (${r.area!.role}) from its entrance`,
      moment: `area:${r.id}@${r.area!.turn}`,
    });
  }
  const buttons = buttonShots(spec);
  // The picture with the button shows the same thing and what one does there.
  const shown = new Set(buttons.map((b) => b.name.replace("touch-", "at-")));
  out.push(...closeShots(spec).filter((s) => !shown.has(s.name)));
  out.push(...arrivalShots(spec), ...buttons, ...darkShots(spec));
  for (const [scene, share] of turns(spec))
    out.push({
      name: `scene-${scene.name}-${share}`,
      shows: `The game's own scene ${scene.name}, ${share} percent into it`,
      moment: `scene:${scene.name}@${Math.round((scene.seconds * share) / 10)}`,
    });
  if (spec.systems.some((s) => s.id === "economy/shop"))
    out.push(
      { name: "shop", shows: "The shop window", moment: "window:Shop" },
      {
        name: "phone-shop",
        shows: "The shop window on a small phone",
        moment: "phone:window:Shop",
      },
    );
  const zones = spec.world?.site?.zones ?? [];
  // Without a launch the game's own scenario shows what players do in it.
  const n = (spec.scenarios ?? []).findIndex(
    (s) =>
      s.steps.filter((x) => ["go", "use", "touch"].includes(x.do)).length > 1,
  );
  if (
    spec.world &&
    !spec.systems.some((s) => s.id === "player/launch") &&
    n >= 0
  )
    for (const [tenths, when] of [
      [4, "right after it"],
      [18, "about two seconds later"],
      [34, "about three seconds later"],
    ] as const)
      out.push({
        name: "act-" + tenths,
        shows: `What players do here ("${spec.scenarios![n].name}"), ${when}`,
        moment: `act:${n + 1}@${tenths}`,
      });
  // A thing this game invented is only seen while somebody plays it.
  if (invented(spec) && !out.some((s) => /^(?:act-|at-|touch-)/.test(s.name)))
    for (const [second, asks] of [
      [4, "does one see at once what to do"],
      [12, "has the first thing worked out"],
      [24, "is it getting better or worse, and does one see it"],
      [40, "what the title promises has to be here to see by now, big and in the middle"],
      [60, "a second round has to look as complete as the first"],
    ] as const)
      out.push({
        name: `played-${second}`,
        shows: `Somebody who has never seen the game plays it, ${second} seconds after they came: ${asks}`,
        moment: `played:${second}`,
      });
  if (spec.systems.some((s) => s.id === "player/launch") && zones.length) {
    const some = [
      ...new Set(
        [0, 1 / 3, 2 / 3, 1].map((k) => Math.round(k * (zones.length - 1))),
      ),
    ];
    out.push({
      name: "flight",
      shows: "The camera during a launch",
      moment: "flight",
      zone: some[1] + 1,
    });
    for (const i of some)
      out.push({
        name: "zone-" + (i + 1),
        shows: `A find shows itself in zone ${zones[i].name}`,
        moment: "reveal",
        zone: i + 1,
      });
    // Whether strong looks stronger is only seen side by side.
    for (const tier of [1, 7])
      out.push({
        name: tier === 1 ? "find-weakest" : "find-strongest",
        shows: `The ${tier === 1 ? "most common" : "rarest"} find of the last zone shows itself`,
        moment: "reveal",
        zone: zones.length,
        tier,
      });
  }
  return out;
}
/** RISEBRICK_EYES=1 says that python3 has bpy and Playwright is there. */
export const canSee = () => process.env.RISEBRICK_EYES === "1";

/**
 * Looking is the rule, not a switch somebody has to know: where the tools are,
 * they are used. RISEBRICK_EYES=0 keeps them closed.
 */
export async function openEyes(): Promise<boolean> {
  if (process.env.RISEBRICK_EYES === undefined) {
    const there = async (command: string, args: string[]) =>
      run(command, args, { cwd: engineRoot, timeout: 60_000 }).then(
        () => true,
        () => false,
      );
    const [blender, browser] = await Promise.all([
      there(process.env.RISEBRICK_PYTHON ?? "python3", ["-c", "import bpy"]),
      there("node", ["-e", "require('playwright')"]),
    ]);
    process.env.RISEBRICK_EYES = blender && browser ? "1" : "0";
  }
  return canSee();
}

/** A drawing that ran out of memory works on its own a moment later. */
export const twice = <T>(job: () => Promise<T>): Promise<T> =>
  job().catch(() => job());

/** Runs the exported game and takes the pictures, three at the same time. */
export async function photograph(
  place: string,
  spec: GameSpec,
  dir: string,
  /** Only the shots with these names. */
  only?: string[],
  /** Moments nobody but the caller needs. */
  more: Shot[] = [],
): Promise<Picture[]> {
  if (!existsSync(place)) throw Error("No game to look at: " + place);
  mkdirSync(dir, { recursive: true });
  // The same game was looked at before: its pictures are still true.
  const list = join(dir, "pictures.json");
  const digest = createHash("sha256").update(readFileSync(place)).digest("hex");
  if (existsSync(list) && !only) {
    const old = JSON.parse(readFileSync(list, "utf8")) as {
      digest: string;
      pictures: Picture[];
    };
    if (old.digest === digest && old.pictures.every((p) => existsSync(p.file)))
      return old.pictures;
  }
  const at = { cwd: engineRoot, maxBuffer: 1 << 24, timeout: 240000 };
  const plan = join(dir, "spec.json");
  writeFileSync(plan, JSON.stringify(spec));
  const shots = [...shotsOf(spec), ...more].filter(
    (s) => !only || only.includes(s.name),
  );
  const pictures: Picture[] = [];
  // One run of the game serves everything that needs no launch.
  const groups = [
    ...runsOf(shots.filter((s) => !s.zone)),
    ...shots.filter((s) => s.zone).map((s) => [s]),
  ].filter((g) => g.length);
  const drawn: (() => Promise<void>)[] = [];
  let broken = "";
  const queue = groups.map((group, i) => async () => {
    const base = join(dir, `run${i}.json`);
    const told = group[0].moment.startsWith("hands:");
    const alone = group[0].moment.startsWith("played:");
    const played = told || alone;
    const reel = join(dir, `run${i}`);
    if (played) {
      rmSync(reel, { recursive: true, force: true });
      mkdirSync(reel);
    }
    await run(
      "lune",
      alone
        ? [
            "run",
            "scripts/stranger.luau",
            place,
            "2",
            "follow",
            "1",
            "0",
            "film",
            reel,
            "moments:" + group.map((s) => s.moment.split(":")[1]).join(","),
          ]
        : told
        ? [
            "run",
            "scripts/check-story.luau",
            place,
            "solo",
            "film",
            reel,
            "hands",
          ]
        : [
            "run",
            "scripts/live.luau",
            place,
            base,
            "3",
            group.map((s) => s.moment).join(","),
            String(group[0].zone ?? 1),
            "2.6",
          ],
      {
        ...at,
        env: {
          ...process.env,
          SPEC: plan,
          ...(group[0].tier ? { TIER: String(group[0].tier) } : {}),
        },
      },
    ).catch((error: Error & { stderr?: string }) => {
      // One moment that breaks must not cost the others their picture.
      broken = (error.stderr || error.message).trim().split("\n")[0];
    });
    for (const s of group)
      drawn.push(async () => {
        const seen = played
          ? join(reel, s.name + ".json")
          : join(dir, `run${i}-${s.moment.replaceAll(/[:@]/g, "-")}.json`);
        // A game may lack the window or area, then there is nothing to show.
        if (!existsSync(seen)) return;
        const file = join(dir, s.name + ".png");
        try {
          await twice(() => paint(seen, file, 900, 8));
        } catch (error) {
          // One picture that fails must not leave the whole game unseen.
          broken = (error as Error).message.trim().split("\n")[0];
          return;
        }
        pictures.push({ name: s.name, shows: s.shows, file, scene: seen });
      });
  });
  const work = async (jobs: (() => Promise<void>)[]) => {
    await Promise.all(
      Array.from({ length: 3 }, async () => {
        for (let job = jobs.shift(); job; job = jobs.shift()) await job();
      }),
    );
  };
  await work(queue);
  await work(drawn);
  if (broken && !pictures.length) throw Error(broken);
  const order = shots.map((s) => s.name);
  pictures.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
  if (!only && !broken)
    writeFileSync(list, JSON.stringify({ digest, pictures }));
  return pictures;
}

/** What is known after looking, for the next round. */
export type Looked<D> = {
  rounds: number;
  done: boolean;
  open: Critique["findings"];
  last?: { pictures: Picture[]; findings: Critique["findings"] };
  design?: D;
};
/**
 * What happens after a look: the version before comes back when the changes
 * made it worse, otherwise the musts are changed until the rounds are used up.
 */
export function afterLook<D>(
  looked: Looked<D>,
  now: D,
  pictures: Picture[],
  critique: Critique,
): { looked: Looked<D>; change: Critique["findings"]; design: D } {
  if (critique.better === "before" && looked.design)
    return {
      looked: { ...looked, done: true, open: looked.last!.findings },
      change: [],
      design: looked.design,
    };
  const musts = critique.findings.filter((f) => f.weight === "must");
  const done = !musts.length || looked.rounds >= maxLooks;
  return {
    looked: {
      rounds: looked.rounds,
      done,
      open: critique.findings,
      last: { pictures, findings: critique.findings },
      design: now,
    },
    change: done ? [] : musts,
    design: now,
  };
}

/** Rules a critic answers one by one, learned from what people did not like. */
export const taught = verdicts
  .filter((v) => v.for.includes("critic"))
  .map((v) => v.id);
const text = z.string().trim().min(12).max(400);
export const Critique = z.strictObject({
  /** Only from the second look on: which version is better as a whole. */
  better: z.enum(["now", "before"]).optional(),
  /** Every picture next to the hits, only when there are any. */
  beside: z
    .array(
      z.strictObject({
        picture: z.string(),
        stronger: z.enum(["ours", "equal", "hits"]),
        because: text,
      }),
    )
    .optional(),
  findings: z
    .array(
      z.strictObject({
        picture: z.string(),
        /** What is seen where in the picture. */
        seen: text,
        why: text,
        /** The exact change: which model, area or zone gets what. */
        change: text,
        weight: z.enum(["must", "nice"]),
        /** Who can mend it. Without a word it is the map. */
        part: z.enum(["map", "thing", "screen", "play"]).optional(),
        /** The model that is badly made itself, when part is thing. */
        thing: z.string().max(60).optional(),
      }),
    )
    .max(8),
  /** Every rule people taught us, held against the pictures one by one. */
  rules: z
    .array(
      z.strictObject({
        rule: z.string(),
        holds: z.enum(["yes", "no", "not here"]),
        picture: z.string(),
        seen: text,
      }),
    )
    .optional(),
});
export type Critique = z.infer<typeof Critique>;

/** What the game wants to be, for whoever judges its pictures. */
export type Idea = {
  title: string;
  pitch: string;
  look?: unknown;
  points?: unknown;
};
export const ideaOf = (c: Concept): Idea => ({
  title: c.title,
  pitch: c.pitch,
  look: c.look,
  points: pointsOf(c),
});
export function critiqueRequest(
  idea: Idea,
  spec: GameSpec,
  pictures: Picture[],
  before?: { pictures: Picture[]; findings: Critique["findings"] },
  bar?: Bar & { ours?: Bar["look"] },
  /** Every picture measured against the style sheet of the game. */
  page?: { numbers: unknown[]; off: string[] },
) {
  const stands = stiff(spec);
  const site = spec.world?.site;
  return {
    task: before
      ? "These are pictures of the game after the changes you asked for, with those from before. Say first which version is better as a whole, then what still has to change."
      : "You see this game for the first time. Look at every picture like a player who scrolls past a hundred games: what is this, what do I do, does it look like somebody cared? Name at most eight things that hurt most.",
    rules: [
      "Only what is really seen in a picture. Say where in it.",
      "must: empty, unclear, ugly, cut off, covered, two things in one place, words nobody can read, a thing that does not say what it is for, a landmark that misleads about what to do. nice: everything else.",
      "change names the model, area or zone by its id and what exactly it gets, so the level builder can do it without the picture.",
      "No finding is a good answer when nothing hurts.",
      "part says who can mend it. map: what stands where, ground, buildings, light. thing: a model is badly made itself, then thing is its name from models. screen: windows, texts, buttons and numbers on the screen. play: how something behaves.",
      "rules in your answer: hold every entry of learned against the pictures, one by one. yes names the picture that proves it. no needs a finding with weight must about it. not here only if this game has nothing of the kind.",
      ...(bar?.hits.length
        ? [
            barRule,
            "beside: lay every picture next to the hits and say honestly which one a player would click. Wherever hits is the answer, a finding says what exactly lifts ours to their level: larger, more of it, a clearer shape, better light, finer work, richer surroundings, within the own art direction.",
          ]
        : []),
      ...(page
        ? [
            "idea.look.sheet is the page this game was made from. Hold every picture against it: outlines, jobs of the colours, light, traces, the composed views, what never appears. About taste the sheet is right, not you.",
            "idea.look.sheet.art is the art direction. Judge two things apart from each other: how the game plays and what it offers to do, and how well this very look is done. Never ask for studs, thicker forms or louder colours because it is Roblox. Things that look like a toy although art is believable, wrong proportions of real things, flat empty surfaces and mixed fidelity are a must.",
            "page has the numbers: how much is black, how much each colour covers, strong colours of no line, calm surface. off is measured and true, every line of it is a finding, or say in because of another one why it is no fault of the game.",
          ]
        : []),
      ...(stands.length
        ? [
            "stands was measured on the map: things in rows and at right angles as nobody leaves them. Say as a finding which of them really are loose. What is built in, bolted down or lined up on purpose may stay.",
          ]
        : []),
      "phone pictures: the two pale circles are the stick and the jump button Roblox puts there. Whatever a thumb has to read or press may not lie under them. top is no view of a player, it shows ways, gaps and empty corners.",
      "The pictures are previews. Light, avatars and fonts look different in Roblox, do not judge those.",
    ],
    idea,
    ...essenceFor("critic"),
    learned: Object.fromEntries(
      verdicts
        .filter((v) => v.for.includes("critic"))
        .map((v) => [v.id, v.rule]),
    ),
    ids: {
      areas: spec.world?.rooms.map((r) => r.id),
      zones: site?.zones?.map((v) => v.name),
      models: Object.keys(site?.models ?? {}),
    },
    ...(bar?.hits.length
      ? { hits: bar.hits, measured: { hits: bar.look, ours: bar.ours } }
      : {}),
    ...(page ? { page } : {}),
    ...(stands.length ? { stands } : {}),
    pictures: pictures.map(({ name, shows, file }) => ({ name, shows, file })),
    ...(before
      ? { before: { pictures: before.pictures, findings: before.findings } }
      : {}),
    schema: z.toJSONSchema(Critique, { io: "input" }),
  };
}
export function reviewCritique(
  answer: unknown,
  pictures: Picture[],
  again: boolean,
  compared = false,
  /** Ids of the rules that have to be answered one by one. */
  rules: string[] = [],
  /** Models that can be sculpted anew. */
  models?: string[],
): { findings: string[]; critique?: Critique } {
  const parsed = Critique.safeParse(answer);
  if (!parsed.success)
    return {
      findings: parsed.error.issues.map(
        (i) => i.path.join(".") + ": " + i.message,
      ),
    };
  const names = pictures.map((p) => p.name);
  const findings = parsed.data.findings
    .filter((f) => !names.includes(f.picture))
    .map((f) => `There is no picture ${f.picture}`);
  if (again && !parsed.data.better)
    findings.push(
      "better: say whether this version or the one before is better",
    );
  for (const f of parsed.data.findings)
    if (f.part === "thing" && models && !models.includes(f.thing ?? ""))
      findings.push(
        `${f.picture}: part thing needs the name of the model, ${f.thing ?? "nothing"} is none`,
      );
  if (rules.length) {
    const said = parsed.data.rules ?? [];
    const open = rules.filter((r) => !said.some((s) => s.rule === r));
    if (open.length) findings.push(`rules: not answered: ${open.join(", ")}`);
    for (const s of said)
      if (s.holds !== "not here" && !names.includes(s.picture))
        findings.push(`rules ${s.rule}: there is no picture ${s.picture}`);
    // Whoever says a rule is broken has to say what to do about it.
    if (
      said.some((s) => s.holds === "no") &&
      !parsed.data.findings.some((f) => f.weight === "must")
    )
      findings.push(
        "findings: a rule does not hold, name as a must what changes that",
      );
  }
  if (compared) {
    const { beside = [], findings: found } = parsed.data;
    for (const p of pictures)
      if (!beside.some((b) => b.picture === p.name))
        findings.push(`beside: ${p.name} was not laid next to the hits`);
    // A weakness nobody can act on helps nobody.
    if (
      beside.some((b) => b.stronger === "hits") &&
      !found.some((f) => f.weight === "must")
    )
      findings.push(
        "findings: the hits look stronger in at least one picture, name as a must what changes that",
      );
  }
  return { findings, critique: parsed.data };
}
