import { userGames } from "@/lib/mock/games";
import { formatNumber, formatPercent } from "@/lib/utils";
import { SectionHeading } from "./SectionHeading";
import { type Scenario, VerdictSimulator } from "./VerdictSimulator";

const CHOICE: Record<Scenario["id"], string> = {
  update: "Spieler steigen",
  keep: "Spieler bleiben gleich",
  kill: "Spieler hauen ab",
};

/**
 * After the launch: the Monday verdict as a lock-screen notification on a
 * pinned stage that switches while you scroll. Example numbers.
 */
export function DashboardPreview() {
  const scenarios: Scenario[] = (["update", "keep", "kill"] as const).flatMap(
    (id) => {
      const g = userGames.find((x) => x.recommendation?.action === id);
      if (!g) return [];
      const values = g.snapshots.map((s) => s.playing);
      const n = values.length;
      const prev = values[Math.max(0, n - 8)];
      return [
        {
          id,
          choice: CHOICE[id],
          game: g.generation.theme,
          players: formatNumber(values[n - 1]),
          delta: formatPercent(prev ? values[n - 1] / prev - 1 : 0),
          values,
        },
      ];
    },
  );

  return (
    <section
      id="dashboard"
      className="relative pt-24 pb-16 sm:pt-32 lg:pt-10 lg:pb-24"
    >
      <VerdictSimulator
        scenarios={scenarios}
        heading={
          <SectionHeading
            align="left"
            className="mb-0 max-lg:mb-2"
            title={
              <>
                Jeden Montag eine{" "}
                <span className="text-accent">klare Ansage</span>
              </>
            }
            sub="Nach dem Launch musst du nicht raten, ob sich dein Spiel noch lohnt. Trendforge schaut sich deine Woche an und sagt dir genau eins."
          />
        }
        note={
          <p>
            <span className="text-warn">Beispiel</span>: Zahlen von erfundenen
            Spielen.
          </p>
        }
      />
    </section>
  );
}
