import { localized } from "@/lib/language";
import { art } from "@/lib/config";
import type { ChartTone } from "@/components/ui/Sparkline";
import type { BlockSceneTheme } from "@/components/pipeline/BlockScene";
import type { RecommendationAction } from "@/lib/types";

/** The Monday verdict as a word in its colour (DESIGN.md: "Einstellen" is grey, never alarm red). */
export const VERDICT = localized((de): Record<RecommendationAction, { label: string; text: string; toy: string; tone: ChartTone; key: string }> => ({
  update: { label: (de ? "Updaten" : "Update"), text: "text-accent", toy: "text-toy text-accent", tone: "accent", key: "btn-mini text-[#0a1404]" },
  keep: { label: (de ? "Behalten" : "Keep"), text: "text-info", toy: "text-toy-info text-info", tone: "info", key: "bg-info text-[#06142b] shadow-[inset_0_1.5px_0_rgb(255_255_255/0.5),0_3px_0_#1d3f8a]" },
  kill: { label: (de ? "Einstellen" : "Retire"), text: "text-muted", toy: "text-toy-grey text-[#c9ccd1]", tone: "muted", key: "bg-[#a9aeb6] text-[#15181c] shadow-[inset_0_1.5px_0_rgb(255_255_255/0.5),0_3px_0_#4a4e55]" },
}));

/** Cover art for the example games (renders, labelled "Illustration"). */
export function gameArt(theme: string): { src: string | null; scene: BlockSceneTheme } {
  if (/weltraum|space/i.test(theme)) return { src: art.themeSpace, scene: "space" };
  if (/under ?water|unter ?wasser|ozean|ocean|meer/i.test(theme)) return { src: art.themeOcean, scene: "ocean" };
  if (/dschungel|jungle/i.test(theme)) return { src: art.themeJungle, scene: "jungle" };
  return { src: null, scene: "space" };
}
