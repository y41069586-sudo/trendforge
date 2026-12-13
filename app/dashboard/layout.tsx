import type { Metadata } from "next";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { UserMenu } from "@/components/dashboard/UserMenu";
import { mockProfile, mockSubscription, userGames } from "@/lib/mock/games";
import { getPlan } from "@/lib/mock/plans";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="relative flex min-h-dvh flex-col lg:flex-row">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
        <div className="bg-dots absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_80%_60%_at_60%_0%,#000,transparent_70%)]" />
        <div className="absolute right-[-10rem] top-[-12rem] h-[30rem] w-[40rem] rounded-full bg-accent/[0.06] blur-[120px]" />
      </div>
      <Sidebar
        planName={getPlan(mockSubscription.plan)?.name ?? "–"}
        activeGames={userGames.filter((g) => g.status === "live").length}
        gameLimit={getPlan(mockSubscription.plan)?.active_games ?? null}
        mobileActions={
          <>
            <span className="inline-flex items-center gap-1.5 rounded-[5px] border border-warn/20 bg-warn/[0.06] px-2.5 py-0.5 text-[11.5px] text-warn/90">
              <span className="size-1.5 rounded-[1.5px] bg-warn" />
              Demo
            </span>
            <UserMenu name={mockProfile.display_name ?? "Dev"} plan={getPlan(mockSubscription.plan)?.name ?? "–"} />
          </>
        }
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 hidden h-16 items-center justify-end gap-3 border-b border-line bg-bg/70 px-8 backdrop-blur-xl lg:flex">
          <span className="mr-auto inline-flex items-center gap-2 rounded-[5px] border border-warn/20 bg-warn/[0.06] px-3 py-1 text-[12px] text-warn/90">
            <span className="size-1.5 rounded-[1.5px] bg-warn" />
            Demo-Modus · Trends echt, eigene Spiele noch Beispiel
          </span>
          <UserMenu name={mockProfile.display_name ?? "Dev"} plan={getPlan(mockSubscription.plan)?.name ?? "–"} />
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8 sm:py-10">{children}</main>
      </div>
    </div>
  );
}
