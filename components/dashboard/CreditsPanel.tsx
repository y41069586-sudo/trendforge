"use client";

import { useState, useTransition } from "react";
import { buyCredits } from "@/app/[lang]/dashboard/billing/actions";
import { Button } from "@/components/ui/Button";
import { useLanguage } from "@/lib/use-language";
import type { Credits } from "@/lib/types";
import { formatDate, formatEuro, formatNumber } from "@/lib/utils";

type Row = Credits["history"][number];

/** One movement in plain words. */
function told(r: Row, de: boolean, count: (n: number) => string): [what: string, amount: string] {
  const sign = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${count(Math.abs(n))}`;
  const game = r.theme ?? (de ? "Spiel" : "Game");
  if (r.kind === "settled") {
    const end = {
      delivered: de ? "fertig" : "finished",
      paused: de ? "angehalten, gespeichert" : "paused, saved",
      cancelled: de ? "abgebrochen" : "cancelled",
      failed: de ? "nicht geschafft, kostenlos" : "didn’t work out, free",
    }[r.outcome ?? "failed"];
    return [`${game}: ${end}`, sign(-r.used)];
  }
  if (r.kind === "hold") return [de ? `${game}: reserviert, der Rest kommt zurück` : `${game}: reserved, the rest comes back`, sign(r.credits)];
  if (r.kind === "grant") {
    const from = {
      subscription: de ? "Credits aus deinem Plan" : "Credits from your plan",
      purchase: de ? "Credits gekauft" : "Credits bought",
      promo: de ? "Geschenkte Credits" : "Free credits",
      goodwill: de ? "Credits zurückgegeben" : "Credits returned",
    }[r.source ?? "goodwill"];
    return [from, sign(r.credits)];
  }
  const other = {
    refund: de ? `${game}: Credits zurückgegeben` : `${game}: credits returned`,
    expire: de ? "Abgelaufen" : "Expired",
    revoke: de ? "Zurückgenommen, weil die Zahlung zurückging" : "Taken back because the payment was returned",
    restore: de ? "Wieder da, die Zahlung ist geklärt" : "Back again, the payment is settled",
    remedy: r.credits < 0 ? (de ? "Abgegeben, weil Bauten an uns scheiterten" : "Handed in because builds failed through us") : de ? "Wieder da, nach unserer Prüfung" : "Back again after our review",
  }[r.kind];
  return [other, sign(r.credits)];
}

/** Everything a customer has to know about their credits. */
export function CreditsPanel({ credits: c, renews }: { credits: Credits; renews: string | null }) {
  const locale = useLanguage();
  const de = locale === "de";
  const count = formatNumber[locale];
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const rows = [
    [de ? "Gerade reserviert" : "Reserved right now", count(c.held)],
    ...(c.monthly ? [[de ? "Übrig aus diesem Monat" : "Left from this month", `${count(c.monthly_left)} ${de ? "von" : "of"} ${count(c.monthly)}`]] : []),
    ...(c.monthly_until ? [[de ? "Gültig bis" : "Valid until", formatDate[locale](c.monthly_until)]] : []),
    ...(renews ? [[de ? "Nächste Verlängerung" : "Next renewal", formatDate[locale](renews)]] : []),
  ];
  const buy = (pack: string) =>
    start(async () => {
      setError(null);
      const answer = await buyCredits({ pack, de }).catch(() => ({ url: undefined, error: undefined }));
      if (answer.url) return window.location.assign(answer.url);
      setError(answer.error ?? (de ? "Das hat nicht geklappt. Es wurde nichts berechnet." : "That didn’t work. You have not been charged."));
    });
  return (
    <section aria-labelledby="credits" className="card-game mb-14 grid grid-cols-1 overflow-hidden rounded-[20px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className="flex flex-col gap-6 p-6 sm:p-8">
        <div>
          <h2 id="credits" className="text-[14px] text-muted">
            {de ? "Freie Credits" : "Credits available"}
          </h2>
          <p className="text-display text-[2.8rem] leading-none font-black text-fg tabular-nums">{count(c.available)}</p>
        </div>
        <dl className="grid gap-2 text-[14.5px]">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-4">
              <dt className="text-muted">{label}</dt>
              <dd className="font-medium text-fg tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-[13.5px] leading-relaxed text-muted">
          {de
            ? "Vor jedem Bau legst du fest, wie viele Credits er höchstens nutzen darf. Was er nicht braucht, kommt zurück. Scheitert ein Bau an uns, kostet er dich nichts."
            : "Before each build you set the most credits it may use. Whatever it doesn’t need comes back. If a build fails because of us, it costs you nothing."}
        </p>
        {c.packs.length > 0 && (
          <div>
            <h3 className="text-display text-[15px] font-extrabold text-fg">{de ? "Mehr Credits" : "More credits"}</h3>
            <div className="mt-3 flex flex-wrap gap-3">
              {c.packs.map((p) => (
                <Button key={p.id} variant="secondary" disabled={busy} onClick={() => buy(p.id)}>
                  {count(p.credits)} {de ? "für" : "for"} {formatEuro[locale](p.price_cents / 100)}
                </Button>
              ))}
            </div>
            <p className="mt-2.5 text-[13px] text-subtle">{de ? "Einmalig. Risebrick kauft nie von selbst nach." : "One-time. Risebrick never buys more on its own."}</p>
            {error && (
              <p role="alert" className="mt-2 text-[13.5px] font-semibold text-danger">
                {error}
              </p>
            )}
          </div>
        )}
      </div>
      <div className="border-t border-white/[0.07] bg-black/25 p-6 sm:p-8 lg:border-t-0 lg:border-l">
        <h3 className="text-display text-[15px] font-extrabold text-fg">{de ? "Verlauf" : "History"}</h3>
        {c.history.length ? (
          <ul className="mt-3 max-h-[320px] divide-y divide-white/[0.06] overflow-y-auto pr-2" data-lenis-prevent tabIndex={0} aria-label={de ? "Verlauf" : "History"}>
            {c.history.map((r, i) => {
              const [what, amount] = told(r, de, count);
              return (
                <li key={i} className="flex items-baseline justify-between gap-4 py-2.5 text-[14px]">
                  <span className="min-w-0">
                    <span className="block truncate text-fg-2">{what}</span>
                    <span className="text-[13px] text-subtle">{formatDate[locale](r.at)}</span>
                  </span>
                  <span className="shrink-0 font-semibold text-fg tabular-nums">{amount}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-3 text-[14px] text-muted">{de ? "Noch keine Bewegungen." : "Nothing here yet."}</p>
        )}
      </div>
    </section>
  );
}
