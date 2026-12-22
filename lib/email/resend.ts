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
  const retryable = init.method === "GET" || !!init.idempotencyKey;
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(API + path, {
        method: init.method,
        headers: {
          Authorization: `Bearer ${key()}`,
          "Content-Type": "application/json",
          ...(init.idempotencyKey ? { "Idempotency-Key": init.idempotencyKey } : {}),
        },
        body: init.body ? JSON.stringify(init.body) : undefined,
        cache: "no-store",
        signal: AbortSignal.timeout(4500),
      });
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (attempt || (res.status !== 429 && !(retryable && res.status >= 500))) {
        return { ok: res.ok, status: res.status, data };
      }
    } catch (error) {
      if (attempt || !retryable) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, 1100));
  }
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
  headers?: Record<string, string>;
}) {
  const from = process.env.WAITLIST_FROM || "Risebrick <hello@risebrick.com>";
  // Replies land in the Resend inbox contact@.
  const replyTo = mail.replyTo || process.env.WAITLIST_REPLY_TO || "contact@risebrick.com";
  const r = await call("/emails", {
    method: "POST",
    idempotencyKey: mail.idempotencyKey,
    body: { from, reply_to: replyTo, to: [mail.to], subject: mail.subject, html: mail.html, text: mail.text, headers: mail.headers, tags: [{ name: "type", value: mail.type ?? "waitlist_welcome" }] },
  });
  if (!r.ok) throw new Error(`Resend /emails ${r.status}`);
  return r.data;
}

/** Preserve opt-outs and avoid repeating mail on later submissions. */
export async function addToWaitlist(email: string): Promise<"added" | "member" | "unsubscribed"> {
  const segment = process.env.RESEND_WAITLIST_SEGMENT_ID;
  if (!segment) throw new Error("Missing waitlist segment");
  const contactPath = "/contacts/" + encodeURIComponent(email);
  let contact = await call(contactPath, { method: "GET" });
  if (contact.status === 404) {
    const created = await call("/contacts", {
      method: "POST",
      body: { email, segments: [{ id: segment }] },
    });
    if (created.ok && created.data.id) return "added";
    // A concurrent signup may have created the contact. Verify before proceeding.
    if (created.status !== 409 && created.status !== 422) throw new Error("Contact creation failed");
    contact = await call(contactPath, { method: "GET" });
  }
  if (!contact.ok || typeof contact.data.id !== "string") throw new Error("Contact lookup failed");
  if (contact.data.unsubscribed === true) return "unsubscribed";
  if (contact.data.unsubscribed !== false) throw new Error("Unknown subscription status");
  const base = "/contacts/" + encodeURIComponent(contact.data.id) + "/segments";
  const membership = await call(base + "?limit=100", { method: "GET" });
  if (!membership.ok || !Array.isArray(membership.data.data)) throw new Error("Segment lookup failed");
  if (membership.data.data.some((s) => s.id === segment)) return "member";
  const added = await call(base + "/" + encodeURIComponent(segment), { method: "POST" });
  if (added.status === 409) return "member";
  if (!added.ok) throw new Error("Could not join waitlist");
  return "added";
}
