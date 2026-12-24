/**
 * Ten things customers typically say, as a fixed list. Whether an answer is
 * right is decided here and not by whoever answered: the right kind of answer,
 * at the right place, in the right direction, and nothing beside it.
 */
import { z } from "zod";
import { At, differences, spell, valueAt } from "./edits.ts";
import type { Reply } from "./changes.ts";
import type { GameSpec } from "./spec.ts";

export const Wish = z.strictObject({
  id: z.string().regex(/^[a-z][a-z-]+$/),
  said: z.string().min(1),
  /** Which kind of answer is right. */
  kind: z.enum(["change", "why", "praise", "ask", "cannot"]),
  /** Where something has to change, and how. */
  at: At.optional(),
  /** Reads the number out of a text, for example out of a program. */
  read: z.string().optional(),
  goes: z.enum(["up", "down", "other", "gone"]).optional(),
  /** Everything else that may move with it. Whatever is not named must not. */
  with: z.array(At).default([]),
  /** Something in the same message the customer wants to keep. */
  keeps: z.boolean().default(false),
});
export type Wish = z.infer<typeof Wish>;
const size = (v: unknown, read?: string): number | undefined => {
  if (typeof v === "number") return v;
  if (typeof v === "string" && read) return Number(v.match(RegExp(read))?.[1]);
  return Array.isArray(v) ? v.length : undefined;
};
/** What is wrong with an answer to a wish of the list. */
export function judge(
  wish: Wish,
  got: { kind: Reply["kind"]; kept: number },
  before: GameSpec,
  after: GameSpec,
): string[] {
  if (got.kind !== wish.kind)
    return [`${wish.id}: answered with ${got.kind}, right is ${wish.kind}`];
  const out: string[] = [];
  if (wish.keeps && !got.kept)
    out.push(`${wish.id}: the praise in it was not remembered`);
  const allowed = [...(wish.at ? [wish.at] : []), ...wish.with].map((a) =>
    JSON.stringify(a).slice(0, -1),
  );
  // Values of one mechanic stand in each of its modules.
  const plain = (at: At) =>
    JSON.stringify(
      at[0] === "custom" && at[2] === "config"
        ? ["custom", "*", ...at.slice(2)]
        : at,
    );
  for (const d of differences(before, after))
    if (!allowed.some((a) => plain(d).startsWith(a)))
      out.push(`${wish.id}: ${spell(d)} has nothing to do with it`);
  if (!wish.at || !wish.goes) return out;
  const at = wish.at.map((step) =>
    step === "*" ? before.custom[0]?.name : step,
  ) as At;
  const [a, b] = [valueAt(before, at), valueAt(after, at)];
  const [p, q] = [size(a, wish.read), size(b, wish.read)];
  const right = {
    up: p !== undefined && q !== undefined && q > p,
    down: p !== undefined && q !== undefined && q < p,
    other: JSON.stringify(a) !== JSON.stringify(b),
    gone: a !== undefined && (b === undefined || (p ?? 0) > (q ?? 0)),
  }[wish.goes];
  if (!right) out.push(`${wish.id}: ${spell(at)} did not go ${wish.goes}`);
  return out;
}
