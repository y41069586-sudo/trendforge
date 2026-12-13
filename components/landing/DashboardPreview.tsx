import { Reveal } from "@/components/ui/Reveal";
import { userGames } from "@/lib/mock/games";
import { formatDate } from "@/lib/utils";
import { SectionHeading } from "./SectionHeading";
import { type ReportGame, WeeklyReport } from "./WeeklyReport";

/**
 * Dashboard preview focused on the one thing users get every week: the
 * recommendation per game. Example games (mock data, labelled as such).
 */
export function DashboardPreview() {
  const games: ReportGame[] = userGames
    .filter((g) => g.recommendation)
    .map((g) => ({
      id: g.game.id,
      theme: g.generation.theme,
      tag: g.mechanic_tag,
      values: g.snapshots.map((s) => s.playing),
      labels: g.snapshots.map((s) => formatDate(s.taken_at)),
      action: g.recommendation!.action,
      reasoning: g.recommendation!.reasoning,
      changes: g.recommendation!.suggested_changes,
    }));
  const week = formatDate(userGames[0].recommendation?.week_start ?? userGames[0].snapshots[0].taken_at);

  return (
    <section id="dashboard" className="relative overflow-hidden py-24 sm:py-32">
      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Wochenreport"
          title="Jeden Montag weißt du, was zu tun ist"
          sub="Pro Spiel eine Entscheidung mit Begründung: updaten, behalten oder einstellen. Klick dich durch die Beispiel-Spiele."
        />
        <Reveal>
          <WeeklyReport games={games} week={week} />
        </Reveal>
      </div>
    </section>
  );
}
