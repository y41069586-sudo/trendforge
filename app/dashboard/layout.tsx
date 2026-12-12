import type { Metadata } from "next";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { UserMenu } from "@/components/dashboard/UserMenu";
import { mockProfile, mockSubscription } from "@/lib/mock/games";
import { getPlan } from "@/lib/mock/plans";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="relative flex min-h-dvh flex-col lg:flex-row">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
        <div className="bg-dots absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_80%_60%_at_60%_0%,#000,transparent_70%)]" />
        <div className="absolute right-[-10rem] top-[-12rem] h-[30rem] w-[40rem] rounded-full bg-accent/[0.06] blur-[120px]" />
      </div>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-end gap-3 border-b border-line px-5 sm:px-8">
          <span className="mr-auto hidden text-xs text-subtle sm:block">Phase 1 · UI mit Mock-Daten, noch ohne Backend</span>
          <UserMenu name={mockProfile.display_name ?? "Dev"} plan={getPlan(mockSubscription.plan)?.name ?? "–"} />
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8 sm:py-10">{children}</main>
      </div>
    </div>
  );
}
