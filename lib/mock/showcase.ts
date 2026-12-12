/**
 * Showcase entries. Only real Trendforge-generated games with real Roblox
 * Studio recordings belong here. Until then every slot is an empty placeholder.
 */
import type { ShowcaseItem } from "@/lib/types";

export const showcase: ShowcaseItem[] = Array.from({ length: 6 }, (_, i) => ({
  id: `slot-${i + 1}`,
  title: null,
  genre: "Tycoon",
  clip_src: null,
  poster_src: null,
}));
