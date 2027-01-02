/**
 * Media configuration.
 *
 * Keep these `null` until real assets exist. The UI shows clearly marked
 * placeholders instead – never fake gameplay (see CLAUDE.md, "Videos und Bilder").
 */
export const media = {
  /** Phase-2 Remotion launch video (16:9, muted loop). e.g. "/video/launch-16x9.mp4" */
  heroVideo: null as string | null,
  /** Poster frame for the hero video, e.g. "/video/launch-16x9.jpg" */
  heroPoster: null as string | null,
  /** Real Roblox Studio recording of a Risebrick-generated game (MP4/WebM loop). */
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

/**
 * Art slots for the Gaming-Look (prompts in docs/bild-prompts.md; the themes are
 * stills of our own live map, components/landing/world/). Drop the file into public/art/ and set the path.
 * While null, the UI shows the block illustration instead. Always labelled
 * "Illustration": these are never gameplay of a generated game.
 */
export const art = {
  /** "Dein Spiel" in the space theme, 16:9. e.g. "/art/theme-space.jpg" */
  themeSpace: "/art/theme-space.jpg" as string | null,
  themeOcean: "/art/theme-ocean.jpg" as string | null,
  themeJungle: "/art/theme-jungle.jpg" as string | null,
  /** Wide closing scene behind the waitlist, 21:9. */
  finale: "/art/finale.jpg" as string | null,
};

/** Longest description of a game, in characters. The database allows a little more. */
export const longestIdea = 10_000;
