import { readFileSync } from "node:fs";
import { z } from "zod";

const topics = [
  "tutorial",
  "progress",
  "economy",
  "shop",
  "social",
  "avatar",
  "interface",
  "originality",
  "performance",
] as const;
type Topic = (typeof topics)[number];
const row = z
  .object({
    id: z.string().regex(/^[a-z-]+$/),
    topic: z.enum(topics),
    when: z.array(z.string()).optional(),
    claim: z.string().min(20),
    advice: z.string().min(20),
    source: z.url().startsWith("https://create.roblox.com/docs/"),
    check: z.string(),
  })
  .strict();
/** What Roblox documents about its own platform, in our own words. */
export const principles = z
  .object({
    checked: z.iso.date(),
    evidence: z.literal("official-documentation"),
    note: z.string(),
    principles: z.array(row).min(1),
  })
  .strict()
  .parse(
    JSON.parse(
      readFileSync(
        new URL("../research/principles.json", import.meta.url),
        "utf8",
      ),
    ),
  );

// What a prompt can switch off. The wish of the user beats every convention.
const wishes: [Topic, RegExp][] = [
  ["tutorial", /tutorials?|hints?|hinweise?|hilfe|guidance|anleitung/],
  ["shop", /shops?|purchases?|monetization|monetarisierung|käufe|robux/],
  ["economy", /money|currency|coins?|geld|währung|münzen|economy/],
  ["progress", /progression|progress|goals?|quests?|fortschritt|ziele?|levels/],
  ["social", /multiplayer|friends|coop|koop|mehrspieler/],
  ["interface", /hud|interface|\bui\b|anzeigen?/],
  ["avatar", /avatars?/],
];
export function declined(prompt: string): Topic[] {
  const text = prompt.normalize("NFKC").toLowerCase();
  const solo = /\b(?:solo|single ?player|einzelspieler)\b/.test(text);
  return wishes
    .filter(
      ([topic, words]) =>
        (topic === "social" && solo) ||
        new RegExp(
          "(?<!\\p{L})(?:no|without|kein(?:e|en|em|er)?|ohne)\\s+(?:\\p{L}+\\s+)?(?:" +
            words.source +
            ")(?!\\p{L})",
          "u",
        ).test(text),
    )
    .map(([topic]) => topic);
}

/** The principles that matter for this game, and those the user overruled. */
export function platform(prompt: string, mechanics: string[]) {
  const off = declined(prompt);
  const used = principles.principles.filter(
    (p) =>
      !off.includes(p.topic) &&
      (!p.when || p.when.some((id) => mechanics.includes(id))),
  );
  return {
    priority:
      "The prompt decides. These notes fill gaps and never replace a requested rule, place or mood.",
    overruled: off,
    principles: used.map(({ id, advice, check }) => ({ id, advice, check })),
  };
}
