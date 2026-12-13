"use client";

import { m } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AgeCheckbox } from "@/components/ui/AgeCheckbox";
import { Button } from "@/components/ui/Button";
import { mockSignIn } from "@/lib/mock/api";

const input =
  "h-11 w-full rounded-lg border border-line-strong bg-black/30 px-4 text-[15px] text-fg placeholder:text-subtle outline-none transition-colors focus:border-accent/60";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12Z" />
    </svg>
  );
}

/** Login/Signup UI. Phase 3 wires this to Supabase Auth. */
export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [adult, setAdult] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isSignup = mode === "signup";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (isSignup && !adult) {
      setError("Trendforge ist nur für Entwickler ab 18 Jahren.");
      return;
    }
    setError(null);
    setLoading(true);
    await mockSignIn();
    router.push("/dashboard/trends");
  }

  return (
    <m.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="glass rounded-[10px] bg-[#0f1215]/85 p-7 shadow-[0_40px_120px_-40px_rgb(0_0_0/0.9)] backdrop-blur-xl"
    >
      <h1 className="text-2xl font-semibold tracking-[-0.035em] text-fg">{isSignup ? "Konto erstellen" : "Willkommen zurück"}</h1>
      <p className="mt-1.5 text-sm text-muted">{isSignup ? "Starte mit deinem ersten Trend." : "Melde dich bei Trendforge an."}</p>

      <Button variant="secondary" className="mt-6 w-full" type="button" onClick={() => router.push("/dashboard/trends")}>
        <GoogleIcon />
        Mit Google fortfahren
      </Button>

      <div className="my-6 flex items-center gap-3 text-xs text-subtle">
        <span className="h-px flex-1 bg-line" />
        oder
        <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className="text-sm text-muted">
            E-Mail
          </label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={input} placeholder="du@studio.dev" />
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="text-sm text-muted">
              Passwort
            </label>
            {!isSignup && (
              <a href="#" className="text-xs text-subtle hover:text-muted">
                Vergessen?
              </a>
            )}
          </div>
          <input
            id="password"
            type="password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={input}
            placeholder="Mindestens 8 Zeichen"
          />
        </div>
        {isSignup && <AgeCheckbox id="signup-age" checked={adult} onChange={setAdult} />}
        {error && <p className="text-sm text-danger">{error}</p>}
        <Button type="submit" size="lg" className="mt-1" disabled={loading}>
          {loading ? "Einen Moment …" : isSignup ? "Konto erstellen" : "Anmelden"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        {isSignup ? "Schon ein Konto? " : "Noch kein Konto? "}
        <Link href={isSignup ? "/login" : "/signup"} className="text-fg underline decoration-line-strong underline-offset-4 hover:decoration-accent">
          {isSignup ? "Anmelden" : "Registrieren"}
        </Link>
      </p>
      <p className="mt-4 text-center text-[11.5px] text-subtle">Demo: Login ist in Phase 1 nur UI.</p>
    </m.div>
  );
}
