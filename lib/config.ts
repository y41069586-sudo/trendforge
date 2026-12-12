/**
 * Media configuration.
 *
 * Keep these `null` until real assets exist. The UI shows clearly marked
 * placeholders instead – never fake gameplay (see CLAUDE.md, Phase 1/2).
 */
export const media = {
  /** Phase-2 Remotion launch video (16:9, muted loop). e.g. "/video/launch-16x9.mp4" */
  heroVideo: null as string | null,
  /** Poster frame for the hero video, e.g. "/video/launch-16x9.jpg" */
  heroPoster: null as string | null,
  /** Real Roblox Studio recording of a Trendforge-generated game (MP4/WebM loop). */
  heroGameplayClip: null as string | null,
  heroGameplayPoster: null as string | null,
};

/** The hero prompt from the spec. */
export const HERO_PROMPT = "Tycoon wie der Trend auf Platz 3, aber im Weltraum";

/** Example numbers shown in the hero animation; always labelled as example in the UI. */
export const HERO_EXAMPLE = {
  timerEndSeconds: 8 * 60 + 42,
  ccuStart: 0,
  ccuEnd: 1284,
};
