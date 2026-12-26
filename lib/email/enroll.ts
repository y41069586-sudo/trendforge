import { createHash } from "node:crypto";
import { waitlistNotifyEmail } from "@/lib/email/notify-email";
import { addToWaitlist, sendEmail } from "@/lib/email/resend";
import { waitlistWelcomeEmail } from "@/lib/email/waitlist-email";
import type { PlanId } from "@/lib/types";

/** Used by new signups and links issued before the switch to direct signup. */
export async function enroll(email: string, plan: PlanId, de: boolean, source?: string) {
  const result = await addToWaitlist(email);
  if (result !== "added") return result;

  // A delivery error must not turn a saved signup into a failed signup.
  const key = (kind: string) => createHash("sha256").update(kind + "|" + email).digest("hex");
  const notifyTo = process.env.WAITLIST_NOTIFY_TO;
  const welcome = waitlistWelcomeEmail({ de, skill: source === "skill" || !!source?.startsWith("skill-") });
  const messages = [
    sendEmail({ to: email, ...welcome, idempotencyKey: key("welcome"), type: "waitlist_welcome" }),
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
