import type { RecommendationAction } from "@/lib/types";

/**
 * The Monday recommendation, from measured numbers only and without a model.
 * Players rise: update. They stay: keep. They leave: stop. With too little to
 * go on it says so instead of guessing.
 */
export interface Day {
  taken_at: string;
  playing: number;
  visits: number;
}
export interface Verdict {
  action: RecommendationAction;
  reasoning: string;
  suggested_changes: string[];
}

const DAY = 86_400_000;
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;

export function verdict(input: { days: Day[]; published_at: string; week: string; de: boolean }): Verdict {
  const { de } = input;
  const monday = Date.parse(input.week);
  const between = (from: number, to: number) => input.days.filter((d) => Date.parse(d.taken_at) >= monday - from * DAY && Date.parse(d.taken_at) < monday - to * DAY);
  const last = between(7, 0), before = between(14, 7);
  const say = (action: RecommendationAction, reasoning: [en: string, de: string], changes: [en: string, de: string][] = []): Verdict => ({
    action,
    reasoning: reasoning[de ? 1 : 0],
    suggested_changes: changes.map((c) => c[de ? 1 : 0]),
  });
  const n = (v: number) => (v < 10 ? Math.round(v * 10) / 10 : Math.round(v)).toLocaleString(de ? "de-DE" : "en-US");

  if (last.length < 4)
    return say("keep", ["We have measured your game for too few days to judge it. The first real recommendation comes next Monday.", "Dein Spiel wird erst seit wenigen Tagen gemessen, das reicht nicht für ein Urteil. Die erste echte Ansage kommt nächsten Montag."], [
      ["Play it with two friends and write down where they stop", "Spiel es mit zwei Freunden und schreib auf, wo sie aufhören"],
    ]);

  const now = mean(last.map((d) => d.playing));
  // Average stay = players online × time ÷ visits gained in that time.
  const span = (Date.parse(last.at(-1)!.taken_at) - Date.parse(last[0].taken_at)) / 60_000;
  const gained = last.at(-1)!.visits - last[0].visits;
  const minutes = gained >= 50 ? (now * span) / gained : null;
  const stay: [string, string] = minutes === null ? ["", ""] : [` A visit lasts about ${n(minutes)} minutes.`, ` Ein Besuch dauert etwa ${n(minutes)} Minuten.`];
  const next: [string, string][] =
    minutes === null
      ? [["Bring in more first visits before you add content", "Hol erst mehr neue Besucher, bevor du Inhalte baust"]]
      : minutes < 5
        ? [
            ["Get players to their first success in under 30 seconds", "Bring Spieler in unter 30 Sekunden zum ersten Erfolg"],
            ["Show the next goal on screen all the time", "Zeig das nächste Ziel immer auf dem Bildschirm"],
          ]
        : minutes < 12
          ? [
              ["Add a goal that takes about 15 minutes to reach", "Bau ein Ziel ein, das ungefähr 15 Minuten braucht"],
              ["Give players a reason to come back tomorrow", "Gib Spielern einen Grund, morgen wiederzukommen"],
            ]
          : [
              ["Add one new area after the current last one", "Bau hinter dem letzten Bereich einen neuen"],
              ["Add something to do together with friends", "Bau etwas ein, das man nur mit Freunden schafft"],
            ];

  const age = (monday - Date.parse(input.published_at)) / DAY;
  if (now < 1 && age >= 21)
    return say("kill", [`On average fewer than one player was online last week, ${Math.floor(age)} days after release.`, `Letzte Woche war im Schnitt weniger als ein Spieler online, ${Math.floor(age)} Tage nach dem Start.`], [
      ["Stop here and put your time into the next idea", "Hör hier auf und steck deine Zeit in die nächste Idee"],
    ]);
  if (before.length < 4)
    return say("keep", [`${n(now)} players on average last week.${stay[0]} There is no earlier week to compare it with yet.`, `Letzte Woche im Schnitt ${n(now)} Spieler.${stay[1]} Eine Woche zum Vergleichen gibt es noch nicht.`], next);

  const then = mean(before.map((d) => d.playing));
  const change = then > 0 ? now / then - 1 : now > 0 ? 1 : 0;
  const pct = Math.round(Math.abs(change) * 100);
  const facts: [string, string] = [`from ${n(then)} to ${n(now)} players on average`, `im Schnitt von ${n(then)} auf ${n(now)} Spieler`];
  // A few players more or less are chance, whatever the percentage says.
  const real = Math.abs(now - then) >= Math.max(2, Math.sqrt(then));
  if (real && change >= 0.1) return say("update", [`Players are up ${pct}%, ${facts[0]}.${stay[0]}`, `${pct} % mehr Spieler, ${facts[1]}.${stay[1]}`], next);
  if (real && change <= -0.25 && age >= 21)
    return say("kill", [`Players are down ${pct}%, ${facts[0]}.`, `${pct} % weniger Spieler, ${facts[1]}.`], [
      ["Stop here and put your time into the next idea", "Hör hier auf und steck deine Zeit in die nächste Idee"],
      ["Take the part players liked most with you", "Nimm mit, was Spielern am besten gefallen hat"],
    ]);
  if (real && change <= -0.25)
    return say("keep", [`Players are down ${pct}%, ${facts[0]}. The game is less than three weeks old, so give it more time.${stay[0]}`, `${pct} % weniger Spieler, ${facts[1]}. Das Spiel ist noch keine drei Wochen alt, gib ihm mehr Zeit.${stay[1]}`], next);
  return say("keep", [`Steady, ${facts[0]}.${stay[0]}`, `Stabil, ${facts[1]}.${stay[1]}`], next);
}

/** The Monday of the current week in Berlin, and whether it is 9 AM there right now. */
export function berlin(now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23", weekday: "short" }).formatToParts(now).map((x) => [x.type, x.value]));
  const back = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(p.weekday);
  const week = new Date(Date.UTC(+p.year, +p.month - 1, +p.day - back)).toISOString().slice(0, 10);
  return { week, due: back === 0 && p.hour === "09" };
}
