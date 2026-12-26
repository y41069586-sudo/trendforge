import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connected } from "@/lib/backend/server";
import { PasswordForm } from "@/components/dashboard/PasswordForm";
import { getLanguage } from "@/lib/server-language";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLanguage()) === "de" ? "Neues Passwort" : "New password", robots: { index: false } };
}

export default function PasswordPage() {
  if (!connected) notFound();
  return <PasswordForm />;
}
