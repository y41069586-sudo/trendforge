/**
 * Plays a finished game in the real Roblox Studio and says what happened.
 *
 * Everything else in this engine runs a rebuilt server without physics and
 * pictures. This here is the only check that sees the game itself. It talks to
 * the MCP server that Studio brings along, needs a computer with Studio on it
 * and somebody who is logged in, and works on a copy: nothing is saved,
 * uploaded or published.
 *
 *   npm run playtest -- <folder with game.rbxlx and spec.json>
 *
 * A report says `kind: "studio"` only when a Studio answered. Without one there
 * is no report at all, never one that looks like it.
 */
import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { type Tool, connect, consoleSummary, inspectFrame } from "./studio.ts";

const spot = z.tuple([z.number(), z.number(), z.number()]);
/** An empty table of Luau arrives as [] or {}. */
const list = <T extends z.ZodType>(row: T) =>
  z.array(row).or(z.record(z.string(), z.never()).transform(() => []));
export const Look = z.object({
  at: spot,
  health: z.number(),
  state: z.string(),
  speed: z.number(),
  seated: z.boolean(),
  seesSelf: z.boolean(),
  camera: spot,
  fps: z.number(),
  moving: z.number(),
  falling: z.number(),
  texts: list(z.string()),
  buttons: list(
    z.object({
      name: z.string(),
      at: z.tuple([z.number(), z.number()]),
      size: z.tuple([z.number(), z.number()]),
    }),
  ),
  covered: z.number(),
  prompts: list(
    z.object({
      say: z.string(),
      at: spot,
      far: z.number(),
      reach: z.number(),
      path: z.string(),
    }),
  ),
  stats: list(z.tuple([z.string(), z.string()])),
  safe: z.number(),
});
export type Look = z.infer<typeof Look>;
const Reply = z.object({
  look: Look,
  came: z.enum(["there", "stuck", "no way", "died"]).optional(),
  used: z.boolean().optional(),
});
export type Beat = {
  second: number;
  did: string;
  look: Look;
  came?: string;
  used?: boolean;
  picture?: string;
  /** Too dark, too bright or without any contrast. */
  hard?: boolean;
};
export type Found = {
  /** broken stops the player, weak spoils it, look needs eyes. */
  weight: "broken" | "weak" | "look";
  text: string;
  picture?: string;
};
export type Report = {
  /** Where it was played. Simulations carry another word, see `simulated`. */
  kind: "studio";
  place: string;
  minutes: number;
  beats: Beat[];
  console: { lines: number; flagged: number; messages: string[] };
  found: Found[];
  /** What nobody has looked at yet. A machine does not know whether it is fun. */
  open: string[];
};
/** What the rebuilt server found. It never may stand where a playtest is asked for. */
export const simulated = {
  kind: "simulated",
  says: "Played on a rebuilt server without physics, collision and graphics. This is no playtest.",
} as const;

type Call = (name: string, args: unknown) => Promise<unknown>;
type Studio = { tools(): Promise<Tool[]>; call: Call; close(): void };
const Content = z.object({
  content: z.array(
    z.object({
      type: z.string(),
      text: z.string().optional(),
      data: z.string().optional(),
      mimeType: z.string().optional(),
    }),
  ),
});
type Property = { type?: string; enum?: unknown[] };
/**
 * Names of arguments differ between versions of Studio, so they are read from
 * what this one offers. What cannot be told apart is said and never guessed.
 */
