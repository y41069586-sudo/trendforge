import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getRisers, TRENDS_TAKEN_AT } from "@/lib/data/trends";
import type { Language } from "@/lib/language";
import { mockProfile, mockSubscription, userGames } from "@/lib/mock/games";
import { getPlan } from "@/lib/mock/plans";
import type { Build, PlanId, SubscriptionStatus, TrendRiser, TrendSortId, UserGameOverview } from "@/lib/types";
import { connected, rpc, userClient } from "./server";

export interface Account {
  /** Invented numbers, shown until a database is connected. */
  demo: boolean;
  id: string;
  display_name: string | null;
  adult: boolean;
  plan: PlanId | null;
  subscription_status: SubscriptionStatus | null;
  period_end: string | null;
  cancels: boolean;
  builds_used: number;
  builds_limit: number | null;
  games_live: number;
  games_limit: number | null;
  roblox: { name: string | null; universes: number[] } | null;
}

/** The signed-in account, or null. Read once per request. */
const readAccount = cache(async (): Promise<Account | null> => {
  const client = await userClient();
  const { data } = await client.auth.getClaims();
  if (!data) return null;
  const row = await rpc<Omit<Account, "demo" | "id"> | null>(client, "my_account");
  return row && { ...row, demo: false, id: data.claims.sub };
});

export async function getAccount(locale: Language): Promise<Account> {
  if (!connected) {
    const live = userGames.en.filter((g) => g.status === "live").length;
    return {
      demo: true,
      id: mockProfile.id,
      display_name: mockProfile.display_name,
      adult: true,
      plan: mockSubscription.plan,
      subscription_status: mockSubscription.status,
      period_end: mockSubscription.current_period_end,
      cancels: false,
      builds_used: userGames.en.length,
      builds_limit: null,
      games_live: live,
      games_limit: getPlan(mockSubscription.plan)?.active_games ?? null,
      roblox: null,
    };
  }
  return (await readAccount()) ?? redirect(`/${locale}/login`);
}

export async function getGames(locale: Language): Promise<UserGameOverview[]> {
  if (!connected) return userGames[locale];
  await getAccount(locale);
  return rpc(await userClient(), "my_games", { p_lang: locale });
}

export async function getBuilds(locale: Language): Promise<Build[]> {
  if (!connected) return [];
  await getAccount(locale);
  return rpc(await userClient(), "my_builds");
}

/** Scanner data for customers with a plan. Everyone else sees the dated public snapshot. */
export async function getTrends(sort: TrendSortId, locale: Language): Promise<{ risers: TrendRiser[]; taken_at: string }> {
  if (connected && (await getAccount(locale)).plan) {
    const risers = await rpc<TrendRiser[]>(await userClient(), "trend_list", { p_sort: sort, p_lang: locale });
    if (risers.length) return { risers, taken_at: risers[0].snapshots.at(-1)!.taken_at };
  }
  return { risers: getRisers(sort, locale === "de"), taken_at: TRENDS_TAKEN_AT };
}

/** Owners of the service, listed by account id. Nobody by default. */
export const isAdmin = (a: Account) => !a.demo && (process.env.ADMIN_USER_IDS ?? "").split(",").map((s) => s.trim()).includes(a.id);
