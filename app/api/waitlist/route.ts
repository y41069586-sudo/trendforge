import { enroll } from "@/lib/email/enroll";
import type { PlanId } from "@/lib/types";

const PLANS: PlanId[] = ["solo", "founding", "studio"];
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[a-z]{2,}$/i;

/** Validate before saving the signup and sending the welcome email. */
export async function POST(request: Request) {
  let body: { locale?: unknown; email?: unknown; plan?: unknown; adult?: unknown; website?: unknown; source?: unknown };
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

  // Where the signup came from, for example "skill" or "skill-cake" (a video link). Shown to the owner only.
  const source = typeof body.source === "string" && /^[a-z0-9-]{1,40}$/.test(body.source) ? body.source : undefined;

  try {
    const status = await enroll(email, plan, de, source);
    if (status === "unsubscribed") {
      return Response.json({ error: de ? "Bitte melde dich bei contact@risebrick.com, um dich einzutragen." : "Please contact contact@risebrick.com to join." }, { status: 400 });
    }
  } catch {
    console.error("[waitlist] registration failed");
    return Response.json({ error: de ? "Wir konnten dich gerade nicht eintragen. Bitte versuch es gleich noch einmal." : "We couldn’t add you to the waitlist. Please try again." }, { status: 502 });
  }
  return Response.json({ ok: true });
}
