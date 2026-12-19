import { enroll } from "@/lib/email/enroll";
import { readConfirmToken } from "@/lib/email/token";

/**
 * Relative Location with its own query: Netlify copies the request's query
 * onto a redirect that has none, which would put the token (with the e-mail)
 * into the result page's URL and browser history.
 */
const go = (path: string) => new Response(null, { status: 303, headers: { Location: path, "Cache-Control": "no-store" } });

/** Honor previously issued links for their original lifetime. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const prefix = url.searchParams.get("lang") === "de" ? "/de" : "/en";
  const data = readConfirmToken(url.searchParams.get("t") ?? "");
  if (!data) return go(prefix + "/warteliste/abgelaufen?grund=link");
  try {
    const status = await enroll(data.email, data.plan, prefix === "/de");
    if (status === "unsubscribed") return go(prefix + "/warteliste/abgelaufen?grund=fehler");
  } catch {
    console.error("[waitlist] legacy confirmation failed");
    return go(prefix + "/warteliste/abgelaufen?grund=fehler");
  }
  return go(prefix + "/warteliste/bestaetigt?ok=1");
}
