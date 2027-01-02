/**
 * The sound list of a game: what one hears in every place, under the feet, at doors,
 * out of the main thing, from danger far and near, when something worked, and when it
 * is silent. Whoever knows this world describes what makes each sound, the engine
 * makes two or three versions of the important ones (src/synth.ts) and lays them out
 * for the owner, because no machine here can hear. No sound of anybody else is used.
 * Knows no genre.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import type { GameSpec } from "./spec.ts";
import { materials } from "./shapes.ts";
import { hear, Recipe, render, unlike, wav, type Heard } from "./synth.ts";

const line = (min: number, max: number) => z.string().trim().min(min).max(max);
/** Moments fx/feel already knows, with notes nobody made for this game. */
export const cues = [
  "tick",
  "step",
  "collect",
  "coins",
  "reward",
  "open",
  "gate",
  "lap",
  "finish",
  "fall",
  "deny",
  "hurt",
  "swing",
  "hit",
  "smash",
  "slam",
  "alert",
  "fail",
] as const;
/** The cues code asks for, also those it chooses on the spot: if hit then "collect" else "step". */
export const cuesOf = (source: string): string[] =>
  [...source.matchAll(/:Cue\([^,()]+,([^,{\n]*)/g)].flatMap((call) =>
    [...call[1].replace(/[=~]=\s*"[^"]*"/g, "").matchAll(/"(\w+)"/g)].map(
      (name) => name[1],
    ),
  );
const good = ["collect", "coins", "reward", "open", "gate", "lap", "finish"];
const bad = ["fall", "deny", "hurt", "fail"];
const Bind = z.discriminatedUnion("on", [
  z.strictObject({
    on: z.literal("ground").describe("Always there, a loop"),
    area: z.string().max(40).describe("Id of the area, empty for elsewhere"),
  }),
  z.strictObject({
    on: z.literal("steps"),
    materials: z.array(z.enum(materials)).max(8).describe("Empty: all others"),
  }),
  z.strictObject({
    on: z.literal("door"),
    kind: z.string().max(40).describe("Kind of door, empty for all"),
    open: z.boolean(),
  }),
  z.strictObject({
    on: z
      .literal("thing")
      .describe("Comes out of a thing all the time, a loop"),
    spot: line(1, 40).describe("Spot of the map"),
    reach: z.number().min(8).max(400),
  }),
  z.strictObject({
    on: z.literal("signal").describe("When a system reports something"),
    system: line(3, 60),
    signal: line(2, 40),
    reach: z.number().min(8).max(600),
  }),
  z.strictObject({
    on: z.literal("cue").describe("Instead of the notes everybody else has"),
    cue: z.enum(cues),
  }),
  z.strictObject({
    on: z.literal("far").describe("Danger is somewhere, a loop"),
  }),
  z.strictObject({ on: z.literal("near").describe("Danger is close, a loop") }),
]);
export const Sound = z.strictObject({
  name: z.string().regex(/^[A-Z][A-Za-z0-9]{1,29}$/),
  binds: z.array(Bind).min(1).max(4),
  loud: z.number().min(0.05).max(1),
  main: z
    .boolean()
    .describe("Belongs to the thing this game is about, exactly this or that"),
  hears: line(15, 200).describe(
    "What one hears and what it says to the player",
  ),
  takes: z
    .array(
      z.strictObject({
        idea: line(8, 160).describe("What is different about this version"),
        recipe: Recipe,
      }),
    )
    .min(1)
    .max(3)
    .describe("Important ones come in two or three that differ clearly"),
});
export const SoundList = z.strictObject({
  sounds: z.array(Sound).min(5).max(28),
  silence: z.strictObject({
    seconds: z.number().min(0).max(6),
    because: line(15, 200).describe("When everything stops and what that does"),
  }),
});
export type SoundList = z.infer<typeof SoundList>;
type One = SoundList["sounds"][number];

const spell = (error: z.ZodError) =>
  error.issues.map((i) => `${i.path.join(".") || "sounds"}: ${i.message}`);
const lasting = (s: One) =>
  s.binds.some((b) => ["ground", "thing", "far", "near"].includes(b.on));
const heavy = (s: One) =>
  s.main || s.binds.some((b) => ["ground", "far", "near"].includes(b.on));
const hunts = /^(?:npc\/(?:stalker|hunter|giant|foes))$/;

/** What this game has that one would have to hear. */
export function heardIn(spec: GameSpec) {
  const rooms = spec.world?.rooms.filter((r) => r.area) ?? [];
  const site = spec.world?.site;
  const floors = new Set<string>(site ? [site.ground.material] : []);
  const doors = new Set<string>();
  const spots: string[] = [];
  for (const r of rooms) {
    const b = (r.area as { building?: Record<string, unknown> }).building as
      | {
          rooms?: { material?: string; air?: boolean }[];
          doors?: { kind?: string }[];
          spots?: Record<string, unknown>;
        }
      | undefined;
    for (const room of b?.rooms ?? [])
      if (room.material) floors.add(room.material);
    for (const d of b?.doors ?? [])
      if (d.kind && !["arch", "curtain"].includes(d.kind)) doors.add(d.kind);
    spots.push(...Object.keys(b?.spots ?? {}));
    spots.push(
      ...Object.keys(
        (r.area as { spots?: Record<string, unknown> }).spots ?? {},
      ),
    );
  }
  const own = spec.custom
    .filter((m) => m.side === "server")
    .map((m) => ({
      system: "custom/" + m.name,
      signals: [
        ...new Set(
          [
            ...m.source.matchAll(
              /\b[A-Z]\w*\.([A-Z]\w*)\s*(?:=\s*[\w.]*signal[\w.]*\.new|:Fire\()/g,
            ),
          ].map((x) => x[1]),
        ),
      ],
    }));
  const used = new Set(
    spec.custom
      .flatMap((m) => cuesOf(m.source))
      .filter((c) => (cues as readonly string[]).includes(c)),
  );
  return {
    areas: rooms.map((r) => r.id),
    floors: [...floors],
    doors: [...doors],
    spots,
    signals: own.filter((o) => o.signals.length),
    cues: [...used],
    danger: spec.systems.some((s) => hunts.test(s.id)),
  };
}
export type Heardable = ReturnType<typeof heardIn>;

const measured = new Map<string, Heard>();
/** The finished sound of one version and what a machine can say about it. */
export function takeOf(
  s: One,
  k: number,
): { samples: Float32Array; heard: Heard } {
  const samples = render(s.takes[k].recipe, { loop: lasting(s) });
  return { samples, heard: hear(samples) };
}
const heardOf = (s: One, k: number) => {
  const id = keyOf(s, k);
  if (!measured.has(id)) measured.set(id, takeOf(s, k).heard);
  return measured.get(id)!;
};
/** Made of its recipe: the same sound is uploaded once, for all games. */
export const keyOf = (s: One, k: number) =>
  createHash("sha256")
    .update(JSON.stringify([Recipe.parse(s.takes[k].recipe), lasting(s)]))
    .digest("hex")
    .slice(0, 24);

/** What is wrong with a list, in words somebody can work with. */
export function soundGaps(list: SoundList, has: Heardable): string[] {
  const out: string[] = [];
  const of = <K extends z.infer<typeof Bind>["on"]>(on: K) =>
    list.sounds.flatMap((s) =>
      s.binds
        .filter(
          (b): b is Extract<z.infer<typeof Bind>, { on: K }> => b.on === on,
        )
        .map((bind) => ({ s, bind })),
    );
  const names = list.sounds.map((s) => s.name);
  for (const n of new Set(names.filter((n, i) => names.indexOf(n) !== i)))
    out.push(`${n}: two sounds carry this name`);
  // Everything one would have to hear.
  const grounds = of("ground").map((g) => g.bind.area);
  if (!grounds.includes("")) {
    const bare = has.areas.filter((a) => !grounds.includes(a));
    if (bare.length || !has.areas.length)
      out.push(
        `ground: nothing is heard in ${bare.join(", ") || "this world"}. Give it one, or one with an empty area for everywhere else`,
      );
  }
  if (
    has.areas.length > 2 &&
    new Set(of("ground").map((g) => g.s.name)).size < 2
  )
    out.push(
      `ground: ${has.areas.length} places sound the same. Give at least one of them its own`,
    );
  for (const g of of("ground"))
    if (g.bind.area && !has.areas.includes(g.bind.area))
      out.push(`${g.s.name}: there is no area ${g.bind.area}`);
  const steps = of("steps");
  if (!steps.some((s) => !s.bind.materials.length)) {
    const mute = has.floors.filter(
      (f) => !steps.some((s) => (s.bind.materials as string[]).includes(f)),
    );
    if (mute.length)
      out.push(`steps: one walks without a sound on ${mute.join(", ")}`);
  }
  if (has.floors.length > 1 && new Set(steps.map((s) => s.s.name)).size < 2)
    out.push(
      `steps: ${has.floors.join(" and ")} sound the same under the feet`,
    );
  if (has.doors.length)
    for (const open of [true, false])
      if (!of("door").some((d) => d.bind.open === open))
        out.push(`door: nobody hears a door ${open ? "open" : "shut"}`);
  if (!list.sounds.some((s) => s.main))
    out.push("main: nothing sounds like the thing this game is about");
  if (has.danger)
    for (const on of ["far", "near"] as const)
      if (!of(on).length)
        out.push(
          on === "far"
            ? "far: one does not hear danger before one sees it"
            : "near: danger that is close sounds like nothing",
        );
  if (has.danger && list.silence.seconds < 0.4)
    out.push("silence: danger needs a moment in which everything else stops");
  if (!of("cue").some((c) => good.includes(c.bind.cue)) && !of("signal").length)
    out.push("cue: nothing is heard when something worked");
  if (!of("cue").some((c) => bad.includes(c.bind.cue)))
    out.push("cue: nothing of its own is heard when something went wrong");
  const plain = has.cues.filter(
    (c) => !of("cue").some((x) => x.bind.cue === c),
  );
  if (plain.length)
    out.push(
      `cue: this game plays ${plain.join(", ")} and they still have the notes every other game has`,
    );
  // Only what is really there can make a sound.
  for (const t of of("thing"))
    if (!has.spots.includes(t.bind.spot))
      out.push(`${t.s.name}: the map has no spot ${t.bind.spot}`);
  for (const t of of("signal")) {
    const own = has.signals.find((x) => x.system === t.bind.system);
    if (
      t.bind.system.startsWith("custom/") &&
      !own?.signals.includes(t.bind.signal)
    )
      out.push(
        `${t.s.name}: ${t.bind.system} has no signal ${t.bind.signal}, it has ${own?.signals.join(", ") || "none"}`,
      );
  }
  // And what can be measured about sounds nobody has heard.
  for (const s of list.sounds) {
    if (heavy(s) && s.takes.length < 2)
      out.push(`${s.name}: an important sound comes in two or three versions`);
    s.takes.forEach((t, k) => {
      const h = heardOf(s, k);
      const at = `${s.name} ${k + 1}`;
      const say = (why: string) => out.push(`${at}: ${why}`);
      const kinds = new Set(t.recipe.layers.map((l) => l.make));
      if (
        kinds.size === 1 &&
        kinds.has("tone") &&
        (h.bare > 0.8 || t.recipe.layers.length < 2)
      )
        say("a bare tone, that is a beep and no thing of this world");
      if (h.phone < 0.1)
        say(
          `a phone plays ${Math.round(h.phone * 100)} % of it, everything lies below 300 Hz. Add something above it`,
        );
      if (h.loud < -27)
        say(`much too quiet between its peaks (${h.loud.toFixed(0)} dB)`);
      if (lasting(s) && h.seconds < 5)
        say(
          `a loop of ${h.seconds.toFixed(1)} s is heard as a loop, 8 s and more`,
        );
      if (s.binds.some((b) => b.on === "steps") && h.seconds > 1.2)
        say(`a step of ${h.seconds.toFixed(1)} s runs into the next one`);
      if (!lasting(s) && h.seconds > 9)
        say(`${h.seconds.toFixed(0)} s are too long`);
    });
    for (let a = 0; a < s.takes.length; a++)
      for (let b = a + 1; b < s.takes.length; b++)
        if (unlike(heardOf(s, a), heardOf(s, b)) < 0.2)
          out.push(
            `${s.name}: versions ${a + 1} and ${b + 1} sound nearly the same, there is nothing to choose`,
          );
  }
  for (let a = 0; a < list.sounds.length; a++)
    for (let b = a + 1; b < list.sounds.length; b++)
      if (unlike(heardOf(list.sounds[a], 0), heardOf(list.sounds[b], 0)) < 0.1)
        out.push(
          `${list.sounds[a].name} and ${list.sounds[b].name} sound the same, one cannot tell them apart`,
        );
  return out;
}
export function reviewSounds(answer: unknown, has: Heardable) {
  const parsed = SoundList.safeParse(answer);
  if (!parsed.success) return { findings: spell(parsed.error) };
  return { findings: soundGaps(parsed.data, has), sounds: parsed.data };
}

/** Puts the list into the game. The version the owner took, else the first. */
export function voiced<
  T extends { systems: { id: string; config?: Record<string, unknown> }[] },
>(spec: T, list: SoundList | undefined): T {
  if (!list) return spec;
  const rows = <K extends z.infer<typeof Bind>["on"], R>(
    on: K,
    row: (b: Extract<z.infer<typeof Bind>, { on: K }>) => R,
  ) =>
    list.sounds.flatMap((s) =>
      s.binds
        .filter(
          (b): b is Extract<z.infer<typeof Bind>, { on: K }> => b.on === on,
        )
        .map((b) => ({ ...row(b), key: s.name, loud: s.loud })),
    );
  const name = (on: "far" | "near") =>
    list.sounds.find((s) => s.binds.some((b) => b.on === on))?.name ?? "";
  const config = {
    grounds: rows("ground", (b) => ({ area: b.area })),
    steps: rows("steps", (b) => ({ materials: b.materials })),
    doors: rows("door", (b) => ({ kind: b.kind, open: b.open })),
    things: rows("thing", (b) => ({ spot: b.spot, reach: b.reach })),
    signals: rows("signal", (b) => ({
      system: b.system,
      signal: b.signal,
      reach: b.reach,
    })),
    cues: rows("cue", (b) => ({ cue: b.cue })),
    far: name("far"),
    near: name("near"),
    hush: list.silence.seconds,
  };
  return {
    ...spec,
    systems: [
      ...spec.systems.filter((s) => s.id !== "audio/scape"),
      { id: "audio/scape", config },
    ],
  };
}

export const soundsRequest = (
  spec: GameSpec,
  idea: unknown,
  sheet: unknown,
  last?: { answer: unknown; findings: string[] },
) => ({
  task: "Write the sound list of this game. Describe what makes each sound: what hits, rubs, blows, hums or falls in small pieces, of what it is made and how large. The engine makes the sounds out of that. Nobody has heard them yet, so describe real things and no effects.",
  rules: [
    "Close your eyes: where am I, what is under my feet, what is behind me. Everything one would hear there is in the list, nothing else.",
    "A ground has two or three layers that are never the same for long, and something small and far away now and then.",
    "A sound has a beginning, a body and an end: a latch before the hinge, the hinge before the wood.",
    "The main thing has the richest sound, one knows it with closed eyes and hears how far it has come.",
    "Danger far away is quiet and has a place. Danger close is felt in the body and covers other things. Before it notices somebody, everything else stops.",
    "Success and failure sound like this world, not like a game show.",
    "Every important sound comes in two or three versions that differ clearly: another thing, another size, another pace. A person will listen and take one.",
    "Phones play nothing below 300 Hz. What matters has something above it.",
    "Never a bare tone. Hums and horns get roughness, partials and air.",
  ],
  idea,
  ...(sheet ? { sheet } : {}),
  has: heardIn(spec),
  ...(last ?? {}),
  schema: z.toJSONSchema(SoundList, { io: "input" }),
});
export async function soundGame<T extends GameSpec>(
  spec: T,
  idea: unknown,
  sheet: unknown,
  ask: (data: unknown) => Promise<unknown>,
  before?: SoundList,
): Promise<{ spec: T; sounds?: SoundList; mute?: string[] }> {
  const has = heardIn(spec);
  if (before && !soundGaps(before, has).length)
    return { spec: voiced(spec, before), sounds: before };
  let last: { answer: unknown; findings: string[] } | undefined;
  for (let i = 0; i < 4; i++) {
    const answer = await ask(soundsRequest(spec, idea, sheet, last));
    const { findings, sounds } = reviewSounds(answer, has);
    if (!findings.length)
      return { spec: voiced(spec, sounds), sounds: sounds! };
    last = { answer, findings: findings.slice(0, 20) };
  }
  // Silence is not hidden: the game stays a draft with these reasons.
  return { spec, mute: last!.findings };
}

/** What every sound of a finished game needs. Empty when nothing is left to do. */
export function mute(spec: GameSpec): string[] {
  const scape = spec.systems.find((s) => s.id === "audio/scape");
  return scape
    ? []
    : [
        "This game has no sounds of its own, only the notes every other game has. It needs a sound list",
      ];
}

const told = (b: z.infer<typeof Bind>): string => {
  if (b.on === "ground") return b.area ? `Grund in ${b.area}` : "Grund überall";
  if (b.on === "steps")
    return `Schritte auf ${b.materials.join(", ") || "allem anderen"}`;
  if (b.on === "door") return `Tür ${b.open ? "auf" : "zu"} ${b.kind}`.trim();
  if (b.on === "thing") return `kommt aus ${b.spot}`;
  if (b.on === "signal")
    return `wenn ${b.system.replace("custom/", "")} „${b.signal}“ meldet`;
  if (b.on === "cue") return `bei „${b.cue}“`;
  return b.on === "far" ? "Gefahr weit weg" : "Gefahr ganz nah";
};
const esc = (t: string) =>
  t
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
/** As a small file where ffmpeg is there, else as it is. */
const small = (wav: Buffer) => {
  const run = spawnSync(
    "ffmpeg",
    "-loglevel error -i - -b:a 96k -f mp3 -".split(" "),
    { input: wav, maxBuffer: 1e8, timeout: 20_000 },
  );
  return run.status === 0 && run.stdout.length
    ? { data: run.stdout, type: "audio/mpeg" }
    : { data: wav, type: "audio/wav" };
};
/**
 * All versions as files and one page to listen to them. It holds the sounds itself,
 * so it can be opened anywhere.
 */
export function layOut(
  list: SoundList,
  dir: string,
  title: string,
  pack: (wav: Buffer) => { data: Buffer; type: string } = small,
): string {
  mkdirSync(dir, { recursive: true });
  const rows = list.sounds.map((s) => {
    const takes = s.takes.map((t, k) => {
      const { samples, heard } = takeOf(s, k);
      const { data, type } = pack(wav(samples));
      const file = `${s.name}-${k + 1}.${type === "audio/mpeg" ? "mp3" : "wav"}`;
      writeFileSync(join(dir, file), data);
      return `<li><p><b>${k + 1}.</b> ${esc(t.idea)} <span>${heard.seconds.toFixed(1)} s</span></p><audio controls preload="none"${lasting(s) ? " loop" : ""} src="data:${type};base64,${data.toString("base64")}"></audio></li>`;
    });
    return `<section${s.main ? ' class="main"' : ""}><h2>${esc(s.name)}</h2><p>${esc(s.hears)}</p><p class="when">${s.binds.map(told).map(esc).join(", ")}</p><ol>${takes.join("")}</ol></section>`;
  });
  const page = `<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Klänge: ${esc(title)}</title><style>
body{margin:0 auto;max-width:44rem;padding:1.5rem 1rem 4rem;background:#14161a;color:#eceae4;font:16px/1.5 system-ui,sans-serif}
h1{font-size:1.6rem;margin:0 0 .3rem}h2{font-size:1.1rem;margin:0}section{border-top:1px solid #333842;padding:1rem 0}
.main h2::after{content:" (das Wichtigste)";color:#d9b45a;font-weight:400}p{margin:.2rem 0}.when,span{color:#a3a8b2}
ol{list-style:none;padding:0;margin:.6rem 0 0}li{margin:.6rem 0}audio{width:100%;height:40px}</style>
<h1>Klänge für „${esc(title)}“</h1><p>Von der Engine erzeugt, ohne fremde Aufnahmen. Noch niemand hat sie gehört. Sag mir je Klang die Nummer, die du nimmst, oder „keiner“.</p><p class="when">Stille: ${list.silence.seconds} s. ${esc(list.silence.because)}</p>${rows.join("")}</html>`;
  const file = join(dir, "anhoeren.html");
  writeFileSync(file, page);
  return file;
}
/** Which version the owner took, by name. Nothing said: the first. */
export const picksIn = (dir: string): Record<string, number> => {
  const file = join(dir, "auswahl.json");
  return existsSync(file)
    ? z
        .record(z.string(), z.number().int().min(1).max(3))
        .parse(JSON.parse(readFileSync(file, "utf8")))
    : {};
};
/** Everything that has to be uploaded, one version of each. */
export const toUpload = (list: SoundList, picks: Record<string, number> = {}) =>
  list.sounds.map((s) => {
    const k = Math.min(s.takes.length, picks[s.name] ?? 1) - 1;
    return { name: s.name, key: keyOf(s, k), data: wav(takeOf(s, k).samples) };
  });
