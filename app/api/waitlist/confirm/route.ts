import { createHash } from "node:crypto";
import { waitlistNotifyEmail } from "@/lib/email/notify-email";
import { addToWaitlist, sendEmail } from "@/lib/email/resend";
import { readConfirmToken } from "@/lib/email/token";

/**
 * Relative Location with its own query: Netlify copies the request's query
 * onto a redirect that has none, which would put the token (with the e-mail)
 * into the result page's URL and browser history.
 */
const go = (path: string) => new Response(null, { status: 303, headers: { Location: path, "Cache-Control": "no-store" } });

/** Click from the double opt-in mail: add the contact, tell the owner, then show the result page. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const prefix = url.searchParams.get("lang") === "de" ? "/de" : "/en";
  const data = readConfirmToken(url.searchParams.get("t") ?? "");
  if (!data) return go(prefix + "/warteliste/abgelaufen?grund=link");
  try {
    await addToWaitlist(data.email);
  } catch (err) {
    console.error("[waitlist] confirm failed", err);
    return go(prefix + "/warteliste/abgelaufen?grund=fehler");
  }

  // Owner heads-up (WAITLIST_NOTIFY_TO). Never blocks the signup; the key stops
  // a second click on the same link from sending a second notice.
  const notifyTo = process.env.WAITLIST_NOTIFY_TO;
  if (notifyTo) {
    try {
      const mail = waitlistNotifyEmail({ email: data.email, plan: data.plan, at: new Date() });
      const idempotencyKey = createHash("sha256").update(`notify|${data.email}`).digest("hex");
      await sendEmail({ to: notifyTo, ...mail, idempotencyKey, type: "waitlist_notify", replyTo: data.email });
    } catch (err) {
      console.error("[waitlist] owner notice failed", err);
    }
  }
  return go(prefix + "/warteliste/bestaetigt?ok=1");
}
