import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { getAccount, isAdmin } from "@/lib/backend/account";
import { rpc, serviceClient } from "@/lib/backend/server";
import { getLanguage } from "@/lib/server-language";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Costs", robots: { index: false } };

interface Costs {
  months: { month: string; builds: number; done: number; failed: number; usd: number; unconfirmed_usd: number; tokens: number }[];
  builds: { id: string; theme: string; status: string; created_at: string; usd: number; unconfirmed_usd: number; tokens: number; attempts: number; account: string }[];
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
  const { months, builds } = await rpc<Costs>(serviceClient(), "admin_costs");
  const usd = (n: number) => new Intl.NumberFormat(locale, { style: "currency", currency: "USD", maximumFractionDigits: 4 }).format(n);
  const count = (n: number) => new Intl.NumberFormat(locale).format(n);
  return (
    <>
      <PageHeader title={de ? "Kosten" : "Costs"} sub={de ? "Was die KI pro Spiel gekostet hat. Unbestätigt heißt: reserviert, aber ohne Abrechnung der API." : "What the AI cost per game. Unconfirmed means reserved without a receipt from the API."} />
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
