/**
 * Minimal Resend REST client for the server (route handlers only).
 * Key and IDs come from env: RESEND_API_KEY, RESEND_WAITLIST_SEGMENT_ID,
 * WAITLIST_FROM (default "Risebrick <hello@risebrick.com>").
 */
const API = "https://api.resend.com";

function key() {
  const k = process.env.RESEND_API_KEY;
  if (!k) throw new Error("RESEND_API_KEY fehlt");
  return k;
}

async function call(path: string, init: { method: string; body?: unknown; idempotencyKey?: string }) {
  const res = await fetch(`${API}${path}`, {
    method: init.method,
    headers: {
      Authorization: `Bearer ${key()}`,
      "Content-Type": "application/json",
      ...(init.idempotencyKey ? { "Idempotency-Key": init.idempotencyKey } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok, status: res.status, data };
}

export async function sendEmail(mail: {
  to: string;
  subject: string;
  html: string;
  text: string;
  idempotencyKey?: string;
  /** Resend tag "type", for filtering in the dashboard. */
  type?: string;
  replyTo?: string;
}) {
  const from = process.env.WAITLIST_FROM || "Risebrick <hello@risebrick.com>";
  // Replies land in the Resend inbox contact@.
  const replyTo = mail.replyTo || process.env.WAITLIST_REPLY_TO || "contact@risebrick.com";
  const r = await call("/emails", {
    method: "POST",
    idempotencyKey: mail.idempotencyKey,
    body: { from, reply_to: replyTo, to: [mail.to], subject: mail.subject, html: mail.html, text: mail.text, tags: [{ name: "type", value: mail.type ?? "waitlist_confirm" }] },
  });
  if (!r.ok) throw new Error(`Resend /emails ${r.status}: ${JSON.stringify(r.data)}`);
  return r.data;
}

/** Create the contact (or keep the existing one) and put it in the waitlist segment. */
export async function addToWaitlist(email: string) {
  const segment = process.env.RESEND_WAITLIST_SEGMENT_ID;
  const created = await call("/contacts", {
    method: "POST",
    body: { email, unsubscribed: false },
  });
  // 409/422 = contact exists already; that's fine.
  if (!created.ok && created.status !== 409 && created.status !== 422) {
    throw new Error(`Resend /contacts ${created.status}: ${JSON.stringify(created.data)}`);
  }
  if (segment) {
    const added = await call(`/contacts/${encodeURIComponent(email)}/segments/${segment}`, { method: "POST" });
    if (!added.ok && added.status !== 409) throw new Error(`Resend segment ${added.status}: ${JSON.stringify(added.data)}`);
  }
}
