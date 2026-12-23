import {
  productionMatch,
  productionPlan,
  productionRules,
} from "./workshop.ts";
import { cargoRule } from "./formula.ts";
import { createHash } from "node:crypto";
import { landscape } from "./landscape.ts";
import { destinations, interpretBrief } from "./activities.ts";
import { parseSpec } from "./spec.ts";
import { complete } from "./complete.ts";
import { dress } from "./style.ts";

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
  const normalized = prompt
    .trim()
    .toLowerCase()
    .replace(/\s+/gu, " ")
    .replace(/[.!]$/, "");
  const timed =
    /;\s*(?:rounds|runden)(?: (\d+)\s*(?:s|seconds|sekunden))?$/.exec(
      normalized,
    );
  const text = timed ? normalized.slice(0, timed.index) : normalized;
  const production = productionMatch(text);
  if (production)
    return { production, match: undefined, scoring: undefined, timed };
  const [sentence, scoring, ...extra] = text.split(/;\s*/);
  const scored = /^(earn \d+ points for|sammle \d+ punkte für) /.test(sentence);
  if (extra.length || scored !== (scoring !== undefined)) return null;
  const request = sentence
    .replace(/^earn (\d+) points for /, "deliver $1 ")
    .replace(/^sammle (\d+) punkte für /, "liefere $1 ");
  const match =
    /^(?:deliver|liefere) (\d{1,2}) (\p{L}+) (?:from|von) (.{1,100}?) (optional(?:ly)? )?(?:via|über) (.{1,100}?) (?:to|an|zur|zum) (.{1,100}?)(?:,? (?:with|mit) upgrade (?:at|im|in) (.+))?$/u.exec(
      request,
    );
  return match ? { match, scoring, production: undefined, timed } : null;
}
export const isDelivery = (prompt: string) => deliveryMatch(prompt) !== null;
export function compileDelivery(prompt: string) {
  const parsed = deliveryMatch(prompt);
  if (!parsed)
    throw Error(
      "Expected: Deliver 12 batteries from workshop optional via research to clinic with upgrade at cafe",
    );
  const production = parsed.production && productionPlan(parsed.production);
  const [, amount, good, start, optional, middle, end, upgradeAt] =
    parsed.match ?? [];
  const goal = production?.goal ?? Number(amount);
  const cargo = cargoNames.get(production?.good ?? good);
  if (!cargo || goal < 5 || goal > 60)
    throw Error("Use 5–60 batteries, parcels, parts or supplies");
  const upgrade = !!production || !!upgradeAt;
  // Production assigns two suppliers, a workshop, a buyer and an upgrade desk.
  const labels = production
    ? ["airport", "research", "workshop", "clinic", "cafe"]
    : [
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
  let rewards: number[] | undefined;
  if (parsed.scoring !== undefined) {
    const sequence = /^(?:rewards|wertung) (\d{1,2}(?:,\s*\d{1,2}){1,3})$/.exec(
      parsed.scoring,
    );
    if (!sequence)
      throw Error("Expected rewards for each batch size, e.g. rewards 1,3,5,6");
    rewards = sequence[1].split(",").map(Number);
    if (
      rewards.length !== stops.length - 1 ||
      rewards.some((v) => v < 1 || v > 60)
    )
      throw Error("Provide one reward from 1 to 60 for each batch size");
  }
  // A conservative starting allowance, not a measured traversal time.
  const seriesSeconds = parsed.timed
    ? Number(parsed.timed[1] ?? Math.max(120, goal * (production ? 18 : 25)))
    : 0;
  if (
    parsed.timed &&
    (!Number.isInteger(seriesSeconds) ||
      seriesSeconds < 30 ||
      seriesSeconds > 7200)
  )
    throw Error("Round duration must be 30–7200 seconds");
  const config = {
    goal,
    cargo,
    required: !optional,
    upgrade,
    ...(rewards ? { rewards } : {}),
    ...(production
      ? {
          materials: production.materials,
          rewards: production.rewards,
          upgradeCost: production.upgradeCost,
        }
      : {}),
  };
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
  const sink = names.length - (upgrade ? 2 : 1);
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
  if (rewards) {
    const { source, task } = cargoRule(rewards);
    spec.custom.push({
      name: task.name,
      purpose: task.purpose,
      source,
      side: "server",
      checks: task.checks,
    });
    spec.meta.pitch =
      "Earn " +
      goal +
      " points delivering " +
      cargo +
      " to " +
      names[sink] +
      ".";
  }
  spec.design.progression = [
    ...(upgradeAt
      ? [
          (rewards ? "Spend two points at " : "Spend two deliveries at ") +
            names[sink + 1] +
            " to double future loads.",
        ]
      : []),
    spec.meta.pitch,
  ];
  if (production) {
    const { materials, rewards, upgradeCost } = production;
    for (const { task, source } of productionRules(
      materials,
      rewards,
      upgradeCost,
      goal,
      !!seriesSeconds,
    )) {
      spec.custom.push({
        name: task.name,
        purpose: task.purpose,
        source,
        side: "server",
        checks: task.checks,
      });
    }
    spec.meta.title = "Workshop Exchange";
    spec.meta.pitch = "Earn " + goal + " coins making " + cargo + " together.";
    spec.design.coreLoop =
      "Collect " +
      materials[0] +
      " at Terminal and " +
      materials[1] +
      " at Research. Craft at Workshop and sell at Clinic.";
    spec.design.progression = [
      "Sell batches of one to three for " + rewards.join("/") + " coins.",
      "Spend " + upgradeCost + " at Lounge to double future sales.",
      spec.meta.pitch,
    ];
  }
  spec.systems = [
    { id: "world/atmosphere", config: { preset: "day" } },
    ...(seriesSeconds ? [{ id: "core/state", config: { seriesSeconds } }] : []),
    { id: "economy/logistics", config },
    { id: "fx/feel", config: { mood: "drive" } },
  ];
  if (seriesSeconds)
    spec.design.progression.push(
      "Finish within " +
        seriesSeconds +
        " seconds for one team star. Start each round with fresh supplies and upgrades.",
    );
  return parseSpec(complete(dress(spec, prompt, true), prompt));
}
