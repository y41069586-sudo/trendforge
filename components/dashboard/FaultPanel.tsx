"use client";

import { useState, useTransition } from "react";
import { chooseRemedy } from "@/app/[lang]/dashboard/billing/actions";
import { Button } from "@/components/ui/Button";
import type { Fault, Remedy } from "@/lib/types";
import { useLanguage } from "@/lib/use-language";
import { formatDate, formatNumber } from "@/lib/utils";

/** Our failures have used up what we may spend on this customer. Says so, and lets them choose what they get for it. */
export function FaultPanel({ fault: f }: { fault: Fault }) {
  const locale = useLanguage();
  const de = locale === "de";
  const count = formatNumber[locale];
  const day = formatDate[locale];
  const money = (cents: number, currency: string | null) => new Intl.NumberFormat(locale, { style: "currency", currency: currency ?? "eur" }).format(cents / 100);
  const [choice, setChoice] = useState<Remedy | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const worth = money(f.cents, f.currency);
  const ways: { id: Remedy; title: string; text: string }[] = [
    {
      id: "extension",
      title: de ? "Länger behalten" : "Keep them longer",
      text: de ? `Deine ${count(f.credits)} Credits gelten mindestens bis ${day(f.until)}. Zum Bauen brauchst du weiter einen Plan.` : `Your ${count(f.credits)} credits stay valid until ${day(f.until)} at least. You still need a plan to build.`,
    },
    ...(f.cents
      ? ([
          { id: "credit", title: de ? "Gutschrift" : "Money off", text: de ? `${worth} weniger auf deiner nächsten Rechnung.` : `${worth} off your next invoice.` },
          { id: "refund", title: de ? "Geld zurück" : "Money back", text: de ? `${worth} zurück auf dem Weg, auf dem du bezahlt hast.` : `${worth} back the way you paid.` },
        ] as const)
      : []),
  ];
  const send = () =>
    choice &&
    start(async () => {
      setError(null);
      const answer = await chooseRemedy({ choice, de }).catch(() => ({ error: de ? "Keine Verbindung. Versuch es gleich noch einmal." : "No connection. Please try again in a moment." }));
      if (answer.error) setError(answer.error);
    });
  return (
    <>
      {f.case && <CaseNote of={f.case} de={de} count={count} day={day} money={money} />}
      {f.blocked && (
        <section aria-labelledby="fault" className="card-game mb-8 rounded-[20px] p-6 sm:p-8">
          <h2 id="fault" className="text-display text-[1.3rem] leading-tight font-black text-fg">
            {de ? "Das lag an uns" : "This one is on us"}
          </h2>
          <p className="mt-3 max-w-[68ch] text-[15px] leading-relaxed text-fg-2">
            {de
              ? `Bauten von dir sind an uns gescheitert. Sie haben dich nichts gekostet, aber was wir in einem Monat für dich ausgeben dürfen, ist damit aufgebraucht. Von deinen ${count(f.credits)} Credits kannst du deshalb gerade ${f.usable ? `nur ${count(f.usable)}` : "keine"} nutzen.`
              : `Builds of yours failed because of us. They cost you nothing, but they used up what we may spend on you in one month. That is why you can use ${f.usable ? `only ${count(f.usable)}` : "none"} of your ${count(f.credits)} credits right now.`}
          </p>
          <fieldset className="mt-6" disabled={busy}>
            <legend className="text-[15px] font-semibold text-fg">{de ? "Was möchtest du für sie?" : "What would you like for them?"}</legend>
            <div className="mt-3 grid gap-3 lg:grid-cols-3">
              {ways.map((w) => (
                <label key={w.id} className="tile-dark flex cursor-pointer items-start gap-3 p-4 has-checked:outline-2 has-checked:outline-accent">
                  <input type="radio" name="remedy" value={w.id} checked={choice === w.id} onChange={() => setChoice(w.id)} className="mt-1 size-4 shrink-0 accent-accent" />
                  <span>
                    <span className="block text-[15px] font-semibold text-fg">{w.title}</span>
                    <span className="mt-1 block text-[14px] leading-relaxed text-muted">{w.text}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Button disabled={busy || !choice} onClick={send}>
              {de ? "So machen" : "Choose this"}
            </Button>
            <p className="max-w-[56ch] text-[13.5px] leading-relaxed text-muted">
              {de
                ? "Du gibst dafür alle freien Credits ab. Ein Mensch sieht sich das an, bevor etwas gutgeschrieben oder ausgezahlt wird."
                : "You hand in all your free credits for it. A person looks at it before anything is credited or paid out."}
            </p>
          </div>
          {error && (
            <p role="alert" className="mt-3 text-[13.5px] font-semibold text-danger">
              {error}
            </p>
          )}
        </section>
      )}
    </>
  );
}

function CaseNote({ of: c, de, count, day, money }: { of: NonNullable<Fault["case"]>; de: boolean; count: (n: number) => string; day: (iso: string) => string; money: (cents: number, currency: string | null) => string }) {
  const sum = money(c.cents, c.currency);
  const until = c.until ? day(c.until) : "";
  const text = {
    chosen: {
      extension: de ? `Du möchtest deine ${count(c.credits)} Credits länger behalten. Ein Mensch sieht sich das gerade an.` : `You want to keep your ${count(c.credits)} credits longer. A person is looking at it.`,
      credit: de ? `Du möchtest ${sum} weniger auf der nächsten Rechnung. Ein Mensch sieht sich das gerade an.` : `You want ${sum} off your next invoice. A person is looking at it.`,
      refund: de ? `Du möchtest ${sum} zurück. Ein Mensch sieht sich das gerade an.` : `You want ${sum} back. A person is looking at it.`,
    },
    done: {
      extension: de ? `Erledigt: Deine ${count(c.credits)} Credits gelten jetzt bis ${until}.` : `Done: your ${count(c.credits)} credits are now valid until ${until}.`,
      credit: de ? `Erledigt: ${sum} werden auf deiner nächsten Rechnung abgezogen.` : `Done: ${sum} will come off your next invoice.`,
      refund: de ? `Erledigt: Wir haben dir ${sum} zurückgezahlt. Bis das Geld da ist, kann es ein paar Tage dauern.` : `Done: we have paid you ${sum} back. It can take a few days to arrive.`,
    },
  };
  return (
    <p role="status" className="tile-dark mb-8 p-5 text-[15px] leading-relaxed text-fg">
      {c.state === "refused"
        ? de
          ? `Das konnten wir so nicht machen. Deine ${count(c.credits)} Credits sind wieder da. Unsere Antwort: ${c.note}`
          : `We couldn’t do it this way. Your ${count(c.credits)} credits are back. Our answer: ${c.note}`
        : text[c.state][c.choice]}
    </p>
  );
}
