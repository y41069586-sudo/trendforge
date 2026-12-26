import { getLanguage } from "@/lib/server-language";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/dashboard/AuthForm";
import { connected } from "@/lib/backend/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLanguage();
  const de = locale === "de";
  return { title: (de ? "Anmelden" : "Log in") };
}

export default function LoginPage({ searchParams }: PageProps<"/[lang]/login">) {
  return (
    <Suspense fallback={<AuthForm mode="login" live={connected} />}>
      <Login search={searchParams} />
    </Suspense>
  );
}

async function Login({ search }: { search: PageProps<"/[lang]/login">["searchParams"] }) {
  return <AuthForm mode="login" live={connected} expired={(await search).link === "expired"} />;
}
