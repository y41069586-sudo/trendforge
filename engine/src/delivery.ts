import { createHash } from "node:crypto";
import { landscape } from "./landscape.ts";
import { destinations, interpretBrief } from "./activities.ts";
import { parseSpec } from "./spec.ts";

const cargoNames = new Map([
  ["batterien", "batteries"],
  ["batteries", "batteries"],
  ["pakete", "parcels"],
  ["parcels", "parcels"],
  ["teile", "parts"],
  ["bauteile", "parts"],
  ["parts", "parts"],
  ["vorräte", "supplies"],
  ["supplies", "supplies"],
]);

// A bounded grammar keeps every mentioned location tied to an executable role.
function deliveryMatch(prompt: string) {
  const text = prompt
    .trim()
    .toLowerCase()
    .replace(/\s+/gu, " ")
    .replace(/[.!]$/, "");
  return /^(?:deliver|liefere) (\d{1,2}) (\p{L}+) (?:from|von) (.{1,100}?) (optional(?:ly)? )?(?:via|über) (.{1,100}?) (?:to|an|zur|zum) (.{1,100}?)(?:,? (?:with|mit) upgrade (?:at|im|in) (.+))?$/u.exec(
    text,
  );
}
export const isDelivery = (prompt: string) => deliveryMatch(prompt) !== null;
export function compileDelivery(prompt: string) {
  const match = deliveryMatch(prompt);
  if (!match)
    throw Error(
      "Expected: Deliver 12 batteries from workshop optional via research to clinic with upgrade at cafe",
    );
  const [, amount, good, start, optional, middle, end, upgradeAt] = match;
  const goal = Number(amount),
    cargo = cargoNames.get(good);
  if (!cargo || goal < 5 || goal > 60)
    throw Error("Use 5–60 batteries, parcels, parts or supplies");
  const labels = [
    start,
    ...middle.split(/,\s*| und | and /),
    end,
    ...(upgradeAt ? [upgradeAt] : []),
  ];
  const stops = labels.map((label) => {
    const word = label.replace(/^(?:the|der|dem|die|das|den) /, "");
    if (!/^[\p{L}-]+$/u.test(word))
      throw Error("Use one supported place name per stop");
    const found = interpretBrief(word);
    if (found.length !== 1) throw Error("Ambiguous stop " + word);
    return found[0].activity;
  });
  if (new Set(stops).size !== stops.length)
    throw Error("Each delivery stop must be distinct");
  const config = { goal, cargo, required: !optional, upgrade: !!upgradeAt };
  const seed =
    createHash("sha256")
      .update(JSON.stringify({ stops, config }))
      .digest()
      .readUInt32LE(0) >>> 1;
  const spec = landscape({
    brief: labels.join(", "),
    columns: 2,
    rows: 2,
    plots: stops.length,
    loops: 1,
    relief: 0,
    seed,
  });
  const ordered = spec
    .world!.rooms.filter((r) => r.activity)
    .map((r) => r.activity);
  if (ordered.join() !== stops.join())
    throw Error("Stop order changed during planning");
  const names = stops.map((s) => destinations[s]);
  const sink = names.length - (upgradeAt ? 2 : 1);
  spec.meta.title = names[0] + " Dispatch";
  spec.meta.source = { kind: "prompt", prompt };
  spec.meta.pitch =
    "Deliver " + goal + " " + cargo + " to " + names[sink] + " as a team.";
  spec.design.coreLoop =
    "Load at " +
    names[0] +
    ", " +
    (optional ? "optionally process at " : "process in order at ") +
    names.slice(1, sink).join(", ") +
    ", deliver at " +
    names[sink] +
    " and repeat.";
  spec.design.progression = [
    ...(upgradeAt
      ? [
          "Spend two deliveries at " +
            names[sink + 1] +
            " to double future loads.",
        ]
      : []),
    spec.meta.pitch,
  ];
  spec.systems = [
    { id: "world/atmosphere", config: { preset: "day" } },
    { id: "economy/logistics", config },
  ];
  return parseSpec(spec);
}
