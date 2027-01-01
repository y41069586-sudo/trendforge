import { getLanguage } from "@/lib/server-language";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountNotice } from "@/components/dashboard/AccountNotice";
import { getAccount, planName } from "@/lib/backend/account";
import { robloxOpen } from "@/lib/roblox/cloud";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { UserMenu } from "@/components/dashboard/UserMenu";
import type { Language } from "@/lib/language";

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Dashboard" };
}

export default async function DashboardLayout({ children }: LayoutProps<"/[lang]/dashboard">) {
  const locale = await getLanguage();
  return (
    <div className="app-ui relative isolate flex min-h-dvh flex-col lg:flex-row">
      {/* The account streams in. In demo mode there is nothing to wait for. */}
      <Suspense fallback={<Sidebar planName="–" activeGames={0} gameLimit={0} />}>
        <AccountSidebar locale={locale} />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="hidden h-[72px] items-center justify-between gap-3 px-10 lg:flex">
          <Suspense>
            <AccountHeader locale={locale} />
          </Suspense>
        </header>
        <main className="mx-auto w-full max-w-[1180px] flex-1 px-5 pt-7 pb-32 sm:px-8 lg:px-10 lg:pt-4 lg:pb-16">
          <Suspense>
            <Notice locale={locale} />
          </Suspense>
          {children}
        </main>
      </div>
    </div>
  );
}

async function AccountSidebar({ locale }: { locale: Language }) {
  const a = await getAccount(locale);
  const plan = planName(a.plan) ?? "–";
  return (
    <Sidebar
      planName={plan}
      activeGames={a.games_live}
      roblox={a.demo || !robloxOpen ? null : (a.roblox ?? "none")}
      gameLimit={a.demo ? a.games_limit : (a.games_limit ?? 0)}
      mobileActions={<UserMenu name={a.display_name ?? "Dev"} plan={plan} />}
    />
  );
}

async function AccountHeader({ locale }: { locale: Language }) {
  const a = await getAccount(locale);
  return (
    <>
      <p className="flex items-center gap-2 text-[13px] text-muted">
        {a.demo && (
          <>
            <span className="size-2 rounded-[2px] bg-warn" aria-hidden />
            {locale === "de" ? "Demo-Modus: Trends sind echt, deine Spiele sind Beispiele." : "Demo mode. Trends are real and your games are examples."}
          </>
        )}
      </p>
      <UserMenu name={a.display_name ?? "Dev"} plan={planName(a.plan) ?? "–"} />
    </>
  );
}

async function Notice({ locale }: { locale: Language }) {
  const a = await getAccount(locale);
  if (!a.adult) return <AccountNotice kind="adult" />;
  return a.plan ? null : <AccountNotice kind="plan" />;
}
