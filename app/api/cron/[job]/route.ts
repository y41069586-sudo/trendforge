import { connected, rpc, serviceClient } from "@/lib/backend/server";
import { monday, scan, track, uploads } from "@/lib/backend/jobs";
import { carries } from "@/lib/backend/worker";

/** Called by netlify/functions/clock.mts. Every job may run twice without harm. */
export async function POST(request: Request, { params }: { params: Promise<{ job: string }> }) {
  if (!connected || !carries(request, "CRON_TOKEN")) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { job } = await params;
  const run = { scan, track, monday, uploads }[job];
  if (!run) return Response.json({ error: "Unknown job" }, { status: 404 });
  try {
    return Response.json(await run((name, args) => rpc(serviceClient(), name, args)));
  } catch (e) {
    console.error("[cron]", job, (e as Error).message);
    return Response.json({ error: "Failed" }, { status: 500 });
  }
}
