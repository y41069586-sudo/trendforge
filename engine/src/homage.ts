import { z } from "zod";
import listed from "../research/listings.json" with { type: "json" };
import described from "../research/references.json" with { type: "json" };

/**
 * Prompts that name an existing game. Only what players do there is taken, from
 * public descriptions with a source. Name, world, creatures, items, prices and
 * code are always new. A game nobody described here is reported as unknown
 * instead of being guessed.
 */
const Known = z.strictObject({
  title: z.string(),
  aliases: z.array(z.string()).default([]),
  sources: z.array(z.url()).min(1),
  /** One sentence in our own words about what players do. */
  play: z.string(),
  parts: z.array(
    z.strictObject({ part: z.string(), system: z.string().optional() }),
  ),
  unknown: z.array(z.string()),
});
type Known = z.infer<typeof Known>;
const guides = z
  .object({ checked: z.string(), games: z.array(Known) })
  .parse(described);
const listings = z
  .object({
    checked: z.string(),
    games: z.array(
      z.object({ title: z.string(), source: z.url(), observed: z.string() }),
    ),
  })
  .parse(listed);
const known: (Known & { checked: string })[] = [
  ...guides.games.map((g) => ({ ...g, checked: guides.checked })),
  ...listings.games.map((g) => ({
    title: g.title,
    aliases: [],
    sources: [g.source],
    play: g.observed,
    parts: [],
    unknown: ["Everything the public description leaves out"],
    checked: listings.checked,
  })),
];
const plain = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

const cue =
  /\b(?:re-?create|re-?build|re-?make|clone|copy|(?:a |the )?(?:game|something)? ?(?:just |exactly )?(?:like|similar to|inspired by|based on)|kopier(?:e|en)?|(?:ein )?(?:spiel|game|sowas|etwas)? ?(?:genau )?(?:wie|ähnlich wie|nach dem vorbild von|im stil von)|bau(?:e|en)?|mach(?:e|en)?)\s+(?:das spiel |the game |mir |me )?["„“'»]?([^"“”„'«»\n.,;!?]{3,60})/iu;
const after = /\b(?:nach|nachbauen|nachmachen)\b/iu;
const turn =
  /\s+(?:but|with|only|except|instead|in (?:a|an|the)|aber|mit|nur|statt|nach|nachbauen|nachmachen|ohne|without)\b.*$/iu;

export type Homage = {
  title: string;
  known: boolean;
  checked?: string;
  sources: string[];
  built: string[];
  open: string[];
  unknown: string[];
  changed: string;
  /** The brief to plan from: the user's own words first, then the mechanic. */
  brief: string;
};
/** Undefined unless a prompt asks for something like a named game. */
export function readHomage(prompt: string): Homage | undefined {
  const text = " " + plain(prompt) + " ";
  const hit = cue.exec(prompt);
  if (!hit) return;
  // "Build a racing game" names no game. Building something needs "nach".
  const loose = /^(?:bau|mach)/i.test(hit[0]);
  if (loose && !after.test(prompt.slice(hit.index))) return;
  const names = known.flatMap((game) =>
    [game.title, ...game.aliases].map((n) => ({ game, name: plain(n) })),
  );
  const found = names
    .filter(({ name }) => name.length > 2 && text.includes(` ${name} `))
    .sort((a, b) => b.name.length - a.name.length)[0];
  const strict = /re-?create|re-?build|re-?make|clone|copy|kopier/i.test(
    hit[0],
  );
  const title = hit[1]
    .replace(
      /^(?:ein(?:e|en)? |a |the )?(?:spiel|game|so (?:et)?was|something)\s+(?:genau\s+|just\s+)?(?:wie|like)\s+/iu,
      "",
    )
    .replace(turn, "")
    .trim();
  // "It moves like a bird" is a comparison, not a reference.
  if (!found && !strict && !loose) return;
  const changed =
    "Name, world, creatures, items, prices, menus and code are new. Only what players do is shared.";
  if (!found)
    return {
      title,
      known: false,
      sources: [],
      built: [],
      open: [],
      unknown: [
        `"${title}" is not described in research/references.json. Only the words of the prompt were read.`,
      ],
      changed,
      brief: prompt.replace(hit[0], title),
    };
  const { game } = found;
  const rest = plain(prompt)
    .replace(found.name, " ")
    .replace(
      /\b(?:recreate|rebuild|remake|clone|copy|kopiere?n?|nachbauen|baue?n?|mache?n?|nach|a game like|something like|like|wie|the game|das spiel|please|bitte)\b/g,
      " ",
    )
    .replace(/\s+/g, " ")
    .trim();
  return {
    title: game.title,
    known: true,
    checked: game.checked,
    sources: game.sources,
    built: game.parts.filter((p) => p.system).map((p) => p.part),
    open: game.parts.filter((p) => !p.system).map((p) => p.part),
    unknown: game.unknown,
    changed,
    brief: [rest, game.play].filter(Boolean).join(". "),
  };
}
