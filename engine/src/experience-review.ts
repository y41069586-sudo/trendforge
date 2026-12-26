import type { GameSpec } from "./spec.ts";
import type { audit } from "./quality.ts";
import type { Role } from "./agents.ts";

type Note = {
  path: string;
  rule: string;
  owner: Role;
  severity: "block" | "review";
  evidence: string;
  suggestion: string;
};

const normalize = (s: string) => s.trim().replace(/\s+/gu, " ").toLowerCase();

// Only definite unfinished text blocks a build. Rhythm and layout are proxies
// for a playtester to investigate, never a score or a reason to spend tokens.
export function reviewExperience(
  spec: GameSpec,
  layout: ReturnType<typeof audit>,
  newcomer: Record<string, unknown> = {},
) {
  const notes: Note[] = [];
  function copy(path: string, value: string, owner: Role) {
    const text = normalize(value);
    if (
      !text ||
      /^(?:\[?(?:todo|tbd|placeholder|platzhalter|insert text here)\]?|lorem ipsum(?: dolor sit amet)?)[.!…]*$/u.test(
        text,
      )
    )
      notes.push({
        path,
        owner,
        rule: "unfinished-copy",
        severity: "block",
        evidence: text ? "Placeholder marker" : "Blank required text",
        suggestion:
          "Replace only the marked text with specific wording for the existing action or place. Preserve all objectives, rooms and tests.",
      });
  }
  copy("meta.title", spec.meta.title, "designer");
  copy("design.coreLoop", spec.design.coreLoop, "designer");
  const groups = new Map<string, string[]>();
  for (const [i, room] of (spec.world?.rooms ?? []).entries()) {
    if (room.sign !== undefined)
      copy("world.rooms[" + i + "].sign", room.sign, "level-builder");
    const plan = layout.rooms[i];
    if (
      room.kind !== "room" ||
      room.dressing?.emptyReason ||
      !plan.positions.length
    )
      continue;
    const boxes = plan.positions
      .map(({ box }, j) =>
        JSON.stringify([
          plan.models[j],
          box.x,
          box.y,
          box.z,
          box.w,
          box.h,
          box.d,
        ]),
      )
      .sort();
    const key = JSON.stringify([room.prop, boxes]);
    const ids = groups.get(key) ?? [];
    ids.push(room.id);
    groups.set(key, ids);
  }
  for (const ids of groups.values()) {
    if (ids.length < 2) continue;
    notes.push({
      owner: "level-builder",
      path: "world.rooms",
      severity: "review",
      rule: "repeated-layout",
      evidence: "Matching model bounds in " + ids.join(", "),
      suggestion:
        "Walk between these spaces. If players lose orientation, vary a landmark or work area without obstructing the route.",
    });
  }
  let start = 0;
  let longestRun = 0;
  for (const [i, step] of spec.story.entries()) {
    const path = "story[" + i + "]";
    copy(path + ".chapter", step.chapter, "architect");
    copy(path + ".text", step.text, "architect");
    if (step.hint.trim()) copy(path + ".hint", step.hint, "architect");
    step.dialogue.forEach((line, j) =>
      copy(path + ".dialogue[" + j + "]", line, "architect"),
    );
    if (spec.story[i - 1]?.trigger !== step.trigger) start = i;
    const count = i - start + 1;
    longestRun = Math.max(longestRun, count);
    if (count >= 3 && spec.story[i + 1]?.trigger !== step.trigger)
      notes.push({
        owner: "architect",
        path: "story[" + start + ".." + i + "]",
        severity: "review",
        rule: "repeated-trigger",
        evidence: count + " consecutive " + step.trigger + " objectives",
        suggestion:
          "Play the sequence. Check whether risk, decisions or feedback change between objectives before varying the trigger.",
      });
  }
  const stages = spec.design.progression.map(normalize);
  if (stages.length >= 2 && new Set(stages).size === 1)
    notes.push({
      owner: "designer",
      path: "design.progression",
      severity: "review",
      rule: "flat-progression",
      evidence: stages.length + " identical progression descriptions",
      suggestion:
        "Compare the first and last cycle in play. Verify that a choice, challenge or reward changes.",
    });
  // Measured with a simulated newcomer. A sandbox may do without a goal, so
  // these stay questions for the playtest.
  if (newcomer.newcomerMeasured === 1) {
    const goal = Number(newcomer.firstGoalSeconds);
    const reward = Number(newcomer.firstRewardSeconds);
    const note = (evidence: string, suggestion: string) =>
      notes.push({
        owner: "designer",
        path: "design.coreLoop",
        severity: "review",
        rule: "first-minute",
        evidence,
        suggestion,
      });
    if (goal < 0 && reward < 0)
      note(
        "No goal on screen and no reaction in three minutes of simulated play",
        "State one first goal or confirm that this is a sandbox without goals.",
      );
    else if (reward < 0 || reward > 60)
      note(
        `First result after ${reward < 0 ? "more than 180" : reward} simulated seconds`,
        "Move the first rewarding action closer to the spawn. Early exits count against a game on Roblox.",
      );
    if (newcomer.newcomerNeededTeam === 1 && reward >= 0)
      note(
        "A single player got no result until others joined",
        "Give players who arrive first something to do alone, or gather them before the start.",
      );
  }
  return { objectives: spec.story.length, longestRun, notes };
}