export function argumentsFor(
  tool: Tool,
  want: { studio?: string; model?: string; value?: string; on?: boolean },
): Record<string, unknown> {
  const props = (tool.inputSchema.properties ?? {}) as Record<string, Property>;
  const need = tool.inputSchema.required ?? [];
  const out: Record<string, unknown> = {};
  const set = (test: RegExp, value: unknown) => {
    const key =
      need.find((k) => test.test(k) && !(k in out)) ??
      Object.keys(props).find((k) => test.test(k) && !(k in out));
    if (key) out[key] = value;
    return key;
  };
  if (want.studio !== undefined) set(/studio_?id/i, want.studio);
  if (want.model !== undefined) {
    const key = Object.keys(props).find((k) => /data_?model/i.test(k));
    const allowed = key ? props[key].enum : undefined;
    const value =
      allowed?.find(
        (x) => String(x).toLowerCase() === want.model!.toLowerCase(),
      ) ?? want.model;
    if (key) out[key] = value;
  }
  if (want.value !== undefined)
    if (!set(/code|luau|script|source|path|file|place/i, want.value))
      throw Error(`${tool.name}: no argument takes the text`);
  if (want.on !== undefined) {
    const key = Object.keys(props).find(
      (k) => !(k in out) && /start|play|action|mode|state|run/i.test(k),
    );
    if (!key) throw Error(`${tool.name}: cannot tell start from stop`);
    const { type, enum: allowed } = props[key];
    const name = want.on ? /start|play|run/i : /stop|end|edit/i;
    out[key] =
      type === "boolean"
        ? want.on
        : (allowed?.find((x) => name.test(String(x))) ??
          (want.on ? "start" : "stop"));
  }
  const left = need.filter((k) => !(k in out));
  if (left.length)
    throw Error(
      `${tool.name} of this Studio also needs ${left.join(", ")}. The engine does not know what to put there`,
    );
  return out;
}

const script = () =>
  readFileSync(new URL("../scripts/studio/play.luau", import.meta.url), "utf8");
/** The text sent to the client, with what to do written into it. */
export const jobText = (job: unknown) =>
  script().replace(
    'local JOB = "{}"',
    () => `local JOB = ${JSON.stringify(JSON.stringify(job))}`,
  );

const same = (a: Look, b: Look) =>
  JSON.stringify([a.texts, a.stats, a.prompts.map((p) => p.say)]) ===
    JSON.stringify([b.texts, b.stats, b.prompts.map((p) => p.say)]) &&
  a.seated === b.seated &&
  Math.hypot(...a.at.map((v, i) => v - b.at[i])) < 2 &&
  Math.hypot(...a.camera.map((v, i) => v - b.camera[i])) < 4;

/** What a player would complain about. Says what is wrong, not what to build. */
export function complaints(
  beats: Beat[],
  messages: string[],
  fear = false,
): Found[] {
  const found: Found[] = [];
  const add = (weight: Found["weight"], text: string, beat?: Beat) => {
    if (!found.some((f) => f.text === text))
      found.push({
        weight,
        text,
        ...(beat?.picture ? { picture: beat.picture } : {}),
      });
  };
  for (const m of [...new Set(messages)].slice(0, 6))
    add("broken", "Studio reports an error while playing: " + m);
  const [first] = beats;
  const start = beats.filter((b) => b.second <= 12);
  if (first && !first.look.prompts.length && !first.look.buttons.length)
    add(
      "weak",
      "At the start nothing can be used within 220 studs and no button is on the screen",
      first,
    );
  for (const [i, b] of beats.entries()) {
    const l = b.look;
    if (l.health <= 0) add("broken", `${b.did}: the figure dies`, b);
    if (l.at[1] < -60 || (l.state === "Freefall" && l.speed > 90))
      add("broken", `${b.did}: the figure falls out of the world`, b);
    if (b.came === "stuck")
      add("broken", `${b.did}: the figure gets stuck on the way`, b);
    if (b.came === "no way")
      add("broken", `${b.did}: there is no way there on foot`, b);
    if (b.used === false)
      add("broken", `${b.did}: it cannot be used although it was offered`, b);
    if (b.used && i > 0 && same(l, beats[i - 1].look))
      add(
        "broken",
        `${b.did}: nothing happens, neither on the screen nor to the figure`,
        b,
      );
    if (l.fps < 30)
      add(
        "weak",
        `${b.did}: only ${l.fps} pictures a second on this computer`,
        b,
      );
    if (l.falling > 3)
      add(
        "broken",
        `${b.did}: ${l.falling} parts fall down that nobody holds, something was not fixed`,
        b,
      );
    if (b.hard && !fear)
      add("look", `${b.did}: the picture is too dark, too bright or grey`, b);
  }
  // A window over the middle is fine when somebody opened it.
  const stays = start.filter((b) => b.look.covered > 0.5);
  if (stays.length > 1 && stays.length === start.length)
    add(
      "broken",
      `Something covers ${Math.round(stays[0].look.covered * 100)} percent of the middle of the screen and does not go away during the first ${Math.round(start.at(-1)!.second)} seconds`,
      stays[0],
    );
  const still = beats.filter((b) => b.did.startsWith("stands still"));
  if (still.length && still.every((b) => b.look.moving === 0))
    add(
      "weak",
      "While the player stands still nothing around them moves at all",
      still[0],
    );
  return found.sort(
    (a, b) =>
      ["broken", "weak", "look"].indexOf(a.weight) -
      ["broken", "weak", "look"].indexOf(b.weight),
  );
}
/** Errors of the game itself, without accounts, chat and what Studio says of itself. */
export const errorsIn = (log: string) =>
  log
    .split("\n")
    .filter((l) =>
      /\b(?:ServerScriptService|ReplicatedStorage|StarterPlayer|PlayerScripts|StarterGui|PlayerGui|Workspace)\b.*:\d+/i.test(
        l,
      ),
    )
    .filter((l) =>
      /error|attempt to|nil|invalid|infinite yield|expected/i.test(l),
    )
    .map((l) =>
      l
        .replace(/Players\.[^.\s:]+/g, "Players.PLAYER")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 260),
    );

