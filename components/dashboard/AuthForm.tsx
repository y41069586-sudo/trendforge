"use client";

import { useLanguage } from "@/lib/use-language";
import { m } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { forgotPassword, signIn, signUp, withGoogle } from "@/app/[lang]/(auth)/actions";
import { AgeCheckbox } from "@/components/ui/AgeCheckbox";
import { Button } from "@/components/ui/Button";

const input = "input-game h-12 w-full px-4 text-[15px]";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12Z" />
    </svg>
  );
}

/** Log in and sign up. Without a database both lead into the demo. */
export function AuthForm({ mode, live = false, expired = false }: { mode: "login" | "signup"; live?: boolean; expired?: boolean }) {
  const locale = useLanguage();
  const de = locale === "de";
  const [email, setEmail] = useState("");
  const [adult, setAdult] = useState(false);
  const isSignup = mode === "signup";
  const router = useRouter();
  // The demo keeps what is typed in the browser, as the privacy policy says.
  const demo = live
    ? undefined
    : (e: React.FormEvent) => {
        e.preventDefault();
        router.push(de ? "/de/dashboard" : "/en/dashboard");
      };
  const [result, submit, loading] = useActionState(isSignup ? signUp : signIn, expired ? { error: de ? "Dieser Link ist abgelaufen. Melde dich an oder fordere einen neuen an." : "This link has expired. Log in or request a new one." } : {});
  const [reset, forgot, sending] = useActionState(forgotPassword, {});
  const notice = result.notice ?? reset.notice;

  return (
    <m.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="card-game !rounded-[22px] p-7 sm:p-8"
    >
      <h1 className="text-display text-[1.9rem] leading-tight font-black text-fg">
        {isSignup ? (
          <>
            {de ? "Konto" : "Create"} <span className="text-accent">{de ? "erstellen" : "account"}</span>
          </>
        ) : (
          <>
            {de ? "Willkommen" : "Welcome"} <span className="text-accent">{de ? "zurück" : "back"}</span>
          </>
        )}
      </h1>
      <p className="mt-1.5 text-[15px] text-muted">{isSignup ? (de ? "Dein erstes Spiel ist einen Satz entfernt." : "Your first game is one sentence away.") : (de ? "Melde dich bei Risebrick an." : "Log in to Risebrick.")}</p>

      <form action={withGoogle} onSubmit={demo} className="mt-7">
        <input type="hidden" name="locale" value={locale} />
        <Button variant="secondary" size="lg" className="w-full" type="submit">
          <GoogleIcon />
          {de ? "Mit Google fortfahren" : "Continue with Google"}
        </Button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-subtle">
        <span className="h-px flex-1 bg-line" />
        {de ? "oder" : "or"}
        <span className="h-px flex-1 bg-line" />
      </div>

      <form action={submit} onSubmit={demo} className="flex flex-col gap-4">
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="adult" value={adult ? "yes" : ""} />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className="text-[14px] font-medium text-fg-2">
            {de ? "E-Mail" : "Email"}
          </label>
          <input id="email" name="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={input} placeholder={de ? "du@studio.dev" : "you@studio.dev"} />
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="text-[14px] font-medium text-fg-2">
              {de ? "Passwort" : "Password"}
            </label>
            {!isSignup && (
              <button type="submit" formAction={forgot} formNoValidate disabled={sending || !email} title={email ? undefined : de ? "Schreib zuerst deine E-Mail-Adresse" : "Enter your email address first"} className="text-xs text-muted hover:text-fg disabled:text-subtle">
                {de ? "Vergessen?" : "Forgot password?"}
              </button>
            )}
          </div>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            required
            minLength={isSignup ? 8 : undefined}
            className={input}
            placeholder={de ? "Mindestens 8 Zeichen" : "At least 8 characters"}
          />
        </div>
        {isSignup && <AgeCheckbox id="signup-age" checked={adult} onChange={setAdult} />}
        {notice ? (
          <p role="status" className="tile-dark p-3.5 text-[14px] leading-relaxed text-fg">{notice}</p>
        ) : (
          result.error && <p role="alert" className="text-sm text-danger">{result.error}</p>
        )}
        <Button type="submit" size="lg" className="mt-1" disabled={loading}>
          {loading ? (de ? "Einen Moment …" : "Just a moment …") : isSignup ? (de ? "Konto erstellen" : "Create account") : (de ? "Anmelden" : "Log in")}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        {isSignup ? (de ? "Schon ein Konto?" : "Already have an account?") : (de ? "Noch kein Konto?" : "Don’t have an account yet?")}
        <Link href={isSignup ? (de ? "/de/login" : "/en/login") : (de ? "/de/signup" : "/en/signup")} className="font-semibold text-fg underline decoration-line-strong underline-offset-4 hover:decoration-accent">
          {isSignup ? (de ? "Anmelden" : "Log in") : (de ? "Registrieren" : "Sign up")}
        </Link>
      </p>
      {!live && <p className="mt-4 text-center text-[12.5px] text-subtle">{de ? "Demo: Anmelden speichert noch nichts." : "Demo. Login details are not saved."}</p>}
    </m.div>
  );
}
