/**
 * What players do that no plan foresees: they die, reset, fall out of the world,
 * leave in the middle of something, join late, come back, let go too early, are
 * alone, are too many, cheat, and stay for long. Every
 * game goes through all of it before a customer gets it, whether whoever built it
 * thought of it or not. Runs in the rebuilt server, so it finds what breaks or
 * stays silent, never how it feels.
 */
import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { ENGINE_DIR } from "./gates.ts";

const run = promisify(execFile);
export const cases = {
  dies: "somebody dies or resets, twice in a row",
  falls: "somebody falls out of the world",
  together: "everybody dies at the same moment",
  late: "somebody joins a game that has been running for a while",
  leaves:
    "somebody leaves in the middle of something, then all leave and one comes back",
  uses: "everything that can be used is let go of too early and then used",
  cut: "somebody dies in the middle of a scene that holds the camera or their feet",
  alone: "nobody else is on the server",
  full: "the server is full and then everybody leaves at once",
  cheats:
    "somebody with a changed client sends whatever they like to the server",
  long: "the server runs for a quarter of an hour while people play and die",
} as const;
export type Case = keyof typeof cases;
type After = {
  back?: number;
  at?: [number, number, number];
  told?: string[];
  later?: string[];
  sounds?: number;
  stuck?: string[];
};
export type Trouble = {
  case: Case;
  errors: string[];
  warnings: string[];
  notes: string[];
  silent: string[];
  mute?: string[];
  used: number;
  lost?: string[];
  Ann?: After;
  Bob?: After;
  again?: After;
  body?: boolean;
  stands?: boolean;
  staysAlive?: boolean;
  missing?: string[];
  held?: string;
  /** From when to when the first scene holds somebody. */
  scene?: [number, number];
  waiting?: string[];
  moves?: number;
  players?: number;
  without?: number;
  said?: number;
  remotes?: number;
  topics?: number;
  gains?: {
    who: string;
    said: string;
    what: string;
    from: number;
    to: number | string;
  }[];
  harms?: {
    how: "error" | "hurt" | "gone";
    who: string;
    said: string;
    came?: string;
  }[];
  weights?: { minute: number; things: number; links: number; sent: number }[];
};
export type Found = {
  case: Case;
  /** broken: nobody could want this. look: maybe meant so, somebody has to say. */
  weight: "broken" | "look";
  what: string;
};

