import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const rows = z
  .array(
    z.object({
      universe_id: z.int().positive(),
      core_loop: z.string().min(1),
      mechanic_tag: z.string().min(1),
    }),
  )
  .parse(
    JSON.parse(
      readFileSync(
        new URL("../../lib/data/roblox-mechanics.json", import.meta.url),
        "utf8",
      ),
    ).items,
  );
export const trends = rows.map((r) => r.universe_id);
const rules: [RegExp, string][] = [
  [/einkommen|verdien|münz|geld|belohn/i, "economy/currency"],
  [/kaufen|upgrad|ausrüstung|verbesser/i, "economy/shop"],
  [/fang|sammel|loot|werkzeug|gegenständ/i, "player/inventory"],
  [/stehl|kampf|angriff/i, "player/combat"],
  [/monster|gegner|verfolg/i, "npc/agent"],
  [/fahr|auto|tuning/i, "vehicle/car"],
  [/lauf|spring|überquer|kletter/i, "player/abilities"],
  [/gebiet|abschnitt|zone|ziel|raum/i, "world/triggers"],
  [/bauen|platzier|wachstum|erzeug/i, "world/spawner"],
  [/team|koop|gemeinsam/i, "core/party"],
];
export function trendBrief(id: number) {
  const item = rows.find((r) => r.universe_id === id);
  if (!item) throw Error("Unknown trend");
  const steps = item.core_loop
    .split("→")
    .map((s) => s.trim())
    .filter(Boolean);
  return {
    source: "curated-mechanics",
    tag: item.mechanic_tag,
    loop: item.core_loop,
    steps: steps.map((action) => ({
      action,
      suggestions: rules
        .filter(([pattern]) => pattern.test(action))
        .map(([, system]) => system),
    })),
    constraint:
      "Change the setting, player decisions and progression using the requested twist. Use only original content. Verify originality manually.",
  };
}
export function repeatedLoop(reference: string, candidate: string) {
  const words = (s: string) =>
    new Set(s.toLowerCase().match(/[\p{L}\d]+/gu) ?? []);
  const a = words(reference),
    b = words(candidate);
  const common = [...a].filter((w) => b.has(w)).length;
  return common / Math.max(1, a.size + b.size - common) >= 0.8;
}
if (process.argv[1] === fileURLToPath(import.meta.url))
  console.log(JSON.stringify(trendBrief(Number(process.argv[2])), null, 2));
