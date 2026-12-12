import type { Metadata } from "next";
import { Suspense } from "react";
import { GenerateForm } from "@/components/dashboard/GenerateForm";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { mechanics } from "@/lib/mock/trends";

export const metadata: Metadata = { title: "Generieren" };

export default function GeneratePage() {
  return (
    <>
      <PageHeader title="Generieren" sub="Mechanik aus den Trends wählen, eigenes Theme festlegen, Trendforge baut und veröffentlicht das Spiel." />
      <Suspense fallback={<div className="glass h-[520px] rounded-2xl" />}>
        <GenerateForm mechanics={mechanics} />
      </Suspense>
    </>
  );
}
