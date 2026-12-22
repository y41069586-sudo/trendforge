import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { getAccount } from "@/lib/backend/account";
import { connected, cookieOptions } from "@/lib/backend/server";
import { safeNext, siteUrl } from "@/lib/backend/site";
import { authorizeUrl, robloxOpen } from "@/lib/roblox/cloud";

/** Sends the customer to Roblox to choose the games Risebrick may publish to. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const build = params.get("build") ?? "";
  const next = safeNext(params.get("next")) + (/^[\da-f-]{36}$/.test(build) ? `?build=${build}` : "");
  if (!connected || !robloxOpen) return Response.redirect(siteUrl + next, 303);
  await getAccount(next.startsWith("/de") ? "de" : "en");
  const state = randomBytes(24).toString("base64url"), verifier = randomBytes(48).toString("base64url");
  (await cookies()).set("rb-roblox", JSON.stringify({ state, verifier, next }), { ...cookieOptions, path: "/api/roblox", maxAge: 600 });
  return Response.redirect(authorizeUrl(state, createHash("sha256").update(verifier).digest("base64url")), 303);
}
