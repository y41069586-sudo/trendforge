/** The mail people get after asking for the free skill file on /skill. Same candy look as the page. */
const INK = "#1c1420";
const SOFT = "#5d4f5a";
const FILE = "https://risebrick.com/skill/roblox-game.zip";
const font = "font-family:'Instrument Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export function skillEmail({ de }: { de: boolean }) {
  const guide = `https://risebrick.com/${de ? "de" : "en"}/skill#install`;
  const t = de
    ? {
        subject: "Hier ist dein Roblox-Skill für Claude",
        pre: "Lade die Datei am Computer herunter, dann in Claude hochladen.",
        intro: "Mit dieser Datei plant, baut und testet Claude dein Roblox-Spiel mit dir. Öffne die E-Mail am besten am Computer.",
        button: "Datei herunterladen",
        how: "So kommt sie in Claude",
        steps: [
          ["Nicht entpacken", "Claude braucht die ZIP-Datei, so wie sie ist."],
          ["Bei Claude hochladen", `Öffne <a href="https://claude.ai/customize/skills" style="color:${INK};font-weight:600;">Customize, Skills</a>, klick auf Plus, dann Create skill, Upload a skill. Steht links stattdessen Plugins? Dann <a href="https://claude.ai/plugins" style="color:${INK};font-weight:600;">Plugins</a>, Add, Upload plugin.`],
          ["Neuen Chat starten und schreiben", "make me a Roblox game"],
        ],
        more: "Alles grau, oder willst du Roblox Studio verbinden?",
        guide: "Zur ganzen Anleitung",
        list: "Du stehst auch auf der Risebrick-Warteliste. Wir melden uns, sobald dein Zugang bereit ist.",
        wrong: "Du hast die Datei nicht angefordert oder möchtest von der Liste? Antworte einfach auf diese E-Mail.",
        leave: "Von der Warteliste abmelden",
        note: "Risebrick gehört nicht zu Roblox oder Anthropic.",
        alt: "Die Datei roblox-game.zip von Risebrick",
      }
    : {
        subject: "Here’s your Roblox skill for Claude",
        pre: "Download the file on your computer, then upload it to Claude.",
        intro: "With this file, Claude plans, builds and tests your Roblox game with you. It’s best to open this email on your computer.",
        button: "Download roblox-game.zip",
        how: "How to add it to Claude",
        steps: [
          ["Don’t unzip it", "Claude wants the ZIP file exactly as it is."],
          ["Upload it to Claude", `Open <a href="https://claude.ai/customize/skills" style="color:${INK};font-weight:600;">Customize, Skills</a>, click the plus button, then Create skill, Upload a skill. Your sidebar says Plugins instead? Open <a href="https://claude.ai/plugins" style="color:${INK};font-weight:600;">Plugins</a>, then Add, Upload plugin.`],
          ["Start a new chat and write", "make me a Roblox game"],
        ],
        more: "Everything greyed out, or want to connect Roblox Studio?",
        guide: "Read the full guide",
        list: "You’re also on the Risebrick waitlist. We’ll email you as soon as your access is ready.",
        wrong: "Didn’t ask for this file, or want to leave the list? Just reply to this email.",
        leave: "Leave the waitlist",
        note: "Risebrick is not affiliated with Roblox or Anthropic.",
        alt: "The file roblox-game.zip by Risebrick",
      };
  const removeUrl = "mailto:contact@risebrick.com?subject=" + encodeURIComponent(t.leave);

  const step = ([title, text]: string[], i: number) => `
            <tr>
              <td width="44" valign="top" style="${font};font-size:34px;line-height:36px;font-weight:700;color:${INK};padding:${i ? 22 : 0}px 0 0;">${i + 1}</td>
              <td valign="top" style="${font};padding:${i ? 22 : 0}px 0 0;">
                <p style="margin:0;font-size:17px;line-height:24px;font-weight:700;color:${INK};">${title}</p>
                ${i === 2
                  ? `<p style="margin:10px 0 0;"><span style="display:inline-block;background:#f3ecf0;border-radius:12px;padding:11px 16px;font-size:17px;line-height:22px;font-weight:600;color:${INK};">${text}</span></p>`
                  : `<p style="margin:4px 0 0;font-size:16px;line-height:24px;color:${SOFT};">${text}</p>`}
              </td>
            </tr>`;

  const html = `<!DOCTYPE html>
<html lang="${de ? "de" : "en"}" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${t.subject}</title>
<style>
  @media (max-width:620px){ .px{padding-left:24px!important;padding-right:24px!important} .h{font-size:29px!important;line-height:32px!important} .btn{display:block!important;text-align:center!important} }
</style>
</head>
<body style="margin:0;padding:0;background:#f6eff2;" bgcolor="#f6eff2">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f6eff2;">${t.pre}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f6eff2" style="background:#f6eff2;">
  <tr><td align="center" style="padding:28px 12px 40px;">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="width:100%;max-width:600px;background:#ffffff;border-radius:24px;overflow:hidden;">
      <tr><td><a href="${FILE}"><img src="https://risebrick.com/email/skill.png" width="600" alt="${t.alt}" style="display:block;width:100%;height:auto;border:0;border-radius:24px 24px 0 0;"></a></td></tr>
      <tr><td class="px" style="padding:36px 44px 0;">
        <h1 class="h" style="margin:0;${font};font-size:36px;line-height:39px;font-weight:700;letter-spacing:-1.3px;color:${INK};">${t.subject}</h1>
        <p style="margin:14px 0 0;${font};font-size:17px;line-height:26px;color:${SOFT};">${t.intro}</p>
      </td></tr>
      <tr><td class="px" style="padding:26px 44px 0;">
        <a class="btn" href="${FILE}" style="display:inline-block;background:${INK};border-radius:14px;padding:18px 28px;${font};font-size:18px;line-height:22px;font-weight:600;color:#ffffff;text-decoration:none;">${t.button}</a>
      </td></tr>
      <tr><td class="px" style="padding:44px 44px 0;">
        <h2 style="margin:0 0 20px;${font};font-size:23px;line-height:28px;font-weight:700;letter-spacing:-0.7px;color:${INK};">${t.how}</h2>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${t.steps.map(step).join("")}
        </table>
      </td></tr>
      <tr><td class="px" style="padding:32px 44px 40px;">
        <p style="margin:0;${font};font-size:16px;line-height:24px;color:${SOFT};">${t.more}<br><a href="${guide}" style="color:${INK};font-weight:600;">${t.guide}</a></p>
      </td></tr>
    </table>
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">
      <tr><td class="px" style="padding:24px 44px 0;${font};font-size:14px;line-height:21px;color:${SOFT};">
        ${t.list}<br><br>${t.wrong}<br><a href="${removeUrl}" style="color:${SOFT};">${t.leave}</a><br><br>${t.note}
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;

  const plain = (x: string) => x.replace(/<[^>]+>/g, "");
  const text = [
    t.subject,
    t.intro,
    `${t.button}: ${FILE}`,
    t.how,
    ...t.steps.map(([a, b], i) => `${i + 1}. ${a}: ${plain(b)}`),
    `Skills: https://claude.ai/customize/skills\nPlugins: https://claude.ai/plugins`,
    `${t.more} ${guide}`,
    t.list,
    t.wrong,
    t.note,
    "contact@risebrick.com",
  ].join("\n\n");
  return { subject: t.subject, html, text };
}
