import { getAccount, isAdmin } from "@/lib/backend/account";
import { costReport } from "@/lib/backend/costs";
import { connected, rpc, serviceClient } from "@/lib/backend/server";

/** The same numbers as the cost page, for scripts and comparisons. Owners only. */
export async function GET(request: Request) {
  if (!connected || !isAdmin(await getAccount("en"))) return new Response(null, { status: 404 });
  const ask = new URL(request.url).searchParams;
  const days = Math.min(366, Math.max(1, Math.round(Number(ask.get("days")) || 30)));
  const [report, unresolved] = await Promise.all([costReport(days, ask.get("simulated") === "1"), rpc(serviceClient(), "unresolved_calls")]);
  return Response.json({ ...report, unresolved_calls: unresolved }, { headers: { "Cache-Control": "no-store" } });
}
