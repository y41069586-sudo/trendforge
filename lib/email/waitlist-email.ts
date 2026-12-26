/** Transactional welcome using the original Risebrick dark email card. */
const LIME = "#a6ff4d";
const BG = "#08090b";
const CARD = "#111418";
const LINE = "#22272e";
const FG = "#ffffff";
const FG2 = "#c3c7cd";
const MUTED = "#8b9199";

const font = "font-family:Montserrat,'Arial Black','Helvetica Neue',Arial,sans-serif";
const body = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export function waitlistWelcomeEmail({ de, skill = false }: { de: boolean; skill?: boolean }) {
  const subject = de ? "Du stehst auf der Risebrick-Warteliste!" : "You’re on the Risebrick waitlist!";
  const intro = de
    ? "Dein Platz ist gesichert. Wir schicken dir eine E-Mail, sobald dein Zugang zu Risebrick bereit ist."
    : "Your spot is saved. We’ll email you as soon as your Risebrick access is ready.";
  const preheader = de ? "Du musst nichts weiter tun." : "You’re all set. No further action needed.";
  // People often sign up on their phone and need the file on their computer.
  const file = "https://risebrick.com/skill/roblox-game.zip";
  const fileText = de ? "Dein Roblox-Skill für Claude" : "Your Roblox skill for Claude";
  const footer = de
    ? "Du hast dich nicht angemeldet oder möchtest von der Liste? Antworte einfach auf diese E-Mail."
    : "Didn’t sign up or want to leave the waitlist? Just reply to this email.";
  const remove = de ? "Von der Warteliste abmelden" : "Leave the waitlist";
  const removeUrl = "mailto:contact@risebrick.com?subject=" + encodeURIComponent(remove);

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
              <td valign="middle" style="padding:0 10px 0 0;"><img src="https://risebrick.com/email/icon.png" width="36" height="36" alt="" style="display:block;width:36px;height:36px;border:0;border-radius:9px;"></td>
              <td valign="middle" style="${font};font-weight:900;font-size:20px;line-height:24px;letter-spacing:-0.5px;color:${FG};">risebrick</td>
            </tr></table>
          </td></tr>

          <tr><td class="px" style="padding:28px 40px 0;">
            <h1 style="margin:0;${font};font-weight:900;font-size:24px;line-height:30px;color:${FG};">${subject}</h1>
            <p style="margin:14px 0 0;${body};font-size:15px;line-height:24px;color:${FG2};">${intro}</p>
          </td></tr>

          <tr><td class="px" style="padding:22px 40px 36px;">
            <p style="margin:0;${body};font-size:15px;font-weight:700;line-height:22px;color:${LIME};">&#10003;&nbsp; ${preheader}</p>${skill ? `
            <p style="margin:18px 0 0;${body};font-size:15px;line-height:24px;color:${FG2};">${fileText}: <a href="${file}" style="color:${FG};text-decoration:underline;">roblox-game.zip</a></p>` : ""}
          </td></tr>
        </table>
      </td></tr>

      <tr><td style="padding:22px 24px 0;" align="center">
        <p style="margin:0;${body};font-size:12.5px;line-height:20px;color:${MUTED};">${footer}<br><a href="${removeUrl}" style="color:${FG2};text-decoration:underline;">${remove}</a></p>
      </td></tr>

    </table>
  </td></tr>
</table>
</body>
</html>`;

  const text = [subject, intro, preheader, ...(skill ? [`${fileText}: ${file}`] : []), footer, "contact@risebrick.com"].join("\n\n");

  return { subject, html, text };
}
