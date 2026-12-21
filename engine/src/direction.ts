import { intent, type Intent } from "./intent.ts";
import { z } from "zod";
export const specialty = z
  .object({
    intent: z.string().min(1).max(240),
    decisions: z.array(z.string().min(1).max(180)).min(1).max(4),
    acceptance: z.string().min(1).max(240),
  })
  .strict();

// A local instruction goes to the owning role without a separate model turn.
// Only explicit exclusions or absent optional features omit a responsibility.
export type Assignment = {
  agent: string;
  owner: "designer" | "architect" | "level-builder" | "programmer";
  task: string;
  mode: "specialist" | "local" | "omitted";
  reason: string;
};

export function direction(
  prompt: string,
  plan: Intent = intent(prompt),
): Assignment[] {
  const text = prompt.normalize("NFKC").toLowerCase();
  const ids = new Set(plan.mechanics.map((m) => m.id));
  const has = (...names: string[]) => names.some((n) => ids.has(n));
  const parts = text.split(
    /[,;.!?\n]|\b(?:but|aber|instead|sondern|mit|with)\b/u,
  );
  function signal(term: RegExp) {
    let positive = false;
    for (const part of parts)
      for (const m of part.matchAll(new RegExp(term.source, "gu"))) {
        if (
          /(?:^|\s)(?:no|without|not|ohne|kein(?:e|en|er|em|es)?)(?:[ -]+[\p{L}]+){0,2}[ -]+$/u.test(
            part.slice(0, m.index),
          )
        )
          return "off";
        positive = true;
      }
    return positive ? "on" : "absent";
  }
  const horror = plan.flow?.options.some((o) => o.genre === "horror") ?? false;
  const hybrid = (plan.flow?.options.length ?? 0) > 1;
  const complex = hybrid || ids.size >= 4;
  const cinematic = plan.experience.play.camera === "requested";
  const narrative = plan.experience.play.narrative === "requested";
  const visual =
    signal(
      /\b(?:art style|visual identity|stilisiert|stilisier\w+|stylized|aesthetic|retro|neon|low poly|pixel art)\b/,
    ) === "on";
  const interior =
    signal(
      /\b(?:rooms?|interiors?|furniture|hospital|clinic|house|hotel|mansion|krankenhaus|klinik|räume|zimmer|möbel|einrichtung|wohnungen?)\b/,
    ) === "on";
  const landscape =
    signal(
      /\b(?:terrain|forest|islands?|cities|city|jungle|wald|inseln?|stadt|landschaft|biomes?)\b/,
    ) === "on";
  const geometry =
    signal(
      /\b(?:3d|models?|modelle?|meshes|props|modular|maschinen|machines?|custom vehicles?)\b/,
    ) === "on";
  const sounds = signal(
    /\b(?:audio|sounds?|soundtrack|sounddesign|ton|geräusche?|sfx)\b/,
  );
  const music = signal(/\b(?:music|musik|rhythm|rhythmus)\b/);
  const audio =
    sounds !== "off" &&
    (sounds === "on" ||
      music === "on" ||
      horror ||
      cinematic ||
      signal(/\b(?:radio|listen|hear|hört|hören|schrei|whisper|flüstern)\b/) ===
        "on");
  const light = signal(
    /\b(?:lighting|shadows?|dark|night|flashlights?|licht|beleuchtung|nacht|dunk\w+|taschenlamp\w*)\b/,
  );
  const noInterface =
    signal(/\b(?:ui|interface|user interface|benutzeroberfläche)\b/) === "off";
  const ui =
    has("shop", "oxygen") ||
    signal(/(?<![\p{L}])menü(?![\p{L}])/u) === "on" ||
    signal(
      /\b(?:hud|ui|menu|menü|mobile|touch|controller|interface|inventory|inventar|accessibility|barrierefrei\w*)\b/,
    ) === "on";
  const physics =
    has("flight", "drive", "combat", "pursuit", "transport") ||
    signal(/\b(?:gravity|schwerkraft|physics|physik|throw|werfen)\b/) === "on";
  const spatial =
    interior ||
    landscape ||
    plan.spaces.length >= 2 ||
    has(
      "race",
      "navigate",
      "flight",
      "drive",
      "delivery",
      "pursuit",
      "climb",
      "hide",
    );
  const entries: Assignment[] = [];
  function add(
    agent: string,
    owner: Assignment["owner"],
    active: boolean,
    reason: string,
    task: string,
    omit?: string,
  ) {
    entries.push({
      agent,
      owner,
      task,
      mode: omit ? "omitted" : active ? "specialist" : "local",
      reason:
        omit ??
        (active ? reason : "Covered by the local brief and primary role"),
    });
  }
  add(
    "creative-director",
    "designer",
    complex || visual || (plan.review && !plan.flow),
    "Distinctive style, mixed systems or unresolved idea",
    "Define one distinctive visual motif and player fantasy. Preserve explicit constraints.",
  );
  add(
    "game-designer",
    "architect",
    complex ||
      has("produce", "orders", "hire", "contest", "grow") ||
      plan.review,
    "Progression, competition or unresolved mechanics",
    "Specify decisions, feedback, escalation, failure recovery and time to first reward.",
  );
  add(
    "story-writer",
    "architect",
    narrative,
    "Narrative requested",
    "Give a character a motive and relationships. Plant a clue before an earned reveal. Connect beats to player actions.",
    narrative
      ? undefined
      : plan.experience.play.narrative === "off"
        ? "Story excluded"
        : "No narrative requested",
  );
  add(
    "world-designer",
    "level-builder",
    spatial,
    "Navigation, terrain or linked spaces",
    "Plan zones by purpose, safe arrival, navigable loops, landmarks and an escape route.",
  );
  add(
    "environment-artist",
    "level-builder",
    interior || landscape || visual,
    "Dressing or environment identity",
    "Prioritize interaction paths and visible landmarks. Use furnishing clusters only where people live or work.",
  );
  add(
    "model-artist",
    "level-builder",
    geometry || has("flight", "drive", "produce") || (interior && complex),
    "Distinct geometry or detailed equipment",
    "Select complementary silhouettes, surface mounts, readable scale and mobile part budget.",
  );
  add(
    "lighting-artist",
    "level-builder",
    light !== "off" && (horror || light === "on" || visual),
    "Visibility or atmosphere",
    "Light the next decision and preserve contrast against the background.",
  );
  add(
    "cinematic-director",
    "programmer",
    cinematic,
    "Camera sequence requested",
    "Block shots, localize captions and restore control on skip." +
      (has("team") ? " Synchronize group scenes." : ""),
    cinematic
      ? undefined
      : plan.experience.play.camera === "off"
        ? "Cutscenes excluded"
        : "No camera sequence requested",
  );
  add(
    "sound-designer",
    "programmer",
    audio,
    "Audio cues, tension or cinematic timing",
    "Use approved spatial cues and contrast tension with silence. List missing rights as pending." +
      (music === "off" ? " Exclude music." : ""),
    audio
      ? undefined
      : sounds === "off"
        ? "Audio excluded"
        : music === "off"
          ? "Music excluded"
          : "No specialized audio requested",
  );
  add(
    "gameplay-programmer",
    "programmer",
    physics ||
      has("team", "save") ||
      complex ||
      plan.mechanics.some((m) => m.custom !== ""),
    "Physics, server state or custom logic",
    "Bind validated server actions to the loop and test each module." +
      (has("team") ? " Preserve team progress and late joins." : ""),
  );
  add(
    "interface-designer",
    "programmer",
    ui || complex,
    "Multiple resources, controls or UI requested",
    "Match the motif. Reserve touch targets, safe area and legible controller focus.",
    noInterface ? "Interface excluded" : undefined,
  );
  return entries;
}
