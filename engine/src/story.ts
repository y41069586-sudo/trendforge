import { planOf, reached, type Plan } from "./building.ts";
import { loadLibrary, resolveConfig } from "./library.ts";
import { partsOf } from "./models.ts";
import { hull } from "./shapes.ts";
import type { GameSpec } from "./spec.ts";

/**
 * Reads a written story (library/story/chapters) next to its map before anybody
 * plays it: do the places exist, can the group get there with the doors as they
 * are at that moment, does everybody who speaks have a voice, does it end.
 */
const id = "story/chapters";
type Step = {
  system: string;
  signal: string;
  goes: string;
  kind: string;
  text: string;
  spots: string[];
  count: number;
  model: string;
  placed: string;
  notes: string[];
  at: string;
  order: string;
  choices: string[];
  right: number;
  seconds: number;
  wrong: string[];
  creatureWrong: string;
  say: string[];
  after: string[];
  scene: string;
  stage: string;
  close: string;
  closeStage: string;
  creature: string;
  creatureAt: string[];
  opens: string[];
  shuts: string[];
  unlocks: string[];
  on: string[];
  off: string[];
  back: string;
};
type Chapter = {
  title: string;
  model: string;
  area: string;
  spot: string;
  on: string[];
  steps: Step[];
  scares: {
    spot: string;
    kind: string;
    name: string;
    stage: string;
    say: string[];
    from: number;
    till: number;
  }[];
  props: { spot: string; model: string; from: number; till: number }[];
  finds: { spot: string; model: string; text: string }[];
};
export type Story = {
  chapters: Chapter[];
  strikes: number;
  strikeText: string[];
  caughtScene: string;
  fresh: string;
  win: {
    scene: string;
    stage: string;
    secret: string;
    secretStage: string;
  };
};
const config = <T>(spec: GameSpec, system: string): T | undefined => {
  const row = spec.systems.find((s) => s.id === system);
  const known = loadLibrary().get(system);
  return row && known
    ? (resolveConfig(known.config, row.config ?? {}, system) as T)
    : undefined;
};
export const storyOf = (spec: GameSpec) => config<Story>(spec, id);
/** Names of scenes the story starts, for whoever writes them. */
export function storyScenes(spec: GameSpec): Record<string, string> {
  const story = storyOf(spec);
  const out: Record<string, string> = {};
  if (!story) return out;
  const add = (name: string, when: string) => {
    if (name) out[name] = when;
  };
  story.chapters.forEach((c, i) => {
    c.steps.forEach((s, k) => {
      const where = `chapter ${i + 1} step ${k + 1} (${s.text || s.kind})`;
      add(s.scene, `before ${where}, stage at ${s.stage || "the player"}`);
      add(s.close, `after ${where}, stage at ${s.closeStage || "the player"}`);
    });
    for (const s of c.scares)
      if (s.kind === "scene")
        add(
          s.name,
          `surprise in chapter ${i + 1}, stage at ${s.stage || "the player"}`,
        );
  });
  add(
    story.caughtScene,
    "somebody is caught, stage at the player. {text} is what was taken",
  );
  add(story.win.scene, "the end, stage at " + story.win.stage);
  add(story.win.secret, "for whoever found everything");
  return out;
}

/**
 * How far a place with a height is from the nearest thing drawn in its area. A
 * coin on a table that was moved away would hang in the air (owner, 27.12.).
 */
export function apart(
  models: Record<string, readonly string[]>,
  set: readonly {
    model: string;
    at: readonly number[];
    y?: number;
    turn?: number;
    scale?: number;
  }[],
  [x, z, h]: readonly number[],
): number {
  let best = Infinity;
  for (const s of set) {
    const k = s.scale ?? 1;
    // Into the space of the piece: its front looks to -z, 90 turns it to +x.
    const t = ((s.turn ?? 0) * Math.PI) / 180;
    const [dx, dz] = [x - s.at[0], z - s.at[1]];
    if (Math.hypot(dx, dz) > 40) continue;
    const here = [
      (dx * Math.cos(t) + dz * Math.sin(t)) / k,
      (h - (s.y ?? 0)) / k,
      (-dx * Math.sin(t) + dz * Math.cos(t)) / k,
    ];
    for (const p of partsOf(models[s.model] ?? [])) {
      const half = hull(p).map((v) => v / 2);
      best = Math.min(
        best,
        k *
          Math.hypot(
            ...p.offset.map((v, i) =>
              Math.max(0, Math.abs(here[i] - v) - half[i]),
            ),
          ),
      );
    }
  }
  return best;
}

