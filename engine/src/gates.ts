import { timeout } from "./deadline.ts";
import { fileURLToPath } from "node:url";
/**
 * Quality gates a generated game must pass before it may leave the engine.
 * Each gate returns findings the repair agent can read; nothing here
 * silently "fixes" code.
 *
 * Game gates: Selene lint (Roblox standard library), Rojo build, and a
 * structure check of the built place with Lune (scripts/inspect-place.luau).
 * Library gates: Selene lint (warnings count) and the Luau tests of every
 * building block, run with Lune (scripts/test-luau.luau).
 * Next: Luau type check, economy simulation, headless tests via the
 * Open Cloud Luau Execution API, playtest farm with screenshots.
 */
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  closeSync,
  copyFileSync,
  existsSync,
  mkdtempSync,
  openSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { rojoBuild, type BuildResult } from "./build.ts";
import { lookupApi } from "./reference.ts";

export type GateResult = {
  evidence?: Record<string, number | number[]>;
  gate: string;
  ok: boolean;
  findings: string[];
};

export const ENGINE_DIR = fileURLToPath(new URL("../", import.meta.url));

export function seleneGate(projectDir: string): GateResult {
  // roblox.yml is generated from Roblox's own API dump (see engine/README.md),
  // so the lint runs offline and on every machine with the same rules.
  for (const file of ["selene.toml", "roblox.yml"])
    copyFileSync(join(ENGINE_DIR, file), join(projectDir, file));
  const run = spawnSync("selene", ["--display-style", "quiet", "src"], {
    cwd: projectDir,
    timeout: timeout(),
    encoding: "utf8",
  });
  if (run.error)
    return {
      gate: "selene",
      ok: false,
      findings: [`selene nicht startbar: ${run.error.message}`],
    };
  const lines = `${run.stdout}${run.stderr}`
    .split("\n")
    .map((l) => l.trim())
    .filter(
      (l) => l && !/^Results:|^\d+ (errors|warnings|parse errors)$/.test(l),
    );
  // Warnings are findings too, but only errors block the build.
  return { gate: "selene", ok: run.status === 0, findings: lines };
}

export function rojoGate(result: BuildResult): GateResult {
  try {
    rojoBuild(result);
    return { gate: "rojo", ok: true, findings: [] };
  } catch (error) {
    const e = error as { stderr?: Buffer; message: string };
    return {
      gate: "rojo",
      ok: false,
      findings: [e.stderr?.toString().trim() || e.message],
    };
  }
}

/** Reads the built place with Lune and checks it against the runtime contract. */
export function placeGate(result: BuildResult): GateResult {
  const run = spawnSync(
    "lune",
    [
      "run",
      "scripts/inspect-place.luau",
      result.placeFile,
      result.order.join(","),
    ],
    { cwd: ENGINE_DIR, timeout: timeout(), encoding: "utf8" },
  );
  if (run.error)
    return {
      gate: "place",
      ok: false,
      findings: [`lune nicht startbar: ${run.error.message}`],
    };
  const line = run.stdout
    .split("\n")
    .find((l) => l.startsWith("TRENDFORGE_PLACE "));
  if (!line)
    return {
      gate: "place",
      ok: false,
      findings: [(run.stderr || run.stdout).trim().slice(-2000)],
    };
  const parsed = JSON.parse(line.slice("TRENDFORGE_PLACE ".length)) as {
    ok: boolean;
    findings: string[] | object;
    evidence?: Record<string, number>;
  };
  return {
    gate: "place",
    ok: parsed.ok,
    evidence: parsed.evidence,
    findings: Array.isArray(parsed.findings) ? parsed.findings : [],
  };
}

/** Offline analysis with a local copy of luau-lsp's Roblox definitions. */
export function typeGate(dir: string, ...paths: string[]): GateResult {
  const types = process.env.RISEBRICK_TYPES;
  if (!types)
    return { gate: "luau-lsp", ok: false, findings: ["RISEBRICK_TYPES fehlt"] };
  const run = spawnSync(
    "luau-lsp",
    [
      "analyze",
      "--platform",
      "roblox",
      "--definitions",
      "@roblox=" + types,
      "--ignore",
      "**/test.luau",
      ...paths,
    ],
    { cwd: dir, timeout: timeout(), encoding: "utf8" },
  );
  const findings = (run.error?.message ?? run.stdout + run.stderr)
    .split("\n")
    .filter((l) => l && !l.startsWith("[INFO]"));
  return {
    gate: "luau-lsp",
    ok: run.status === 0 && findings.length === 0,
    findings,
  };
}

