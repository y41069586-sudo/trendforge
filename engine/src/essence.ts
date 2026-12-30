import { readFileSync } from "node:fs";
import { z } from "zod";
import type { GameSpec } from "./spec.ts";
import type { Part } from "./techniques.ts";

/**
 * What makes a game a Roblox game: a machine that keeps dealing new situations
 * to people who see each other, not a small film one works off once. Stands above
 * every other rule about games, only the wish of the customer is stronger.
 */
const line = (min: number, max: number) => z.string().trim().min(min).max(max);
const parts = ["concept", "lead", "map", "things", "critic"] as const;
export const shapes = [
  "rounds",
  "run",
  "tower",
  "own-plot",
  "gather",
  "brawl",
  "job",
  "open-place",
  "sandbox",
  "story",
] as const;
export const Essence = z.strictObject({
  checked: z.iso.date(),
  note: line(80, 1200),
  counted: z.record(z.string(), z.int().min(0)),
  laws: z
    .array(
      z.strictObject({
        id: z.string().regex(/^[a-z-]+$/),
        rule: line(60, 480),
        why: line(20, 300),
        for: z.array(z.enum(parts)).min(1),
      }),
    )
    .min(5),
  shapes: z
    .array(
      z.strictObject({
        id: z.enum(shapes),
        name: line(5, 80),
        /** Year of the first well known one, null where no source said it. */
        since: z.string().nullable(),
        round: line(40, 300),
        again: line(20, 200),
        grows: line(10, 160),
        fits: z.array(z.string()).min(1),
      }),
    )
    .length(shapes.length),
  mistakes: z.array(line(30, 260)).min(3),
  order: line(60, 500),
});
export const essence = Essence.parse(
  JSON.parse(
    readFileSync(new URL("../research/essence.json", import.meta.url), "utf8"),
  ),
);
/** What one role has to know before anything else. */
export function essenceFor(part: Part) {
  const plan = part === "concept" || part === "lead" || part === "critic";
  return {
    roblox: {
      order: essence.order,
      laws: essence.laws.filter((l) => l.for.includes(part)).map((l) => l.rule),
      ...(plan ? { mistakes: essence.mistakes } : {}),
      ...(part === "concept"
        ? {
            shapes: essence.shapes.map(({ since: _, ...shape }) => shape),
          }
        : {}),
    },
  };
}

/** The part of a concept that comes back again and again. */
export const Round = z.strictObject({
  shape: z.enum(shapes).describe("Which of roblox.shapes it is"),
  minutes: z.number().min(0.2).max(60).describe("How long one round or run is"),
  goes: line(40, 360).describe("How a round begins, tightens and ends"),
  dealt: z
    .array(line(15, 180))
    .min(1)
    .max(6)
    .describe("What is different the next time without anybody building it"),
  number: line(3, 80).describe("The one number friends compare"),
  lost: line(20, 220).describe("How one loses and what one learns from it"),
  again: z
    .number()
    .min(0)
    .max(120)
    .describe("Seconds from losing until the hands do it again"),
  keeps: line(15, 200).describe("What stays and makes the next round better"),
  shown: line(15, 200).describe("What others see of it without a window"),
  others: line(15, 220).describe("How another player changes my round"),
});
export type Round = z.infer<typeof Round>;
const once =
  /\b(?:geschichte|story|kapitel|chapters?|film|erzähl\w*|narrative)\b/iu;
const calm =
  /\b(?:ruhig\w*|entspann\w*|calm|relax\w*|cosy|cozy|gemütlich\w*)\b/iu;
/** Whether a concept is a game one starts again, not a film with walking in it. */
export function reviewRound(
  round: Round | undefined,
  c: { players: { max: number }; camera: string; together: string },
  said: string[],
) {
  if (!round)
    return [
      "round: say what comes back again and again and what is different the next time. Without it this is a film, not a game",
    ];
  const wish = said.join(". ");
  const findings: string[] = [];
  if (round.shape === "story" && !once.test(wish))
    findings.push(
      "round.shape: nobody asked for a story. Take a shape that comes back and tell the story in it by the way",
    );
  if (round.shape !== "story" && round.dealt.length < 2)
    findings.push(
      "round.dealt: two things at least are dealt anew, or the third round is the first one again",
    );
  if (round.again > 20 && !calm.test(wish))
    findings.push(
      `round.again: ${round.again} seconds until one may try again are too long, 20 at most`,
    );
  if (c.players.max > 1 && c.together === "alone")
    findings.push(
      "together: there are others in it, say what they are to each other",
    );
  return findings;
}

const chance = new Set([
  "core/survive",
  "core/troubles",
  "core/contest",
  "economy/collection",
  "economy/rolls",
  "npc/foes",
  "npc/hunter",
]);
const growth = new Set([
  "economy/collection",
  "economy/currency",
  "economy/tycoon",
  "player/levels",
  "player/rebirth",
  "player/stride",
  "player/training",
]);
const draws = /\bRandom\.new\b|\bmath\.random\b|:Next(?:Integer|Number)\b/;
const keeps = /\bsave:(?:Update|Commit)\(/;
/**
 * What makes a finished game foreign on Roblox, read off its parts. Finds a small
 * film with walking in it, says nothing about whether the game is any fun.
 */
export function foreignIn(
  spec: GameSpec,
  /** Only the core stands yet: what grows comes with the rest. */
  early = false,
): string[] {
  const ids = spec.systems.map((s) => s.id);
  const server = spec.custom
    .filter((m) => m.side === "server")
    .map((m) => m.source);
  const story = spec.systems.find((s) => s.id === "story/chapters");
  const out: string[] = [];
  if (!ids.some((id) => chance.has(id)) && !server.some((s) => draws.test(s)))
    out.push(
      "Nothing is dealt anew, the second round is the first one again. Let chance choose what comes: rooms, finds, visitors, dangers, twists",
    );
  if (
    !early &&
    !ids.some((id) => growth.has(id)) &&
    !server.some((s) => keeps.test(s))
  )
    out.push(
      "Nothing one has done is still there on the next visit. Keep something that grows and that others see",
    );
  if (!early && story && !ids.some((id) => growth.has(id)))
    out.push(
      "It is a chain of chapters that is over once it was played. Put a round in the middle that comes back, and tell the story by the way",
    );
  if (
    (story?.config as { view?: string } | undefined)?.view === "first" &&
    !(spec.meta.genres ?? []).some((g) => /horror|scary|grusel/i.test(g))
  )
    out.push(
      "One never sees the own figure although nothing here is meant to frighten. Show it from behind, first person only by choice",
    );
  return out;
}
