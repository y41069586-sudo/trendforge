/**
 * MOCK DATA – Phase 1 only.
 * Fictional games with generated numbers. Replaced by Supabase queries
 * (`trend_games`, `trend_snapshots`, `mechanics`) in Phase 3/4.
 */
import type { Mechanic, TrendGame, TrendRiser, TrendSnapshot } from "@/lib/types";
import { mulberry32 } from "@/lib/utils";

/** Fixed reference time so server and client render identical mock data. */
export const MOCK_NOW = Date.parse("2026-12-12T09:00:00.000Z");
const HOUR = 3_600_000;

interface Seed {
  universe_id: number;
  name: string;
  genre: string;
  creator: string;
  description: string;
  mechanic_tag: string;
  core_loop: string;
  monetization: string;
  baseCcu: number;
  /** growth per 72h, 1.8 = +180 % */
  growth72: number;
  rankStart: number;
  rankEnd: number;
}

const SEEDS: Seed[] = [
  {
    universe_id: 9100000001,
    name: "Orbit Factory Tycoon",
    genre: "Tycoon",
    creator: "Demo Studio A",
    description: "Baue Förderbänder, verkaufe Erz, schalte neue Stockwerke frei.",
    mechanic_tag: "Dropper-Tycoon",
    core_loop: "Dropper erzeugen Items → Förderband → Verkauf → Upgrades kaufen → schnellere Dropper",
    monetization: "Gamepass 2× Cash, Auto-Collect, Premium-Dropper",
    baseCcu: 4200,
    growth72: 1.9,
    rankStart: 31,
    rankEnd: 3,
  },
  {
    universe_id: 9100000002,
    name: "Slime Merge Lab",
    genre: "Simulator",
    creator: "Demo Studio B",
    description: "Kombiniere Schleime zu immer selteneren Varianten.",
    mechanic_tag: "Merge-Simulator",
    core_loop: "Items spawnen → zwei gleiche mergen → höhere Stufe → Einkommen pro Sekunde steigt",
    monetization: "Spawn-Speed-Gamepass, Lucky-Merge-Boosts",
    baseCcu: 6100,
    growth72: 1.2,
    rankStart: 18,
    rankEnd: 5,
  },
  {
    universe_id: 9100000003,
    name: "Lava Climb Rush",
    genre: "Obby",
    creator: "Demo Studio C",
    description: "Die Lava steigt. Klettere schneller als deine Freunde.",
    mechanic_tag: "Zeitdruck-Obby",
    core_loop: "Steigende Gefahr → Checkpoints erreichen → Runden-Ranking → Cosmetics",
    monetization: "Skip-Stage-Produkte, Trails, Doppelsprung-Gamepass",
    baseCcu: 2900,
    growth72: 2.4,
    rankStart: 56,
    rankEnd: 9,
  },
  {
    universe_id: 9100000004,
    name: "Tower Grid Defense",
    genre: "Tower Defense",
    creator: "Demo Studio D",
    description: "Platziere Einheiten auf dem Raster und halte 50 Wellen.",
    mechanic_tag: "Wave-TD mit Einheiten-Gacha",
    core_loop: "Welle überleben → Coins → Einheiten ziehen → Loadout verbessern → schwerere Maps",
    monetization: "Gacha-Währung, VIP-Server, Extra-Slots",
    baseCcu: 8800,
    growth72: 0.6,
    rankStart: 14,
    rankEnd: 7,
  },
  {
    universe_id: 9100000005,
    name: "Mine to Riches",
    genre: "Simulator",
    creator: "Demo Studio E",
    description: "Grab tiefer, finde Edelsteine, mach Rebirths.",
    mechanic_tag: "Mining-Simulator mit Rebirth",
    core_loop: "Abbauen → Rucksack voll → verkaufen → Werkzeug-Upgrade → Rebirth-Multiplikator",
    monetization: "Größerer Rucksack, Auto-Sell, Rebirth-Boosts",
    baseCcu: 3400,
    growth72: 1.4,
    rankStart: 40,
    rankEnd: 12,
  },
  {
    universe_id: 9100000006,
    name: "Noodle Shop Tycoon",
    genre: "Tycoon",
    creator: "Demo Studio F",
    description: "Bediene Gäste, stelle Personal ein, eröffne Filialen.",
    mechanic_tag: "Restaurant-Tycoon mit Warteschlange",
    core_loop: "Gäste bedienen → Trinkgeld → Personal/Einrichtung kaufen → mehr Gäste parallel",
    monetization: "Personal-Gamepässe, Deko-Bundles",
    baseCcu: 1900,
    growth72: 1.1,
    rankStart: 62,
    rankEnd: 21,
  },
  {
    universe_id: 9100000007,
    name: "Floating Isles Farm",
    genre: "Simulator",
    creator: "Demo Studio G",
    description: "Erweitere deine Insel, automatisiere die Ernte.",
    mechanic_tag: "Insel-Farming mit Automatisierung",
    core_loop: "Anbauen → ernten → Maschinen bauen → Insel erweitern → neue Ressourcen",
    monetization: "Auto-Harvester, Saison-Pass",
    baseCcu: 5200,
    growth72: 0.45,
    rankStart: 22,
    rankEnd: 15,
  },
  {
    universe_id: 9100000008,
    name: "Pet Hatch Valley",
    genre: "Simulator",
    creator: "Demo Studio H",
    description: "Brüte Eier aus und sammle seltene Begleiter.",
    mechanic_tag: "Eier-Gacha mit Pet-Fusion",
    core_loop: "Coins farmen → Eier öffnen → Pets fusionieren → bessere Farm-Rate",
    monetization: "Lucky-Eggs, Triple-Hatch, Extra-Pet-Slots",
    baseCcu: 7400,
    growth72: 0.8,
    rankStart: 27,
    rankEnd: 11,
  },
];