function runEvidenceGate(
  gate: string,
  script: string,
  input: string,
  prefix: string,
  args: string[] = [],
  most = 15000,
): GateResult {
  const play = (limit: number) =>
    spawnSync("lune", ["run", script, input, ...args], {
      cwd: ENGINE_DIR,
      encoding: "utf8",
      timeout: timeout(limit),
    });
  let run = play(most);
  // A busy computer says nothing about the game. Only a check that also needs
  // four times as long is a finding.
  if ((run.error as { code?: string } | undefined)?.code === "ETIMEDOUT")
    run = play(most * 4);
  const line = run.stdout?.split("\n").find((l) => l.startsWith(prefix));
  if (run.status !== 0 || !line)
    return {
      gate,
      ok: false,
      findings: [
        run.error?.message ||
          (run.stderr || run.stdout || "No simulation output").slice(0, 800),
      ],
    };
  return {
    gate,
    ok: true,
    findings: [],
    evidence: JSON.parse(line.slice(prefix.length)),
  };
}

export function rulesGate(result: BuildResult): GateResult {
  return runEvidenceGate(
    "rules",
    "scripts/simulate.luau",
    join(result.projectDir, "src/shared/Config.json"),
    "RISEBRICK_SIM ",
  );
}
export function entryGate(result: BuildResult): GateResult {
  const limits = result.ready;
  return runEvidenceGate(
    "entry",
    "scripts/check-entry.luau",
    result.placeFile,
    "RISEBRICK_ENTRY ",
    limits ? [String(limits.minimum), String(limits.capacity)] : [],
  );
}

/**
 * Runs the whole server side in a stand-in for Roblox. A member that Roblox has
 * and the stand-in lacks says nothing about the game, so it is not a failure.
 */
export function bootGate(result: BuildResult): GateResult {
  const gate = runEvidenceGate(
    "boot",
    "scripts/check-boot.luau",
    result.placeFile,
    "RISEBRICK_BOOT ",
  );
  const [, member, name] =
    /(\w+) is not a valid member of (\w+)/.exec(gate.findings.join()) ?? [];
  return !gate.ok && member && lookupApi(name, member)
    ? {
        gate: "boot",
        ok: true,
        evidence: { bootUnsupported: 1 },
        findings: [`Not simulated: ${name}.${member}`],
      }
    : gate;
}

/** Plays the routes and area roles of an open world with its exported code. */
export function siteGate(result: BuildResult): GateResult {
  return runEvidenceGate(
    "site",
    "scripts/check-site.luau",
    result.placeFile,
    "RISEBRICK_SITE ",
  );
}

/** Runs the client code for one player and measures the interface. */
export function clientGate(result: BuildResult): GateResult {
  return runEvidenceGate(
    "client",
    "scripts/check-client.luau",
    result.placeFile,
    "RISEBRICK_CLIENT ",
    [],
    // Ten scenes and every window on every screen take their time in a big game.
    120_000,
  );
}

/** Looks while the game runs whether things lie on something and buttons on things. */
export function touchGate(result: BuildResult): GateResult {
  return runEvidenceGate(
    "touch",
    "scripts/check-touch.luau",
    result.placeFile,
    "RISEBRICK_TOUCH ",
  );
}

/** Tries every reward, purchase, code, event and trade of a complete game. */
export function extrasGate(result: BuildResult): GateResult {
  return runEvidenceGate(
    "extras",
    "scripts/check-extras.luau",
    result.placeFile,
    "RISEBRICK_EXTRAS ",
  );
}

/** New rooms, own plots and shows of short games: late, gone, dead, cheating, again. */
export function modulesGate(result: BuildResult): GateResult {
  return runEvidenceGate(
    "modules",
    "scripts/check-modules.luau",
    result.placeFile,
    "RISEBRICK_MODULES ",
    [],
    120_000,
  );
}

