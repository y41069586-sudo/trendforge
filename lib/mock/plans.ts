/**
 * MOCK DATA – Phase 1. Prices from CLAUDE.md (all monthly; yearly = fixed round price, at least 16 % off);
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
    price_yearly_eur: 492,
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
    price_yearly_eur: 996,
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
    price_yearly_eur: 1500,
    interval: "month",
    active_games: 5,
    tagline: "Für Teams, die mehrere Trends parallel testen.",
    features: ["5 aktive Spiele", ...CORE],
    highlighted: false,
    badge: null,
  },
];

const cents = (n: number) => Math.round(n * 100) / 100;

/**
 * Price for a whole year when billed yearly. Fixed and divisible by 12, so the
 * per-month price is round too (Owner, Dec. 2026): 41 / 83 / 125 € a month.
 */
export const yearlyPrice = (p: PlanDefinition) => p.price_yearly_eur;

/** What the yearly plan costs per month, e.g. Solo 492 € → 41 €. */
export const yearlyPerMonth = (p: PlanDefinition) => cents(p.price_yearly_eur / 12);

/** Saving of the yearly plan against 12 monthly payments, in euros. */
export const yearlySaving = (p: PlanDefinition) =>
  cents(p.price_eur * 12 - p.price_yearly_eur);

/**
 * The discount the site advertises: the SMALLEST real discount of all plans,
 * rounded down, so "−16 %" is true for every plan (UWG: no inflated claims).
 */
export const YEARLY_DISCOUNT_PERCENT = Math.floor(
  Math.min(...plans.map((p) => (1 - p.price_yearly_eur / (p.price_eur * 12)) * 100)),
);

export const getPlan = (id: string) => plans.find((p) => p.id === id) ?? null;
