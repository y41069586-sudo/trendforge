import { licencesFor } from "./outside.ts";
import { timeout } from "./deadline.ts";
import { fileURLToPath } from "node:url";
/**
 * GameSpec → Rojo project → Roblox place file.
 *
 *   out/<slug>/
 *     default.project.json
 *     src/shared/   → ReplicatedStorage.Trendforge   (Boot, Config, Systems/<cat>/<name>)
 *     src/server/   → ServerScriptService.Trendforge (Boot script, Systems/…)
 *     src/client/   → StarterPlayerScripts.Trendforge (Boot script, Systems/…)
 *     game.rbxlx    the place, built by `rojo build`
 *
 * Custom modules from the spec become systems `custom/<name>` and load
 * after the library systems.
 */
import { productionRules } from "./workshop.ts";
import { cargoRule } from "./formula.ts";
import { addFigures, type Figures } from "./figures.ts";
import { fitted } from "./simple.ts";
import type { Crafted } from "./craft.ts";
import { storyProblems } from "./story.ts";
import { workspaceFor, assetsFor } from "./world.ts";
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  existsSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import {
  loadLibrary,
  namedModels, resolveConfig,
  resolveOrder,
  type LibrarySystem,
} from "./library.ts";
import { modelsOf, type GameSpec } from "./spec.ts";

const RUNTIME_DIR = fileURLToPath(new URL("../runtime/", import.meta.url));

export type BuildResult = {
  projectDir: string;
  placeFile: string;
  order: string[];
  rewardSource?: string;
  accountSource?: string;
  ready?: { minimum: number; capacity: number };
  /** What was sculpted for it and what stayed parts. */
  figures?: Figures;
  /** An open world with areas and routes. */
  site?: boolean;
  /** File with the scenarios to play. */
  scenarios?: string;
  /** Models that stand in each area, in the order of their parts (Set0, Set1 …). */
  drawn?: Record<string, string[]>;
};

export function slugify(title: string): string {
  const slug = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || "spiel";
}