/** Everything that is wrong, or only what no map can put right. */
export function storyProblems(spec: GameSpec, written = false): string[] {
  const story = storyOf(spec);
  if (!story) return [];
  // What the author has to correct, and what whoever draws the map has to.
  const author: string[] = [];
  const out: string[] = [];
  const world = spec.world;
  const has = new Set([
    ...spec.systems.map((s) => s.id),
    ...spec.custom
      .filter((m) => m.side === "server")
      .map((m) => "custom/" + m.name),
  ]);
  if (!story.chapters.length) return ["story: it has no chapters"];
  const models = world?.site?.models ?? {};
  // Every named place with its area.
  const spots = new Map<string, { area: string; at: number[] }>();
  const plans = new Map<string, Plan>();
  const words = new Map<string, Set<string>>();
  const doors = new Map<string, { area: string; locked: boolean }>();
  for (const room of world?.rooms ?? []) {
    const a = room.area;
    if (!a) continue;
    for (const [name, at] of Object.entries({
      ...a.spots,
      ...a.building?.spots,
    }))
      spots.set(name, { area: room.id, at: at as number[] });
    if (!a.building) continue;
    plans.set(room.id, planOf(a.building, models, a.set ?? []));
    words.set(
      room.id,
      new Set(
        a.building.rooms.flatMap((r) => [r.id, ...(r.power ? [r.power] : [])]),
      ),
    );
    for (const d of a.building.doors)
      if (d.kind !== "arch" && d.kind !== "curtain") {
        if (doors.has(d.id)) out.push(`story: door ${d.id} exists twice`);
        doors.set(d.id, { area: room.id, locked: !!d.locked });
      }
  }
  const speakers = new Set(
    (
      config<{ speakers: { key: string }[] }>(spec, "audio/voice")?.speakers ??
      []
    ).map((s) => s.key),
  );
  const scenes = new Set(
    (
      config<{ scenes: { name: string }[] }>(spec, "fx/scenes")?.scenes ?? []
    ).map((s) => s.name),
  );
  const beast = has.has("npc/stalker");
  // Whoever hunts fits through every door and under every ceiling, or its head
  // stands in the lintel (owner, 27.12.).
  const hunter = config<{
    kind: { name: string; model: string; scale: number };
  }>(spec, "npc/stalker")?.kind;
  const tall =
    (hunter?.scale ?? 1) *
    Math.max(
      0,
      ...(world?.site?.models?.[hunter?.model ?? ""] ?? []).map((line) => {
        const [, at = "", size = ""] = line.split("|");
        return Number(at.split(",")[1]) + Number(size.split(",")[1]) / 2 || 0;
      }),
    );
  for (const r of world?.rooms ?? []) {
    const b = r.area?.building;
    if (!b || !tall) continue;
    const need = Math.ceil(tall + 1);
    const doors = b.doors.filter((d) => d.high < need);
    if (doors.length)
      author.push(
        `${r.id}: ${hunter?.name} is ${tall.toFixed(1)} tall and its head stands in the frame of ${doors.map((d) => d.id).join(", ")}; make these doors at least ${need} high, or the creature smaller`,
      );
    const low = b.rooms.filter((q) => (q.high ?? b.high) < tall + 3);
    if (low.length)
      author.push(
        `${r.id}: the ceiling of ${low.map((q) => q.id).join(", ")} is too low for ${hunter?.name}, at least ${Math.ceil(tall + 3)}`,
      );
  }
  // Areas that are one place, such as the halls of an airport: people walk on.
  const one = new Set(
    (world?.rooms ?? []).filter((r) => r.area?.adjoins).map((r) => r.id),
  );
  const together = (a: string, b: string) =>
    a === b || (one.has(a) && one.has(b));
  const drive = config<{ goal: string }>(spec, "vehicle/roadcar")?.goal;

  story.chapters.forEach((c, i) => {
    const here = `story, chapter ${i + 1}`;
    const place = (name: string, what: string) => {
      const s = spots.get(name);
      if (!s) out.push(`${what}: there is no spot ${name || "without a name"}`);
      return s;
    };
    const thing = (name: string, what: string) => {
      if (name && !models[name]) out.push(`${what}: no model ${name}`);
    };
    const lines = (list: string[], what: string) => {
      for (const text of list) {
        const who = /^([^:]+):\s*\S/.exec(text)?.[1];
        if (!who || !speakers.has(who))
          author.push(
            `${what}: "${text.slice(0, 40)}" needs a speaker of audio/voice in front, there is ${[...speakers].join(", ") || "none"}`,
          );
      }
    };
    const start = place(c.spot, here);
    thing(c.model, here);
    if (!c.steps.length) author.push(`${here} has no steps`);
    const lamps = (list: string[], what: string) => {
      for (const w of list)
        if (!words.get(c.area)?.has(w))
          out.push(`${what}: area ${c.area} has no lamps of the word ${w}`);
    };
    // Without an area nothing has lamps or doors, a story under the open sky.
    if (c.area && !plans.has(c.area))
      out.push(`${here}: area ${c.area} is no building`);
    lamps(c.on, here);
    // The doors as the group finds them, step by step.
    const shut = new Set(
      [...doors].filter(([, d]) => d.locked).map(([name]) => name),
    );
    let where = start;
    const open = (name: string) => !shut.has(name);
    const gets = (name: string, what: string) => {
      const to = spots.get(name);
      if (!to || !where) return;
      if (!together(to.area, where.area)) {
        author.push(
          `${what}: ${name} lies in ${to.area}, the group is in ${where.area}. Another area is another chapter, a step that goes there or a drive`,
        );
        return;
      }
      if (to.area !== where.area) return;
      const plan = plans.get(to.area);
      if (!plan) return;
      const free = reached(plan, where.at[0], where.at[1], open, 2);
      if (!free.has(to.at[0], to.at[1], 2))
        out.push(
          `${what}: nobody gets from ${Math.round(where.at[0])}, ${Math.round(where.at[1])} to ${name}, shut are ${[...shut].join(", ") || "no doors"}`,
        );
    };
    c.steps.forEach((s, k) => {
      const at = `${here}, step ${k + 1} (${s.kind})`;
      const need = ["reach", "use", "gather", "code", "choose"].includes(
        s.kind,
      );
      if (need && !s.spots.length) author.push(`${at}: it needs spots`);
      if (!s.text && !["talk", "watch", "wait"].includes(s.kind))
        author.push(`${at}: the task needs a text`);
      for (const [list, name] of [
        [s.opens, "opens"],
        [s.shuts, "shuts"],
        [s.unlocks, "unlocks"],
      ] as const)
        for (const d of list) {
          if (!doors.has(d)) out.push(`${at}: ${name} the unknown door ${d}`);
          if (name === "shuts") shut.add(d);
          else shut.delete(d);
        }
      lamps(s.on, at);
      lamps(s.off, at);
      for (const spot of s.spots) {
        place(spot, at);
        gets(spot, at);
      }
      if (s.kind === "wait" && !has.has(s.system))
        author.push(`${at}: there is no system ${s.system || "to wait for"}`);
      // A module of this game only calls what it has itself.
      const own = spec.custom.find(
        (m) => m.side === "server" && "custom/" + m.name === s.system,
      );
      if (
        s.kind === "wait" &&
        own &&
        !new RegExp(`\\bS\\.${s.signal}\\s*=|S\\[name\\]\\s*=`).test(own.source)
      )
        author.push(`${at}: ${s.system} has no signal ${s.signal}`);
      for (const spot of ["use", "gather", "code"].includes(s.kind)
        ? s.spots
        : []) {
        const to = spots.get(spot);
        const a = world?.rooms.find((r) => r.id === to?.area)?.area;
        // On walls things are hung, only what lies free needs a table.
        if (!to || !a || !(to.at[2] > 0) || a.building) continue;
        const far = apart(models, a.set ?? [], to.at);
        if (far > 1.3)
          out.push(
            `${at}: at ${spot} nothing is drawn, ${("thing" in s && String(s.thing)) || s.model || "the thing"} would hang in the air. The next piece is ${far === Infinity ? "nowhere near" : far.toFixed(1) + " studs away"}: put the place on its table, belt or desk`,
          );
      }
      if (s.goes) place(s.goes, at);
      if (s.stage) place(s.stage, at);
      if (s.closeStage) place(s.closeStage, at);
      if (s.back) {
        place(s.back, at);
        if (s.kind !== "wait") gets(s.back, at);
      }
      thing(s.model, at);
      thing(s.placed, at);
      lines([...s.say, ...s.after, ...s.wrong], at);
      if (s.kind === "talk" && !s.say.length)
        author.push(`${at}: nobody talks`);
      if (s.kind === "watch" && !s.scene)
        author.push(`${at}: there is no scene`);
      if (s.kind === "code") {
        place(s.at, at);
        gets(s.at, at);
        if (s.notes.length !== s.spots.length)
          author.push(`${at}: every spot needs a text in notes`);
        if (s.notes.some((n) => !n.includes("#")))
          author.push(`${at}: every note shows its digit as #`);
        if (!s.order) author.push(`${at}: order says in which order to type`);
      }
      if (
        s.kind === "choose" &&
        (s.choices.length !== s.spots.length || s.right > s.spots.length)
      )
        author.push(`${at}: choices and right have to fit the spots`);
      if (s.kind === "hide") {
        if (!beast) author.push(`${at}: without npc/stalker nobody comes`);
        if (s.creatureAt.length < 2)
          author.push(
            `${at}: creatureAt is the way it walks, at least two spots`,
          );
        const house = world?.rooms.find((r) => r.id === where?.area);
        const plan = where && plans.get(where.area);
        const free =
          plan && where && reached(plan, where.at[0], where.at[1], open, 2);
        const near = (house?.area?.building?.hides ?? []).filter((h) =>
          free?.has(h.at[0], h.at[1], 3),
        );
        if (near.length < 2)
          out.push(
            `${at}: at least two hiding places have to be in reach, there is ${near.length}`,
          );
        if (s.seconds < 8)
          author.push(`${at}: seconds gives at least 8 to find a place`);
      }
      if (["survive"].includes(s.kind) && s.seconds < 5)
        author.push(`${at}: seconds says how long`);
      if (!["keep", "away", "pass"].includes(s.creature)) {
        if (!beast)
          author.push(`${at}: the creature needs the system npc/stalker`);
        if (!s.creatureAt.length)
          author.push(`${at}: creatureAt says where it appears`);
      }
      for (const spot of [...s.creatureAt, s.creatureWrong].filter(Boolean)) {
        const to = place(spot, at);
        if (to && where && to.area !== where.area)
          out.push(
            `${at}: the creature appears in ${to.area}, nobody is there`,
          );
      }
      const last =
        s.kind === "code" ? s.at : need ? s.spots[s.spots.length - 1] : "";
      where = spots.get(last) ?? where;
      if (s.system === "vehicle/roadcar" && s.signal === "Arrived" && drive)
        where = spots.get(drive) ?? where;
      where = spots.get(s.goes) ?? where;
    });
    for (const s of c.scares) {
      const at = `${here}, surprise at ${s.spot}`;
      place(s.spot, at);
      if (s.stage) place(s.stage, at);
      if (s.kind === "scene" && !s.name) author.push(`${at}: name the scene`);
      if (s.kind === "slam" && !doors.has(s.name))
        out.push(`${at}: no door ${s.name}`);
      if (s.kind === "glimpse" && (!s.stage || !beast))
        author.push(`${at}: stage says where the creature stands`);
      lines(s.say, at);
    }
    for (const p of c.props) {
      const at = `${here}, ${p.model || "thing"} at ${p.spot}`;
      place(p.spot, at);
      if (!p.model) author.push(`${at}: it needs a model`);
      thing(p.model, at);
    }
    for (const f of c.finds) {
      const at = `${here}, thing to read at ${f.spot}`;
      place(f.spot, at);
      if (!f.model) author.push(`${at}: it needs a model`);
      thing(f.model, at);
    }
  });
  if (beast && story.strikeText.length < story.strikes)
    author.push(`story: strikeText needs ${story.strikes} lines`);
  // Scenes are written last, by the animator. Then every name has to be there.
  if (scenes.size)
    for (const [name, when] of Object.entries(storyScenes(spec)))
      if (!scenes.has(name))
        out.push(`story: the scene ${name} is missing, ${when}`);
  const lobby = config<{ places: { spot: string }[]; invite: string }>(
    spec,
    "core/departures",
  );
  for (const p of lobby?.places ?? [])
    if (!spots.has(p.spot)) out.push(`lobby: there is no spot ${p.spot}`);
  if (lobby?.invite && !spots.has(lobby.invite))
    out.push(`lobby: there is no spot ${lobby.invite}`);
  if (story.fresh && !spots.has(story.fresh))
    out.push(`story: there is no spot ${story.fresh}`);
  return [...new Set(written ? author : [...author, ...out])];
}

