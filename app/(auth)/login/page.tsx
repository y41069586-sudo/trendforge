import type { Metadata } from "next";
import { AuthForm } from "@/components/dashboard/AuthForm";

export const metadata: Metadata = { title: "Anmelden" };

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
