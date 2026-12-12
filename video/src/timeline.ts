/** All timings in frames at 30 fps. Total 18 s. */
export const FPS = 30;
export const DURATION = 18 * FPS; // 540

export const T = {
  // Scene 1 – Typing (0–4 s)
  cursorIn: [12, 52] as const,
  typing: [48, 116] as const,
  // Scene 2 – Enter (4–5 s)
  cursorToButton: [118, 131] as const,
  click: 132,
  // Scene 3 – Loading (5–9 s)
  zoomOut: 150,
  steps: [176, 202, 228, 254] as const,
  timer: [160, 256] as const,
  riser: 214,
  zoomThrough: [262, 286] as const,
  // Scene 4 – Spawn (9–16 s); UI scene ends at 285, gameplay starts there
  uiSceneDuration: 285,
  gameplayDuration: 215,
  // Scene 5 – End card (16–18 s), cross-faded in over 20 frames
  endCardDuration: 60,
  endCardTransition: 20,
};
