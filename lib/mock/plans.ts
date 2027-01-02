import { localized } from "@/lib/language";
/**
 * MOCK DATA – Phase 1. Prices from CLAUDE.md (all monthly; yearly = fixed round price, at least 16 % off);
 * Stripe price IDs follow in Phase 8.
 * TODO(owner): confirm what Founding Dev includes (active games, generations/month).
 */
import type { PlanDefinition } from "@/lib/types";

export const CORE = localized((de) => ([(de ? "Trend-Scanner mit Mechanik-Analyse" : "Trend scanner with mechanic analysis"), (de ? "Spiel-Generierung mit eigenem Theme" : "Game generation with your own theme"), (de ? "Veröffentlichen per Roblox OAuth" : "Publish via Roblox OAuth"), (de ? "Wöchentliche Empfehlung per E-Mail" : "Weekly email recommendation")]));

export const plans = localized((de): PlanDefinition[] => ([
  {
    id: "solo",
    name: "Solo",
    price_eur: 49,
    price_yearly_eur: 492,
    interval: "month",
    active_games: 1,
    tagline: (de ? "Für Solo-Devs, die einen Trend sauber ausspielen." : "For solo developers focusing on a single trend."),
    features: [(de ? "1 aktives Spiel" : "1 active game"), ...CORE[de ? "de" : "en"]],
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
    tagline: (de ? "Vorverkauf: früh dabei sein, bevor es offiziell losgeht." : "Get early access before the official launch."),
    features: [(de ? "Früher Zugang zum Start" : "Early access at launch"), ...CORE[de ? "de" : "en"]],
    highlighted: true,
    badge: (de ? "Empfehlung" : "Recommended"),
  },
  {
    id: "studio",
    name: "Studio",
    price_eur: 149,
    price_yearly_eur: 1500,
    interval: "month",
    active_games: 5,
    tagline: (de ? "Für Teams, die mehrere Trends parallel testen." : "For teams testing several trends at once."),
    features: [(de ? "5 aktive Spiele" : "5 active games"), ...CORE[de ? "de" : "en"]],
    highlighted: false,
    badge: null,
  },
]));

const cents = (n: number) => Math.round(n * 100) / 100;

/**
 * Price for a whole year when billed yearly. Fixed and divisible by 12, so the
 * per-month price is round too (Owner, Dec. 2026): 41 / 83 / 125 € a month.
 */
export const yearlyPrice = (p: PlanDefinition) => p.price_yearly_eur ?? p.price_eur * 12;

/** What the yearly plan costs per month, e.g. Solo 492 € → 41 €. */
export const yearlyPerMonth = (p: PlanDefinition) => cents(yearlyPrice(p) / 12);

/** Saving of the yearly plan against 12 monthly payments, in euros. */
export const yearlySaving = (p: PlanDefinition) =>
  cents(p.price_eur * 12 - yearlyPrice(p));

/**
 * The discount the site advertises: the SMALLEST real discount of all plans,
 * rounded down, so "−16 %" is true for every plan (UWG: no inflated claims).
 */
export const YEARLY_DISCOUNT_PERCENT = Math.floor(
  Math.min(...plans.en.map((p) => (1 - yearlyPrice(p) / (p.price_eur * 12)) * 100)),
);

export const getPlan = (id: string) => plans.en.find((p) => p.id === id) ?? null;