const POINTS = 25; // every 3h over 72h

function buildSnapshots(s: Seed, rand: () => number): TrendSnapshot[] {
  const out: TrendSnapshot[] = [];
  let visits = s.baseCcu * 900;
  for (let i = 0; i < POINTS; i++) {
    const t = i / (POINTS - 1);
    // ease-in growth with a daily rhythm and a bit of noise
    const trend = 1 + s.growth72 * Math.pow(t, 1.6);
    const daily = 1 + 0.12 * Math.sin((i / 8) * Math.PI * 2 - 1.2);
    const noise = 1 + (rand() - 0.5) * 0.08;
    const playing = Math.round(s.baseCcu * trend * daily * noise);
    visits += playing * 3 * (6 + rand() * 4);
    const rank = Math.round(s.rankStart + (s.rankEnd - s.rankStart) * Math.pow(t, 1.3));
    out.push({
      universe_id: s.universe_id,
      taken_at: new Date(MOCK_NOW - (POINTS - 1 - i) * 3 * HOUR).toISOString(),
      playing,
      visits: Math.round(visits),
      favorites: Math.round(visits * 0.004),
      sort_name: s.growth72 > 1.5 ? "up-and-coming" : "trending",
      rank,
    });
  }
  return out;
}

function build(): TrendRiser[] {
  const rand = mulberry32(42);
  const risers = SEEDS.map((s, idx): TrendRiser => {
    const game: TrendGame = {
      universe_id: s.universe_id,
      name: s.name,
      description: s.description,
      genre: s.genre,
      creator: s.creator,
      first_seen_at: new Date(MOCK_NOW - (5 + idx) * 24 * HOUR).toISOString(),
    };
    const mechanic: Mechanic = {
      id: `mech-${s.universe_id}`,
      universe_id: s.universe_id,
      mechanic_tag: s.mechanic_tag,
      core_loop: s.core_loop,
      monetization: s.monetization,
      analyzed_at: new Date(MOCK_NOW - (2 + idx) * HOUR).toISOString(),
    };
    const snapshots = buildSnapshots(s, rand);
    const last = snapshots[snapshots.length - 1];
    const d1 = snapshots[snapshots.length - 9]; // 24h ago
    const d3 = snapshots[0]; // 72h ago
    const growth_24h = last.playing / d1.playing - 1;
    const growth_72h = last.playing / d3.playing - 1;
    const rankJump = (d3.rank ?? 100) - (last.rank ?? 100);
    // Placeholder for the Phase-4 riser score: growth weighted by rank jump.
    const score = Math.round((growth_24h * 0.6 + growth_72h * 0.4) * 100 * (1 + rankJump / 50));
    return {
      game,
      mechanic,
      snapshots,
      score,
      growth_24h,
      growth_72h,
      rank_now: last.rank,
      rank_72h_ago: d3.rank,
    };
  });
  return risers.sort((a, b) => b.score - a.score);
}

export const trendRisers: TrendRiser[] = build();
export const mechanics: Mechanic[] = trendRisers.map((r) => r.mechanic!).filter(Boolean);

export function getMechanic(id: string | null | undefined) {
  return mechanics.find((m) => m.id === id) ?? null;
}
