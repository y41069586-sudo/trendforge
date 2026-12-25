import { experience } from "./experience.ts";
import { planFlow } from "./flow.ts";
import { loadLibrary, resolveOrder } from "./library.ts";
import type { GameSpec } from "./spec.ts";
import { probeProduction } from "./production.ts";

// Verb-level planning hints, independent of genre. Each match proposes a
// falsifiable playtest and distinguishes library support from missing logic.
type Rule = [string, RegExp, string[], string, string, string?];
const rules: Rule[] = [
  [
    "contest",
    /compete|contest|arena|tournament|rounds(?!\s+\d+\s*s)|wettbewerb|turnier|opponents|relay|score points|golf|volleyball|football|soccer/,
    ["core/party", "core/state"],
    "End the round once, resolve ties and reset scores after departures.",
    "Scoring, win conditions and round reset.",
    "Fair starts, contest area and spectator boundary",
  ],
  [
    "defense",
    /defend|shield|dodge|parry|verteidigen|abwehren|ausweichen|tag opponents/,
    ["player/combat", "player/health"],
    "A valid block prevents one hit. Reject impossible timing and duplicate hits.",
    "Block windows, cooldowns and objective ownership.",
    "Visible threat angles with cover",
  ],
  [
    "hazard",
    /survive|überleben|shelter|sauerstoffmangel|keep.{1,24} warm|afloat|storm|hail|rainstorm|meteor|hazards?|freeze to death|erfrieren|hunger|thirst/,
    ["player/health", "core/state"],
    "Exposure drains a bounded resource and safe zones let players recover.",
    "Exposure, depletion, recovery and failure thresholds.",
    "Reachable shelter and safe recovery points",
  ],
  [
    "gate",
    /doors?|türen?|gates?|floodgates?|locked|unlock|schlüssel|verschlossen\w*/,
    ["world/doors", "world/triggers"],
    "Reach the prerequisite before opening a gate and reject early entry.",
    "Connect each condition to a specific gate.",
    "Approach and return path on both sides",
  ],
  [
    "restore",
    /restore|rebuild|repair|reparier\w*|wiederaufbau|wiederherstellen|renovate|mystery|investigate|aufklären|quests?/,
    ["story/objectives", "world/triggers"],
    "Progress survives a join and cannot skip a prerequisite.",
    "Order restoration steps and reveal the resulting state.",
    "Milestones with visible before and after states",
  ],
  [
    "social",
    /visitors?|customer choices?|trade roles|work as|roleplay|rollenspiel|verhandeln|negotiate|greet|interview/,
    ["npc/dialogue", "core/state"],
    "Replay a decision and check its consequences for each role.",
    "Role permissions and branching interactions.",
    "Conversation points with an exit",
  ],
  [
    "avoid",
    /escape|evade|avoid|entkommen|fliehen|schleichen|sneak|follows|stalk\w*/,
    ["npc/agent", "world/triggers"],
    "Detect a threat before it reaches the player and leave by a viable exit.",
    "Identify the hazard and whether an actual pursuer is needed.",
    "Alternate retreat paths and readable warnings",
  ],
  [
    "navigate",
    /checkpoints?|mapping|map the|navigation|navigate|waypoints?|orientierung|kartier\w*|explore|erkunden/,
    ["world/triggers", "story/objectives"],
    "Reach each marker and recover after leaving the route.",
    "Route state, checkpoint activation and recovery.",
    "Legible landmarks along a connected path",
  ],
  [
    "escort",
    /escort|begleiten|beschützen|rescue|retten/,
    ["npc/agent", "story/objectives"],
    "A lost companion can rejoin without blocking progression.",
    "Friendly following, rescue checks and recovery.",
    "Safe passage with regroup points",
  ],
  [
    "cultivate",
    /grow|harvest|watering|anbauen|bewässer\w*|ernten|cultivate|train animals/,
    ["world/spawner", "core/state"],
    "Advance a growth cycle once per valid input and collect exactly once.",
    "Resource lifecycle and timed state transitions.",
    "Accessible plots with visible growth stages",
  ],

  [
    "team",
    /multiplayer|ko[ -]?op|co[ -]?op|friends|freunden|gemeinsam|mehrspieler|teams?|together|cooperative|two players/,
    ["core/party"],
    "Late join and leader exit preserve team progress.",
    "",
  ],
  [
    "submerged",
    /underwater|unterwasser|unter wasser|submerged|diving|tauchen|divers?|flooded/,
    ["world/atmosphere"],
    "Surface and depth transitions preserve movement and visibility.",
    "Connect depth, buoyancy and underwater controls.",
    "Surface access and safe depth bands",
  ],
  [
    "catch",
    /fishing|catch(?:ing)? fish|angeln|fischfang|fische fangen|fängt fische/,
    ["player/inventory", "world/spawner"],
    "A valid catch adds one item. Reject repeated or distant claims.",
    "Validate timing, distance, contention and stock.",
    "Harvest nodes with a safe return path",
  ],
  [
    "orders",
    /restaurant|bakery|bäckerei|cafe|café|serve customers|bestellungen|customer orders/,
    ["economy/currency", "player/inventory"],
    "Deliver matching stock once per order and reject duplicate payment.",
    "Customer queue, recipes and order settlement.",
    "Separate supply, preparation and customer queues",
  ],
  [
    "hire",
    /hir(?:e|ing)(?: staff| workers| employees)?|personal einstellen|mitarbeiter einstellen|stellen personal ein|recruit/,
    ["economy/currency"],
    "Insufficient funds cannot hire. One hire occupies one slot.",
    "Worker assignment, capacity and production effects.",
    "Staff stations and clear service paths",
  ],
  [
    "produce",
    /production|produktion|tycoons?|factories|factory|fabrik|mills?|refinery|saltworks|reinvest|automated|industrial output|manufactur\w*/,
    ["economy/tycoon", "economy/currency"],
    "Only the plot owner receives production income.",
    "",
    "Claimable plots and a visible input to output path",
  ],
  [
    "transport",
    /conveyors?|förderbänder|förderband|moving platforms?|moving gondolas?|rotating platforms?|branches rotate|rising platforms?|unfold|beweglichen? plattformen/,
    ["world/movers"],
    "Cargo reaches its endpoint without trapping the player.",
    "",
    "Unobstructed transport lanes",
  ],
  [
    "grow",
    /expand(?:ing)?|erweitern|ausbauen|ausbau|expansion|upgrades?/,
    ["economy/currency"],
    "Pay once, unlock capacity and keep previous routes accessible.",
    "Apply purchased capacity and update geometry.",
    "Reserved expansion space",
  ],
  [
    "flight",
    /fly(?:ing)?|aircraft|airplanes?|flugzeuge?|fliegen|planes?|landing|land safely|land gently|take off|landung|gliders?|airfields?|flight|pilots?/,
    ["vehicle/aircraft", "camera/modes"],
    "Take off, bank and land within the marked strip.",
    "",
    "Open airspace, runway and obstacle-free approaches",
  ],
  [
    "drive",
    /driv(?:e|ing)|cars?|autos?|fahrzeuge?|karts?/,
    ["vehicle/car"],
    "Accelerate, steer, brake and recover from a rollover.",
    "",
    "Drivable lanes and recovery areas",
  ],
  [
    "race",
    /rac(?:e|ing)|rennen|laps?|rundkurs/,
    ["world/triggers", "core/state"],
    "Reject skipped checkpoints and repeated finish rewards.",
    "Ordered checkpoints, lap timing and results.",
    "Connected circuit with start and finish",
  ],
  [
    "pursuit",
    /monster|chase|jagen|verfolg\w*|pursu\w*|patrol/,
    ["npc/agent"],
    "Break line of sight and escape before contact.",
    "",
    "Patrol graph with alternate exits",
  ],
  [
    "hide",
    /hiding|hide|versteck(?!te)\w*/,
    ["world/hiding"],
    "A second occupant cannot enter a taken spot.",
    "",
    "Cover near escape paths",
  ],
  [
    "combat",
    /combat|battle|kampf|kämpfen|fight|duels?|duell/,
    ["player/combat", "player/health"],
    "Reject remote hits and duplicate damage.",
    "",
    "Cover and protected spawns",
  ],
  [
    "climb",
    /climb\w*|kletter\w*|parkour|obby|springen|jump(?:ing)?|scale|descend/,
    ["player/abilities", "world/triggers"],
    "Each jump is reachable. A fall returns to the last checkpoint.",
    "Checkpoint persistence and reset logic.",
    "Traversable gaps and fallback ledges",
  ],
  [
    "solve",
    /puzzles?|rätsel|solve|decipher|matching|light puzzles?|logic|sequences?|decode|unlock|entriegeln/,
    ["world/triggers", "core/state"],
    "Invalid inputs never advance the solution.",
    "Puzzle state, feedback and reset.",
    "Clues reachable before their gate",
  ],
  [
    "story",
    /story|dialog\w*|geschichte|chapters?|kapitel/,
    ["story/objectives", "npc/dialogue"],
    "Rejoining cannot lose or duplicate objectives.",
    "",
    "Narrative landmarks and interaction sightlines",
  ],
  [
    "film",
    /cutscenes?|cinematic\w*|kamerafahrt/,
    ["camera/sequence"],
    "Skip or interrupt without losing camera control.",
    "",
  ],
  [
    "save",
    /save|speicher\w*|persistent/,
    ["core/save"],
    "Rejoin restores progress without duplicating items.",
    "",
  ],
  [
    "oxygen",
    /oxygen|sauerstoff/,
    ["player/health", "ui/hud"],
    "Drain at depth, refill safely and prevent negative reserves.",
    "Server-managed reserve with recovery.",
    "Reachable refill points",
  ],
  [
    "shop",
    /shop|store|laden/,
    ["economy/shop"],
    "Reject unaffordable purchases without changing balances.",
    "",
  ],
  [
    "delivery",
    /deliver\w*|liefer\w*|courier|kurier/,
    ["player/inventory", "world/triggers"],
    "Deliver only assigned cargo to the requested destination.",
    "Cargo identity and delivery validation.",
    "Pickup and drop-off with return loop",
  ],
];

