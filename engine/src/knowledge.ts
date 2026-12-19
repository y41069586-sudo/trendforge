import { rank } from "./skills.ts";
import { createHash } from "node:crypto";
import { z } from "zod";

// Authored project heuristics. Neither API documentation nor measured results.
const principles = [
  [
    "space",
    "level design architecture flur architektur map",
    "Frame each exit with one unique landmark. Walk the shortest and fallback routes with the largest avatar.",
  ],
  [
    "composition",
    "props room hospital krankenhaus decoration",
    "Place a hand-held object on a support beside its likely user. A vase belongs within reach of the bed. Reserve sightlines before filling corners.",
  ],
  [
    "motivation",
    "reward simulator belohnung progression",
    "Show an attainable first upgrade before introducing a second currency. Measure the first decision and reward separately.",
  ],
  [
    "tension",
    "horror monster suspense story versteck jumpscare",
    "Teach the warning in a safe encounter. Vary quiet and pursuit intervals. Leave two exits or one reachable refuge.",
  ],
  [
    "economy",
    "tycoon shop economy balancing wirtschaft",
    "Simulate earn, spend and reinvest cycles across low and high income rates. Reject an unaffordable first purchase or runaway passive yield.",
  ],
  [
    "movement",
    "combat arena obby sprint kampf",
    "Telegraph the hit before damage. Test recovery time against dodge distance. Recompute range and cooldown on the server.",
  ],
  [
    "physics",
    "flight aircraft car flugzeug physics racing",
    "Verify neutral input, stall, recovery, touchdown and changing ownership. Keep obstacles out of the takeoff corridor.",
  ],
  [
    "cinema",
    "camera sound audio cutscene story kamera untertitel",
    "Give establishing shots time to read. Cut to the clue on its sound cue. Keep speech legible without audio. Restore player control on interruption.",
  ],
  [
    "access",
    "hud mobile ui accessibility touch barrierefreiheit",
    "Test a long translated subtitle at narrow width. Offer a shape alongside color cues. Leave controller focus reachable when a modal closes.",
  ],
  [
    "network",
    "multiplayer coop koop roblox performance server",
    "Reconstruct late-join state from the server. Check departure mid-objective. Bound remote traffic and stagger NPC updates.",
  ],
  [
    "story",
    "dialogue mystery story hospital rätsel geheimnis",
    "Plant a discrepancy in a mundane prop. Require a later decision that reinterprets it. Avoid gating progress on a skippable line.",
  ],
  [
    "lighting",
    "lighting shadow light licht horror",
    "Use a brighter value behind the interactive silhouette. Check the return route after the outage and with an empty battery.",
  ],
] as const;
export function knowledge(query: string) {
  return rank(
    query,
    principles.map((r) => r.join(" ")),
  )
    .slice(0, 4)
    .map(({ index }) => {
      const [topic, , advice] = principles[index];
      return {
        topic,
        advice,
        source: "Risebrick editorial v1",
        status: "heuristic",
      };
    });
}

// Deliberately excludes prompts, source, identifiers and free-form customer data.
// Only reviewed, owner-authored examples can enter the offline corpus.
const approved = z
  .object({
    origin: z.literal("owner-original"),
    rights: z.literal(true),
    reviewed: z.literal(true),
    family: z.string().regex(/^[a-z][a-z0-9-]{1,60}$/),
    systems: z.array(z.string().regex(/^[a-z-]+\/[a-z-]+$/)).min(1),
    scores: z.array(z.number().min(0).max(100)).min(1),
  })
  .strict();
export function corpus(input: unknown[]) {
  const rows = input.map((i) => approved.parse(i));
  const train:typeof rows = [],
    holdout:typeof rows = [];
  for (const row of rows) {
    const bucket = createHash("sha256").update(row.family).digest()[0] % 5;
    (bucket === 0 ? holdout : train).push(row);
  }
  return { train, holdout };
}
