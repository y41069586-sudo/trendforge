import { createHash } from "node:crypto";
import { sendEmail } from "@/lib/email/resend";
import { createConfirmToken } from "@/lib/email/token";
import { waitlistConfirmEmail } from "@/lib/email/waitlist-email";
import type { PlanId } from "@/lib/types";

const PLANS: PlanId[] = ["solo", "founding", "studio"];
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[a-z]{2,}$/i;

/** Waitlist signup: validates, then sends the double opt-in mail. Stores nothing. */
export async function POST(request: Request) {
  let body: { locale?: unknown; email?: unknown; plan?: unknown; adult?: unknown; website?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const de = body?.locale === "de";
  if (!body) return Response.json({ error: "Invalid request." }, { status: 400 });

  // Honeypot: bots fill the hidden "website" field. Pretend it worked.
  if (typeof body.website === "string" && body.website.length > 0) return Response.json({ ok: true });

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL.test(email) || email.length > 254) return Response.json({ error: de ? "Bitte gib eine gültige E-Mail-Adresse ein." : "Please enter a valid email address." }, { status: 400 });
  if (body.adult !== true) return Response.json({ error: de ? "Risebrick ist nur für Entwickler ab 18 Jahren." : "Risebrick is for developers aged 18 and up." }, { status: 400 });
  const plan = PLANS.includes(body.plan as PlanId) ? (body.plan as PlanId) : "founding";

  const origin = new URL(request.url).origin;
  const siteUrl = process.env.SITE_URL || origin;
  try {
    const confirmUrl = `${siteUrl}/api/waitlist/confirm?t=${encodeURIComponent(createConfirmToken(email, plan))}&lang=${de ? "de" : "en"}`;
    const mail = waitlistConfirmEmail({ confirmUrl, siteUrl, de });
    // Same address within the same hour = same key, so double clicks don't send twice.
    const hour = Math.floor(Date.now() / 3_600_000);
    const idempotencyKey = createHash("sha256").update(`${email}|${hour}`).digest("hex");
    await sendEmail({ to: email, ...mail, idempotencyKey });
  } catch (err) {
    console.error("[waitlist] send failed", err);
    return Response.json({ error: de ? "Die Bestätigungsmail konnte gerade nicht verschickt werden. Versuch es gleich nochmal." : "We couldn’t send your confirmation email. Please try again." }, { status: 502 });
  }
  return Response.json({ ok: true });
}
