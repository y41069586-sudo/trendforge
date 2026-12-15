/**
 * Double opt-in mail for the waitlist. Table layout with inline styles so it
 * renders the same in Gmail, Apple Mail and Outlook; dark like the site, with
 * bgcolor attributes so clients keep the colours.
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

const STEPS = [
  ["Du bestätigst deinen Platz", "Ein Klick auf den Knopf oben, mehr nicht."],
  ["Wir melden uns zum Start", "Du bekommst eine Mail, sobald Risebrick öffnet."],
  ["Founding Devs zuerst", "Wer früh dabei ist, kommt als Erstes rein."],
] as const;

export function waitlistConfirmEmail({ confirmUrl, siteUrl }: { confirmUrl: string; siteUrl: string }) {
  const subject = "Bestätige deinen Platz auf der Risebrick-Warteliste";
  const preheader = "Ein Klick, dann bist du auf der Liste. Ohne Klick passiert nichts.";

  const steps = STEPS.map(
    ([title, text], i) => `
          <tr>
            <td width="44" valign="top" style="padding:0 0 18px 0;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
                <td width="30" height="30" align="center" valign="middle" bgcolor="${i === 0 ? LIME : "#1b1f25"}" style="width:30px;height:30px;border-radius:8px;border-bottom:3px solid ${i === 0 ? "#3f8a12" : "#050608"};${font};font-weight:900;font-size:14px;line-height:30px;color:${i === 0 ? "#0a1404" : FG};">${i + 1}</td>
              </tr></table>
            </td>
            <td valign="top" style="padding:3px 0 18px 0;${body};">
              <div style="font-size:15px;line-height:20px;font-weight:700;color:${FG};">${title}</div>
              <div style="font-size:14px;line-height:21px;color:${MUTED};padding-top:2px;">${text}</div>
            </td>
          </tr>`,
  ).join("");

  const html = `<!DOCTYPE html>
<html lang="de" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${subject}</title>
<style>
  @media (max-width:620px){ .px{padding-left:24px!important;padding-right:24px!important} .h1{font-size:30px!important;line-height:34px!important} }
  a{color:${LIME}}
</style>
</head>
<body style="margin:0;padding:0;background:${BG};" bgcolor="${BG}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${BG};">${preheader}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${BG}" style="background:${BG};">
  <tr><td align="center" style="padding:32px 12px 40px;">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">

      <!-- Card -->
      <tr><td bgcolor="${CARD}" style="background:${CARD};border:1px solid ${LINE};border-radius:20px;overflow:hidden;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr><td style="padding:0;line-height:0;font-size:0;">
            <a href="${siteUrl}" target="_blank" style="text-decoration:none;">
              <img src="${siteUrl}/email/banner.png" width="600" alt="Risebrick" style="display:block;width:100%;max-width:600px;height:auto;border:0;border-radius:20px 20px 0 0;">
            </a>
          </td></tr>

          <tr><td class="px" style="padding:40px 48px 8px;">
            <h1 class="h1" style="margin:0;${font};font-weight:900;font-size:36px;line-height:40px;letter-spacing:-0.5px;color:${FG};">Fast geschafft. Sicher dir deinen <span style="color:${LIME};">Platz</span>.</h1>
            <p style="margin:18px 0 0;${body};font-size:16px;line-height:26px;color:${FG2};">Danke für dein Interesse an Risebrick. Bestätige kurz deine E-Mail-Adresse, dann stehst du auf der Warteliste und erfährst als Erstes, wenn es losgeht.</p>
          </td></tr>

          <!-- Button -->
          <tr><td class="px" style="padding:30px 48px 6px;">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
              <td bgcolor="${LIME}" style="border-radius:14px;border-bottom:5px solid #3f8a12;">
                <a href="${confirmUrl}" target="_blank" style="display:inline-block;padding:16px 34px;${font};font-weight:900;font-size:16px;line-height:20px;color:#0a1404;text-decoration:none;border-radius:14px;">Platz bestätigen</a>
              </td>
            </tr></table>
            <p style="margin:14px 0 0;${body};font-size:13px;line-height:20px;color:${MUTED};">Der Link gilt 7 Tage.</p>
          </td></tr>

          <!-- Divider -->
          <tr><td class="px" style="padding:30px 48px 0;"><div style="height:1px;line-height:1px;font-size:0;background:${LINE};">&nbsp;</div></td></tr>

          <!-- Steps -->
          <tr><td class="px" style="padding:28px 48px 14px;">
            <div style="${font};font-weight:900;font-size:17px;line-height:22px;color:${FG};padding-bottom:18px;">So geht es weiter</div>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${steps}
            </table>
          </td></tr>

          <!-- Fallback link -->
          <tr><td class="px" style="padding:0 48px 36px;">
            <p style="margin:0;${body};font-size:13px;line-height:20px;color:${MUTED};">Der Knopf geht nicht? Kopier diesen Link in deinen Browser:<br><a href="${confirmUrl}" style="color:${LIME};word-break:break-all;">${confirmUrl}</a></p>
          </td></tr>
        </table>
      </td></tr>

      <!-- Footer -->
      <tr><td style="padding:26px 24px 0;" align="center">
        <p style="margin:0;${body};font-size:12.5px;line-height:20px;color:${MUTED};">Du bekommst diese Mail, weil sich jemand mit dieser Adresse auf <a href="${siteUrl}" style="color:${FG2};">risebrick.com</a> für die Warteliste eingetragen hat. Warst du das nicht? Dann ignorier die Mail einfach. Ohne Klick wird nichts gespeichert. Fragen? Antworte einfach auf diese Mail.</p>
        <p style="margin:12px 0 0;${body};font-size:12.5px;line-height:20px;color:#5d636b;">Risebrick ist für Roblox-Entwickler ab 18. Kein offizielles Produkt von Roblox.</p>
      </td></tr>

    </table>
  </td></tr>
</table>
</body>
</html>`;

  const text = `Fast geschafft. Sicher dir deinen Platz.

Danke für dein Interesse an Risebrick. Bestätige kurz deine E-Mail-Adresse, dann stehst du auf der Warteliste und erfährst als Erstes, wenn es losgeht.

Platz bestätigen (Link gilt 7 Tage):
${confirmUrl}

So geht es weiter
${STEPS.map(([t, x], i) => `${i + 1}. ${t}: ${x}`).join("\n")}

Du bekommst diese Mail, weil sich jemand mit dieser Adresse auf risebrick.com für die Warteliste eingetragen hat. Warst du das nicht? Dann ignorier die Mail einfach. Ohne Klick wird nichts gespeichert. Fragen? Antworte einfach auf diese Mail.
Risebrick ist für Roblox-Entwickler ab 18. Kein offizielles Produkt von Roblox.`;

  return { subject, html, text };
}
