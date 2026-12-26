import { connected, rpc, userClient } from "@/lib/backend/server";
import type { Build } from "@/lib/types";

/** Progress of one own build, asked for while it runs. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const headers = { "Cache-Control": "private, no-store" };
  if (!connected || !/^[\da-f-]{36}$/.test(id)) return Response.json({ error: "Not found" }, { status: 404, headers });
  try {
    const [build] = await rpc<Build[]>(await userClient(), "my_builds", { p_id: id });
    return build ? Response.json(build, { headers }) : Response.json({ error: "Not found" }, { status: 404, headers });
  } catch {
    return Response.json({ error: "Not signed in" }, { status: 401, headers });
  }
}
