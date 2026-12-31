/**
 * What players do that no plan foresees: they die, reset, fall out of the world,
 * leave in the middle of something, join late, come back, let go too early. Every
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
} as const;
export type Case = keyof typeof cases;
type After = {
  back?: number;
  at?: [number, number, number];
  told?: string[];
  later?: string[];
  sounds?: number;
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
};
export type Found = {
  case: Case;
  /** broken: nobody could want this. look: maybe meant so, somebody has to say. */
  weight: "broken" | "look";
  what: string;
};

/** An empty list comes out of Luau as an empty object. */
const list = (v: unknown) => (Array.isArray(v) ? (v as string[]) : []);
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
  const one = async (name: Case): Promise<Trouble> => {
    const file = join(folder, name + ".json");
    try {
      await run("lune", ["run", "scripts/trouble.luau", place, file, name], {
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
        case: name,
        errors: [],
        warnings: [],
        silent: [],
        used: 0,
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