/** What a written story asks of its map, for whoever draws it. */
export function storyMap(systems: { id: string; config: unknown }[]) {
  const spec = { systems } as unknown as GameSpec;
  const story = storyOf(spec);
  const lobby = config<{ places: { spot: string }[]; invite: string }>(
    spec,
    "core/departures",
  );
  if (!story) return undefined;
  const places: Record<string, string> = {};
  const add = (name: string, use: string) => {
    if (name) places[name] = [places[name], use].filter(Boolean).join("; ");
  };
  for (const p of lobby?.places ?? [])
    add(
      p.spot,
      "start area: a group gathers here, 4 studs around it are free. Within 40 studs stands something of this game one can use while waiting, and nothing hides the place from where one arrives",
    );
  if (lobby) add(lobby.invite, "start area: friends are invited here");
  add(story.fresh, "start area: begin again from the first chapter");
  const chapters = story.chapters.map((c, i) => {
    add(c.spot, `${c.area}: chapter ${i + 1} begins, room for the group`);
    const doors = new Set<string>();
    c.steps.forEach((s, k) => {
      const at = `${c.area}: step ${i + 1}.${k + 1} ${s.kind}`;
      s.spots.forEach((n) => add(n, `${at} "${s.text}"`));
      add(s.at, `${at}, the keypad on a wall or box, 4 studs up`);
      add(s.stage, `${at}, middle of the scene ${s.scene}`);
      add(s.closeStage, `${at}, middle of the scene ${s.close}`);
      add(s.back, `${at}, the next try begins here`);
      add(s.goes, `${at}, everybody stands here afterwards`);
      s.creatureAt.forEach((n) => add(n, `${c.area}: the creature`));
      add(s.creatureWrong, `${c.area}: the creature after a wrong choice`);
      [...s.opens, ...s.shuts, ...s.unlocks].forEach((d) => doors.add(d));
    });
    for (const s of c.scares) {
      add(s.spot, `${c.area}: a surprise when somebody comes close`);
      add(s.stage, `${c.area}: where the surprise shows itself`);
      if (s.kind === "slam") doors.add(s.name);
    }
    for (const p of c.props)
      add(p.spot, `${c.area}: ${p.model} stands here from step ${p.from} on`);
    for (const f of c.finds)
      add(f.spot, `${c.area}: something to read lies here`);
    return {
      area: c.area,
      doors: [...doors],
      openedLater: [
        ...new Set(c.steps.flatMap((s) => [...s.opens, ...s.unlocks])),
      ],
      lamps: [
        ...new Set([...c.on, ...c.steps.flatMap((s) => [...s.on, ...s.off])]),
      ],
      steps: c.steps.map((s) => `${s.kind}: ${s.text}`),
    };
  });
  add(story.win.stage, "middle of the last scene");
  add(story.win.secretStage, "middle of the secret scene");
  return { chapters, places };
}
/** Numbers a plan may point at: steps done when a chapter ends, things to read. */
export function storyNumbers(
  systems: { id: string; config: unknown }[],
  key: string,
) {
  const story = storyOf({ systems } as unknown as GameSpec);
  let sum = 0;
  if (key === "steps")
    return story?.chapters.map((c) => (sum += c.steps.length));
  if (key === "finds")
    return story?.chapters.flatMap((c) => c.finds).map((_, i) => i + 1);
}
/** Models a story names beside the ones the map places. */
export function storyModels(systems: { id: string; config: unknown }[]) {
  const spec = { systems } as unknown as GameSpec;
  const story = storyOf(spec);
  const out: Record<string, string> = {};
  const add = (name: string, use: string) => {
    if (name) out[name] ??= use;
  };
  add(
    config<{ kind: { model: string } }>(spec, "npc/stalker")?.kind.model ?? "",
    "the creature, its figure is sculpted later: draw its size and colours",
  );
  add(
    config<{ figure: string }>(spec, "ui/loading")?.figure ?? "",
    "stands on the loading screen",
  );
  for (const c of story?.chapters ?? []) {
    add(c.model, "stands on the loading screen");
    for (const s of c.steps) {
      add(s.model, `players use it: ${s.text}`);
      add(s.placed, `appears once this is done: ${s.text}`);
    }
    for (const p of c.props) add(p.model, "stands there during some steps");
    for (const f of c.finds) add(f.model, "lies there to be read");
  }
  return out;
}

