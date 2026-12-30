import { readFileSync } from "node:fs";
import { z } from "zod";
import { essenceFor } from "./essence.ts";
import { lessonsFor } from "./lessons.ts";
import { marketFor } from "./market.ts";
import { type About, playFor } from "./playbook.ts";
import { declined } from "./principles.ts";

/**
 * How good games are made: what developers, designers and the documentation say
 * about first minutes, loops, upgrades, prices, feel, windows and selling, in our
 * own words. Every role gets the rules for its work, for every kind of game.
 */
const parts = ["concept", "lead", "map", "things", "critic"] as const;
export type Part = (typeof parts)[number];
const topics = [
  "start",
  "loop",
  "upgrades",
  "economy",
  "return",
  "feel",
  "interface",
  "money",
  "learn",
  "fun",
] as const;
export const Techniques = z.strictObject({
  checked: z.iso.date(),
  note: z.string().min(40),
  techniques: z
    .array(
      z.strictObject({
        id: z.string().regex(/^[a-z-]+$/),
        topic: z.enum(topics),
        for: z.array(z.enum(parts)).min(1),
        rule: z.string().min(40).max(300),
        why: z.string().min(20).max(240),
        /** practitioner is the experience of developers, not a proof. study measured it. */
        evidence: z.enum(["official-documentation", "practitioner", "study"]),
        sources: z.array(z.url()).min(1),
      }),
    )
    .min(1),
  videos: z.array(
    z.strictObject({
      id: z.string().length(11),
      title: z.string(),
      by: z.string(),
      views: z.int(),
      /** listing: only title, description and views were readable. */
      read: z.enum(["listing", "transcript"]),
    }),
  ),
});
export const { techniques, videos } = Techniques.parse(
  JSON.parse(
    readFileSync(
      new URL("../research/techniques.json", import.meta.url),
      "utf8",
    ),
  ),
);
// What the customer switched off takes its rules along.
const without: Partial<Record<(typeof topics)[number], string>> = {
  money: "shop",
  economy: "economy",
  upgrades: "progress",
  interface: "interface",
};
export const craftRule =
  "craft is what experienced developers found out. The wish of the customer and the mood of the game beat it. A rule about something this game does not have does not apply, never add coins, levels or a shop because of it.";
/** about: what a concept says players do, where there is one already. */
export function craftFor(part: Part, said: string[], about?: About) {
  const off: string[] = declined(said.join(". "));
  // What was measured in own games helps where rules of play are made.
  const found = part === "concept" || part === "lead" ? lessonsFor([]) : [];
  return {
    // What a Roblox game is stands before everything that makes one better.
    ...essenceFor(part),
    craftRule,
    ...(found.length ? { found } : {}),
    craft: techniques
      .filter(
        (t) => t.for.includes(part) && !off.includes(without[t.topic] ?? ""),
      )
      .map((t) => t.rule),
    ...(part === "things" ? {} : playFor(part, said, about)),
    ...(part === "things" || part === "map"
      ? {}
      : marketFor(part, said, about)),
  };
}
/**
 * For one wish about a finished game: what makes parts of it good, without what is
 * only decided before a game exists (market, reasons to come back, what to watch).
 */
export function craftForChange(said: string[]) {
  const off: string[] = declined(said.join(". "));
  return {
    craftRule,
    craft: techniques
      .filter(
        (t) =>
          t.for.includes("lead") &&
          t.topic !== "return" &&
          t.topic !== "learn" &&
          !off.includes(without[t.topic] ?? ""),
      )
      .map((t) => t.rule),
    ...playFor("lead", said),
  };
}