export async function playtest(
  folder: string,
  o: {
    studio: Studio;
    /** Things to use at most, the nearest first and never twice the same. */
    uses?: number;
    pause?: (ms: number) => Promise<unknown>;
    note?: (line: string) => void;
    fear?: boolean;
  },
): Promise<{ report: Report; dir: string }> {
  const source = join(folder, "game.rbxlx");
  if (!existsSync(source)) throw Error("There is no game.rbxlx in " + folder);
  const { studio, uses = 8, pause = sleep } = o;
  const print = createHash("sha256")
    .update(readFileSync(source))
    .digest("hex")
    .slice(0, 12);
  const dir = join(folder, "playtest", print);
  mkdirSync(dir, { recursive: true });
  // Never the original: whoever presses save in Studio would change the game.
  const place = resolve(dir, "copy.rbxlx");
  copyFileSync(source, place);
  const tools = await studio.tools();
  const tool = (name: string) => {
    const t = tools.find((x) => x.name === name);
    if (!t) throw Error(`This Studio has no ${name}, update Studio`);
    return t;
  };
  const run = async (name: string, want: Parameters<typeof argumentsFor>[1]) =>
    Content.parse(await studio.call(name, argumentsFor(tool(name), want)))
      .content;
  const textOf = (c: Awaited<ReturnType<typeof run>>) =>
    c.map((b) => b.text ?? "").join("\n");
  const ids = async () => [
    ...new Set(
      [
        ...textOf(await run("list_roblox_studios", {})).matchAll(
          /studio_?id"?\s*[:=]\s*"?([\w-]{4,})/gi,
        ),
      ].map((m) => m[1]),
    ),
  ];
  const [open] = await ids();
  if (!open)
    throw Error(
      "No Studio is open. Start Roblox Studio, log in and turn on Assistant, Manage MCP Servers, Enable Studio as MCP server",
    );
  await run("open_place", { studio: open, value: place });
  // Opening a place can give the window another number.
  const id = (await ids())[0] ?? open;
  const beats: Beat[] = [];
  let began = Date.now();
  const beat = async (did: string, job: unknown, picture = true) => {
    const raw = textOf(
      await run("execute_luau", {
        studio: id,
        model: "Client",
        value: jobText(job),
      }),
    );
    const json = /\{[\s\S]*\}/.exec(raw)?.[0];
    if (!json) throw Error("The game gave no answer: " + raw.slice(0, 200));
    let read = JSON.parse(json) as unknown;
    // Some versions wrap what a script returns once more.
    if (read && typeof read === "object" && "result" in read)
      read = JSON.parse(String((read as { result: unknown }).result));
    const { look, came, used } = Reply.parse(read);
    const b: Beat = {
      second: Math.round((Date.now() - began) / 100) / 10,
      did,
      look,
      ...(came ? { came } : {}),
      ...(used !== undefined ? { used } : {}),
    };
    if (picture) {
      const shot = (await run("screen_capture", { studio: id })).find(
        (c) => c.type === "image",
      );
      if (shot?.data) {
        const bytes = Buffer.from(shot.data, "base64");
        const stats = await inspectFrame(bytes);
        b.picture = `${String(beats.length + 1).padStart(2, "0")}.${stats.format === "png" ? "png" : "jpg"}`;
        b.hard = stats.review;
        writeFileSync(join(dir, b.picture), bytes);
      }
    }
    beats.push(b);
    o.note?.(`${b.second} s ${did}`);
    return b;
  };
  let log = "";
  try {
    await run("start_stop_play", { studio: id, on: true });
    began = Date.now();
    await pause(1500);
    await beat("arrives", { do: "look" });
    await pause(4000);
    await beat("stands still for some seconds", { do: "look" });
    await pause(5000);
    await beat("stands still for ten seconds", { do: "look" });
    const done = new Set<string>();
    for (let i = 0; i < uses; i++) {
      const next = beats
        .at(-1)!
        .look.prompts.find((p) => !done.has(p.say || p.path));
      if (!next) break;
      done.add(next.say || next.path);
      const name = next.say.trim() || "a thing without words";
      if (next.far > Math.max(4, next.reach - 2)) {
        const b = await beat(
          `goes to "${name}"`,
          { do: "go", at: next.at },
          false,
        );
        if (b.came === "died") break;
        if (b.came !== "there") continue;
      }
      await beat(`uses "${name}"`, { do: "use", at: next.at });
    }
    await pause(3000);
    await beat("at the end", { do: "look" });
    log = textOf(await run("get_console_output", { studio: id }));
  } finally {
    // The computer belongs to somebody, it is left as it was found.
    await run("start_stop_play", { studio: id, on: false }).catch(() => {});
    await run("close_place", { studio: id }).catch(() => {});
  }
  const messages = errorsIn(log);
  const { lines, flagged } = consoleSummary(log);
  const report: Report = {
    kind: "studio",
    place: print,
    minutes: Math.round((Date.now() - began) / 6000) / 10,
    beats,
    console: { lines, flagged, messages: [...new Set(messages)].slice(0, 20) },
    found: complaints(beats, messages, o.fear),
    open: [
      "Whether it is fun, only a person can say",
      "Sounds were not heard by anybody",
      "Other players were not there",
      "Touch and controller were not used",
    ],
  };
  writeFileSync(join(dir, "playtest.json"), JSON.stringify(report, null, 1));
  writeFileSync(join(dir, "playtest.md"), tellPlaytest(report));
  return { report, dir };
}
/** What goes to the one who changes the game. Pictures are looked at besides. */
export const wishFrom = (r: Report) =>
  [
    "Somebody played this version in the real Roblox Studio. Mend what they met, the cause and not only this one place, and leave everything else as it is:",
    ...r.found.filter((f) => f.weight !== "look").map((f) => "- " + f.text),
  ].join("\n");