/** Plays every building block that brings its own play.luau, each on a fresh server. */
export function playGate(result: BuildResult, only?: string[]): GateResult {
  return runEvidenceGate(
    "play",
    "scripts/check-play.luau",
    result.placeFile,
    "RISEBRICK_PLAY ",
    ["library", ...(only ? [only.join(",")] : [])],
    120_000,
  );
}
/** Blocks of this game that somebody can play alone. */
export const playable = (order: string[]) =>
  order.filter((id) =>
    existsSync(fileURLToPath(new URL(`../library/${id}/play.luau`, import.meta.url))),
  );

/** Brings things out of every maze, gets caught on purpose and tries to cheat. */
export function huntGate(result: BuildResult): GateResult {
  return runEvidenceGate(
    "hunt",
    "scripts/check-hunt.luau",
    result.placeFile,
    "RISEBRICK_HUNT ",
  );
}

/** Whole flights: a crew that mends, somebody alone, and a crew that does nothing. */
export function flightGate(result: BuildResult): GateResult {
  return runEvidenceGate(
    "flight",
    "scripts/check-flight.luau",
    result.placeFile,
    "RISEBRICK_FLIGHT ",
  );
}

/** Plays a written story from the lobby to the end, then loses it on purpose. */
export function storyGate(result: BuildResult, solo = false): GateResult {
  return runEvidenceGate(
    "story",
    "scripts/check-story.luau",
    result.placeFile,
    "RISEBRICK_STORY ",
    solo ? ["solo"] : [],
    900_000,
  );
}

/** Hears a game as if its sounds were uploaded: places, floors, doors, danger. */
export function scapeGate(result: BuildResult): GateResult {
  return runEvidenceGate(
    "scape",
    "scripts/check-scape.luau",
    result.placeFile,
    "RISEBRICK_SCAPE ",
  );
}

/** Lets everything with legs walk and looks at the feet: do they step, do they hold the ground? */
export function walkGate(result: BuildResult): GateResult {
  return runEvidenceGate(
    "walk",
    "scripts/check-walk.luau",
    result.placeFile,
    "RISEBRICK_WALK ",
  );
}

/** Comes into the lobby alone: is led to the start, need not wait, may ask for company. */
export function lobbyGate(result: BuildResult): GateResult {
  return runEvidenceGate(
    "lobby",
    "scripts/check-lobby.luau",
    result.placeFile,
    "RISEBRICK_LOBBY ",
  );
}

/** Hides twice in the same place and once in another: the hunter learns, fairly. */
export function wiserGate(result: BuildResult): GateResult {
  return runEvidenceGate(
    "wiser",
    "scripts/check-wiser.luau",
    result.placeFile,
    "RISEBRICK_WISER ",
  );
}

/** Runs from whatever comes along the courses, once too slowly on purpose. */
export function giantGate(result: BuildResult): GateResult {
  return runEvidenceGate(
    "giant",
    "scripts/check-giant.luau",
    result.placeFile,
    "RISEBRICK_GIANT ",
  );
}

/** Fights its way from the first weapon to the boss and tries to cheat. */
export function foesGate(result: BuildResult): GateResult {
  return runEvidenceGate(
    "foes",
    "scripts/check-foes.luau",
    result.placeFile,
    "RISEBRICK_FOES ",
  );
}

/** Most of the first picture, in percent, that things in front of the camera may take. */
export const mostCovered = 30;
/** Lets a newcomer follow only what the game shows and times the first reward. */
export function startGate(result: BuildResult): GateResult {
  const gate = runEvidenceGate(
    "start",
    "scripts/check-start.luau",
    result.placeFile,
    "RISEBRICK_START ",
    [],
    // Who flies from the first second needs land under them all the time.
    60_000,
  );
  // Its name is no measure, evidence holds numbers only.
  const firstViewBy = gate.evidence?.firstViewBy ?? "";
  delete gate.evidence?.firstViewBy;
  const firstViewCovered = gate.evidence?.firstViewCovered ?? 0;
  if (!gate.ok || Number(firstViewCovered) <= mostCovered) return gate;
  const [room, thing] = String(firstViewBy).split(" ");
  const model = result.drawn?.[room]?.[Number(/^Set(\d+)$/.exec(thing)?.[1])];
  return {
    ...gate,
    ok: false,
    findings: [
      `Things right in front of the camera cover ${firstViewCovered} % of the first picture, at most ${mostCovered} %. Most of it is ${model ? `the model ${model}` : thing} in ${room}. The camera stands behind the spawn point: keep 30 studs behind it and 12 to each side free, large things belong in front of the player or to the side.`,
    ],
  };
}

