import type { Metadata } from "next";
import { AuthForm } from "@/components/dashboard/AuthForm";

export const metadata: Metadata = { title: "Registrieren" };

export default function SignupPage() {
  return <AuthForm mode="signup" />;
}