/** An empty list comes out of Luau as an empty object. */
const list = <T = string>(v: unknown) => (Array.isArray(v) ? (v as T[]) : []);
/** Messages a second to one player. Our own choice, Roblox names no number. */
const chatty = 40;
export function readTrouble(raw: Trouble): Found[] {
  const t = {
    ...raw,
    errors: list(raw.errors),
    notes: list(raw.notes),
    silent: list(raw.silent),
    mute: list(raw.mute),
    lost: list(raw.lost),
    missing: list(raw.missing),
  };
  const out: Found[] = [];
  const say = (weight: Found["weight"], what: string) =>
    out.push({ case: t.case, weight, what });
  for (const e of t.errors.slice(0, 3))
    say("broken", `When ${cases[t.case]}, the game has an error: ${e}`);
  for (const n of t.notes)
    say("broken", `When ${cases[t.case]}, the try itself stopped: ${n}`);
  for (const [who, after] of [
    ["the player", t.Ann],
    ["the second player", t.Bob],
    ["the player, the second time", t.again],
  ] as const) {
    if (!after) continue;
    const words = [...list(after.told), ...list(after.later)];
    if (after.back === undefined)
      say(
        words.length ? "look" : "broken",
        `When ${cases[t.case]}, ${who} has no body for a whole minute${words.length ? `. The screen says: ${words.join(" | ")}` : " and nothing on the screen says why or what comes next"}`,
      );
    else if ((after.at?.[1] ?? 0) < -100)
      say(
        "broken",
        `When ${cases[t.case]}, ${who} comes back far below the world, at height ${after.at![1]}`,
      );
    if (list(after.stuck).length)
      say(
        "broken",
        `When ${cases[t.case]}, ${who} comes back and is still held after half a minute: ${list(after.stuck).join(", ")}. Whatever a scene takes it has to give back, also when it was cut off`,
      );
  }
  const told = list(t.Ann?.told).filter((w) => !/^hp\b|^\W*#\W*$/i.test(w));
  if (t.Ann?.back !== undefined && !told.length && !t.Ann.sounds)
    say(
      "look",
      `When ${cases[t.case]}, nothing new is on the screen and nothing sounds. Nobody learns what happened to them or why`,
    );
  if (t.lost.length)
    say(
      "look",
      `When ${cases[t.case]}, the game forgets about the player: ${t.lost.join(", ")}`,
    );
  if (t.body === false || t.stands === false)
    say("broken", `When ${cases[t.case]}, they have no body`);
  if (t.staysAlive === false)
    say("look", `When ${cases[t.case]}, the one who stays behind dies`);
  if (t.missing.length)
    say(
      "broken",
      `When ${cases[t.case]}, the newcomer does not get what the others see: ${t.missing.join(", ")}`,
    );
  if (list(t.waiting).length)
    say(
      "look",
      `When ${cases[t.case]}, the game waits for others and there may never be any. The screen says: ${list(t.waiting).join(" | ")}`,
    );
  if (t.case === "alone" && t.moves === 0)
    say(
      "look",
      `When ${cases[t.case]} and they stand still for half a minute, nothing at all moves or changes`,
    );
  if (t.without)
    say(
      "broken",
      `When ${cases[t.case]}, ${t.without} of ${t.players} have no body after half a minute`,
    );
  for (const g of list<NonNullable<Trouble["gains"]>[number]>(t.gains).slice(
    0,
    4,
  ))
    say(
      "broken",
      `A changed client says ${g.who} with ${g.said} and its ${g.what} goes from ${g.from} to ${g.to}. The server believes what a player says about themselves`,
    );
  const harms = list<NonNullable<Trouble["harms"]>[number]>(t.harms);
  const told_ = new Set<string>();
  for (const h of harms) {
    if (told_.has(h.how + h.who)) continue;
    told_.add(h.how + h.who);
    const how = `A changed client says ${h.who} with ${h.said} and `;
    if (h.how === "error")
      say(
        "broken",
        `${how}the server has an error. Check what arrives before it is used: ${h.came}`,
      );
    else if (h.how === "gone")
      say(
        "look",
        `${how}${h.came}, a piece of the world, is gone. May a player take it away by saying so?`,
      );
    else
      say(
        "look",
        `${how}another player is hurt, from any distance. Does the server check whether that was possible?`,
      );
  }
  const weights = list<NonNullable<Trouble["weights"]>[number]>(t.weights);
  // Long pauses are jumped over, so whoever makes something every second made far
  // less of it here than in a real quarter of an hour.
  for (const [key, name, least] of [
    ["things", "objects", 60],
    ["links", "connections that listen", 40],
  ] as const) {
    const row = weights.map((w) => w[key]);
    const grows = row.every((v, i) => !i || v > row[i - 1]);
    if (row.length > 2 && grows && row.at(-1)! - row[0] > least)
      say(
        "broken",
        `When ${cases[t.case]}, the number of ${name} only ever grows: ${row.join(", ")} at minutes ${weights.map((w) => w.minute).join(", ")}. A server that runs for hours gets slow and then ends`,
      );
  }
  const most = Math.max(0, ...weights.map((w) => w.sent));
  if (most > chatty)
    say(
      "look",
      `The server sends ${Math.round(most)} messages a second to every player. Send what changed, or let the client work it out`,
    );
  if (t.silent.length)
    say(
      "broken",
      `These were used and nothing moved, lit up, sounded or was said: ${t.silent.join(", ")}`,
    );
  if (t.mute.length)
    say("look", `These answer without any sound: ${t.mute.join(", ")}`);
  return out;
}

/** Every case in its own fresh server. */
export async function troubled(
  place: string,
  which = Object.keys(cases) as Case[],
): Promise<{ found: Found[]; raw: Trouble[] }> {
  const folder = mkdtempSync(join(tmpdir(), "trouble-"));
  const quiet = (name: Case): Trouble => ({
    case: name,
    errors: [],
    warnings: [],
    silent: [],
    used: 0,
    notes: [],
  });
  const one = async (name: Case, act: string = name): Promise<Trouble> => {
    const file = join(folder, act + ".json");
    const args = ["run", "scripts/trouble.luau", place, file, act];
    try {
      if (name === "cut" && act === name) {
        const { scene } = await one(name, "scene");
        // Without a scene nothing can be cut off.
        if (!Array.isArray(scene)) return quiet(name);
        args.push(...scene.map(String));
      }
      await run("lune", args, {
        cwd: ENGINE_DIR,
        timeout: 240_000,
        killSignal: "SIGKILL",
        maxBuffer: 1 << 24,
        env: Object.fromEntries(
          Object.entries(process.env).filter(
            ([k]) => !/KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL/i.test(k),
          ),
        ) as NodeJS.ProcessEnv,
      });
      return JSON.parse(readFileSync(file, "utf8")) as Trouble;
    } catch (error) {
      const e = error as Error & { stderr?: string; killed?: boolean };
      return {
        ...quiet(name),
        notes: [
          e.killed
            ? "it took longer than four minutes, look for a loop without a wait"
            : (e.stderr || e.message).trim().slice(0, 800),
        ],
      };
    }
  };
  try {
    const raw: Trouble[] = [];
    const queue = [...which];
    await Promise.all(
      Array.from({ length: 3 }, async () => {
        for (let c = queue.shift(); c; c = queue.shift())
          raw.push(await one(c));
      }),
    );
    raw.sort((a, b) => which.indexOf(a.case) - which.indexOf(b.case));
    return { found: raw.flatMap(readTrouble), raw };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}
