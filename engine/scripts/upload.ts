import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { bakeInto, pack, readLedger, stockIn, upload } from "../src/meshes.ts";
import { picksIn, SoundList, toUpload } from "../src/sounds.ts";

/**
 * Turns the meshes and pictures of a finished game into assets of Roblox, so every
 * player sees them without a special setting.
 *
 *   npm run upload -- <built project>          packs the files, sends nothing
 *   npm run upload -- <built project> --send   uploads what is missing, sets the ids
 *                                              into the game and builds it again
 *
 * Sending needs ROBLOX_ASSET_KEY (assets read and write, legacy-asset manage) and
 * ROBLOX_ASSET_CREATOR (user:<id> or group:<id>), and the owner's yes: an upload
 * cannot be taken back completely.
 */
const { values, positionals } = parseArgs({
  args: process.argv.slice(2),
  allowPositionals: true,
  options: {
    send: { type: "boolean" },
    ledger: { type: "string" },
    sounds: { type: "string" },
  },
});
if (!positionals[0] || !existsSync(join(positionals[0], "game.rbxlx")))
  throw Error("Aufruf: npm run upload -- <gebautes Spiel> [--send]");
const project = resolve(positionals[0]);
const home = fileURLToPath(new URL("../out/assets/", import.meta.url));
mkdirSync(home, { recursive: true });
const file = resolve(values.ledger ?? join(home, "ledger.json"));
const stock = stockIn(project);
// The sounds of a build lie next to its project, with the versions the owner took.
const heard = resolve(values.sounds ?? join(project, "..", "sounds.json"));
if (existsSync(heard))
  stock.sounds = toUpload(
    SoundList.parse(JSON.parse(readFileSync(heard, "utf8"))),
    picksIn(join(heard, "..", "klaenge")),
  );
const dir = join(home, basename(project));
const load = pack(stock, dir, readLedger(file));
const mb = load.files.reduce((n, f) => n + f.data.length, 0) / 1e6;
console.log(
  `${load.meshes} Netze in ${load.files.length} Dateien (${mb.toFixed(1)} MB), ${load.pictures.length} Bilder, ${stock.sounds?.length ?? 0} Klänge: ${dir}`,
);
if (!values.send) {
  console.log("Nichts gesendet. Hochladen erst nach Freigabe mit --send.");
} else {
  if (!process.env.ROBLOX_ASSET_KEY || !process.env.ROBLOX_ASSET_CREATOR)
    throw Error("ROBLOX_ASSET_KEY oder ROBLOX_ASSET_CREATOR fehlt");
  const ledger = await upload(stock, {
    key: process.env.ROBLOX_ASSET_KEY,
    creator: process.env.ROBLOX_ASSET_CREATOR,
    file,
    name: (
      JSON.parse(
        readFileSync(join(project, "default.project.json"), "utf8"),
      ) as { name: string }
    ).name,
  });
  const done = bakeInto(project, stock, ledger);
  execFileSync("rojo", ["build", "default.project.json", "-o", "game.rbxlx"], {
    cwd: project,
    stdio: "pipe",
  });
  console.log(
    `${done.whole} von ${done.figures} Figuren kommen jetzt aus Roblox. Spiel neu gebaut.`,
  );
}
