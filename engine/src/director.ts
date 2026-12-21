import { z } from "zod";
import type { Intent } from "./intent.ts";
import type { GameSpec } from "./spec.ts";

const line = z.string().trim().min(4).max(320);
// Designer output is a sidecar, never executable code or part of GameSpec.
export const Treatment = z
  .object({
    motif: line,
    firstMove: line,
    feedback: line,
    decision: line,
    payoff: line,
    recovery: line,
    playtest: line,
  })
  .strict();
// Combine a player decision with a separate session rhythm and presentation.
const decisions: Record<string, string> = {
  catch:
    "Choose a reliable nearby catch or risk a longer cast for a rarer one.",
  orders:
    "Serve a simple request immediately or reserve supplies for a larger order.",
  produce:
    "Choose between a second input and clearing the bottleneck at the output.",
  delivery:
    "Choose a short exposed route or a longer route with a safe handoff.",
  pursuit:
    "Read the warning, then decide when to leave safety before the route closes.",
  hide: "Wait for the route to clear or leave cover early to save time.",
  race: "Take a wide line to preserve speed or cut inside with less margin.",
  flight:
    "Commit to the approach or go around when the alignment marker drifts.",
  solve:
    "Use the first solved state to predict a second one before changing it.",
  climb:
    "Choose a reliable landing or a harder jump that skips a moving section.",
  oxygen: "Use the remaining reserve to explore farther or return to refill.",
  restore:
    "Decide which interrupted function to bring back first and show its consequence.",
};

function rhythm(prompt: string, plan: Intent) {
  const first = plan.flow?.options[0]?.genre;
  if (
    /\b(?:endless|endlos|continuous|sandbox|without rounds|no rounds|ohne runden|keine runden)\b/i.test(
      prompt,
    )
  )
    return "continuous";
  if (/\b(?:rounds|runden|rematch|matches)\b/i.test(prompt)) return "rounds";
  if (plan.experience.play.narrative === "requested") return "chapters";
  if (first === "arena" || first === "sports" || first === "racing")
    return "rounds";
  if (first === "tycoon" || first === "simulator" || first === "roleplay")
    return "continuous";
  return "objective";
}

const pacing = {
  chapters: [
    "Make the first choice leave a visible trace. Revisit it with one new constraint.",
    "Resolve the consequence of that choice before closing the final objective.",
    "Keep completed objectives on retry and restore the active hint.",
  ],
  continuous: [
    "Choose between improving the current result and reaching a new work area.",
    "Show what changed during the next cycle. Leave a visible unfinished opportunity.",
    "Allow another attempt without resetting prior progress.",
  ],
  rounds: [
    "Offer a safe line and a riskier shortcut after the opening attempt.",
    "Resolve the decisive action once and show the result before offering another attempt.",
    "Clear temporary state before the next start. Never duplicate a reward.",
  ],
  objective: [
    "Expose two approaches with different consequences after the first success.",
    "Let the changed environment open the final action.",
    "Restore a reachable attempt without repeating the previous reward.",
  ],
};

