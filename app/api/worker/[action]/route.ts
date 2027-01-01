import { connected, rpc, serviceClient } from "@/lib/backend/server";
import { carries, mechanicPrompt } from "@/lib/backend/worker";

interface Job {
  id: string;
  prompt: string;
  theme: string;
  mechanic: { core_loop: string } | null;
  budget_micro: number;
}

const json = (value: unknown, status = 200) => Response.json(value, { status, headers: { "Cache-Control": "no-store" } });
const whole = (v: unknown) => (Number.isSafeInteger(v) && (v as number) >= 0 ? (v as number) : 0);
const text = (v: unknown, most: number) => (typeof v === "string" ? v.slice(0, most) : "");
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
          // Millionths of a dollar. Missing: this build may not cost anything.
          ...(job.budget_micro > 0 ? { budget: job.budget_micro } : {}),
          ...(from ? { change: true, project } : {}),
        },
      });
    }
    if (action === "report") {
      const go = await rpc<boolean>(db, "report_generation", { p_id: id, p_worker: worker, p_stage: String(body.stage ?? ""), p_progress: Math.round(num(body.progress)) });
      const answer = go && body.waiting === true ? await rpc<unknown>(db, "talk_answer", { p_id: id, p_worker: worker }) : null;
      return json(answer ? { go, answer } : { go });
    }
    // Every request to a model: allowed before it leaves, closed when its bill is known.
    if (action === "open" || action === "close") {
      const call = text(body.call, 80);
      if (!/^[\w-]{8,80}$/.test(call)) return json({ error: "Invalid request" }, 400);
      if (action === "open")
        return json(
          await rpc(db, "open_call", {
            p_id: id,
            p_worker: worker,
            p_call: call,
            p_role: text(body.role, 60),
            p_phase: text(body.phase, 30),
            p_model: text(body.model, 80),
            p_max: whole(body.max),
            p_simulated: body.simulated === true,
            p_escalated: body.escalated === true,
          }),
        );
      const used = (body.usage ?? {}) as Record<string, unknown>;
      const usage = {
        // A bill without a number is no bill of zero.
        ...(Number.isSafeInteger(used.cost_micro) ? { cost_micro: used.cost_micro } : {}),
        ...Object.fromEntries(["uncached_micro", "input", "cache_write", "cache_read", "output", "ms", "cache_write_hour", "searches", "tools_micro", "pictures", "tries"].map((k) => [k, whole(used[k])])),
        ...(used.cache_miss ? { cache_miss: text(used.cache_miss, 40) } : {}),
        ...(used.result ? { result: text(used.result, 40) } : {}),
      };
      return json({ ok: await rpc<boolean>(db, "close_call", { p_id: id, p_call: call, p_status: text(body.status, 20), p_usage: usage }) });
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
        p_resumable: body.resumable === true,
      });
      return json({ done });
    }
    return json({ error: "Unknown action" }, 404);
  } catch (e) {
    console.error("[worker]", action, (e as Error).message);
    return json({ error: "Database error" }, 502);
  }
}
