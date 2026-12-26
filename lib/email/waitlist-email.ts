import { body, emailCard, FG, FG2, font, LIME } from "./card.ts";

/** Transactional welcome using the original Risebrick dark email card. */
export function waitlistWelcomeEmail({ de }: { de: boolean }) {
  const subject = de ? "Du stehst auf der Risebrick-Warteliste!" : "You’re on the Risebrick waitlist!";
  const intro = de
    ? "Dein Platz ist gesichert. Wir schicken dir eine E-Mail, sobald dein Zugang zu Risebrick bereit ist."
    : "Your spot is saved. We’ll email you as soon as your Risebrick access is ready.";
  const preheader = de ? "Du musst nichts weiter tun." : "You’re all set. No further action needed.";
  const footer = de
    ? "Du hast dich nicht angemeldet oder möchtest von der Liste? Antworte einfach auf diese E-Mail."
    : "Didn’t sign up or want to leave the waitlist? Just reply to this email.";
  const remove = de ? "Von der Warteliste abmelden" : "Leave the waitlist";
  const removeUrl = "mailto:contact@risebrick.com?subject=" + encodeURIComponent(remove);

  const html = emailCard({
    lang: de ? "de" : "en",
    title: subject,
    preheader,
    content: `            <h1 style="margin:0;${font};font-weight:900;font-size:24px;line-height:30px;color:${FG};">${subject}</h1>
            <p style="margin:14px 0 0;${body};font-size:15px;line-height:24px;color:${FG2};">${intro}</p>
          </td></tr>

          <tr><td class="px" style="padding:22px 40px 36px;">
            <p style="margin:0;${body};font-size:15px;font-weight:700;line-height:22px;color:${LIME};">&#10003;&nbsp; ${preheader}</p>
          </td></tr>
`,
    footer: `${footer}<br><a href="${removeUrl}" style="color:${FG2};text-decoration:underline;">${remove}</a>`,
  });

  const text = [subject, intro, preheader, footer, "contact@risebrick.com"].join("\n\n");

  return { subject, html, text };
}
