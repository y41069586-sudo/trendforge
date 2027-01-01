import { rpc, serviceClient } from "@/lib/backend/server";

/** One kind of request, added up. */
export interface CostGroup {
  calls: number;
  usd: number;
  unresolved: number;
  unresolved_usd: number;
  rejected: number;
  uncached_usd: number;
  input: number;
  cache_write: number;
  cache_read: number;
  output: number;
  cache_hit: number | null;
  escalated: number;
}
export const costKinds = ["plan", "model", "phase", "role", "outcome", "error", "attempt", "cache_miss", "account"] as const;

export interface CostReport {
  from: string;
  to: string;
  source: string;
  total: CostGroup;
  by: Record<(typeof costKinds)[number], Record<string, CostGroup>>;
  builds: Record<string, { n: number; mean: number; median: number; p90: number; p95: number; max: number }>;
  usd_per_game: number | null;
  usd_per_change: number | null;
  completion: number | null;
  free_usd: number;
  credits: Record<string, number>;
  money: { net_eur: number; payments: number; returned: number; model_eur: number; fees_eur: number | null; infra_eur: number | null; margin_eur: number | null; purchase_tax_eur?: number | null; kept_eur?: number | null };
  limits: { stopped: boolean; day_usd: number; month_usd: number; job_usd: number; today_usd: number };
}

export async function costReport(days: number, simulated = false): Promise<CostReport> {
  const p_from = new Date(Date.now() - days * 864e5).toISOString();
  const p_to = new Date().toISOString();
  const report = rpc<CostReport>(serviceClient(), "cost_report", { p_from, p_to, p_simulated: simulated });
  // Made-up calls cost nothing, so nothing was kept of them either.
  if (simulated) return report;
  const [r, money] = await Promise.all([report, rpc<CostReport["money"]>(serviceClient(), "money_kept", { p_from, p_to })]);
  return { ...r, money };
}
