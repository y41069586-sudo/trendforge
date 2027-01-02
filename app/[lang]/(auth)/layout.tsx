import { Logo } from "@/components/ui/Logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-ui relative grid min-h-dvh place-items-center overflow-hidden bg-[#08090b] px-5 py-16">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="dash-plate absolute inset-0" style={{ maskImage: "radial-gradient(42rem 32rem at 50% 35%, #000, transparent 75%)" }} />
        <div className="absolute inset-0 bg-[radial-gradient(55%_45%_at_50%_0%,rgb(166_255_77/0.10),rgb(166_255_77/0.03)_45%,transparent_75%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_55%,transparent_40%,#08090b_100%)]" />
      </div>
      <div className="relative w-full max-w-[420px]">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        {children}
      </div>
    </div>
  );
}
