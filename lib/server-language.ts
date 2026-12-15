import { lang } from "next/root-params";
import { notFound } from "next/navigation";
import type { Language } from "./language";

export async function getLanguage(): Promise<Language> {
  const value = await lang();
  if (value !== "en" && value !== "de") notFound();
  return value;
}