/** What somebody who writes a story has to know. Any genre, scary or not. */
export const storyRules = [
  "The game tells a story. It is system story/chapters: 3 to 5 chapters, each a task chain with a turn, a place of its own and a new thing to do, never the same step three times in a row. Read its config and that of audio/voice, core/departures, ui/loading, npc/stalker and fx/scenes with search_library before you write.",
  "Every step is one sentence somebody understands at once: what to do and where. The voice says why, the card says what, the thing itself glows. A new kind of step first comes without danger, then with danger, then as a surprise.",
  "Somebody speaks. Give the voice a name, a wish and a secret, and let it react to what players do. Lines are at most 14 words, spoken language, one thought. What people read on their own (letters, notes, signs) tells what the voice hides.",
  "One creature or adversary with one rule players can learn, name and use. It has a reason, a sound of its own that comes before it, and it changes once in the story when players feel safe.",
  "Fear rises in waves: quiet, a hint, a meeting, relief. The first ten minutes show it only from afar. At most one loud fright per three minutes, never one twice, never while somebody reads.",
  "Hiding needs at least two places in reach before the first hunt, and every hunt has a way out that a careful player sees.",
  "Being caught costs something people feel but not the evening: strikes, then friends can free one another. A step begins again, not the chapter.",
  "Scenes mark turns: arrival, first sight of the adversary, the discovery, the end. Under 20 seconds each, named in the story and written later by the animator.",
  "The start is a lobby in the mood of the story where players meet, step into something together and see who else comes. The end answers the question of the beginning, and shows something the players did.",
  "In numbers one round is one step. Goals may stand in story.steps (steps done when a chapter ends, added up) and story.finds (things read).",
];
/** What somebody who draws the map of a story has to know. */
export const buildingRules = [
  "Inside is drawn as an area with role building and the field building: rooms as rectangles in even studs that share walls, doors between them, windows only outside, lamps with a word that switches them, places to hide and named spots. The engine draws walls, frames, ceilings, doors and lamps, you furnish with set. turn is 0 and the front is -z.",
  "A yard, a square or an alley between houses is a room of the same building with air true: no ceiling, no walls, and whoever hunts or hides finds the way there. You draw what stands around it, fences and house fronts, with set. Rooms with air that touch lie open to each other.",
  "Give a building a plan somebody would really build: a hall that connects, rooms with a purpose of their own, a loop so nobody runs into a dead end, one large room as its heart, one long view down a corridor. Rooms are 14 to 60 studs, corridors at least 8 wide, ceilings high enough for whoever walks there.",
  "Furnish whole areas: a counter with till, bell, paper and stool, shelves along walls, racks in rows with aisles of 6 studs. Things stand at walls or in groups with a reason. Aisles, doors and spots stay free, the engine says what is blocked.",
  "Every spot of story.places has to exist by exactly that name in the area it names: [x, z], [x, z, studs above the floor] on a table or wall, or with degrees as fourth number, 0 looks to -z. A start area gets the spot Arrive, 25 to 40 studs in front of the places where groups leave, turned towards them.",
  "The material tells how a room is made: Fabric on the walls gives wallpaper with panels, rails and a cornice, Concrete and Brick a bare workshop, WoodPlanks on the floor boards, Wood parquet, Marble tiles, Fabric carpet. laid, print and joinery choose it by name. Neighbouring rooms differ in at least two of wall, floor and lamps.",
  "Hides are pieces of furniture somebody fits into: wardrobes, crates, curtains, 5 wide and 8 high, their front at -z turned into the room.",
  "Each chapter has its own area. Areas lie side by side with 40 studs between them, players are brought there by a loading screen.",
];
