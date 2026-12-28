/**
 * Puts everything that tells how a game came about next to the game: what was
 * learned from real games, questions and answers, style sheet, diary of the
 * director, step cards, the gate, pictures and what the test player met.
 *
 *   node scripts/keep.ts <finished build> <folder of the concepts> [film.mp4]
 */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, join, resolve } from "node:path";
import sharp from "sharp";

const [build, concepts, film] = process.argv.slice(2).map((p) => resolve(p));
if (!build || !concepts || !existsSync(join(build, "spec.json")))
  throw Error("node scripts/keep.ts <finished build> <concepts> [film.mp4]");
const out = join(concepts, "spiel");
// What a critic wrote about the game before stays.
const verdict = join(out, "kritiker.md");
const said = existsSync(verdict) ? readFileSync(verdict) : undefined;
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "bilder"), { recursive: true });
if (said) writeFileSync(verdict, said);

type Any = Record<string, any>;
const read = (folder: string, file: string): Any | undefined =>
  existsSync(join(folder, file))
    ? JSON.parse(readFileSync(join(folder, file), "utf8"))
    : undefined;
/** Nothing kept names a folder of the machine it was built on. */
const clean = (value: unknown): unknown =>
  typeof value === "string"
    ? value.startsWith("/")
      ? basename(value)
      : value.replaceAll(build, "")
    : Array.isArray(value)
      ? value.map(clean)
      : value && typeof value === "object"
        ? Object.fromEntries(
            Object.entries(value).map(([k, v]) => [k, clean(v)]),
          )
        : value;
const list = (rows: unknown) =>
  (Array.isArray(rows) ? rows : rows ? [rows] : [])
    .map((r) => `- ${typeof r === "string" ? r : JSON.stringify(clean(r))}`)
    .join("\n");

for (const file of [
  "spec.json",
  "blueprint.json",
  "concept.json",
  "comparison.json",
  "cast.json",
  "drawn.json",
  "gate.json",
  "sounds.json",
  "stylesheet.json",
  "steps.json",
  "week.json",
]) {
  const data = read(build, file);
  if (data)
    writeFileSync(join(out, file), JSON.stringify(clean(data), null, 1) + "\n");
}
for (const [file, name] of [
  ["steps.md", "schrittkarten.md"],
  ["gate.md", "tor.md"],
  ["player-view.md", "ohne-schalter.md"],
] as const)
  if (existsSync(join(build, file)))
    copyFileSync(join(build, file), join(out, name));

const from = read(concepts, "concepts.json");
if (from) {
  const wish = from.wish as { said?: string[]; answers?: unknown[] };
  writeFileSync(
    join(out, "fragen.md"),
    `# Fragen und Antworten\n\nAuftrag: ${from.idea}\n\n${list(wish?.said?.slice(1))}\n`,
  );
  const games = (from.facts?.studied?.games ?? []) as Any[];
  writeFileSync(
    join(out, "spielberichte.md"),
    `# Was echte Spiele dieser Art zeigen\n\nAngesehen, nicht gespielt. Eigene Worte, ohne Namen.\n\n` +
      games
        .map(
          (g, i) =>
            `## Spiel ${i + 1}\n\n${g.pitch}\n\n${g.hook ?? ""}\n\n**Anfang:** ${g.start ?? "ungesehen"}\n\n**Schleife:**\n${list(g.loop)}\n\n**Lehren:**\n${list(g.lessons)}\n`,
        )
        .join("\n") +
      (from.found?.kind
        ? `\n## Was daraus für diesen Satz folgt\n\n${from.found.kind.name}: ${from.found.kind.what}\n\n${from.found.kind.fits}\n`
        : ""),
  );
}
const diary = read(build, "diary.json") as Any[] | undefined;
if (diary)
  writeFileSync(
    join(out, "bautagebuch.md"),
    `# Bautagebuch\n\n` +
      diary
        .map(
          (d) =>
            `## Runde ${d.round}\n\n**Gesehen:** ${d.saw}\n\n**Grund:** ${d.because}\n\n**Geändert:**\n${list(d.changed) || "- nichts"}\n${d.returned?.length ? `\n**Zurückgenommen:**\n${list(d.returned)}\n` : ""}`,
        )
        .join("\n"),
  );
const stranger = readdirSync(build)
  .filter((f) => /^stranger-\d+\.json$/.test(f))
  .sort()
  .at(-1);
const played = stranger && read(build, stranger);
if (played)
  writeFileSync(
    join(out, "test-spieler.md"),
    `# Ergebnis des Test-Spielers\n\nEin Programm spielt, kein Mensch.\n\n**Befunde:**\n${list(played.findings) || "- keine"}\n\n` +
      (played.visits as Any[])
        .map(
          (v, i) =>
            `## Besuch ${i + 1}, ${Number(v.minutes).toFixed(1)} Minuten\n\n| Sekunde | Neu | Art |\n|---|---|---|\n` +
            (v.news as Any[])
              .map(
                (n) =>
                  `| ${Math.round(n.at)} | ${String(n.what).replaceAll("|", "/")} | ${n.kind} |`,
              )
              .join("\n"),
        )
        .join("\n\n") +
      "\n",
  );

// The pictures of the gate, small enough for a repository.
const gate = join(build, "gate");
const last = existsSync(gate)
  ? readdirSync(gate)
      .filter((f) => /^\d+$/.test(f))
      .sort((a, b) => +a - +b)
      .at(-1)
  : undefined;
if (last)
  for (const file of readdirSync(join(gate, last), { recursive: true }))
    // The line-up holds pictures of real games, they stay where they were looked at.
    if (/\.png$/.test(String(file)) && !/hit|line|picture-/.test(String(file)))
      await sharp(join(gate, last, String(file)))
        .resize({ width: 960, withoutEnlargement: true })
        .jpeg({ quality: 78 })
        .toFile(
          join(out, "bilder", basename(String(file)).replace(/\.png$/, ".jpg")),
        );
if (existsSync(join(build, "player-view.jpg")))
  copyFileSync(
    join(build, "player-view.jpg"),
    join(out, "bilder", "ohne-schalter.jpg"),
  );
if (film) copyFileSync(film, join(out, "spielen.mp4"));
console.log(out);
