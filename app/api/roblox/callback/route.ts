import { cookies } from "next/headers";
import { getAccount } from "@/lib/backend/account";
import { connected } from "@/lib/backend/server";
import { safeNext, siteUrl } from "@/lib/backend/site";
import { connect, robloxOpen } from "@/lib/roblox/cloud";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const jar = await cookies();
  let saved: { state?: string; verifier?: string; next?: string } = {};
  try {
    saved = JSON.parse(jar.get("rb-roblox")?.value ?? "{}");
  } catch {}
  jar.delete({ name: "rb-roblox", path: "/api/roblox" });
  // Written by the connect route into a cookie that pages cannot change.
  const [path, query] = (saved.next ?? "").split("?");
  const next = safeNext(path);
  const code = params.get("code");
  let ok = false;
  // The state ties the answer to the browser that asked, so nobody can slip in their own account.
  if (connected && robloxOpen && code && saved.verifier && saved.state && params.get("state") === saved.state) {
    const account = await getAccount(next.startsWith("/de") ? "de" : "en");
    ok = await connect(account.id, code, saved.verifier).then(() => true, (e: Error) => (console.warn("[roblox]", e.message), false));
  }
  return Response.redirect(`${siteUrl}${next}?${query ? query + "&" : ""}roblox=${ok ? "connected" : "failed"}`, 303);
}
