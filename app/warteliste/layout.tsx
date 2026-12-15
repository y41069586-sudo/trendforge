import Link from "next/link";
import { Logo } from "@/components/ui/Logo";

/** Result pages of the waitlist double opt-in (link in the confirmation mail). */
export default function WaitlistResultLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-[#08090b] px-5 py-16">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="dash-plate absolute inset-0" style={{ maskImage: "radial-gradient(42rem 32rem at 50% 40%, #000, transparent 75%)" }} />
        <div className="absolute inset-0 bg-[radial-gradient(55%_45%_at_50%_100%,rgb(166_255_77/0.12),rgb(166_255_77/0.03)_45%,transparent_75%)]" />
      </div>
      <div className="relative w-full max-w-[460px]">
        <div className="mb-8 flex justify-center">
          <Link href="/" aria-label="Zur Startseite">
            <Logo />
          </Link>
        </div>
        {children}
      </div>
    </div>
  );
}
