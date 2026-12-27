import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import sharp from "sharp";
import { canSee, shotsOf } from "./eyes.ts";
import {
  countsIn,
  heaviest,
  heavy,
  phone,
  weigh,
  type Shot,
  type Weight,
} from "./phone.ts";
import type { GameSpec } from "./spec.ts";

/**
 * What a player gets who opens the game the way Roblox publishes it, next to the
 * game with the switch "Allow Mesh / Image APIs": the same looks twice, and what a
 * phone has to draw. Every build report carries it.
 */
export type PlayerView = {
  /** Without any special setting, and with the switch or uploaded assets. */
  plain: Weight;
  full: Weight;
  limits: { triangles: number; things: number; lights: number };
  /** Meshes and pictures that lie at Roblox already, none before an upload. */
  uploaded: number;
  /** Left without the switch, right with it. */
  picture?: string;
  tooMuch: string[];
  says: { de: string; en: string };
};
const engineRoot = fileURLToPath(new URL("..", import.meta.url));
const run = promisify(execFile);
const number = (n: number, tongue: string) => n.toLocaleString(tongue);

export function sentences(v: Omit<PlayerView, "says">): PlayerView["says"] {
  const row = (w: Weight, tongue: string, words: string[]) =>
    (["triangles", "things", "lights"] as const)
      .map((k, i) => `${number(w[k].count, tongue)} ${words[i]}`)
      .join(", ");
  const de = ["Dreiecke", "Teile", "Lichter"];
  const en = ["triangles", "parts", "lights"];
  const limit = (tongue: string, words: string[]) =>
    (["triangles", "things", "lights"] as const)
      .map((k, i) => `${number(v.limits[k], tongue)} ${words[i]}`)
      .join(", ");
  return {
    de: [
      v.uploaded
        ? `Ohne Sondereinstellung sieht ein Spieler die ${v.uploaded} hochgeladenen Netze und Bilder, dazu einfache Teile für den Rest.`
        : "Ohne Sondereinstellung sieht ein Spieler die einfache Fassung: Figuren und Möbel aus Teilen, Böden mit Roblox-Material statt gezeichneter Muster. Die glatte Fassung braucht hochgeladene Netze oder den Schalter „Allow Mesh / Image APIs“.",
      `Schwerster Blick ohne Schalter: ${row(v.plain, "de-DE", de)}. Mit: ${row(v.full, "de-DE", de)}.`,
      `Unsere Grenze fürs Handy: ${limit("de-DE", de)}. ${v.tooMuch.length ? "Das ist zu viel." : "Das passt."} Auf einem echten Handy ungemessen, Wände sind nicht abgezogen.`,
    ].join("\n"),
    en: [
      v.uploaded
        ? `Without any special setting a player sees the ${v.uploaded} uploaded meshes and pictures, and simple parts for the rest.`
        : "Without any special setting a player sees the simple version: figures and furniture made of parts, floors in Roblox materials instead of drawn patterns. The smooth version needs uploaded meshes or the switch “Allow Mesh / Image APIs”.",
      `Heaviest look without the switch: ${row(v.plain, "en-US", en)}. With it: ${row(v.full, "en-US", en)}.`,
      `Our limit for phones: ${limit("en-US", en)}. ${v.tooMuch.length ? "That is too much." : "That fits."} Not measured on a real phone, walls are not taken off.`,
    ].join("\n"),
  };
}

