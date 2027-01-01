import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { getAccount, isAdmin } from "@/lib/backend/account";
import { costKinds, costReport, type CostGroup, type CostReport } from "@/lib/backend/costs";
import { rpc, serviceClient } from "@/lib/backend/server";
import { getLanguage } from "@/lib/server-language";
import type { Remedy } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { settleCase } from "./actions";

export const metadata: Metadata = { title: "Costs", robots: { index: false } };

interface Costs {
  months: { month: string; builds: number; done: number; failed: number; usd: number; unconfirmed_usd: number; tokens: number }[];
  builds: { id: string; theme: string; status: string; created_at: string; usd: number; unconfirmed_usd: number; tokens: number; attempts: number; account: string }[];
}
interface Cases {
  pot: { most: number; each: number; used: number };
  cases: { id: string; account: string; state: "open" | "chosen"; choice: Remedy | null; credits: number; cents: number; currency: string | null; until: string | null; created_at: string; chosen_at: string | null; invoices: string[] | null; failures: number }[];
}
const cell = "px-4 py-3 text-right tabular-nums first:text-left";

export default function CostsPage() {
  return (
    <Suspense>
      <CostTables />
    </Suspense>
  );
}

/** For the owners in ADMIN_USER_IDS. Everyone else gets the ordinary 404. */
async function CostTables() {
  const locale = await getLanguage();
  const de = locale === "de";
  if (!isAdmin(await getAccount(locale))) notFound();
  const [{ months, builds }, report, blocked] = await Promise.all([rpc<Costs>(serviceClient(), "admin_costs"), costReport(30), rpc<Cases>(serviceClient(), "admin_cases")]);
  const usd = (n: number) => new Intl.NumberFormat(locale, { style: "currency", currency: "USD", maximumFractionDigits: 4 }).format(n);
  const count = (n: number) => new Intl.NumberFormat(locale).format(n);
  return (
    <>
      <PageHeader title={de ? "Kosten" : "Costs"} sub={de ? "Was die KI pro Spiel gekostet hat. Unbestätigt heißt: reserviert, aber ohne Abrechnung der API." : "What the AI cost per game. Unconfirmed means reserved without a receipt from the API."} />
      <Blocked {...blocked} de={de} usd={usd} count={count} day={formatDate[locale]} />
      <Report r={report} de={de} usd={usd} count={count} />
      <Table head={de ? ["Monat", "Spiele", "Fertig", "Gescheitert", "Kosten", "Unbestätigt", "Tokens"] : ["Month", "Builds", "Done", "Failed", "Cost", "Unconfirmed", "Tokens"]}>
        {months.map((m) => (
          <tr key={m.month}>
            {[m.month, count(m.builds), count(m.done), count(m.failed), usd(m.usd), usd(m.unconfirmed_usd), count(m.tokens)].map((v, i) => (
              <td key={i} className={cell}>
                {v}
              </td>
            ))}
          </tr>
        ))}
      </Table>
      <Table head={de ? ["Spiel", "Konto", "Status", "Datum", "Versuche", "Kosten", "Unbestätigt", "Tokens"] : ["Game", "Account", "Status", "Date", "Attempts", "Cost", "Unconfirmed", "Tokens"]}>
        {builds.map((b) => (
          <tr key={b.id}>
            {[b.theme, b.account, b.status, formatDate[locale](b.created_at), b.attempts, usd(b.usd), usd(b.unconfirmed_usd), count(b.tokens)].map((v, i) => (
              <td key={i} className={cell}>
                {v}
              </td>
            ))}
          </tr>
        ))}
      </Table>
    </>
  );
}

