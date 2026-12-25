/**
 * Lets whoever designs a game see it: pictures of the RUNNING game with its
 * interface, and what a critic says about them. Without the free tools for
 * pictures (bpy, Playwright) nothing is looked at and the report says so.
 */
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";
import { z } from "zod";
import type { Concept } from "./concept.ts";
import { pointsOf } from "./blueprint.ts";
import { fileURLToPath } from "node:url";
import { barRule, verdictsFor, type Bar } from "./bar.ts";
import type { GameSpec } from "./spec.ts";

const engineRoot = fileURLToPath(new URL("..", import.meta.url));
const run = promisify(execFile);
/** Rounds of changes after looking at it. More rarely makes it better. */
export const maxLooks = 2;
export type Picture = {
  name: string;
  shows: string;
  file: string;
  /** Everything in the world at this moment, to look at it from elsewhere. */
  scene?: string;
};
type Shot = {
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

/** Runs the exported game and takes the pictures, three at the same time. */
export async function photograph(
  place: string,
  spec: GameSpec,
  dir: string,
  /** Only the shots with these names. */
  only?: string[],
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
  const shots = shotsOf(spec).filter((s) => !only || only.includes(s.name));
  const pictures: Picture[] = [];
  // One run of the game serves everything that needs no launch.
  const groups = [
    shots.filter((s) => !s.zone),
    ...shots.filter((s) => s.zone).map((s) => [s]),
  ].filter((g) => g.length);
  const drawn: (() => Promise<void>)[] = [];
  const queue = groups.map((group, i) => async () => {
    const base = join(dir, `run${i}.json`);
    await run(
      "lune",
      [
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
    );
    for (const s of group)
      drawn.push(async () => {
        const seen = join(
          dir,
          `run${i}-${s.moment.replaceAll(/[:@]/g, "-")}.json`,
        );
        // A game may lack the window or area, then there is nothing to show.
        if (!existsSync(seen)) return;
        const file = join(dir, s.name + ".png");
        await run("node", ["scripts/frame.mjs", seen, file, "900"], {
          ...at,
          env: { ...process.env, SAMPLES: "8" },
        });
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
  const order = shots.map((s) => s.name);
  pictures.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
  if (!only) writeFileSync(list, JSON.stringify({ digest, pictures }));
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
      }),
    )
    .max(8),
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
) {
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
      ...verdictsFor("critic"),
      ...(bar?.hits.length
        ? [
            barRule,
            "beside: lay every picture next to the hits and say honestly which one a player would click. Wherever hits is the answer, a finding says what exactly lifts ours to their level: larger, more of it, stronger colour, more light, a clearer shape.",
          ]
        : []),
      "phone pictures: the two pale circles are the stick and the jump button Roblox puts there. Whatever a thumb has to read or press may not lie under them. top is no view of a player, it shows ways, gaps and empty corners.",
      "The pictures are previews. Light, avatars and fonts look different in Roblox, do not judge those.",
    ],
    idea,
    ids: {
      areas: spec.world?.rooms.map((r) => r.id),
      zones: site?.zones?.map((v) => v.name),
      models: Object.keys(site?.models ?? {}),
    },
    ...(bar?.hits.length
      ? { hits: bar.hits, measured: { hits: bar.look, ours: bar.ours } }
      : {}),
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
