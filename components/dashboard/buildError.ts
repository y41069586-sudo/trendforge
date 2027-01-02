import type { Build } from "@/lib/types";

/** Why a build ended without a game, in words. */
export function buildError(b: Pick<Build, "status" | "error" | "credits">, de: boolean): string {
  if (b.status === "cancelled" && b.credits)
    return de ? `Abgebrochen. Genutzt wurden bis dahin ${b.credits.used ?? 0} Credits.` : `Cancelled. It used ${b.credits.used ?? 0} credits until then.`;
  if (b.status === "cancelled") return de ? "Abgebrochen. Das zählt nicht zu deinen Spielen im Monat." : "Cancelled. It doesn’t count towards your monthly builds.";
  if (b.error === "credits_used") return de ? "Die Credits für diesen Bau sind aufgebraucht. Alles bis hierher ist gespeichert, du kannst weiterbauen." : "The credits for this build are used up. Everything so far is saved and you can go on.";
  if (b.error === "paused_by_us") return de ? "Wir haben diesen Bau angehalten. Er kostet dich nichts, und alles bis hierher ist gespeichert. Falls du etwas wählen musst, steht es unter Abo." : "We stopped this build. It costs you nothing, and everything so far is saved. If there is something to choose, the Subscription page shows it.";
  if (b.error === "needs_model") return de ? "Diese Idee kann Risebrick noch nicht allein bauen. Sie wurde dir nicht angerechnet." : "Risebrick can’t build this idea on its own yet. It wasn’t counted.";
  if (b.error === "timeout") return de ? "Der Bau hat zu lange gedauert. Er wurde dir nicht angerechnet." : "The build took too long. It wasn’t counted.";
  return de ? "Das Spiel hat nicht alle Prüfungen bestanden, deshalb bekommst du es nicht. Es wurde dir nicht angerechnet." : "The game didn’t pass every check, so we won’t hand it over. It wasn’t counted.";
}

/** It runs, but it is not what was ordered yet. Builds from before the flag only say so in their notes. */
export const isDraft = (b: Build) =>
  b.status === "done" && Boolean(b.report?.draft ?? b.report?.notes?.some((n) => /^(?:This is a draft\.|Das ist ein Entwurf\.)/.test(n)));
