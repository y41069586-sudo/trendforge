import { studyCounts, type planFlow } from "./flow.ts";

type Flow = ReturnType<typeof planFlow>;
type Genre = NonNullable<Flow>["options"][number]["genre"];

// Design hypotheses for the first controllable moment, never a game template.
const moments: Record<Genre, [string, string]> = {
  arena: [
    "Face a protected practice target before entering contention.",
    "Flash a hit marker only after a confirmed contact.",
  ],
  sports: [
    "Face a clear practice lane with a reachable target.",
    "Show possession and the trajectory of the first attempt.",
  ],
  flight: [
    "Frame a clear launch path with a horizon marker.",
    "Move the horizon indicator as the craft banks.",
  ],
  racing: [
    "Frame the starting line and the first turn together.",
    "Light the next marker as the current one is passed.",
  ],
  horror: [
    "Frame an ordinary task and a second route in the same sightline.",
    "Change one familiar environmental detail after the interaction. Leave time to react.",
  ],
  survival: [
    "Show the edge of safety and one exposed resource.",
    "Show the changing risk on the avatar and on a readable meter.",
  ],
  obby: [
    "Frame the first landing from a safe ledge.",
    "Pulse the landing pad on success and show a short return path on failure.",
  ],
  puzzle: [
    "Show one movable element beside its matching socket.",
    "Snap a correct piece into place. Keep mistakes reversible.",
  ],
  roleplay: [
    "Put a usable role prop within sight of arrival.",
    "Show a visible change in the shared space after use.",
  ],
  mixed: [
    "Show one action and a preview of its downstream effect.",
    "Reveal how the result changes the next choice.",
  ],
  tycoon: [
    "Face the first usable station and its output point.",
    "Animate the first output travelling to its destination and show the change at the station.",
  ],
  simulator: [
    "Show a reachable resource and a recognizable destination.",
    "Show the carried amount change on pickup and at hand-in.",
  ],
};

export function experience(flow: Flow, blocked: string[]) {
  const primary = flow?.options[0];
  const [spawn, feedback] = primary
    ? moments[primary.genre]
    : [
        "Frame one reachable target for the user's defining action. Keep unrelated props out of its silhouette.",
        "Show the immediate result on that target and make retry safe.",
      ];
  const common = primary?.recurring ?? [];
  const followThrough = [
    ...(common.includes("progress")
      ? [
          "Let a later attempt show a visible change caused by the first action.",
        ]
      : []),
    ...(common.includes("finish")
      ? [
          "Make the end condition readable before commitment and show the decisive action.",
        ]
      : []),
    ...(common.includes("social")
      ? [
          "Show what nearby avatars can affect without requiring a second player.",
        ]
      : []),
    ...(common.includes("retry")
      ? ["Offer a short retry and show what carries forward."]
      : []),
  ];
  return {
    status: "untested-design",
    fit: !primary ? "open" : primary.explicit ? "requested" : "tentative",
    samples:
      flow?.options.map(({ genre }) => ({ genre, ...studyCounts(genre) })) ??
      [],
    play: {
      followThrough,
      spawn,
      feedback,
      staging:
        "Use avatar-scale silhouettes and one accent for usable objects. Group props by activity, leave paths clear and keep the target visible behind the avatar.",
      controls:
        "Expose the primary action on touch, controller and keyboard. Pair color with a shape or icon.",
      narrative: blocked.includes("story")
        ? "off"
        : flow?.story
          ? "requested"
          : "optional",
      camera: blocked.includes("film")
        ? "off"
        : flow?.camera
          ? "requested"
          : "player-control",
      check:
        "On a small screen with audio muted, find the first target from spawn, use it and identify the result without reading a tutorial.",
    },
  };
}