function clauses(text: string) {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(
      /(unterwasser|restaurant|flugzeug|fischfang|sauerstoff)(?=[a-zäöüß])/gu,
      "$1 ",
    )
    .split(/[,.;!?\n]|\b(?:but|aber|instead|sondern|mit|with)\b/u);
}
export function intent(prompt: string) {
  if (!prompt.trim() || prompt.length > 6000)
    throw Error("Expected a brief of 1–6000 characters");
  const library = loadLibrary();
  const parts = clauses(prompt);
  const excluded: string[] = [],
    conflicts: string[] = [];
  const mechanics = rules.flatMap(
    ([id, pattern, systems, check, custom, space]) => {
      const matcher = new RegExp(
        "(?<![\\p{L}\\p{N}])(?:" + pattern.source + ")(?![\\p{L}\\p{N}])",
        "gu",
      );
      const evidence = new Set<string>();
      let negative = false;
      for (const part of parts)
        for (const m of part.matchAll(matcher)) {
          const before = part.slice(0, m.index);
          if (
            /(?:^|\s)(?:no|without|kein(?:e|en|em|er|es)?|ohne|not)(?:[ -]+[\p{L}]+){0,2}[ -]+$/u.test(
              before,
            )
          )
            negative = true;
          else evidence.add(m[0]);
        }
      if (negative) (evidence.size ? conflicts : excluded).push(id);
      if (!evidence.size || negative) return [];
      return [
        {
          id,
          evidence: [...evidence].slice(0, 3),
          systems,
          check,
          custom,
          space,
        },
      ];
    },
  );
  const ids = mechanics.map((m) => m.id);
  const dependencies = resolveOrder(
    [...new Set(mechanics.flatMap((m) => m.systems))],
    library,
  );
  const spaces = mechanics.flatMap((m) => (m.space ? [m.space] : []));
  const blocked = [...excluded, ...conflicts];
  const flow = planFlow(parts, ids, blocked);
  return {
    method: "offline-hints",
    flow,
    experience: experience(flow, blocked),
    mechanics,
    dependencies,
    spaces,
    excluded,
    conflicts,
    review: !mechanics.length || !!conflicts.length,
    production: probeProduction(ids),
  };
}
export type Intent = ReturnType<typeof intent>;
export function compareIntent(plan: Intent, spec: GameSpec) {
  const used = new Set(
    resolveOrder(
      spec.systems.map((s) => s.id),
      loadLibrary(),
    ),
  );
  return plan.mechanics.map((m) => ({
    id: m.id,
    missingCandidates: m.systems.filter((id) => !used.has(id)),
    customNeeded: m.custom,
    check: m.check,
    status: "unverified",
  }));
}
