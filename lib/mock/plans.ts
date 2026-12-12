/**
 * MOCK DATA – Phase 1. Prices from CLAUDE.md; Stripe price IDs follow in Phase 8.
 * TODO(owner): confirm what Founding Dev includes (active games, generations/month).
 */
import type { PlanDefinition } from "@/lib/types";

const CORE = ["Trend-Scanner mit Mechanik-Analyse", "Spiel-Generierung mit eigenem Theme", "Veröffentlichen per Roblox OAuth", "Wöchentliche Empfehlung per E-Mail"];

export const plans: PlanDefinition[] = [
  {
    id: "solo",
    name: "Solo",
    price_eur: 49,
    interval: "month",
    active_games: 1,
    tagline: "Für Solo-Devs, die einen Trend sauber ausspielen.",
    features: ["1 aktives Spiel", ...CORE],
    highlighted: false,
    badge: null,
  },
  {
    id: "founding",
    name: "Founding Dev",
    price_eur: 99,
    interval: "year",
    active_games: null,
    tagline: "Vorverkauf: früh dabei sein, jährlich abgerechnet.",
    features: ["Vorverkaufspreis für das erste Jahr", ...CORE],
    highlighted: true,
    badge: "Empfehlung",
  },
  {
    id: "studio",
    name: "Studio",
    price_eur: 149,
    interval: "month",
    active_games: 5,
    tagline: "Für Teams, die mehrere Trends parallel testen.",
    features: ["5 aktive Spiele", ...CORE],
    highlighted: false,
    badge: null,
  },
];

export const getPlan = (id: string) => plans.find((p) => p.id === id) ?? null;
