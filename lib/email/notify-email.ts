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
  if (source === "skill" || source?.startsWith("skill-")) return skillNotice(email, when, source);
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

/** Videos that link to the skill page with ?v=<name>. */
const VIDEOS: Record<string, string> = { "skill-cake": "Kuchen-Video auf YouTube" };

/** Signups from the free skill page: pink like the page, so the owner sees at a glance where they came from. */
function skillNotice(email: string, when: string, source: string) {
  const from = VIDEOS[source] ?? (source === "skill" ? "Skill-Seite, ohne Video-Link" : `Link „${source.slice(6)}“`);
  const subject = `Neu über den Skill: ${email}`;
  const text = `${email} hat den Skill angefordert und steht auf der Risebrick-Warteliste.\n\nKommt von: ${from}\nQuelle: ${source}\nZeit: ${when} Uhr\n\nDie Person muss nichts bestätigen. Antworten geht direkt an sie.`;
  const row = (label: string, value: string) =>
    `<tr><td style="padding:12px 0;border-top:1px solid #f0e4e9;font-size:15px;color:#5d4f5a;">${label}</td><td align="right" style="padding:12px 0;border-top:1px solid #f0e4e9;font-size:15px;font-weight:600;color:#1c1420;">${esc(value)}</td></tr>`;
  const html = `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head><body style="margin:0;padding:24px 12px;background:#f6eff2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1c1420;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:22px;overflow:hidden;">
<tr><td><img src="https://risebrick.com/email/skill.png" width="480" alt="Skill-Seite" style="display:block;width:100%;height:auto;border:0;border-radius:22px 22px 0 0;"></td></tr>
<tr><td style="padding:26px 26px 0;font-size:25px;line-height:30px;font-weight:700;letter-spacing:-0.6px;">Neu auf der Warteliste</td></tr>
<tr><td style="padding:14px 26px 0;"><div style="background:#ffd3df;border-radius:14px;padding:15px 18px;font-size:18px;line-height:24px;font-weight:600;word-break:break-all;color:#1c1420;">${esc(email)}</div></td></tr>
<tr><td style="padding:18px 26px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${row("Kommt von", from)}${row("Skill-Datei", "Angefordert")}${row("Zeit", `${when} Uhr`)}</table></td></tr>
<tr><td style="padding:14px 26px 26px;font-size:14px;line-height:21px;color:#5d4f5a;">Die Person muss nichts bestätigen. Wenn du antwortest, geht deine E-Mail direkt an sie.</td></tr>
</table></body></html>`;
  return { subject, html, text };
}
