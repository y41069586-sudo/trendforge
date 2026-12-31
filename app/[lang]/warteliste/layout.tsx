import type { Viewport } from "next";
import { LiveGrid } from "@/components/landing/LiveGrid";
import { Logo } from "@/components/ui/Logo";

export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light" };

/** Result pages of the waitlist double opt-in (link in the confirmation mail). */
export default function WaitlistResultLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="on-light relative isolate grid min-h-dvh place-items-center overflow-hidden px-5 py-16">
      <LiveGrid />
      <div className="relative w-full max-w-[460px]">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        {children}
      </div>
    </div>
  );
}
