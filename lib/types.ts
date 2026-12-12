/**
 * Trendforge domain types.
 *
 * Table types mirror the Supabase data model in CLAUDE.md column-for-column
 * (snake_case, ISO-8601 strings for timestamps) so the backend in Phase 3+
 * can fill them 1:1. View models at the bottom are what the UI consumes;
 * they are composed from the table rows and are produced server-side later.
 */

// ---------------------------------------------------------------------------
// Shared primitives
// ---------------------------------------------------------------------------

/** UUID as string */
export type UUID = string;
/** ISO-8601 timestamp, e.g. "2026-12-12T09:00:00.000Z" */
export type Timestamp = string;
/** ISO date, e.g. "2026-12-07" */
export type DateString = string;

export type PlanId = "solo" | "studio" | "founding";

/** Mirrors Stripe subscription statuses we care about. */
export type SubscriptionStatus =
  | "active"
  | "trialing"
  | "past_due"
  | "canceled"
  | "incomplete"
  | "unpaid";

export type GenerationStatus =
  | "queued"
  | "analyzing"
  | "generating"
  | "validating"
  | "publishing"
  | "done"
  | "failed";

export type RecommendationAction = "update" | "kill" | "keep";

// ---------------------------------------------------------------------------
// Tables
// ---------------------------------------------------------------------------

/** `profiles` */
export interface Profile {
  id: UUID; // = auth.users.id
  display_name: string | null;
  created_at: Timestamp;
}

/** `subscriptions` */
export interface Subscription {
  user_id: UUID;
  stripe_customer_id: string;
  stripe_subscription_id: string;
  plan: PlanId;
  status: SubscriptionStatus;
  current_period_end: Timestamp;
}

/** `trend_games` */
export interface TrendGame {
  universe_id: number; // PK
  name: string;
  description: string | null;
  genre: string | null;
  creator: string | null;
  first_seen_at: Timestamp;
}

/** `trend_snapshots` */
export interface TrendSnapshot {
  universe_id: number;
  taken_at: Timestamp;
  playing: number;
  visits: number;
  favorites: number;
  sort_name: string; // e.g. "trending", "up-and-coming"
  rank: number | null;
}

/** `mechanics` – result of the Claude analysis */
export interface Mechanic {
  id: UUID;
  universe_id: number;
  mechanic_tag: string;
  core_loop: string;
  monetization: string;
  analyzed_at: Timestamp;
}

/** `generations` */
export interface Generation {
  id: UUID;
  user_id: UUID;
  mechanic_id: UUID;
  theme: string;
  status: GenerationStatus;
  /** Instance tree returned by Claude (Phase 5). Opaque to the UI. */
  spec_json: unknown | null;
  rbxlx_path: string | null;
  error: string | null;
  created_at: Timestamp;
}

/**
 * `roblox_connections`
 * Full row incl. encrypted tokens – server only, never sent to the client.
 */
export interface RobloxConnection {
  user_id: UUID;
  roblox_user_id: number;
  access_token_enc: string;
  refresh_token_enc: string;
  expires_at: Timestamp;
  scopes: string[];
}

/** What the client may see of a Roblox connection. */
export type RobloxConnectionPublic = Omit<RobloxConnection, "access_token_enc" | "refresh_token_enc">;

/** `user_games` */
export interface UserGame {
  id: UUID;
  user_id: UUID;
  universe_id: number;
  place_id: number;
  generation_id: UUID;
  published_at: Timestamp | null;
}

/** `game_snapshots` (aggregate numbers only, never player data) */
export interface GameSnapshot {
  user_game_id: UUID;
  taken_at: Timestamp;
  playing: number;
  visits: number;
}

/** `recommendations` */
export interface Recommendation {
  user_game_id: UUID;
  week_start: DateString;
  action: RecommendationAction;
  reasoning: string;
  suggested_changes: string[];
}

// ---------------------------------------------------------------------------
// View models (composed for the UI)
// ---------------------------------------------------------------------------

/** One row in the trends list / ticker. */
export interface TrendRiser {
  game: TrendGame;
  mechanic: Mechanic | null;
  /** Chronological, oldest first. */
  snapshots: TrendSnapshot[];
  /** Riser score: CCU growth over 24h/72h weighted by rank jump. */
  score: number;
  /** Relative CCU growth, 0.42 = +42 % */
  growth_24h: number;
  growth_72h: number;
  rank_now: number | null;
  rank_72h_ago: number | null;
}

export type UserGameStatus = "live" | "draft" | "paused";

/** One card on "Meine Spiele". */
export interface UserGameOverview {
  game: UserGame;
  generation: Pick<Generation, "id" | "theme" | "status" | "created_at">;
  mechanic_tag: string;
  status: UserGameStatus;
  /** Chronological, oldest first. */
  snapshots: GameSnapshot[];
  recommendation: Recommendation | null;
}

/** Pricing plan as shown on landing page and billing screen. */
export interface PlanDefinition {
  id: PlanId;
  name: string;
  price_eur: number;
  interval: "month" | "year";
  /** Max. concurrently active games, null = not decided yet */
  active_games: number | null;
  tagline: string;
  features: string[];
  highlighted: boolean;
  badge: string | null;
}

/** Showcase entry: only real, Trendforge-generated games with real clips. */
export interface ShowcaseItem {
  id: string;
  title: string | null;
  genre: string;
  clip_src: string | null;
  poster_src: string | null;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface PipelineStepDef {
  id: "trend" | "mechanic" | "scripts" | "publish";
  label: string;
}
