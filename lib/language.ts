export type Language = "en" | "de";

// Build stable per-language data once, including arrays used by animation effects.
export function localized<T>(create: (german: boolean) => T): Record<Language, T> {
  return { en: create(false), de: create(true) };
}
