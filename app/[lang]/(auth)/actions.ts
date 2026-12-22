"use server";

import { redirect } from "next/navigation";
import { connected, userClient } from "@/lib/backend/server";
import { siteUrl } from "@/lib/backend/site";

export type AuthResult = { error?: string; notice?: string };

const lang = (v: FormDataEntryValue | null) => (v === "de" ? "de" : "en");
const text = (form: FormData, key: string) => {
  const v = form.get(key);
  return typeof v === "string" ? v.trim().slice(0, 254) : "";
};
const back = (de: boolean, path: string) => `${siteUrl}/api/auth/callback?next=${encodeURIComponent(`/${de ? "de" : "en"}${path}`)}`;

/** Never says whether an address has an account. */
export async function signIn(_: AuthResult, form: FormData): Promise<AuthResult> {
  const locale = lang(form.get("locale"));
  const de = locale === "de";
  if (connected) {
    const client = await userClient();
    const { error } = await client.auth.signInWithPassword({ email: text(form, "email"), password: String(form.get("password") ?? "") });
    if (error) {
      if (error.code === "email_not_confirmed") return { error: de ? "Bitte bestätige zuerst den Link in deiner E-Mail." : "Please confirm the link in your email first." };
      if (error.status === 429) return { error: de ? "Zu viele Versuche. Warte kurz und versuch es dann noch einmal." : "Too many attempts. Wait a moment and try again." };
      return { error: de ? "E-Mail oder Passwort stimmt nicht." : "Email or password is incorrect." };
    }
  }
  redirect(`/${locale}/dashboard`);
}

export async function signUp(_: AuthResult, form: FormData): Promise<AuthResult> {
  const locale = lang(form.get("locale"));
  const de = locale === "de";
  if (form.get("adult") !== "yes") return { error: de ? "Risebrick ist nur für Entwickler ab 18 Jahren." : "Risebrick is for developers aged 18 and up." };
  const password = String(form.get("password") ?? "");
  if (password.length < 8 || password.length > 72) return { error: de ? "Das Passwort braucht 8 bis 72 Zeichen." : "Your password needs 8 to 72 characters." };
  if (connected) {
    const client = await userClient();
    const { data, error } = await client.auth.signUp({
      email: text(form, "email"),
      password,
      options: { data: { language: locale, adult: "true" }, emailRedirectTo: back(de, "/dashboard") },
    });
    if (error) {
      if (error.code === "weak_password") return { error: de ? "Dieses Passwort ist zu leicht zu erraten." : "This password is too easy to guess." };
      return { error: de ? "Das hat nicht geklappt. Prüf die E-Mail-Adresse und versuch es noch einmal." : "That didn’t work. Check the email address and try again." };
    }
    if (!data.session) return { notice: de ? "Fast fertig. Wir haben dir einen Link geschickt, mit dem du dein Konto bestätigst." : "Almost done. We sent you a link to confirm your account." };
  }
  redirect(`/${locale}/dashboard`);
}

export async function withGoogle(form: FormData) {
  const locale = lang(form.get("locale"));
  if (connected) {
    const client = await userClient();
    const { data } = await client.auth.signInWithOAuth({ provider: "google", options: { redirectTo: back(locale === "de", "/dashboard") } });
    redirect(data?.url ?? `/${locale}/login`);
  }
  redirect(`/${locale}/dashboard`);
}

export async function forgotPassword(_: AuthResult, form: FormData): Promise<AuthResult> {
  const de = lang(form.get("locale")) === "de";
  if (connected) await (await userClient()).auth.resetPasswordForEmail(text(form, "email"), { redirectTo: back(de, "/password") });
  return { notice: de ? "Wenn es zu dieser Adresse ein Konto gibt, kommt gleich ein Link." : "If there is an account for this address, a link is on its way." };
}

export async function newPassword(_: AuthResult, form: FormData): Promise<AuthResult> {
  const locale = lang(form.get("locale"));
  const de = locale === "de";
  const password = String(form.get("password") ?? "");
  if (password.length < 8 || password.length > 72) return { error: de ? "Das Passwort braucht 8 bis 72 Zeichen." : "Your password needs 8 to 72 characters." };
  if (connected) {
    const { error } = await (await userClient()).auth.updateUser({ password });
    if (error) return { error: de ? "Der Link ist abgelaufen. Fordere einen neuen an." : "This link has expired. Request a new one." };
  }
  redirect(`/${locale}/dashboard`);
}

export async function signOut(form: FormData) {
  if (connected) await (await userClient()).auth.signOut({ scope: "local" });
  redirect(`/${lang(form.get("locale"))}`);
}