/** Plays every rule of core/rules with simulated players. */
export function mechanicsGate(result: BuildResult): GateResult {
  return runEvidenceGate(
    "mechanics",
    "scripts/check-rules.luau",
    result.placeFile,
    "RISEBRICK_RULES ",
  );
}

/** Plays authored scenarios and repeats them without the module they prove. */
export function scenarioGate(result: BuildResult): GateResult {
  return runEvidenceGate(
    "scenario",
    "scripts/check-scenarios.luau",
    result.placeFile,
    "RISEBRICK_SCENARIO ",
    [result.scenarios!, join(result.projectDir, "src/shared/Config.json")],
    // A whole game has many rounds to play.
    60000,
  );
}

export function deliveryGate(result: BuildResult): GateResult {
  return runEvidenceGate(
    "delivery",
    "scripts/check-stations.luau",
    result.projectDir,
    "RISEBRICK_DELIVERY ",
    [
      ...(result.rewardSource ? ["expected=" + result.rewardSource] : []),
      ...(result.accountSource ? ["account=" + result.accountSource] : []),
    ],
  );
}

export function customGate(result: BuildResult, playStory = false): GateResult {
  const cmd = ["lune", "run", "scripts/custom.luau", result.projectDir];
  if (playStory) cmd.push("story");
  const linux = process.platform === "linux";
  const run = spawnSync(
    linux ? "prlimit" : "lune",
    linux ? ["--as=805306368", "--cpu=4", "--", ...cmd] : cmd.slice(1),
    {
      cwd: ENGINE_DIR,
      encoding: "utf8",
      timeout: timeout(5000),
      killSignal: "SIGKILL",
      maxBuffer: 65536,
      env: {
        PATH: process.env.PATH,
        TOKIO_WORKER_THREADS: "2",
        ...(process.platform === "win32"
          ? { SystemRoot: process.env.SystemRoot }
          : {}),
      },
    },
  );
  const prefix = "RISEBRICK_CUSTOM ";
  const line = run.stdout?.split("\n").find((l) => l.startsWith(prefix));
  if (run.status !== 0 || !line)
    return {
      gate: "custom",
      ok: false,
      findings: [
        run.error?.message ||
          (
            run.stderr ||
            run.stdout ||
            "Custom runtime failed or exceeded its limits"
          ).slice(0, 1200),
      ],
    };
  return {
    gate: "custom",
    ok: true,
    findings: [],
    evidence: JSON.parse(line.slice(prefix.length)),
  };
}