export function direct(prompt: string, plan: Intent) {
  const { play } = plan.experience;
  const [main, second] = plan.flow?.options ?? [];
  const cadence = rhythm(prompt, plan);
  const [choice, result, recovery] = pacing[cadence];
  const excluded = [...plan.excluded, ...plan.conflicts];
  const negative =
    /(?:^|\s)(?:no|without|not|ohne|kein(?:e|en|em|er|es)?)(?:[ -]+[\p{L}]+){0,2}[ -]+$/iu;
  const mentions = (pattern: RegExp) =>
    [...prompt.matchAll(pattern)].some(
      (m) => !negative.test(prompt.slice(0, m.index)),
    );
  const launch = mentions(/\b(?:throw|toss|werfen|werfe|wirf|schleudern)\b/giu);
  const gravity = mentions(/\b(?:gravity|schwerkraft|gravitation)\b/giu);
  const calm = mentions(
    /\b(?:calm|cozy|cosy|peaceful|friedlich|entspannt|gemütlich)\b/giu,
  );
  const mood = calm
    ? "Warm pools of light, soft edges and a slow ambient pulse."
    : main?.genre === "horror"
      ? "Cool silhouettes, a warm safe landmark and a legible change before danger."
      : "Bold silhouettes and a single accent shared by the target, interaction and HUD.";
  const anchor = prompt.trim().slice(0, 160);
  const actions = plan.mechanics
    .map((m) => ({ id: m.id, word: m.evidence[0] }))
    .sort(
      (a, b) =>
        prompt.toLowerCase().indexOf(a.word) -
        prompt.toLowerCase().indexOf(b.word),
    );
  const action = actions.find((a) => Object.hasOwn(decisions, a.id));
  const decision = action ? decisions[action.id] : choice;
  const pivot = second
    ? " Make the result of " +
      main.genre +
      " change the next " +
      second.genre +
      " decision."
    : "";
  const cycle =
    mentions(/\b(?:collect|gather|sammeln|sammle)\b/giu) &&
    mentions(/\b(?:sell|verkaufen|verkaufe)\b/giu) &&
    !excluded.includes("shop");
  const motif = launch
    ? "Repeat the arc shape in the aiming cue, landing mark and result indicator."
    : mood;
  const treatment = Treatment.parse({
    motif,
    firstMove: launch
      ? "Spawn facing a clear landing zone. Aim and release one low-risk throw."
      : cycle
        ? "Face a starter pickup with the exchange visible beyond it. Carry one unit to the marked destination."
        : play.spawn,
    feedback: launch
      ? "Trace the flight, mark impact and keep the previous landing visible for comparison."
      : cycle
        ? "Move one icon from storage to the exchange and show the net balance change once."
        : play.feedback,
    decision:
      (launch && gravity
        ? "Choose a direct throw or bend a trajectory around a gravity well. Preview its pull before release."
        : cycle
          ? "Return with a small load now or follow the next pickup farther from the exchange."
          : decision) + pivot,
    payoff:
      launch && gravity
        ? "Use the changed pull from the first impact to reach a target previously out of range."
        : result,
    recovery: launch
      ? "Return a missed projectile to the launcher. Keep the last trajectory as a hint."
      : recovery,
    playtest: launch
      ? "Miss, retry, land once and verify one effect. Check that the touch aim cue stays visible."
      : cycle
        ? "Collect one unit and sell it twice. Confirm one payment and no negative stock."
        : play.check,
  });
  return {
    status: "untested-design" as const,
    origin: "local" as "local" | "designer",
    anchor,
    mood,
    actions: [
      ...actions.map((a) => a.id),
      ...(launch ? ["throw"] : []),
      ...(gravity ? ["gravity"] : []),
    ],
    excluded,
    entry: plan.flow?.mode ?? "direct",
    cadence,
    camera: play.camera,
    narrative: play.narrative,
    ...(plan.flow?.camera ? { shot: plan.flow.camera } : {}),
    ...(plan.flow?.story ? { arc: plan.flow.story } : {}),
    treatment,
  };
}
export type Direction = ReturnType<typeof direct>;

// Only transitions between proposed beats. No transition counts as runtime evidence.
export function storyboard(d: Direction) {
  const t = d.treatment;
  const reset =
    d.cadence === "rounds"
      ? "reset"
      : d.cadence === "continuous"
        ? "first"
        : "end";
  return [
    { id: "first", cue: t.firstMove, next: "response", failure: "retry" },
    { id: "response", cue: t.feedback, next: "choice" },
    { id: "choice", cue: t.decision, next: "resolution", failure: "retry" },
    { id: "retry", cue: t.recovery, next: "first" },
    { id: "resolution", cue: t.payoff, next: reset },
    ...(reset === "reset"
      ? [
          {
            id: "reset",
            cue: "Clear round state before the next first move.",
            next: "first",
          },
        ]
      : []),
  ];
}

export function reviewDirection(d: Direction, spec: GameSpec) {
  const has = (id: string) => spec.systems.some((s) => s.id === id);
  const flags: string[] = [];
  if (d.camera === "off" && has("camera/sequence"))
    flags.push("Check unwanted camera sequence");
  if (d.camera === "requested" && !has("camera/sequence"))
    flags.push("Locate requested camera implementation");
  if (d.narrative === "off" && spec.story.length)
    flags.push("Check unwanted story objectives");
  if (d.narrative === "requested" && !spec.story.length)
    flags.push("Locate requested story progression");
  if (d.excluded.includes("shop") && has("economy/shop"))
    flags.push("Check unwanted shop");
  return { status: "unplayed", flags, playtest: d.treatment.playtest };
}

// Keep downstream briefs short. The complete user request remains authoritative.
export function brief(d: Direction, role: string) {
  const { motif, firstMove, decision, feedback, payoff, recovery, playtest } =
    d.treatment;
  const common = {
    cadence: d.cadence,
    entry: d.entry,
    excluded: d.excluded,
    camera: d.camera,
    narrative: d.narrative,
  };
  if (role === "designer" || role === "repair")
    return {
      ...common,
      actions: d.actions,
      treatment: d.treatment,
      arc: d.arc,
      shot: d.shot,
    };
  if (role === "level-builder")
    return { ...common, motif, mood: d.mood, firstMove, decision, payoff };
  if (role === "architect")
    return { ...common, firstMove, decision, payoff, recovery, playtest };
  return { ...common, motif, firstMove, feedback, payoff, recovery, playtest };
}
