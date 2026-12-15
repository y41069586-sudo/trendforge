/**
 * Double opt-in mail for the waitlist.
 *
 * Kept deliberately plain so Gmail files it as a system mail (Primary), not
 * as Promotions: small icon + wordmark instead of a banner, one short paragraph, one
 * button plus the same link as text, no marketing copy, no extra links.
 * The banner (public/email/banner.png) is for later newsletters.
 * Table layout with inline styles so it renders the same in Gmail, Apple Mail
 * and Outlook; bgcolor attributes so clients keep the dark colours.
 */

const LIME = "#a6ff4d";
const BG = "#08090b";
const CARD = "#111418";
const LINE = "#22272e";
const FG = "#ffffff";
const FG2 = "#c3c7cd";
const MUTED = "#8b9199";

const font = "font-family:Montserrat,'Arial Black','Helvetica Neue',Arial,sans-serif";
const body = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export function waitlistConfirmEmail({ confirmUrl, siteUrl, de }: { de: boolean; confirmUrl: string; siteUrl: string }) {
  const subject = de ? "Bestätige deine E-Mail-Adresse" : "Confirm your email address";
  const preheader = de ? "Ein Klick, dann stehst du auf der Risebrick-Warteliste." : "One click to join the Risebrick waitlist.";
  const intro = de
    ? "Hey, du hast dich gerade für die Risebrick-Warteliste eingetragen. Bestätige bitte, dass die Adresse dir gehört."
    : "You just signed up for the Risebrick waitlist. Please confirm that this email address belongs to you.";
  const expiry = de ? "Der Link gilt 7 Tage." : "This link is valid for 7 days.";
  const footer = de
    ? "Warst du das nicht? Dann ignorier die Mail einfach, ohne Klick wird nichts gespeichert. Fragen? Antworte einfach auf diese Mail."
    : "Didn’t sign up? Ignore this email. We won’t save your address unless you confirm. Questions? Just reply to this email.";

  const html = `<!DOCTYPE html>
<html lang="${de ? "de" : "en"}" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${subject}</title>
<style>
  @media (max-width:620px){ .px{padding-left:24px!important;padding-right:24px!important} }
</style>
</head>
<body style="margin:0;padding:0;background:${BG};" bgcolor="${BG}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${BG};">${preheader}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${BG}" style="background:${BG};">
  <tr><td align="center" style="padding:32px 12px 40px;">
    <table role="presentation" width="520" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:520px;">

      <tr><td bgcolor="${CARD}" style="background:${CARD};border:1px solid ${LINE};border-radius:18px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr><td class="px" style="padding:36px 40px 0;">
            <!-- Icon brings its own dark tile (Gmail never inverts images); the word is live text, so it flips with dark/light. -->
            <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
              <td valign="middle" style="padding:0 10px 0 0;"><img src="${siteUrl}/email/icon.png" width="36" height="36" alt="" style="display:block;width:36px;height:36px;border:0;border-radius:9px;"></td>
              <td valign="middle" style="${font};font-weight:900;font-size:20px;line-height:24px;letter-spacing:-0.5px;color:${FG};">risebrick</td>
            </tr></table>
          </td></tr>

          <tr><td class="px" style="padding:28px 40px 0;">
            <h1 style="margin:0;${font};font-weight:900;font-size:24px;line-height:30px;color:${FG};">${subject}</h1>
            <p style="margin:14px 0 0;${body};font-size:15px;line-height:24px;color:${FG2};">${intro}</p>
          </td></tr>

          <tr><td class="px" style="padding:26px 40px 0;">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
              <td bgcolor="${LIME}" style="border-radius:12px;border-bottom:4px solid #3f8a12;">
                <a href="${confirmUrl}" target="_blank" style="display:inline-block;padding:14px 28px;${font};font-weight:900;font-size:15px;line-height:20px;color:#0a1404;text-decoration:none;border-radius:12px;">${de ? "E-Mail bestätigen" : "Confirm email"}</a>
              </td>
            </tr></table>
          </td></tr>

          <tr><td class="px" style="padding:22px 40px 36px;">
            <p style="margin:0;${body};font-size:13px;line-height:20px;color:${MUTED};">${expiry} ${de ? "Geht der Knopf nicht, kopier diesen Link in deinen Browser:" : "If the button doesn’t work, paste this link into your browser."}<br><a href="${confirmUrl}" style="color:${LIME};word-break:break-all;">${confirmUrl}</a></p>
          </td></tr>
        </table>
      </td></tr>

      <tr><td style="padding:22px 24px 0;" align="center">
        <p style="margin:0;${body};font-size:12.5px;line-height:20px;color:${MUTED};">${footer}</p>
      </td></tr>

    </table>
  </td></tr>
</table>
</body>
</html>`;

  const text = [subject, intro, confirmUrl, expiry, footer].join("\n\n");

  return { subject, html, text };
}