export function tellPlaytest(r: Report) {
  const name = { broken: "Kaputt", weak: "Schwach", look: "Ansehen" };
  return [
    `# Echter Testlauf in Roblox Studio, ${r.minutes} Minuten`,
    "",
    r.found.length
      ? r.found
          .map(
            (f) =>
              `- **${name[f.weight]}:** ${f.text}${f.picture ? ` (${f.picture})` : ""}`,
          )
          .join("\n")
      : "Keine Befunde. Das heißt nicht, dass es Spaß macht.",
    "",
    "| Sekunde | Was | Bilder pro Sekunde | bewegt sich | Bild |",
    "|---|---|---|---|---|",
    ...r.beats.map(
      (b) =>
        `| ${b.second} | ${b.did.replaceAll("|", "/")}${b.came ? `, ${b.came}` : ""} | ${b.look.fps} | ${b.look.moving} | ${b.picture ?? ""} |`,
    ),
    "",
    "Nicht geprüft: " + r.open.join(". ") + ".",
    "",
  ].join("\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const folder = process.argv[2];
  if (!folder) throw Error("Use: npm run playtest -- <folder of a built game>");
  const studio = connect();
  try {
    const spec = join(folder, "spec.json");
    const { report, dir } = await playtest(resolve(folder), {
      studio,
      note: console.log,
      fear:
        existsSync(spec) &&
        /"mood":\s*"scary"/.test(readFileSync(spec, "utf8")),
    });
    console.log("\n" + tellPlaytest(report) + "\n" + dir);
    if (report.found.some((f) => f.weight !== "look")) {
      const file = join(dir, "wunsch.txt");
      writeFileSync(file, wishFrom(report));
      console.log(
        `\nReparieren: npm run change -- ${folder} "$(cat '${file}')" --desk`,
      );
    }
  } finally {
    studio.close();
  }
}
