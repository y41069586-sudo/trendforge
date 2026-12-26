import { plans } from "@/lib/mock/plans";
import type { PlanId } from "@/lib/types";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * Internal heads-up to the owner when someone joins the waitlist.
 * Plain and short: it is read on a phone between other mails.
 */
export function waitlistNotifyEmail({ email, plan, at, source }: { email: string; plan: PlanId; at: Date; source?: string }) {
  const planName = plans.de.find((p) => p.id === plan)?.name ?? plan;
  const when = at.toLocaleString("de-DE", { timeZone: "Europe/Berlin", dateStyle: "medium", timeStyle: "short" });
  const subject = `Neu auf der Warteliste: ${email}`;
  const text = `${email} steht jetzt auf der Risebrick-Warteliste.\n\nInteresse: ${planName}\nZeit: ${when} Uhr${source ? `\nQuelle: ${source}` : ""}\n\nAntworten geht direkt an die Person. Alle Einträge: Resend > Audience > Segment "Risebrick Warteliste".`;
  const html = `<!DOCTYPE html><html lang="de"><body style="margin:0;padding:24px;background:#08090b;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#c3c7cd;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;margin:0 auto;background:#111418;border:1px solid #22272e;border-radius:14px;">
<tr><td style="padding:24px 24px 8px;font-size:13px;color:#8b9199;">Risebrick Warteliste</td></tr>
<tr><td style="padding:0 24px 16px;font-size:20px;line-height:28px;font-weight:800;color:#ffffff;">Neue Anmeldung</td></tr>
<tr><td style="padding:0 24px;"><div style="background:#0b0d10;border-radius:10px;padding:14px 16px;font-size:16px;color:#a6ff4d;word-break:break-all;">${esc(email)}</div></td></tr>
<tr><td style="padding:16px 24px 0;font-size:14px;line-height:22px;">Interesse: <strong style="color:#ffffff;">${esc(planName)}</strong><br>Zeit: ${esc(when)} Uhr${source ? `<br>Quelle: <strong style="color:#ffffff;">${esc(source)}</strong>` : ""}</td></tr>
<tr><td style="padding:16px 24px 24px;font-size:12.5px;line-height:20px;color:#8b9199;">Antworten geht direkt an die Person. Alle Einträge stehen in Resend im Segment „Risebrick Warteliste“.</td></tr>
</table></body></html>`;
  return { subject, html, text };
}
