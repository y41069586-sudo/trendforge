"use client";

import { useParams } from "next/navigation";
import type { Language } from "./language";

export function useLanguage(): Language {
  return useParams().lang === "de" ? "de" : "en";
}
