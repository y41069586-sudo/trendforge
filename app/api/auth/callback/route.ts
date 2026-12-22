import type { EmailOtpType } from "@supabase/supabase-js";
import { connected, userClient } from "@/lib/backend/server";
import { safeNext, siteUrl } from "@/lib/backend/site";

/** Landing point of confirmation mails, password links and Google. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const next = safeNext(params.get("next"));
  const code = params.get("code");
  // Mail links carry a hash instead, so they also work on another device.
  const hash = params.get("token_hash");
  if (connected && (code || hash)) {
    const { auth } = await userClient();
    const type = (params.get("type") ?? "email") as EmailOtpType;
    const { error } = code ? await auth.exchangeCodeForSession(code) : await auth.verifyOtp({ token_hash: hash!, type });
    if (!error) return Response.redirect(siteUrl + next, 303);
  }
  return Response.redirect(`${siteUrl}/${next.slice(1, 3)}/login?link=expired`, 303);
}
