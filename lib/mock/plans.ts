/**
 * MOCK DATA – Phase 1. Prices from CLAUDE.md (all monthly, yearly = 12 × monthly − 15 %);
 * Stripe price IDs follow in Phase 8.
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
    interval: "month",
    active_games: null,
    tagline: "Vorverkauf: früh dabei sein, bevor es offiziell losgeht.",
    features: ["Früher Zugang zum Start", ...CORE],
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

/** Yearly billing: 12 months minus this discount (Owner, Dec. 2026: 15 %). */
export const YEARLY_DISCOUNT = 0.15;

const cents = (n: number) => Math.round(n * 100) / 100;

/** Price for a whole year when billed yearly, e.g. Solo 49 € → 499,80 €. */
export const yearlyPrice = (monthly: number) =>
  cents(monthly * 12 * (1 - YEARLY_DISCOUNT));

/** What the yearly plan costs per month, e.g. Solo → 41,65 €. */
export const yearlyPerMonth = (monthly: number) =>
  cents(yearlyPrice(monthly) / 12);

export const getPlan = (id: string) => plans.find((p) => p.id === id) ?? null;
