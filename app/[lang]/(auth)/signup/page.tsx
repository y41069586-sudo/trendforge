import { getLanguage } from "@/lib/server-language";
import type { Metadata } from "next";
import { AuthForm } from "@/components/dashboard/AuthForm";
import { connected } from "@/lib/backend/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLanguage();
  const de = locale === "de";
  return { title: (de ? "Registrieren" : "Sign up") };
}

export default function SignupPage() {
  return <AuthForm mode="signup" live={connected} />;
}
