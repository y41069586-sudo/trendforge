// Startet alle Prüfungen des Projekts gleichzeitig und zeigt am Ende nur die Ergebnisse.
//   npm run check:all              alles
//   npm run check:all -- engine    nur die Engine (oder: site)
// Volle Ausgaben liegen in engine/out/check/<name>.log.
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, createWriteStream, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { availableParallelism, homedir, tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const engine = join(root, "engine");
const logs = join(engine, "out", "check");
const only = process.argv[2];
if (only && only !== "engine" && only !== "site") {
  console.error("Aufruf: npm run check:all [-- engine | site]");
  process.exit(2);
}

const env = { ...process.env, PATH: [join(homedir(), ".local/bin"), process.env.PATH].join(delimiter) };
// Sonst zeichnet jeder Testbau Bilder und läuft in seine Zeitgrenze.
delete env.RISEBRICK_EYES;
env.RISEBRICK_TYPES ||= ["/opt/roblox", join(homedir(), "roblox")]
  .map((dir) => join(dir, "globalTypes.d.luau"))
  .find(existsSync) ?? "";

// Ein Lauf legt rund 5 GB Testspiele an. Früher blieben sie liegen, bis die Platte voll war.
const scratch = mkdtempSync(join(tmpdir(), "pruefung-"));
// Postgres läuft als eigener Nutzer und muss durch diesen Ordner hindurch.
chmodSync(scratch, 0o711);
env.TMPDIR = scratch;
process.on("exit", () => rmSync(scratch, { recursive: true, force: true }));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => process.exit(130));

// Ohne diese Werkzeuge würden Tests still übersprungen. Das darf nicht wie „grün“ aussehen.
const missing = ["rojo", "selene", "lune", "luau-lsp"].filter((tool) => spawnSync(tool, ["--version"], { env }).error);
if (!env.RISEBRICK_TYPES || !existsSync(env.RISEBRICK_TYPES)) missing.push("globalTypes.d.luau (RISEBRICK_TYPES)");
if (env.RISEBRICK_TYPES)
  for (const part of ["manual.txt", "meaning/model.safetensors"])
    if (!existsSync(join(dirname(env.RISEBRICK_TYPES), part))) missing.push(`${part} (Roblox-Doku)`);
if (!existsSync(join(root, "node_modules"))) missing.push("node_modules");
if (!existsSync(join(engine, "node_modules"))) missing.push("engine/node_modules");
if (missing.length) {
  console.error(`Es fehlt: ${missing.join(", ")}\nEinmal ausführen: bash scripts/setup-tools.sh`);
  process.exit(2);
}

const examples = ["hospital", "tycoon", "flight", "horror-intro", "horror-atmosphaere"];
// Lange Prüfungen zuerst, damit am Ende nicht eine allein übrig bleibt.
const checks = [
  ["engine", "Engine-Tests", engine, "npm", "test"],
  ["site", "Backend-Durchlauf", root, "node", "--test", "scripts/backend.test.mjs"],
  ["site", "Testlauf mit 450 Credits", root, "node", "--test", "scripts/trial.test.mjs"],
  ["site", "Eigene Seite mit Credits", root, "node", "--test", "scripts/own-worker.test.mjs"],
  ["site", "Starter-Probe", root, "node", "--test", "scripts/starter.test.mjs"],
  ["site", "Website-Build", root, "npm", "run", "build"],
  ["engine", "Bausteine", engine, "npm", "run", "check-library"],
  ...examples.map((name) => ["engine", `Beispiel ${name}`, engine, "npm", "run", "build-game", "--", `examples/${name}.json`]),
  ["engine", "Engine-Typen", engine, "npm", "run", "check"],
  ["engine", "Luau-Lint", engine, "npm", "run", "lint:luau"],
  ["site", "Datenbank und Montag", root, "node", "--test", "scripts/db.test.mjs", "scripts/credits.test.mjs", "scripts/monday.test.mjs"],
  ["site", "Warteliste", root, "node", "--test", "scripts/waitlist.test.mjs"],
  ["site", "ESLint", root, "npm", "run", "lint"],
].filter(([part]) => !only || part === only);

rmSync(logs, { recursive: true, force: true });
mkdirSync(logs, { recursive: true });
const start = Date.now();
const seconds = (since) => `${Math.round((Date.now() - since) / 1000)} s`;

function run([, name, cwd, command, ...args]) {
  const file = join(logs, `${name.toLowerCase().replaceAll(" ", "-")}.log`);
  const began = Date.now();
  return new Promise((done) => {
    const out = createWriteStream(file);
    const child = spawn(command, args, { cwd, env, stdio: ["ignore", "pipe", "pipe"] });
    child.stdout.pipe(out, { end: false });
    child.stderr.pipe(out, { end: false });
    child.on("error", (error) => out.write(String(error)));
    child.on("close", (code) => out.end(() => {
      const text = readFileSync(file, "utf8");
      const count = (word) => Number(text.match(new RegExp(`^(?:#|ℹ) ${word} (\\d+)`, "m"))?.[1] ?? 0);
      const tests = count("tests") ? `${count("pass")}/${count("tests")} Tests` : "";
      const skipped = count("skipped") ? `, ${count("skipped")} übersprungen` : "";
      const ok = code === 0;
      console.log(`${ok ? "ok    " : "FEHLER"}  ${name.padEnd(28)} ${seconds(began).padStart(6)}  ${tests}${skipped}`);
      done({ name, ok, file, text });
    }));
  });
}

const results = [];
const queue = [...checks];
await Promise.all(Array.from({ length: Math.max(2, Math.min(4, availableParallelism())) }, async () => {
  for (let next = queue.shift(); next; next = queue.shift()) results.push(await run(next));
}));

const failed = results.filter((result) => !result.ok);
for (const { name, file, text } of failed) {
  console.log(`\n--- ${name}: letzte Zeilen, vollständig in ${file}\n${text.trimEnd().split("\n").slice(-25).join("\n")}`);
}
console.log(`\n${failed.length ? `${failed.length} von ${results.length} Prüfungen fehlgeschlagen` : `Alle ${results.length} Prüfungen bestanden`} nach ${seconds(start)}`);
process.exit(failed.length ? 1 : 0);