export function runGates(result: BuildResult): GateResult[] {
  const results = [seleneGate(result.projectDir)];
  if (process.env.RISEBRICK_TYPES)
    results.push(typeGate(result.projectDir, "src"));
  const rojo = rojoGate(result);
  results.push(rojo);
  if (rojo.ok) results.push(placeGate(result));
  if (results.every((g) => g.ok)) results.push(entryGate(result));
  if (results.every((g) => g.ok)) results.push(customGate(result, true));
  if (results.every((g) => g.ok)) results.push(rulesGate(result));
  if (results.every((g) => g.ok)) results.push(bootGate(result));
  if (results.every((g) => g.ok)) results.push(clientGate(result));
  if (results.every((g) => g.ok)) results.push(startGate(result));
  if (results.every((g) => g.ok)) results.push(touchGate(result));
  if (results.every((g) => g.ok) && result.site) results.push(siteGate(result));
  if (
    results.every((g) => g.ok) &&
    [
      "economy/rewards",
      "player/perks",
      "core/events",
      "world/cycle",
      "economy/rolls",
      "economy/trade",
      "world/secrets",
    ].some((id) => result.order.includes(id))
  )
    results.push(extrasGate(result));
  if (
    results.every((g) => g.ok) &&
    ["world/rooms", "world/placing", "core/minigames"].some((id) =>
      result.order.includes(id),
    )
  )
    results.push(modulesGate(result));
  if (results.every((g) => g.ok) && playable(result.order).length)
    results.push(playGate(result));
  if (results.every((g) => g.ok) && result.order.includes("npc/foes"))
    results.push(foesGate(result));
  if (results.every((g) => g.ok) && result.order.includes("npc/hunter"))
    results.push(huntGate(result));
  // A day that begins in bed has no plane waiting at the start: there the story
  // check gets up, drives to the airport and flies.
  if (
    results.every((g) => g.ok) &&
    result.order.includes("vehicle/deck") &&
    !result.order.includes("story/chapters")
  )
    results.push(flightGate(result));
  if (results.every((g) => g.ok) && result.order.includes("audio/scape"))
    results.push(scapeGate(result));
  if (
    results.every((g) => g.ok) &&
    ["player/creature", "npc/body"].some((id) => result.order.includes(id))
  )
    results.push(walkGate(result));
  if (results.every((g) => g.ok) && result.order.includes("npc/giant"))
    results.push(giantGate(result));
  if (results.every((g) => g.ok) && result.order.includes("core/departures"))
    results.push(lobbyGate(result));
  if (
    results.every((g) => g.ok) &&
    ["npc/stalker", "world/hiding", "world/building"].every((id) =>
      result.order.includes(id),
    )
  )
    results.push(wiserGate(result));
  if (results.every((g) => g.ok) && result.order.includes("story/chapters"))
    results.push(storyGate(result));
  if (results.every((g) => g.ok) && result.order.includes("core/rules"))
    results.push(mechanicsGate(result));
  if (results.every((g) => g.ok) && result.scenarios)
    results.push(scenarioGate(result));
  if (results.every((g) => g.ok) && result.order.includes("economy/logistics"))
    results.push(deliveryGate(result));
  return results;
}

/** Lint for the hand-written library: warnings fail too, the agents copy this code. */
type Ran = {
  stdout: string;
  stderr: string;
  status: number | null;
  error?: Error;
};
const lintArgs = ["--display-style", "quiet", "library", "runtime", "scripts"];
export const libraryLintGate = (): GateResult =>
  readLint(
    spawnSync("selene", lintArgs, {
      cwd: ENGINE_DIR,
      timeout: timeout(),
      encoding: "utf8",
    }),
  );
function readLint(run: Ran): GateResult {
  if (run.error)
    return {
      gate: "selene (Bibliothek)",
      ok: false,
      findings: [`selene nicht startbar: ${run.error.message}`],
    };
  const findings = `${run.stdout}${run.stderr}`
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => /: (warning|error)\[/.test(l) || /^ERROR/.test(l));
  return {
    gate: "selene (Bibliothek)",
    ok: run.status === 0 && !findings.length,
    findings,
  };
}

type LuauResults = {
  passed: number;
  failed: number;
  failures:
    | { system: string; test: string; error: string }[]
    | Record<string, never>;
};

/** Runs every library test.luau with Lune and reads the machine-readable summary. */
export function libraryTestGate(
  filter?: string,
): GateResult & { passed: number } {
  const args = ["run", "scripts/test-luau.luau", ...(filter ? [filter] : [])];
  return readTests(
    spawnSync("lune", args, {
      cwd: ENGINE_DIR,
      timeout: timeout(),
      encoding: "utf8",
    }),
  );
}
function readTests(run: Ran): GateResult & { passed: number } {
  if (run.error) {
    return {
      gate: "luau-tests",
      ok: false,
      passed: 0,
      findings: [`lune nicht startbar: ${run.error.message}`],
    };
  }
  const line = run.stdout
    .split("\n")
    .find((l) => l.startsWith("TRENDFORGE_RESULTS "));
  if (!line) {
    return {
      gate: "luau-tests",
      ok: false,
      passed: 0,
      findings: [
        `keine Ergebnisse von Lune: ${(run.stderr || run.stdout).trim().slice(-2000)}`,
      ],
    };
  }
  const results = JSON.parse(
    line.slice("TRENDFORGE_RESULTS ".length),
  ) as LuauResults;
  const failures = Array.isArray(results.failures) ? results.failures : [];
  return {
    gate: "luau-tests",
    ok: results.failed === 0 && run.status === 0,
    passed: results.passed,
    findings: failures.map((f) => `${f.system} · ${f.test}: ${f.error}`),
  };
}

