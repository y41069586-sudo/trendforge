import type { Build } from "@/lib/types";

/** Why a build ended without a game, in words. */
export function buildError(b: Pick<Build, "status" | "error">, de: boolean): string {
  if (b.status === "cancelled") return de ? "Abgebrochen. Das zählt nicht zu deinen Spielen im Monat." : "Cancelled. It doesn’t count towards your monthly builds.";
  if (b.error === "needs_model") return de ? "Diese Idee kann Risebrick noch nicht allein bauen. Sie wurde dir nicht angerechnet." : "Risebrick can’t build this idea on its own yet. It wasn’t counted.";
  if (b.error === "timeout") return de ? "Der Bau hat zu lange gedauert. Er wurde dir nicht angerechnet." : "The build took too long. It wasn’t counted.";
  return de ? "Das Spiel hat nicht alle Prüfungen bestanden, deshalb bekommst du es nicht. Es wurde dir nicht angerechnet." : "The game didn’t pass every check, so we won’t hand it over. It wasn’t counted.";
}
