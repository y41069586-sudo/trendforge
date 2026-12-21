import { readFileSync } from "node:fs";
import { z } from "zod";

// Research metadata stays local. Only the original design suggestions cross
// the model boundary. These are hypotheses, never runtime evidence.
const groups = {
  arena: ["contest", "defense", "combat"],
  flight: ["flight"],
  horror: ["pursuit", "hide"],
  mixed: [],
  obby: ["climb"],
  puzzle: ["solve"],
  racing: ["race"],
  roleplay: ["social"],
  simulator: ["catch", "cultivate"],
  sports: [],
  survival: ["oxygen", "hazard"],
  tycoon: ["produce", "orders", "hire"],
};
type Group = keyof typeof groups;
const terms: Record<Group, string> = {
  arena: "arena|pvp|duel|duell",
  flight:
    "flight|runway|landebahn|flugzeug|aviation|flugsimulator|flugsimulation",
  horror: "horror|horrorspiel|grusel|gruselspiel|scary|jumpscares?",
  mixed: "mixed|hybrid|mischgenre|minigames|minispiele",
  obby: "obby|parkour|hindernisparcours",
  puzzle: "puzzle|rätsel|rätselspiel|escape room",
  racing: "racing|rennen|rennspiel|autorennen|kart",
  roleplay: "rp|roleplay|rollenspiel",
  simulator: "simulator|simulation|sammelspiel",
  sports:
    "sport|sports|sportspiel|fußball|fussball|football|soccer|basketball|volleyball|tennis|hockey|handball|baseball|rugby",
  survival: "survival|überleben|überlebensspiel|survive|überlebe",
  tycoon: "tycoon|wirtschaftsspiel",
};
const genre = z.enum(Object.keys(groups) as [Group, ...Group[]]);
const advice = z.string().min(10).max(340);
const read = (name: string): unknown =>
  JSON.parse(
    readFileSync(
      new URL("../research/" + name + ".json", import.meta.url),
      "utf8",
    ),
  );
const patterns = z
  .array(
    z
      .object({
        genre,
        entry: advice,
        loop: advice,
        progress: advice,
        exit: advice,
        test: advice,
      })
      .strict(),
  )
  .parse(read("patterns"));
export function references() {
  return z
    .object({
      checked: z.iso.date(),
      evidence: z.literal("public-description"),
      games: z.array(
        z
          .object({
            genre,
            placeId: z.int().positive(),
            title: z.string().min(1),
            source: z
              .url()
              .regex(
                /^https:\/\/(www\.roblox\.com\/games\/|games\.roblox\.com\/v1\/games\?universeIds=)\d+/,
              ),
            observed: z.string().min(12),
            stages: z
              .array(
                z.enum([
                  "entry",
                  "lobby",
                  "loop",
                  "story",
                  "progress",
                  "finish",
                  "retry",
                  "social",
                ]),
              )
              .min(1),
          })
          .strict(),
      ),
    })
    .parse(read("listings"));
}
const negative =
  /(?:^|\s)(?:no|without|kein(?:e|en|em|er|es)?|ohne|not)(?:[ -]+[\p{L}]+){0,2}[ -]+$/u;
