/** The dark Risebrick mail card. Every mail uses it, only the middle and the footer differ. */
export const LIME = "#a6ff4d";
export const BG = "#08090b";
export const CARD = "#111418";
export const LINE = "#22272e";
export const FG = "#ffffff";
export const FG2 = "#c3c7cd";
export const MUTED = "#8b9199";

export const font = "font-family:Montserrat,'Arial Black','Helvetica Neue',Arial,sans-serif";
export const body = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

/** `content` starts inside the first cell, below the logo. */
export const emailCard = ({ lang, title, preheader, content, footer }: { lang: "de" | "en"; title: string; preheader: string; content: string; footer: string }) => `<!DOCTYPE html>
<html lang="${lang}" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${title}</title>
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
${content}        </table>
      </td></tr>

      <tr><td style="padding:22px 24px 0;" align="center">
        <p style="margin:0;${body};font-size:12.5px;line-height:20px;color:${MUTED};">${footer}</p>
      </td></tr>

    </table>
  </td></tr>
</table>
</body>
</html>`;
