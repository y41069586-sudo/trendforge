import { connected, rpc, serviceClient } from "@/lib/backend/server";
import { carries, mechanicPrompt } from "@/lib/backend/worker";

interface Job {
  id: string;
  prompt: string;
  theme: string;
  mechanic: { core_loop: string } | null;
}

const json = (value: unknown, status = 200) => Response.json(value, { status, headers: { "Cache-Control": "no-store" } });
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : 0);

/**
 * The engine asks here for work, so its machine needs no open port and no
 * database key. It may only touch the build it has claimed.
 */
export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (!connected || !carries(request, "WORKER_TOKEN")) return json({ error: "Unauthorized" }, 401);
  const raw = await request.text();
  if (raw.length > 200_000) return json({ error: "Too large" }, 413);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  const worker = typeof body.worker === "string" ? body.worker : "";
  const id = typeof body.id === "string" ? body.id : "";
  if (!/^[\w-]{3,60}$/.test(worker) || (action !== "claim" && !/^[\da-f-]{36}$/.test(id))) return json({ error: "Invalid request" }, 400);
  const db = serviceClient();
  try {
    if (action === "claim") {
      const job = await rpc<Job | null>(db, "claim_generation", { p_worker: worker });
      if (!job) return json({ job });
      // A change to an earlier game: the engine gets the project it was made from.
      const from = await rpc<string | null>(db, "project_path", { p_id: job.id, p_worker: worker });
      const store = db.storage.from("builds");
      const project = from && (await store.exists(from)).data ? (await store.createSignedUrl(from, 600)).data?.signedUrl : undefined;
      return json({
        job: {
          id: job.id,
          theme: job.theme,
          prompt: job.mechanic ? mechanicPrompt(job.mechanic.core_loop, job.prompt) : job.prompt,
          ...(from ? { change: true, project } : {}),
        },
      });
    }
    if (action === "report") {
      const go = await rpc<boolean>(db, "report_generation", { p_id: id, p_worker: worker, p_stage: String(body.stage ?? ""), p_progress: Math.round(num(body.progress)) });
      const answer = go && body.waiting === true ? await rpc<unknown>(db, "talk_answer", { p_id: id, p_worker: worker }) : null;
      return json(answer ? { go, answer } : { go });
    }
    if (action === "ask") {
      const talk = body.talk as { round?: unknown } | undefined;
      if (!talk || typeof talk !== "object" || !Number.isSafeInteger(talk.round)) return json({ error: "Invalid request" }, 400);
      return json({ go: await rpc<boolean>(db, "ask_customer", { p_id: id, p_worker: worker, p_talk: talk }) });
    }
    // A cancelled or failed build still reports what it cost, so only a file needs the claim.
    const wantsFile = action === "upload" || (action === "finish" && body.ok === true);
    const path = wantsFile ? await rpc<string | null>(db, "build_path", { p_id: id, p_worker: worker }) : null;
    if (wantsFile && !path) return json({ error: "Not your build" }, 409);
    if (action === "upload") {
      const store = db.storage.from("builds");
      const { data, error } = await store.createSignedUploadUrl(path!, { upsert: true });
      if (error) return json({ error: "Storage failed" }, 502);
      // Next to the game, so a later order can go on with it. Never linked for anybody.
      const project = body.project === true ? await store.createSignedUploadUrl(path!.replace(/[^/]+$/, "project.json"), { upsert: true }) : undefined;
      return json({ url: data.signedUrl, project: project?.data?.signedUrl });
    }
    if (action === "finish") {
      const ok = body.ok === true;
      if (ok && !(await db.storage.from("builds").exists(path!)).data) return json({ error: "The file is missing" }, 409);
      const done = await rpc<boolean>(db, "finish_generation", {
        p_id: id,
        p_worker: worker,
        p_ok: ok,
        p_path: ok ? path : null,
        p_report: body.report ?? {},
        p_error: typeof body.error === "string" ? body.error : null,
        p_usd: num(body.usd),
        p_unconfirmed: num(body.unconfirmed),
        p_tokens: Math.round(num(body.tokens)),
      });
      return json({ done });
    }
    return json({ error: "Unknown action" }, 404);
  } catch (e) {
    console.error("[worker]", action, (e as Error).message);
    return json({ error: "Database error" }, 502);
  }
}
