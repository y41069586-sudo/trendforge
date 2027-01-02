/**
 * Risebrick domain types.
 *
 * Table types mirror the Supabase data model in supabase/migrations column-for-column
 * (snake_case, ISO-8601 strings for timestamps) so the backend in Phase 3+
 * can fill them 1:1. View models at the bottom are what the UI consumes;
 * they are composed from the table rows and are produced server-side later.
 */
import type { Answers, Round } from "@/engine/src/interview";

// ---------------------------------------------------------------------------
// Shared primitives
// ---------------------------------------------------------------------------

/** UUID as string */
export type UUID = string;
/** ISO-8601 timestamp, e.g. "2026-12-12T09:00:00.000Z" */
export type Timestamp = string;
/** ISO date, e.g. "2026-12-07" */
export type DateString = string;

export type PlanId = "solo" | "studio" | "founding" | "starter" | "creator";

/** Mirrors Stripe subscription statuses we care about. */
export type SubscriptionStatus =
  | "active"
  | "trialing"
  | "past_due"
  | "canceled"
  | "incomplete"
  | "unpaid";

export type GenerationStatus = "queued" | "running" | "done" | "failed" | "cancelled";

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

/** Roblox chart lists the scanner reads (Explore API sort ids). */
export type TrendSortId = "up-and-coming" | "top-trending";

/** `trend_games` (public game data only) */
export interface TrendGame {
  universe_id: number; // PK
  root_place_id: number | null;
  name: string;
  description: string | null;
  genre: string | null;
  subgenre: string | null;
  creator: string | null;
  /** Roblox CDN URLs from the thumbnails API (the game's own icon / page images). */
  icon_url: string | null;
  thumbnail_urls: string[];
  /** Game page has a preview video. We only link to it. */
  has_preview_video: boolean;
  /** When the game was created on Roblox. */
  roblox_created_at: Timestamp | null;
  first_seen_at: Timestamp;
}

/** `trend_snapshots` */
export interface TrendSnapshot {
  universe_id: number;
  taken_at: Timestamp;
  playing: number;
  visits: number;
  favorites: number;
  up_votes: number | null;
  down_votes: number | null;
  sort_name: string; // e.g. "top-trending", "up-and-coming"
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

/** A build as its owner sees it. */
export interface Build {
  id: UUID;
  theme: string;
  prompt: string;
  status: GenerationStatus;
  /** Role or check the engine is working on. */
  stage: string;
  progress: number;
  error: string | null;
  report: {
    checks?: { gate: string; ok: boolean }[];
    notes?: string[];
    /** It runs, but it is not what was ordered yet. */
    draft?: boolean;
    /** Wishes that are not shown to be in the game yet. */
    open?: string[];
    /** Three separate answers. None of them comes from Roblox Studio. */
    acceptance?: Record<"customer" | "quality" | "technical", { ok: boolean }>;
    /** What kind of proof there is. */
    evidence?: { looks?: string };
  } | null;
  created_at: Timestamp;
  finished_at: Timestamp | null;
  has_file: boolean;
  published: boolean;
  /** Stopped before the end, and the work until there is kept. */
  resumable?: boolean;
  /** The earlier build this one went on with. */
  based_on?: UUID | null;
  /** Credits it may use, and what it used once it is settled. */
  credits?: { allowed: number; used: number | null } | null;
  /** One round of questions, only while the engine waits for the answers. */
  talk?: Round | null;
}

/** What finished builds really cost, in credits. Missing until enough were measured. */
export interface UsualCost {
  builds: number;
  typical: number;
  high: number;
}

export interface Credits {
  available: number;
  held: number;
  /** Credits of the plan for each month, and what is left of this one. */
  monthly: number | null;
  monthly_left: number;
  monthly_until: Timestamp | null;
  /** Less than available only while our own failures have used up their month. */
  usable: number;
  least: number;
  most: number | null;
  cancel_charges: boolean;
  usual: { build: UsualCost | null; change: UsualCost | null };
  packs: { id: string; credits: number; price_cents: number }[];
  history: {
    kind: "grant" | "hold" | "settled" | "refund" | "expire" | "revoke" | "restore" | "remedy";
    source: "subscription" | "purchase" | "promo" | "goodwill" | null;
    theme: string | null;
    outcome: "delivered" | "paused" | "failed" | "cancelled" | null;
    credits: number;
    used: number;
    allowed: number | null;
    at: Timestamp;
  }[];
}

export type Remedy = "credit" | "extension" | "refund";
/** Credits a customer cannot use because builds failed through us, and what becomes of them. */
export interface Fault {
  blocked: boolean;
  credits: number;
  usable: number;
  /** What was paid for them. Zero for credits that were a gift. */
  cents: number;
  currency: string | null;
  until: Timestamp;
  case: {
    state: "chosen" | "done" | "refused";
    choice: Remedy;
    credits: number;
    cents: number;
    currency: string | null;
    until: Timestamp | null;
    note: string | null;
    at: Timestamp;
  } | null;
}

/** What the customer sends back while the build waits. Nothing at all means: you decide. */
export interface TalkAnswer {
  answers?: Answers;
  turned?: Record<string, "more" | "less">;
  /** Yes or no to a single thing we decided. */
  points?: Record<string, "yes" | "no">;
  /** Whatever else is not right, in their own words. */
  say?: string;
}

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
  /** Chart list this entry belongs to. */
  sort: TrendSortId;
  /** Chronological, oldest first, at least one entry. */
  snapshots: TrendSnapshot[];
  /**
   * Riser score: CCU growth over 24h/72h weighted by rank jump.
   * null until the scanner has 24 h of history (Phase 4).
   */
  score: number | null;
  /** Relative CCU growth, 0.42 = +42 %. null without enough history. */
  growth_24h: number | null;
  growth_72h: number | null;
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
  /** Monthly price */
  price_eur: number;
  /** Price for a year when billed yearly (round, at least 16 % below 12 × monthly) */
  /** Null: this plan is paid by the month only. */
  price_yearly_eur: number | null;
  interval: "month" | "year";
  /** Max. concurrently active games, null = not decided yet */
  active_games: number | null;
  tagline: string;
  features: string[];
  highlighted: boolean;
  badge: string | null;
}

/** Showcase entry: only real, Risebrick-generated games with real clips. */
export interface FaqItem {
  q: string;
  a: string;
}

export interface PipelineStepDef {
  id: "trend" | "mechanic" | "scripts" | "publish";
  label: string;
}
