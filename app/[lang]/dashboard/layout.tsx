import { getLanguage } from "@/lib/server-language";
import type { Metadata } from "next";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { UserMenu } from "@/components/dashboard/UserMenu";
import { mockProfile, mockSubscription, userGames as userGamesByLanguage } from "@/lib/mock/games";
import { getPlan } from "@/lib/mock/plans";

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Dashboard" };
}

export default async function DashboardLayout({ children }: LayoutProps<"/[lang]/dashboard">) {
  const locale = await getLanguage();
  const de = locale === "de";
  const userGames = userGamesByLanguage[locale];
  const plan = getPlan(mockSubscription.plan);
  const name = mockProfile.display_name ?? "Dev";
  return (
    <div className="relative flex min-h-dvh flex-col lg:flex-row">
      {/* One static backdrop: a lime light pool and a faint studded baseplate. */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(52rem_30rem_at_78%_-6rem,rgb(166_255_77/0.075),transparent_70%),radial-gradient(40rem_26rem_at_10%_110%,rgb(61_242_201/0.04),transparent_70%)]" />
        <div className="dash-plate absolute inset-0" />
      </div>
      <Sidebar
        planName={plan?.name ?? "–"}
        activeGames={userGames.filter((g) => g.status === "live").length}
        gameLimit={plan?.active_games ?? null}
        mobileActions={<UserMenu name={name} plan={plan?.name ?? "–"} />}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="hidden h-[72px] items-center justify-between gap-3 px-10 lg:flex">
          <p className="flex items-center gap-2 text-[13px] text-muted">
            <span className="size-2 rounded-[2px] bg-warn" aria-hidden />
            {de ? "Demo-Modus: Trends sind echt, deine Spiele sind Beispiele." : "Demo mode. Trends are real and your games are examples."}
          </p>
          <UserMenu name={name} plan={plan?.name ?? "–"} />
        </header>
        <main className="mx-auto w-full max-w-[1180px] flex-1 px-5 pt-7 pb-32 sm:px-8 lg:px-10 lg:pt-4 lg:pb-16">{children}</main>
      </div>
    </div>
  );
}