/**
 * Runs beside whatever else is checked. The other gates stop this process while
 * they run, so the output goes into files and not into a pipe that may fill up.
 */
function beside(command: string, args: string[]): Promise<Ran> {
  const dir = mkdtempSync(join(tmpdir(), "library-"));
  const files = [join(dir, "out"), join(dir, "err")];
  const [out, err] = files.map((f) => openSync(f, "w"));
  return new Promise((done) => {
    const end = (status: number | null, error?: Error) => {
      const [stdout, stderr] = files.map((f) => readFileSync(f, "utf8"));
      rmSync(dir, { recursive: true, force: true });
      done({ stdout, stderr, status, ...(error ? { error } : {}) });
    };
    const child = spawn(command, args, {
      cwd: ENGINE_DIR,
      timeout: timeout(),
      stdio: ["ignore", out, err],
    });
    child.once("error", (error) => end(null, error));
    // A program that never started has said so already.
    child.once("exit", (status) => end(status));
    closeSync(out);
    closeSync(err);
  });
}
/** Changes as soon as one file of the library does. */
function libraryMark(): string {
  const mark = createHash("sha256");
  for (const part of ["library", "runtime", "scripts"])
    for (const f of (
      readdirSync(join(ENGINE_DIR, part), { recursive: true }) as string[]
    ).sort()) {
      const { mtimeMs, size } = statSync(join(ENGINE_DIR, part, f));
      mark.update(`${part}/${f} ${mtimeMs} ${size}\n`);
    }
  return mark.digest("hex");
}
let engine: string | undefined;
/**
 * What a passed check depends on besides the game: our code, the building blocks,
 * the scripts, Roblox's own definitions and the versions of the tools. By content,
 * so it means the same on another machine. Read once, a running engine does not
 * change under itself.
 */
export function engineMark(): string {
  if (engine) return engine;
  const mark = createHash("sha256");
  const add = (name: string, path: string) =>
    mark.update(name + "\0").update(readFileSync(path));
  for (const part of ["library", "runtime", "scripts", "src"])
    for (const f of (
      readdirSync(join(ENGINE_DIR, part), { recursive: true }) as string[]
    ).sort())
      if (
        !/\.test\.|__pycache__/.test(f) &&
        statSync(join(ENGINE_DIR, part, f)).isFile()
      )
        add(`${part}/${f}`, join(ENGINE_DIR, part, f));
  for (const f of ["selene.toml", "roblox.yml"]) add(f, join(ENGINE_DIR, f));
  if (process.env.RISEBRICK_TYPES) add("types", process.env.RISEBRICK_TYPES);
  for (const tool of ["selene", "rojo", "lune", "luau-lsp"])
    mark.update(
      `${tool} ${spawnSync(tool, ["--version"], { encoding: "utf8" }).stdout}\n`,
    );
  return (engine = mark.digest("hex").slice(0, 32));
}
let proved: { mark: string; results: GateResult[] } | undefined;
/**
 * Lint and tests of the whole library, started before the gates of a game and read
 * after them. In one build the library stays the same from round to round, so what
 * passed is not run again. What failed is.
 */
export async function libraryGates(): Promise<GateResult[]> {
  const mark = libraryMark();
  if (proved?.mark === mark) return proved.results;
  const [lint, tests] = await Promise.all([
    beside("selene", lintArgs).then(readLint),
    beside("lune", ["run", "scripts/test-luau.luau"]).then(readTests),
  ]);
  const results = [lint, tests];
  if (results.every((r) => r.ok)) proved = { mark, results };
  return results;
}
