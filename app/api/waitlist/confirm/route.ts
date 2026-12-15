import { createHash } from "node:crypto";
import { waitlistNotifyEmail } from "@/lib/email/notify-email";
import { addToWaitlist, sendEmail } from "@/lib/email/resend";
import { readConfirmToken } from "@/lib/email/token";

/** Click from the double opt-in mail: add the contact, tell the owner, then show the result page. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const data = readConfirmToken(url.searchParams.get("t") ?? "");
  if (!data) return Response.redirect(new URL("/warteliste/abgelaufen", url), 303);
  try {
    await addToWaitlist(data.email);
  } catch (err) {
    console.error("[waitlist] confirm failed", err);
    return Response.redirect(new URL("/warteliste/abgelaufen?fehler=1", url), 303);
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
  return Response.redirect(new URL("/warteliste/bestaetigt", url), 303);
}
