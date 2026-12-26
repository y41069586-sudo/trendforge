import { createHash } from "node:crypto";
import { waitlistNotifyEmail } from "@/lib/email/notify-email";
import { addToWaitlist, sendEmail } from "@/lib/email/resend";
import { skillEmail } from "@/lib/email/skill-email";
import { waitlistWelcomeEmail } from "@/lib/email/waitlist-email";
import type { PlanId } from "@/lib/types";

/** Used by new signups and links issued before the switch to direct signup. */
export async function enroll(email: string, plan: PlanId, de: boolean, source?: string) {
  const result = await addToWaitlist(email);
  const skill = source === "skill" || !!source?.startsWith("skill-");
  const key = (kind: string) => createHash("sha256").update(kind + "|" + email).digest("hex");
  const skillMail = () => sendEmail({ to: email, ...skillEmail({ de }), idempotencyKey: key(de ? "skill-de" : "skill-en"), type: "skill_file" });

  // Someone who is already on the list still gets the file they asked for (Resend drops repeats within a day).
  if (result === "member" && skill) await skillMail().catch(() => console.error("[waitlist] skill delivery failed"));
  if (result !== "added") return result;

  // A delivery error must not turn a saved signup into a failed signup.
  const notifyTo = process.env.WAITLIST_NOTIFY_TO;
  const messages = [
    skill ? skillMail() : sendEmail({ to: email, ...waitlistWelcomeEmail({ de }), idempotencyKey: key("welcome"), type: "waitlist_welcome" }),
  ];
  if (notifyTo) {
    const notice = waitlistNotifyEmail({ email, plan, at: new Date(), source });
    messages.push(sendEmail({
      to: notifyTo, ...notice, idempotencyKey: key("notify"), type: "waitlist_notify", replyTo: email,
    }));
  }
  const outcomes = await Promise.allSettled(messages);
  if (outcomes[0].status === "rejected") console.error("[waitlist] welcome delivery failed");
  if (outcomes[1]?.status === "rejected") console.error("[waitlist] owner notice failed");
  return result;
}