/** Runs the finished game twice and writes player-view.json, .md and .jpg to `dir`. */
export async function playerView(
  projectDir: string,
  spec: GameSpec,
  dir = projectDir,
): Promise<PlayerView> {
  const place = join(projectDir, "game.rbxlx");
  const work = join(dir, "player-view");
  mkdirSync(work, { recursive: true });
  const plan = join(work, "spec.json");
  writeFileSync(plan, JSON.stringify(spec));
  const areas = shotsOf(spec)
    .map((s) => s.moment)
    .filter((m) => m.startsWith("area:"));
  const moments = ["play", ...areas.slice(0, 3)];
  const modes = ["plain", "full"] as const;
  await Promise.all(
    modes.map((mode) =>
      run(
        "lune",
        [
          "run",
          "scripts/live.luau",
          place,
          join(work, mode + ".json"),
          "3",
          moments.join(","),
        ],
        {
          cwd: engineRoot,
          maxBuffer: 1 << 24,
          timeout: 240_000,
          env: {
            ...process.env,
            SPEC: plan,
            RISEBRICK_BARE: mode === "plain" ? "1" : "0",
          },
        },
      ),
    ),
  );
  const counts = countsIn(projectDir);
  const seen = (mode: string, moment: string) =>
    join(work, `${mode}-${moment.replaceAll(/[:@]/g, "-")}.json`);
  const weight = (mode: string) =>
    heaviest(
      moments
        .map((m) => seen(mode, m))
        .filter((f) => existsSync(f))
        .map((f) => weigh(JSON.parse(readFileSync(f, "utf8")) as Shot, counts)),
    );
  const [plain, full] = modes.map(weight);
  const book = join(projectDir, "src", "shared", "Baked.json");
  const baked = existsSync(book)
    ? (JSON.parse(readFileSync(book, "utf8")) as Record<string, unknown>)
    : {};
  const view: Omit<PlayerView, "says"> = {
    plain,
    full,
    limits: {
      triangles: phone.triangles,
      things: phone.things,
      lights: phone.lights,
    },
    uploaded: Object.values(baked).reduce<number>(
      (n, group) =>
        n +
        (group && typeof group === "object" ? Object.keys(group).length : 0),
      0,
    ),
    tooMuch: [
      ...heavy(plain).map((t) => "Without the switch: " + t),
      ...heavy(full).map((t) => "With the switch: " + t),
    ],
  };
  if (canSee()) {
    const shown = moments.filter((m) =>
      modes.every((mode) => existsSync(seen(mode, m))),
    );
    const pair = shown.slice(0, 2);
    const [wide, high] = [800, 450];
    const jobs = pair.flatMap((m, row) =>
      modes.map((mode, column) => async () => {
        const png = seen(mode, m).replace(/json$/, "png");
        await run(
          "node",
          ["scripts/frame.mjs", seen(mode, m), png, String(wide)],
          {
            cwd: engineRoot,
            maxBuffer: 1 << 24,
            timeout: 240_000,
            env: { ...process.env, SAMPLES: "6" },
          },
        );
        return {
          input: await sharp(png)
            .resize(wide, high, { fit: "cover" })
            .toBuffer(),
          left: column * wide,
          top: row * high,
        };
      }),
    );
    const tiles: Awaited<ReturnType<(typeof jobs)[number]>>[] = [];
    await Promise.all(
      Array.from({ length: Math.min(3, availableParallelism()) }, async () => {
        for (let job = jobs.shift(); job; job = jobs.shift())
          tiles.push(await job());
      }),
    );
    if (tiles.length) {
      view.picture = join(dir, "player-view.jpg");
      await sharp({
        create: {
          width: wide * 2,
          height: high * pair.length,
          channels: 3,
          background: "#000",
        },
      })
        .composite(tiles)
        .jpeg({ quality: 82 })
        .toFile(view.picture);
    }
  }
  const done = { ...view, says: sentences(view) };
  writeFileSync(join(dir, "player-view.json"), JSON.stringify(done, null, 2));
  writeFileSync(
    join(dir, "player-view.md"),
    [
      "# Was ein Spieler ohne Sondereinstellung sieht",
      "",
      done.says.de.replaceAll("\n", "\n\n"),
      ...(view.picture
        ? [
            "",
            "![Links ohne Schalter, rechts mit](player-view.jpg)",
            "",
            "Vorschau aus Blender, kein Bild aus Roblox Studio.",
          ]
        : ["", "Ohne Bild: Auf diesem Rechner fehlen Blender oder Browser."]),
      "",
      "# What a player sees without any special setting",
      "",
      done.says.en.replaceAll("\n", "\n\n"),
      "",
    ].join("\n"),
  );
  return done;
}