/** Writes the Rojo project for a spec. Pure file output, no external tools. */
export function writeProject(
  planned: GameSpec,
  projectDir: string,
  library = loadLibrary(),
): BuildResult {
  let spec = planned;
  const order = resolveOrder(
    spec.systems.map((s) => s.id),
    library,
  );

  const requested = new Map(spec.systems.map((s) => [s.id, s.config]));
  const configs: Record<string, Record<string, unknown>> = {};
  for (const id of order) {
    const system = library.get(id) as LibrarySystem;
    configs[id] = resolveConfig(system.config, requested.get(id) ?? {}, id);
  }

  // A name without a model stops the system in the middle of the game.
  const drawn = modelsOf(spec);
  const missing = order.flatMap((id) =>
    namedModels({ type: "object", fields: (library.get(id) as LibrarySystem).config, description: "" }, configs[id], id),
  ).filter((m) => !drawn[m.name]);
  if (missing.length)
    throw Error(missing.slice(0, 12).map((m) => `${m.path}: no model ${m.name} in world.site.models`).join("; "));

  const untold = storyProblems(spec);
  if (untold.length) throw Error(untold.slice(0, 12).join("; "));
  const partyCap = configs["core/party"]?.capacity;
  const ready = spec.entry ? {
    minimum: spec.multiplayer?.min ?? 1,
    capacity: spec.multiplayer?.max ?? Number(partyCap ?? 4),
  } : undefined;
  if (ready && (!Number.isInteger(ready.minimum) || !Number.isInteger(ready.capacity)
      || ready.minimum < 1 || ready.capacity > 50 || ready.minimum > ready.capacity
      || (partyCap !== undefined && partyCap !== ready.capacity)))
    throw Error("Entry roster must agree with multiplayer and party capacity");

  const delivery = configs["economy/logistics"];
  const seriesSeconds = Number(configs["core/state"]?.seriesSeconds ?? 0);
  if (seriesSeconds && (seriesSeconds < 30 || !delivery ||
      order.indexOf("core/state") > order.indexOf("economy/logistics") ||
      (configs["core/state"].rounds as { enabled?: boolean } | undefined)?.enabled)) {
    throw Error("Timed rounds require 30–7200 seconds, core/state before economy/logistics and no competing clock");
  }
  let rewardSource: string | undefined;
  let accountSource: string | undefined;
  if (delivery) {
    const stops = spec.world?.rooms.filter(r => r.activity).map(r => r.activity) ?? [];
    const { materials, rewards } = delivery;
    const production = Array.isArray(materials) && materials.length > 0;
    if (production && (!delivery.required || !delivery.upgrade || stops.length !== 5 || !Array.isArray(rewards) || !rewards.length))
      throw Error("Production requires two suppliers, workshop, buyer and upgrade");
    if (Array.isArray(rewards) && rewards.length) {
      if (!production && rewards.length !== stops.length - 1) throw Error("Incomplete batch reward domain");
      const rules = production
        ? productionRules(materials, rewards, Number(delivery.upgradeCost), Number(delivery.goal), !!seriesSeconds)
        : [cargoRule(rewards)];
      for (const { source, task } of rules) {
        const rule = spec.custom.find(m => m.name === task.name && m.side === "server");
        if (rule?.source !== source || JSON.stringify(rule.checks) !== JSON.stringify(task.checks))
          throw Error("Scoring module or checks do not match synthesized rule: " + task.name);
      }
      rewardSource = rules[0].source;
      accountSource = rules[1]?.source;
    }
    if (!spec.world?.outdoor || stops.length < (delivery.upgrade ? 4 : 3) ||
        new Set(stops).size !== stops.length || configs["world/triggers"]?.stations ||
        order.includes("story/objectives")) {
      throw Error("Delivery requires distinct outdoor activities, a processing stop and exclusive HUD ownership");
    }
  }
  if (configs["world/triggers"]?.stations &&
      (!spec.world?.rooms.some(r => r.activity) || !order.includes("ui/hud") || order.includes("story/objectives"))) {
    throw Error("Stations require activity buildings and ui/hud without story/objectives");
  }

  // What the joiner makes of walls and doors while the world is drawn.
  let joined: Record<string, Crafted> = {};
  // What a sculpted thing shows, its simple form shows as well.
  const full = spec.world
    ? fitted(spec, (s) => {
        joined = {};
        return workspaceFor(s.world!, s.assets, configs["ui/style"]?.title as string, "world/skin" in configs, joined);
      })
    : undefined;
  if (full) spec = full.spec;
  const workspace = full?.made;
  // Floors and wallpapers name their pattern, one system draws it. Without it the
  // rooms would be bare in the game, whatever a preview shows. And a map with many
  // lamps gets the system that keeps phones from drawing all of them.
  const land = JSON.stringify(workspace ?? {});
  const lights = land.match(/"\$className":"(Point|Spot|Surface)Light"/g)?.length ?? 0;
  for (const [id, wanted, own] of [
    ["world/studs", land.includes('"Relief":'), { blocks: false }],
    ["world/land", land.includes('"Land":{"$className":"Folder"'), {}],
    ["world/lamps", lights > 24, {}],
    ["world/clouds", !!spec.world?.site?.clouds, { ...spec.world?.site?.clouds }],
  ] as const) {
    if (!wanted || configs[id] || !library.has(id)) continue;
    for (const dep of resolveOrder([id], library)) {
      if (!order.includes(dep)) order.push(dep);
      configs[dep] ??= resolveConfig((library.get(dep) as LibrarySystem).config, dep === id ? own : {}, dep);
    }
  }

  if (
    existsSync(projectDir) &&
    readdirSync(projectDir).length &&
    !existsSync(join(projectDir, ".risebrick"))
  )
    throw Error("Refusing to overwrite an unrelated directory");
  rmSync(projectDir, { recursive: true, force: true });
  const src = join(projectDir, "src");
  for (const side of ["shared", "server", "client"])
    mkdirSync(join(src, side, "Systems"), { recursive: true });

  copyFileSync(
    join(RUNTIME_DIR, "Boot.luau"),
    join(src, "shared", "Boot.luau"),
  );
  const serverBoot = join(src, "server", "Boot.server.luau");
  if (ready) {
    const template = readFileSync(join(RUNTIME_DIR, "Ready.server.luau"), "utf8");
    writeFileSync(serverBoot, template.replace("local minimum, capacity = 1, 4",
      `local minimum, capacity = ${ready.minimum}, ${ready.capacity}`));
  } else {
    copyFileSync(join(RUNTIME_DIR, "Boot.server.luau"), serverBoot);
  }
  copyFileSync(
    join(RUNTIME_DIR, ready ? "Ready.client.luau" : "Boot.client.luau"),
    join(src, "client", "Boot.client.luau"),
  );

  for (const id of order) {
    const system = library.get(id) as LibrarySystem;
    const [category, name] = id.split("/");
    for (const side of ["shared", "server", "client"] as const) {
      if (!system.sides[side]) continue;
      const dir = join(src, side, "Systems", category);
      mkdirSync(dir, { recursive: true });
      copyFileSync(join(system.dir, `${side}.luau`), join(dir, `${name}.luau`));
    }
  }

  writeFileSync(
    join(projectDir, "custom-tests.json"),
    JSON.stringify(
      spec.custom.map(({ name, side, checks, isolated, config }) => ({
        ...(config ? { config } : {}),
        isolated,
        name,
        side,
        checks: checks ?? [],
        // Nothing to assert here: the whole game starts it in the boot, client
        // and scenario gates. The small run knows few services of Roblox and
        // would refuse good code.
        covered: !checks?.length && !isolated,
        // Its scenario runs Start on the full emulated server instead of stubs.
        played: !checks?.some((c) => c.kind === "count") && !!spec.scenarios?.some((s) => s.covers === name),
      })),
    ),
  );
  if(spec.world?.links.some(l=>l.lift)&&!order.includes("world/triggers")) throw Error("Lift links require world/triggers")
  const fullOrder = [...order];
  for (const custom of spec.custom) {
    const id = `custom/${custom.name}`;
    const dir = join(src, custom.side, "Systems", "custom");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, `${custom.name}.luau`), custom.source);
    if (custom.config) configs[id] = custom.config;
    fullOrder.push(id);
  }

  // Rojo makes a StringValue of it: the licence of foreign work goes where the work goes.
  const licences = licencesFor(order, library);
  if (licences) writeFileSync(join(src, "shared", "Licences.txt"), licences);

  writeFileSync(join(projectDir, ".risebrick"), "generated");
  const config = {
    assets: assetsFor(spec.assets),
    // Recipes are for the workshop, the game gets the finished figures.
    world: spec.world?.site?.figures
      ? { ...spec.world, site: { ...spec.world.site, figures: undefined } }
      : spec.world,
    models: spec.drawn?.models,
    multiplayer: spec.multiplayer,
    story: spec.story,
    meta: {
      title: spec.meta.title,
      pitch: spec.meta.pitch,
      genres: spec.meta.genres,
      theme: spec.meta.theme,
    },
    monetization: spec.monetization ?? { gamePasses: [], products: [] },
    order: fullOrder,
    systems: configs,
  };
  writeFileSync(
    join(src, "shared", "Config.json"),
    JSON.stringify(config, null, 2),
  );
  // Figures designed for this game, and everything else that stands in it. Without
  // Blender the figures stay parts, the joiner needs nothing.
  const figures = configs["world/figures"] ? addFigures(spec, projectDir, joined, configs) : undefined;

  const project = {
    name: slugify(spec.meta.title),
    tree: {
      $className: "DataModel",
      ReplicatedStorage: { Trendforge: { $path: "src/shared" } },
      ServerScriptService: { Trendforge: { $path: "src/server" } },
      // Shadows and lamps are set in the file, a script cannot do it. Soft is the flat
      // light of earlier years, everything else takes the exact one.
      Lighting: {
        $properties: {
          Technology: "Future",
          LightingStyle: configs["world/atmosphere"]?.style === "soft" ? "Soft" : "Realistic",
          PrioritizeLightingQuality: Number(configs["world/atmosphere"]?.depth ?? 0) >= 0.6,
        },
      },
      StarterPlayer: {
        StarterPlayerScripts: { Trendforge: { $path: "src/client" } },
      },
      Workspace: workspace ?? {
            Baseplate: {
              $className: "Part",
              $properties: {
                Anchored: true,
                Locked: true,
                Size: [512, 16, 512],
                CFrame: [0, -8, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
                Material: "Concrete",
                Color: [0.35, 0.36, 0.38],
              },
            },
            SpawnLocation: {
              $className: "SpawnLocation",
              $properties: {
                Anchored: true,
                Size: [8, 1, 8],
                CFrame: [0, 0.5, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
                Duration: 0,
              },
            },
          },
    },
  };
  writeFileSync(
    join(projectDir, "default.project.json"),
    JSON.stringify(project, null, 2),
  );

  const scenarios = spec.scenarios?.length ? join(projectDir, "scenarios.json") : undefined;
  if (scenarios) writeFileSync(scenarios, JSON.stringify(spec.scenarios, null, 2));
  return {
    figures,
    scenarios,
    projectDir,
    placeFile: join(projectDir, "game.rbxlx"),
    order: fullOrder,
    rewardSource,
    accountSource,
    ready,
    site: !!spec.world?.site,
    drawn: Object.fromEntries(
      (spec.world?.rooms ?? []).map((r) => [r.id, (r.area?.set ?? []).map((s) => s.model)]),
    ),
  };
}

/** Builds the place file with Rojo. Throws with Rojo's output on failure. */
export function rojoBuild(result: BuildResult): void {
  execFileSync("rojo", ["build", "default.project.json", "-o", "game.rbxlx"], {
    cwd: result.projectDir,
    timeout: timeout(),
    stdio: "pipe",
  });
}
