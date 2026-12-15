import { localized } from "@/lib/language";
/**
 * MOCK DATA – Phase 1 only.
 * Replaced by `user_games`, `game_snapshots`, `recommendations` in Phase 3/7.
 */
import type { GameSnapshot, Profile, Subscription, UserGameOverview } from "@/lib/types";
import { mulberry32 } from "@/lib/utils";

/** Fixed reference time so server and client render identical mock data. */
export const MOCK_NOW = Date.parse("2026-12-12T09:00:00.000Z");

const DAY = 86_400_000;
export const MOCK_USER_ID = "00000000-0000-4000-8000-000000000001";

export const mockProfile: Profile = {
  id: MOCK_USER_ID,
  display_name: "Demo Dev",
  created_at: "2026-11-02T10:00:00.000Z",
};

export const mockSubscription: Subscription = {
  user_id: MOCK_USER_ID,
  stripe_customer_id: "cus_mock",
  stripe_subscription_id: "sub_mock",
  plan: "studio",
  status: "active",
  current_period_end: "2027-01-02T10:00:00.000Z",
};

function series(id: string, seed: number, start: number, shape: (t: number) => number): GameSnapshot[] {
  const rand = mulberry32(seed);
  let visits = 0;
  return Array.from({ length: 14 }, (_, i) => {
    const t = i / 13;
    const playing = Math.max(0, Math.round(start * shape(t) * (1 + (rand() - 0.5) * 0.12)));
    visits += playing * (18 + rand() * 6);
    return {
      user_game_id: id,
      taken_at: new Date(MOCK_NOW - (13 - i) * DAY).toISOString(),
      playing,
      visits: Math.round(visits),
    };
  });
}

export const userGames = localized((de): UserGameOverview[] => ([
  {
    game: {
      id: "ug-1",
      user_id: MOCK_USER_ID,
      universe_id: 9200000001,
      place_id: 9300000001,
      generation_id: "gen-1",
      published_at: "2026-11-28T15:00:00.000Z",
    },
    generation: { id: "gen-1", theme: (de ? "Weltraum-Station" : "Space Station"), status: "done", created_at: "2026-11-28T14:51:00.000Z" },
    mechanic_tag: (de ? "Dropper-Tycoon" : "Dropper Tycoon"),
    status: "live",
    snapshots: series("ug-1", 7, 40, (t) => 1 + 5.2 * Math.pow(t, 1.4)),
    recommendation: {
      user_game_id: "ug-1",
      week_start: "2026-12-07",
      action: "update",
      reasoning:
        (de ? "CCU wächst seit 9 Tagen stabil, aber die Sitzungen werden nach dem zweiten Stockwerk kürzer. Ein neues Ziel nach dem Upgrade-Plateau hält Spieler länger." : "CCU has grown steadily for nine days, but sessions get shorter after the second floor. Give players another goal once they run out of upgrades."),
      suggested_changes: [
        (de ? "Drittes Stockwerk mit Asteroiden-Dropper ergänzen" : "Add a third floor with an asteroid dropper"),
        (de ? "Rebirth ab 1 Mio. Credits mit 1,5× Multiplikator" : "Unlock rebirth at 1 million credits with a 1.5× multiplier"),
        (de ? "Tägliche Belohnung beim Login" : "Daily login reward"),
      ],
    },
  },
  {
    game: {
      id: "ug-2",
      user_id: MOCK_USER_ID,
      universe_id: 9200000002,
      place_id: 9300000002,
      generation_id: "gen-2",
      published_at: "2026-12-02T11:20:00.000Z",
    },
    generation: { id: "gen-2", theme: (de ? "Unterwasser-Labor" : "Underwater Lab"), status: "done", created_at: "2026-12-02T11:12:00.000Z" },
    mechanic_tag: (de ? "Merge-Simulator" : "Merge Simulator"),
    status: "live",
    snapshots: series("ug-2", 11, 120, (t) => 1 + 0.25 * Math.sin(t * 6) + 0.1 * t),
    recommendation: {
      user_game_id: "ug-2",
      week_start: "2026-12-07",
      action: "keep",
      reasoning: (de ? "Stabile Spielerzahl ohne klaren Trend. Erst mehr Daten sammeln, bevor ein Update Aufwand bekommt." : "Player numbers are steady with no clear trend. Gather more data before investing in an update."),
      suggested_changes: [(de ? "Keine Änderung – nächste Woche neu bewerten" : "No changes. Review again next week.")],
    },
  },
  {
    game: {
      id: "ug-3",
      user_id: MOCK_USER_ID,
      universe_id: 9200000003,
      place_id: 9300000003,
      generation_id: "gen-3",
      published_at: "2026-11-20T09:00:00.000Z",
    },
    generation: { id: "gen-3", theme: (de ? "Dschungel-Tempel" : "Jungle Temple"), status: "done", created_at: "2026-11-20T08:49:00.000Z" },
    mechanic_tag: (de ? "Zeitdruck-Obby" : "Timed Obby"),
    status: "paused",
    snapshots: series("ug-3", 23, 90, (t) => Math.max(0.05, 1 - 0.92 * Math.pow(t, 0.8))),
    recommendation: {
      user_game_id: "ug-3",
      week_start: "2026-12-07",
      action: "kill",
      reasoning:
        (de ? "CCU ist in 14 Tagen um über 90 % gefallen, der zugrunde liegende Trend ist ebenfalls abgeflacht. Den Slot lieber für eine neue Mechanik nutzen." : "CCU dropped over 90% in 14 days and the trend has tapered off. Use the slot for a new mechanic."),
      suggested_changes: [(de ? "Spiel einstellen und Slot freigeben" : "Retire the game and free up the slot"), (de ? "Neue Generierung aus aktuellem Top-Aufsteiger starten" : "Start a new build from the fastest-rising trend")],
    },
  },
]));