function mentions(parts: string[], pattern: string) {
  const matcher = new RegExp(
    "(?<![\\p{L}\\p{N}])(?:" + pattern + ")(?![\\p{L}\\p{N}])",
    "gu",
  );
  let yes = false,
    no = false;
  for (const part of parts)
    for (const m of part.matchAll(matcher)) {
      if (negative.test(part.slice(0, m.index))) no = true;
      else yes = true;
    }
  return no ? "blocked" : yes ? "yes" : "unknown";
}
export function planFlow(
  parts: string[],
  actions: string[],
  blocked: string[],
) {
  const has = (id: string) => actions.includes(id);
  const match = (terms: string) => mentions(parts, terms);
  const lobby = match("lobby|lobbies|wartelobby|warteraum|matchmaking");
  const solo =
    (match("solo|singleplayer|single player|alleine?|einzelspieler") ===
      "yes" &&
      !has("team")) ||
    blocked.includes("team");
  const story = has("story") && !blocked.includes("story");
  const ranked = patterns
    .flatMap((p) => {
      const mentioned = match(terms[p.genre]);
      if (
        mentioned === "blocked" ||
        blocked.some((id) => (groups[p.genre] as string[]).includes(id))
      )
        return [];
      const signals = groups[p.genre].filter(has);
      const score = (mentioned === "yes" ? 10 : 0) + signals.length;
      return score
        ? [{ p, score, signals, explicit: mentioned === "yes" }]
        : [];
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);
  if (!ranked.length && !story && lobby === "unknown") return;
  const main = ranked[0]?.p.genre;
  function entryMode() {
    if (lobby === "blocked") return "direct";
    if (lobby === "yes") return "lobby";
    if (solo) return "direct";
    if (main === "sports" || main === "arena") return "match";
    if (!has("team")) return "direct";
    if (main === "racing") return "vote";
    if (main === "obby") return "pair";
    if (main === "horror" || main === "survival" || main === "puzzle")
      return "party";
    return "direct";
  }
  const mode = entryMode();
  const start = {
    direct:
      "Start at a safe first action. Do not require a separate waiting area.",
    lobby:
      "Show the objective, capacity and ready state. Allow cancellation and start once eligible.",
    match:
      "Show the match objective before queuing. Restore the queue if a team loses a player.",
    vote: "Close course selection at a deadline. Use a deterministic tie break and show the result before the start.",
    pair: "Require mutual consent, allow cancellation and return the remaining partner safely on disconnect.",
    party:
      "Show party readiness at a shared departure point. Remove disconnected votes and support the requested minimum size.",
  }[mode];
  // Drop suggestions that could override explicit constraints.
  const allowed = (s: string) =>
    !(
      (solo &&
        /\b(team\w*|party|group|crew|partner\w*|squad|paired|coordinated|helper|teammates?|pairing|players|match|challenge a friend)\b/i.test(
          s,
        )) ||
      (lobby === "blocked" &&
        /lobby|queue|staging|voting|waiting|pairing|matchmaking|quick match/i.test(
          s,
        )) ||
      (blocked.includes("story") &&
        /story|chapter|scene|clue|narrative/i.test(s)) ||
      (blocked.includes("shop") && /shop|buy|purchase|store/i.test(s))
    );
  const options = ranked.map(({ p, signals, explicit }) => {
    const { genre, ...suggestions } = p;
    return {
      genre,
      signals,
      explicit,
      entry: allowed(suggestions.entry) ? suggestions.entry : start,
      loop: allowed(suggestions.loop)
        ? suggestions.loop
        : "Teach one action at low risk, then vary its consequence.",
      progress: allowed(suggestions.progress)
        ? suggestions.progress
        : "Make the result of each completed action visible.",
      exit: allowed(suggestions.exit)
        ? suggestions.exit
        : "Offer a clear stopping point and a safe retry.",
      test: allowed(suggestions.test)
        ? suggestions.test
        : "Complete the first objective alone. Retry it and verify no duplicate credit.",
    };
  });
  return {
    status: "design-hypothesis" as const,
    ...(solo
      ? { solo: "Every required action must be completable alone." }
      : {}),
    mode,
    start,
    options,
    ...(story
      ? {
          story:
            "Open with a playable question. Let a player action reveal a clue. Carry a decision into a later scene and resolve it at the ending. Skipping dialogue must preserve the objective.",
        }
      : {}),
    ...(options.length > 1
      ? {
          bridge:
            "Choose one primary loop. Make a result from it change a decision in the second activity. Verify the handoff and a safe retry without duplicating rewards.",
        }
      : {}),
  };
}
