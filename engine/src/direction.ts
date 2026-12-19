import { z } from "zod";
export const specialty = z
  .object({
    intent: z.string().min(1).max(240),
    decisions: z.array(z.string().min(1).max(180)).min(1).max(4),
    acceptance: z.string().min(1).max(240),
  })
  .strict();

// Each specialist reviews a small brief. Only the owning production role
// may write a GameSpec field. Playtest and quality decisions run in code.
export function direction(prompt: string) {
  const cinematic =
    /cinema|story|horror|dialog|cutscene|geschichte|scary|ending|quest/i.test(
      prompt,
    );
  const audio =
    cinematic || /audio|music|sound|radio|musik|rhythm|geräusch/i.test(prompt);
  return [
    [
      "creative-director",
      "designer",
      "Define one distinctive visual motif and player fantasy. Preserve explicit constraints.",
    ],
    [
      "game-designer",
      "architect",
      "Specify decisions, feedback, escalation, failure recovery and time to first reward.",
    ],
    ...(cinematic
      ? [
          [
            "story-writer",
            "architect",
            "Give a character a motive and relationships. Plant a clue before an earned reveal. Connect beats to player actions.",
          ],
        ]
      : []),
    [
      "world-designer",
      "level-builder",
      "Plan zones by purpose, safe arrival, navigable loops, landmarks and an escape route.",
    ],
    [
      "environment-artist",
      "level-builder",
      "Prioritize interaction paths and visible landmarks. Use furnishing clusters only where people live or work.",
    ],
    [
      "model-artist",
      "level-builder",
      "Select complementary silhouettes, surface mounts, readable scale and mobile part budget.",
    ],
    [
      "lighting-artist",
      "level-builder",
      "Light the next decision and preserve contrast against the background.",
    ],
    ...(cinematic
      ? [
          [
            "cinematic-director",
            "programmer",
            "Block shots, synchronize team scenes, localize captions and restore control on skip.",
          ],
        ]
      : []),
    ...(audio
      ? [
          [
            "sound-designer",
            "programmer",
            "Use approved spatial cues and contrast tension with silence. List missing rights as pending.",
          ],
        ]
      : []),
    [
      "gameplay-programmer",
      "programmer",
      "Bind validated server actions to the loop, team progress and late joins. Test each module.",
    ],
    [
      "interface-designer",
      "programmer",
      "Match the motif. Reserve touch targets, safe area and legible controller focus.",
    ],
  ].map(([agent, owner, task]) => ({ agent, owner, task }));
}
