import { getLanguage } from "@/lib/server-language";
import type { Metadata } from "next";
import { AuthForm } from "@/components/dashboard/AuthForm";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLanguage();
  const de = locale === "de";
  return { title: (de ? "Anmelden" : "Log in") };
}

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
