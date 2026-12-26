"use client";

import { useActionState } from "react";
import { newPassword } from "@/app/[lang]/(auth)/actions";
import { Button } from "@/components/ui/Button";
import { useLanguage } from "@/lib/use-language";

export function PasswordForm() {
  const locale = useLanguage();
  const de = locale === "de";
  const [result, submit, loading] = useActionState(newPassword, {});
  return (
    <form action={submit} className="card-game flex flex-col gap-4 !rounded-[22px] p-7 sm:p-8">
      <h1 className="text-display text-[1.9rem] leading-tight font-black text-fg">
        {de ? "Neues" : "New"} <span className="text-accent">{de ? "Passwort" : "password"}</span>
      </h1>
      <input type="hidden" name="locale" value={locale} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="new-password" className="text-[14px] font-medium text-fg-2">
          {de ? "Passwort" : "Password"}
        </label>
        <input id="new-password" name="password" type="password" autoComplete="new-password" required minLength={8} className="input-game h-12 w-full px-4 text-[15px]" placeholder={de ? "Mindestens 8 Zeichen" : "At least 8 characters"} />
      </div>
      {result.error && (
        <p role="alert" className="text-sm text-danger">
          {result.error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={loading}>
        {de ? "Speichern" : "Save"}
      </Button>
    </form>
  );
}
