/**
 * Mends an ability that was learned and turned out to have a fault:
 *
 *   node scripts/mend-ability.ts <new ability.json> <spec.json of the game it showed in> <folder for the builds>
 *
 * Nobody edits a proven ability by hand. The mended one keeps every expectation,
 * brings at least one more that the old one fails, and passes in two games again.
 */
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { type Ability, keepAbility, loadAbilities } from "../src/abilities.ts";
import { otherGames, reviewAbility, tryGame, tryOther } from "../src/invent.ts";
import { parseSpec, type GameSpec } from "../src/spec.ts";

const [file, game, out] = process.argv.slice(2).map((p) => resolve(p));
const json = (path: string) => JSON.parse(readFileSync(path, "utf8"));
const known = loadAbilities();
const next = json(file) as Ability;
const old = known.find((a) => a.id === next.id);
if (!old) throw Error(`There is no ability ${next.id}`);
const checked = reviewAbility(
  next,
  { id: old.id, title: old.title, play: old.say } as never,
  old,
);
const ability = checked.ability;
const findings = [...checked.findings];
const lost = old.scenarios.filter(
  (s) =>
    !ability?.scenarios.some((n) => JSON.stringify(n) === JSON.stringify(s)),
);
if (lost.length)
  findings.push(`Changed or gone: ${lost.map((s) => s.name).join(", ")}`);
const fresh = (ability?.scenarios ?? []).filter(
  (s) => !old.scenarios.some((o) => o.name === s.name),
);
if (!fresh.length) findings.push("A scenario that shows the fault is missing");
const spec = parseSpec(json(game));
/** The game as it is, only the code of the ability is another. */
const swapped = (): GameSpec => {
  const s = structuredClone(spec);
  for (const m of ability!.modules) {
    const own = s.custom.find((c) => c.name === m.name);
    if (own) own.source = m.source;
  }
  return parseSpec(s);
};
const dir = (name: string) => {
  const d = join(out, name);
  mkdirSync(d, { recursive: true });
  return d;
};
const say = (list: string[]) => {
  console.error(list.join("\n"));
  process.exit(1);
};
if (findings.length || !ability) say(findings);
const other = otherGames(ability!, known, "", spec).next().value;
if (!other) say(["No other game has what it needs"]);
const broken = tryOther(
  other!,
  { ...old, scenarios: fresh },
  dir("other-before"),
);
if (!broken.findings.length)
  say(["The old ability passes the new scenario as well, it shows no fault"]);
console.log("vorher:", broken.findings[0].slice(0, 200));
const first = tryGame(swapped, dir("game"));
const second = tryOther(other!, ability!, dir("other"));
if (first.findings.length || second.findings.length)
  say([...first.findings, ...second.findings]);
const folder = fileURLToPath(new URL("../abilities", import.meta.url));
const { proof } = json(join(folder, `${old.id}.json`));
rmSync(join(folder, `${old.id}.json`));
keepAbility(folder, ability!, {
  ...proof,
  attempts: proof.attempts + 1,
  date: new Date().toISOString(),
  games: [
    {
      prompt: spec.meta.title,
      gates: first.gates,
      scenarios: first.scenarios,
    },
    { prompt: other!.text, gates: second.gates, scenarios: second.scenarios },
  ],
});
console.log(`${old.id} besteht in „${spec.meta.title}“ und „${other!.text}“`);
