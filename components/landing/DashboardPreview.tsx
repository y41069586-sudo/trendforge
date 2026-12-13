import { Reveal } from "@/components/ui/Reveal";
import { MOCK_NOW, userGames } from "@/lib/mock/games";
import type { RecommendationAction } from "@/lib/types";
import { formatDate, formatNumber, formatPercent } from "@/lib/utils";
import { SectionHeading } from "./SectionHeading";
import { type ReportGame, WeeklyReport } from "./WeeklyReport";

const DAY = 86_400_000;

/** ISO 8601 week number of a YYYY-MM-DD date. */
function isoWeek(date: string) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 3 - ((d.getUTCDay() + 6) % 7)); // Thursday of that week
  const jan1 = Date.UTC(d.getUTCFullYear(), 0, 1);
  return Math.ceil(((d.getTime() - jan1) / DAY + 1) / 7);
}

/** Turning point the recommendation refers to, computed from the curve. */
function pinFor(action: RecommendationAction, v: number[]) {
  const n = v.length;
  const peak = v.reduce((best, x, i) => (x > v[best] ? i : best), 0);
  if (action === "update") {
    const i = n - 10;
    return { index: i, label: `${formatPercent(v[n - 1] / v[i] - 1)} in 9 Tagen` };
  }
  if (action === "kill") return { index: peak, label: `Hoch ${formatNumber(v[peak])}, seitdem ${formatPercent(v[n - 1] / v[peak] - 1)}` };
  return { index: peak, label: `Hoch ${formatNumber(v[peak])}, danach seitwärts` };
}

/** Example lesson for the kill card (mock, like the rest of the report). */
const LEARNED: Record<string, string> = {
  "ug-3": "Zeitdruck-Obbys verlieren ohne neue Level nach etwa einer Woche ihre Spieler.",
};

/**
 * The Monday report: one verdict per game on a fixed scale, with the
 * evidence. Example games (mock data, labelled as such).
 */
export function DashboardPreview() {
  const games: ReportGame[] = userGames
    .filter((g) => g.recommendation)
    .map((g) => {
      const values = g.snapshots.map((s) => s.playing);
      const action = g.recommendation!.action;
      return {
        id: g.game.id,
        theme: g.generation.theme,
        tag: g.mechanic_tag,
        values,
        visits: g.snapshots.map((s) => s.visits),
        labels: g.snapshots.map((s) => formatDate(s.taken_at)),
        days_live: g.game.published_at ? Math.max(1, Math.round((MOCK_NOW - Date.parse(g.game.published_at)) / DAY)) : 0,
        action,
        reasoning: g.recommendation!.reasoning,
        changes: g.recommendation!.suggested_changes,
        pin: pinFor(action, values),
        learned: LEARNED[g.game.id],
      };
    });
  const weekStart = userGames[0].recommendation?.week_start ?? userGames[0].snapshots[0].taken_at.slice(0, 10);
  const week = new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${weekStart}T00:00:00Z`));

  return (
    <section id="dashboard" className="relative overflow-hidden py-24 sm:py-32">
      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          title={<>Jeden Montag ein <span className="text-accent">klares Urteil</span> pro Spiel</>}
          sub="Updaten, behalten oder einstellen – mit Begründung aus 14 Tagen CCU und Besuchen. Klick dich durch die Beispiel-Spiele."
        />
        <Reveal>
          <WeeklyReport games={games} week={week} kw={isoWeek(weekStart)} />
        </Reveal>
      </div>
    </section>
  );
}