/** Customers who have credits and cannot use them because of us. Money is moved in Stripe first, this only writes it down. */
function Blocked({ pot, cases, de, usd, count, day }: Cases & { de: boolean; usd: (n: number) => string; count: (n: number) => string; day: (iso: string) => string }) {
  const wants = (c: Cases["cases"][number]) => {
    if (!c.choice) return de ? "hat noch nicht gewählt" : "has not chosen yet";
    const sum = new Intl.NumberFormat(de ? "de" : "en", { style: "currency", currency: c.currency ?? "eur" }).format(c.cents / 100);
    return {
      extension: de ? `${count(c.credits)} Credits länger behalten, bis ${c.until ? day(c.until) : ""}` : `keep ${count(c.credits)} credits longer, until ${c.until ? day(c.until) : ""}`,
      credit: de ? `${sum} Gutschrift für ${count(c.credits)} Credits` : `${sum} off the next invoice for ${count(c.credits)} credits`,
      refund: de ? `${sum} zurück für ${count(c.credits)} Credits` : `${sum} back for ${count(c.credits)} credits`,
    }[c.choice];
  };
  return (
    <section className="card-game mb-8 rounded-[18px] p-5 sm:p-6">
      <h2 className="text-display text-[1.2rem] font-black text-fg">{de ? "Kunden, die wegen uns nicht bauen können" : "Customers who can’t build because of us"}</h2>
      <p className="mt-1.5 max-w-[70ch] text-[13.5px] leading-relaxed text-muted">
        {pot.most
          ? de
            ? `Topf für unsere Fehler in diesem Monat: ${usd(pot.used)} von ${usd(pot.most)}, höchstens ${usd(pot.each)} je Kunde.`
            : `Pot for our failures this month: ${usd(pot.used)} of ${usd(pot.most)}, at most ${usd(pot.each)} per customer.`
          : de
            ? "Der Topf für unsere Fehler ist noch auf 0. Betroffene Kunden sehen sofort die Auswahl."
            : "The pot for our failures is still at 0. Customers who are affected see the choice at once."}
      </p>
      {cases.length > 0 && (
        <ul className="mt-5 divide-y divide-white/[0.06]">
          {cases.map((c) => (
            <li key={c.id} className="py-4 text-[14.5px]">
              <p className="font-semibold text-fg">
                {c.account}: {wants(c)}
              </p>
              <p className="mt-1 text-[13.5px] text-muted">
                {de ? `Seit ${day(c.chosen_at ?? c.created_at)}, gescheiterte Bauten: ${count(c.failures)}` : `Since ${day(c.chosen_at ?? c.created_at)}, failed builds: ${count(c.failures)}`}
                {c.invoices?.length ? (de ? `, Rechnung ${c.invoices.join(", ")}` : `, invoice ${c.invoices.join(", ")}`) : ""}
              </p>
              {c.state === "chosen" && (
                <form action={settleCase} className="mt-3 flex flex-wrap items-end gap-3">
                  <input type="hidden" name="case" value={c.id} />
                  {c.choice !== "extension" && (
                    <label className="text-[13.5px] text-muted">
                      {de ? "Beleg aus Stripe" : "Reference in Stripe"}
                      <input name="reference" className="input-game mt-1 block w-[220px] px-3 py-2 text-[14px] text-fg" />
                    </label>
                  )}
                  <label className="text-[13.5px] text-muted">
                    {de ? "Antwort an den Kunden, Pflicht bei Nein" : "Answer to the customer, required for a no"}
                    <input name="note" maxLength={400} className="input-game mt-1 block w-[300px] max-w-full px-3 py-2 text-[14px] text-fg" />
                  </label>
                  <Button name="ok" value="1" size="sm">
                    {de ? "Erledigt" : "Done"}
                  </Button>
                  <Button name="ok" value="0" size="sm" variant="secondary">
                    {de ? "Ablehnen" : "Refuse"}
                  </Button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const kindNames: Record<(typeof costKinds)[number], [string, string]> = {
  plan: ["Plan", "Plan"],
  model: ["Modell", "Model"],
  phase: ["Phase", "Phase"],
  role: ["Rolle", "Role"],
  outcome: ["Ergebnis", "Outcome"],
  error: ["Fehler", "Error"],
  attempt: ["Versuch", "Attempt"],
  cache_miss: ["Cache verfehlt", "Cache miss"],
  account: ["Konto", "Account"],
};

/** The last 30 days, request by request. Failures are counted in everything. */
function Report({ r, de, usd, count }: { r: CostReport; de: boolean; usd: (n: number) => string; count: (n: number) => string }) {
  const none = de ? "noch offen" : "not known yet";
  const eur = (n: number | null) => (n === null ? none : new Intl.NumberFormat(de ? "de" : "en", { style: "currency", currency: "EUR" }).format(n));
  const saved = r.total.uncached_usd - r.total.usd;
  const facts: [string, string][] = [
    [de ? "Kosten je geliefertem Spiel, mit allen Fehlschlägen" : "Cost per delivered game, failures included", r.usd_per_game === null ? none : usd(r.usd_per_game)],
    [de ? "Kosten je gelieferter Änderung" : "Cost per delivered change", r.usd_per_change === null ? none : usd(r.usd_per_change)],
    [de ? "Fertig geworden" : "Finished", r.completion === null ? none : `${r.completion}${de ? " %" : "%"}`],
    [de ? "Aus dem Cache gelesen" : "Read from the cache", r.total.cache_hit === null ? none : `${r.total.cache_hit}${de ? " %" : "%"}`],
    [de ? "Durch den Cache gespart" : "Saved by the cache", r.total.calls ? usd(saved) : none],
    [de ? "Rechnung ungeklärt" : "Bill unclear", `${count(r.total.unresolved)} (${de ? "höchstens" : "at most"} ${usd(r.total.unresolved_usd)})`],
    [de ? "Für Leute ohne Plan ausgegeben" : "Spent on people without a plan", usd(r.free_usd)],
    [de ? "Einnahmen ohne Steuer" : "Revenue without tax", eur(r.money.net_eur)],
    [de ? "KI-Kosten in Euro, geschätzter Kurs" : "AI cost in euros, estimated rate", eur(r.money.model_eur)],
    [de ? "Gebühren und Server" : "Fees and servers", r.money.fees_eur === null || r.money.infra_eur === null ? none : eur(r.money.fees_eur + r.money.infra_eur)],
    [de ? "Bleibt übrig" : "What is left", eur(r.money.margin_eur)],
    [de ? "Davon ab: Steuer auf den KI-Einkauf, die niemand erstattet" : "Less tax on the AI bill that nobody gives back", eur(r.money.purchase_tax_eur ?? null)],
    [de ? "Bleibt nach dieser Steuer" : "Left after that tax", eur(r.money.kept_eur ?? null)],
    [de ? "Heute ausgegeben, Grenze" : "Spent today, limit", `${usd(r.limits.today_usd)} / ${usd(r.limits.day_usd)}${r.limits.stopped ? (de ? ", angehalten" : ", stopped") : ""}`],
  ];
  const head = de ? ["Anfragen", "Kosten", "Aus dem Cache", "Eingabe", "Ausgabe", "Ungeklärt"] : ["Requests", "Cost", "From cache", "Input", "Output", "Unclear"];
  const line = (g: CostGroup) => [count(g.calls), usd(g.usd), g.cache_hit === null ? "–" : `${g.cache_hit}${de ? " %" : "%"}`, count(g.input + g.cache_write + g.cache_read), count(g.output), count(g.unresolved)];
  return (
    <>
      <section className="card-game mb-8 rounded-[18px] p-5 sm:p-6">
        <h2 className="text-display text-[1.2rem] font-black text-fg">{de ? "Die letzten 30 Tage" : "The last 30 days"}</h2>
        <p className="mt-1.5 max-w-[70ch] text-[13.5px] leading-relaxed text-muted">
          {de
            ? "Gerechnet aus dem gemeldeten Verbrauch und unserer Preisliste. Das ist keine Rechnung des Anbieters. Nachgestellte Läufe zählen nicht mit."
            : "Computed from the reported usage and our own price list. This is not an invoice from the provider. Simulated runs are left out."}
        </p>
        <dl className="mt-5 grid gap-x-10 gap-y-2.5 text-[14.5px] lg:grid-cols-2">
          {facts.map(([k, v]) => (
            <div key={k} className="flex items-baseline justify-between gap-4">
              <dt className="text-muted">{k}</dt>
              <dd className="font-semibold text-fg tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
      {Object.keys(r.builds).length > 0 && (
        <Table head={de ? ["Bauten", "Zahl", "Schnitt", "Median", "P90", "P95", "Teuerster"] : ["Builds", "Count", "Mean", "Median", "P90", "P95", "Most expensive"]}>
          {Object.entries(r.builds).map(([k, b]) => (
            <Line key={k} cells={[k, count(b.n), usd(b.mean), usd(b.median), usd(b.p90), usd(b.p95), usd(b.max)]} />
          ))}
        </Table>
      )}
      {costKinds.map((kind) => {
        const rows = Object.entries(r.by[kind]).sort((a, b) => b[1].usd - a[1].usd);
        return rows.length ? (
          <Table key={kind} head={[kindNames[kind][de ? 0 : 1], ...head]}>
            {rows.map(([k, g]) => (
              <Line key={k} cells={[k, ...line(g)]} />
            ))}
          </Table>
        ) : null;
      })}
      <p className="mb-8 text-[13.5px] text-muted">
        <a href="/api/costs?days=30" download="costs.json" className="font-semibold text-fg-2 underline underline-offset-4 hover:text-fg">
          {de ? "Alle Zahlen als JSON" : "All numbers as JSON"}
        </a>
      </p>
    </>
  );
}

function Line({ cells }: { cells: string[] }) {
  return (
    <tr>
      {cells.map((v, i) => (
        <td key={i} className={cell}>
          {v}
        </td>
      ))}
    </tr>
  );
}

function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="card-game mb-8 overflow-x-auto rounded-[18px]">
      <table className="w-full text-[14px] whitespace-nowrap text-fg-2">
        <thead className="text-[13px] text-muted">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="px-4 py-3 text-right font-semibold first:text-left">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.06]">{children}</tbody>
      </table>
    </div>
  );
}
