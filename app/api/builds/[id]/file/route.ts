import { connected, serviceClient, userClient } from "@/lib/backend/server";

/** Hands the owner a link to the place file that works for one minute. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const missing = Response.json({ error: "Not found" }, { status: 404 });
  if (!connected || !/^[\da-f-]{36}$/.test(id)) return missing;
  // Read as the customer first, so only the owner ever gets a path.
  const { data } = await (await userClient()).from("generations").select("theme, rbxlx_path").eq("id", id).maybeSingle();
  if (!data?.rbxlx_path) return missing;
  const name = data.theme.replace(/[^\p{L}\p{N} -]/gu, "").trim().slice(0, 60) || "Risebrick";
  const link = await serviceClient().storage.from("builds").createSignedUrl(data.rbxlx_path, 60, { download: `${name}.rbxlx` });
  return link.data ? new Response(null, { status: 303, headers: { Location: link.data.signedUrl, "Cache-Control": "no-store" } }) : missing;
}
