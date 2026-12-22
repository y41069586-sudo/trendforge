import type { RecommendationAction } from "@/lib/types";
import { body, emailCard, FG, FG2, font, LIME, LINE, MUTED } from "./card";

const LABEL: Record<RecommendationAction, [en: string, de: string, color: string]> = {
  update: ["Update", "Updaten", LIME],
  keep: ["Keep", "Behalten", "#7cc4ff"],
  kill: ["Stop", "Einstellen", "#ff8a7a"],
};
const safe = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

export function mondayEmail({ de, games, site, stopUrl }: { de: boolean; games: { name: string; action: RecommendationAction; reasoning: string }[]; site: string; stopUrl: string }) {
  const word = (a: RecommendationAction) => LABEL[a][de ? 1 : 0];
  const one = games.length === 1;
  const subject = one ? `${games[0].name}: ${word(games[0].action)}` : de ? `Deine ${games.length} Spiele diese Woche` : `Your ${games.length} games this week`;
  const link = `${site}/${de ? "de" : "en"}/dashboard/games`;
  const open = de ? "Vorschläge ansehen" : "See the suggestions";
  const stop = de ? "Keine Montagsmail mehr" : "Stop the Monday mail";
  const rows = games
    .map(
      (g) => `<div style="margin:22px 0 0;padding:20px 0 0;border-top:1px solid ${LINE};">
              <p style="margin:0;${body};font-size:14px;line-height:20px;color:${MUTED};">${safe(g.name)}</p>
              <p style="margin:4px 0 0;${font};font-weight:900;font-size:26px;line-height:32px;color:${LABEL[g.action][2]};">${word(g.action)}</p>
              <p style="margin:8px 0 0;${body};font-size:15px;line-height:24px;color:${FG2};">${safe(g.reasoning)}</p>
            </div>`,
    )
    .join("");
  const html = emailCard({
    lang: de ? "de" : "en",
    title: safe(subject),
    preheader: safe(games[0].reasoning),
    content: `            <h1 style="margin:0;${font};font-weight:900;font-size:24px;line-height:30px;color:${FG};">${de ? "Deine Ansage für diese Woche" : "Your recommendation this week"}</h1>
            ${rows}
          </td></tr>
          <tr><td class="px" style="padding:26px 40px 36px;">
            <a href="${link}" style="${body};font-size:15px;font-weight:700;line-height:22px;color:${LIME};text-decoration:underline;">${open}</a>
          </td></tr>
`,
    footer: `${de ? "Berechnet aus den öffentlichen Spielerzahlen deiner Spiele." : "Calculated from the public player counts of your games."}<br><a href="${stopUrl}" style="color:${FG2};text-decoration:underline;">${stop}</a>`,
  });
  const text = [...games.map((g) => `${g.name}: ${word(g.action)}\n${g.reasoning}`), `${open}: ${link}`, `${stop}: ${stopUrl}`].join("\n\n");
  return { subject, html, text };
}
