import { localized } from "@/lib/language";
/**
 * Roblox game names carry update tags and emoji ("[UPD] Build an AI",
 * "Clean a Pool!💦"). For tight UI we show a cleaned name; the full name
 * stays in `title` attributes and detail views.
 */
export function displayName(name: string): string {
  const cleaned = name
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\([^)]*(update|upd|event|new)[^)]*\)/gi, " ")
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  return cleaned || name.trim();
}

const GENRE_DE: Record<string, string> = {
  Adventure: "Abenteuer",
  Simulation: "Simulation",
  Survival: "Survival",
  Action: "Action",
  Shooter: "Shooter",
  RPG: "RPG",
  "Party & Casual": "Party & Casual",
  "Roleplay & Avatar Sim": "Roleplay",
  Obby: "Obby",
  Sports: "Sport",
  Strategy: "Strategie",
  Puzzle: "Puzzle",
};

export const genreLabel = localized(de => (genre: string | null): string => {
  if (!de) return genre ?? "Other";
  if (!genre) return "Sonstige";
  return GENRE_DE[genre] ?? genre;
});
