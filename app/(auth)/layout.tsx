import { Logo } from "@/components/ui/Logo";
import { Grain } from "@/components/ui/Grain";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden px-5 py-16">
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ "--horizon": "80%" } as React.CSSProperties}>
        <div className="absolute left-1/2 top-[-14rem] h-[30rem] w-[46rem] -translate-x-1/2 rounded-full bg-accent/[0.12] blur-[120px]" />
        <div className="hero-floor">
          <div className="hero-floor__plane">
            <div className="hero-floor__grid" />
          </div>
        </div>
        <div className="hero-horizon" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_60%_at_50%_45%,rgb(5_6_8/0.85)_30%,transparent_100%)]" />
        <Grain id="grain-auth" />
      </div>
      <div className="relative w-full max-w-[400px]">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        {children}
      </div>
    </div>
  );
}
