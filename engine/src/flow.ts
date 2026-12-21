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
    "sport|sports|sportspiel|fußball|fussball|football|soccer|basketball|volleyball|tennis|hockey|handball|baseball|rugby|golf|rowing|rudern|staffellauf|badminton|cricket|lacrosse",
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
// These cues rank possible structures only. They never install a mechanic.
const cues: Partial<Record<Group, Record<string, string>>> = {
  mixed: {
    sequence: "then|followed by|alternating|anschließend|danach|dann",
    project: "repair|rebuild|restore|reparieren|wiederaufbauen|restaurieren",
    event:
      "host|organize|festival|regatta|race|rennen|tournament|competition|show|konzert|turnier|veranstalten",
    service: "run a|run an|serve|betreiben|bedienen",
    investigation: "mystery|investigate|aufklären",
  },
  tycoon: {
    manage: "manage|operate|betreibe|verwalten|leiten",
    demand: "demand|supply|profit|nachfrage|gewinn|umsatz",
    machinery:
      "droppers?|conveyors?|förderbänder|förderband|maschinen|machines",
    investment:
      "reinvest|reinvestieren|hire workers|arbeiter einstellen|production lines?|produktionslinien?",
    expansion:
      "expand the plot|grundstück erweitern|buy machines|maschinen kaufen",
  },
  simulator: {
    practice: "train|trainieren|üben",
    skill: "find|track|perform|aufspüren|finden",
    gather: "collect|gather|mine ores?|sammeln|sammle|abbauen",
    exchange: "sell|verkaufen|verkaufe|exchange|eintauschen",
    tools: "upgrade tools?|better tools?|bessere werkzeuge|backpack|rucksack",
  },
  horror: {
    evade: "escape|avoid|evade|entkommen|ausweichen|fliehen",
    sound: "listening|listener|echo|whispers?|flüstern|lauscht",
    darkness: "blackouts?|before dawn|stromausfall|vor sonnenaufgang",
    stalk: "follows|stalks?|hunts you|verfolgt dich|verfolgt uns",
    refuge: "hide in|im schrank|in schränken",
    dread: "creepy|unheimlich|düster|haunted",
  },
  survival: {
    scarcity: "hunger|thirst|durst|stay warm|warm bleiben",
    refuge: "campfire|lagerfeuer|shelter|unterschlupf",
  },
  obby: {
    gaps: "cross|crossing|überqueren|jump across|jump between|über abgründe|von plattform zu plattform",
    recovery: "checkpoints?|kontrollpunkte",
  },
  racing: {
    lap: "runden fahren|laps?|bestzeit",
    finish: "finish line|ziellinie|lap time",
  },
  roleplay: {
    roles: "choose a job|beruf wählen|choose a role|rolle wählen",
    home: "rent a house|haus mieten|decorate a home",
  },
  puzzle: {
    optics: "reflected|reflect|mirrors?|light|licht|spiegel",
    routing: "route|rotating|align|lenken|ausrichten",
    clues: "find clues|hinweise finden|hinweise sammeln",
    decode: "crack codes?|codes? knacken|solve riddles",
  },
  sports: {
    discipline: "relay|rowers?|staffel|ruderer",
    field: "baton|tracks?|scoring|court|staffelstab|spielfeld",
    score: "score goals?|tore schießen",
    ball: "pass the ball|ball passen",
  },
  flight: {
    runway: "takeoff|startbahn|landebahn",
    approach: "land safely|sicher landen",
  },
  arena: {
    rivals: "last one standing|letzter überlebender",
    duel: "defeat opponents|gegner besiegen",
  },
};
const study = references();
export function studyCounts(group: Group) {
  const games = study.games.filter((g) => g.genre === group);
  const counts: Record<string, number> = {};
  for (const game of games)
    for (const stage of new Set(game.stages))
      counts[stage] = (counts[stage] ?? 0) + 1;
  return { sample: games.length, counts };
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
  const film = has("film") && !blocked.includes("film");
  const ranked = patterns
    .flatMap((p) => {
      const mentioned = match(terms[p.genre]);
      if (mentioned === "blocked") return [];
      const signals = groups[p.genre].filter(has);
      const clues = Object.entries(cues[p.genre] ?? {})
        .filter(([, term]) => match(term) === "yes")
        .map(([key]) => key);
      const explicit = mentioned === "yes";
      if (
        p.genre === "mixed" &&
        !explicit &&
        !(
          (clues.includes("sequence") && clues.length >= 3) ||
          (clues.includes("event") && clues.includes("project"))
        )
      )
        return [];
      if (!explicit && !signals.length && clues.length < 2) return [];
      const score = (explicit ? 20 : 0) + signals.length + clues.length;
      return [{ p, score, signals, clues, explicit }];
    })
    .filter(
      (r, _, all) =>
        !(
          r.p.genre === "arena" &&
          !r.explicit &&
          r.signals.every((id) => id === "contest") &&
          all.some((other) => other.p.genre === "sports")
        ),
    )
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);
  if (!ranked.length && !story && !film && lobby === "unknown") return;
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
  const incompatible: Record<string, RegExp> = {
    film: /scene|cinema|opening|cutaway|camera/i,
    combat: /hits?|attack|combat|fight|weapon|damage/i,
    pursuit: /pursu|monster|chas(e|ing)/i,
    hide: /hide|hiding|refuge/i,
    grow: /upgrad|expan|capacity|improvement/i,
    hire: /worker|hire|staff/i,
    produce: /producer|production|factory/i,
    drive: /car\b|driv|vehicle/i,
    shop: /shop|buy|purchas|store|spend|invest|sale/i,
    story: /story|chapter|scene|clue|narrative|dialogue/i,
  };
  const allowed = (s: string) =>
    !(
      blocked.some((id) => incompatible[id]?.test(s)) ||
      (solo &&
        /\b(team\w*|party|group|crew|partner\w*|squad|paired|coordinated|helper|teammates?|pairing|players|match|challenge a friend)\b/i.test(
          s,
        )) ||
      (lobby === "blocked" &&
        /lobby|queue|staging|voting|waiting|pairing|matchmaking|quick match/i.test(
          s,
        ))
    );
  const options = ranked.map(({ p, signals, clues, explicit }) => {
    const { genre, ...suggestions } = p;
    const { sample, counts } = studyCounts(genre);
    return {
      genre,
      signals,
      clues,
      explicit,
      basis: explicit ? "requested" : "inferred",
      // Count descriptions, never infer what unmentioned features do in play.
      recurring: Object.entries(counts)
        .filter(
          ([stage, n]) =>
            n >= 2 &&
            2 * n >= sample &&
            (stage !== "lobby" || mode === "lobby") &&
            (stage !== "social" || !solo) &&
            (stage !== "story" || story),
        )
        .map(([stage]) => stage),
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
    priority:
      "Keep every requested action and exclusion. Recurring stages appear in at least half the sampled descriptions. Use compatible ones as design prompts only.",
    ...(film
      ? {
          camera:
            "Frame the next actionable landmark. On skip or interruption restore controls and preserve the objective.",
        }
      : {}),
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
