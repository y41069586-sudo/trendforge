import { getLanguage } from "@/lib/server-language";
import type { Metadata } from "next";
import { BuildSteps } from "@/components/dashboard/BuildSteps";
import { IdeaBuilder } from "@/components/dashboard/IdeaBuilder";
import { connected } from "@/lib/backend/server";
import { PageHeader } from "@/components/dashboard/PageHeader";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLanguage();
  const de = locale === "de";
  return { title: (de ? "Eigene Idee" : "Your own idea") };
}

export default async function IdeaPage() {
  const locale = await getLanguage();
  const de = locale === "de";
  return (
    <>
      <BuildSteps steps={[(de ? "Idee beschreiben" : "Describe your idea"), (de ? "Bauen" : "Build")]} current={0} className="mb-7" />
      <PageHeader
        title={
          <>
            {de ? "Ein Satz reicht für" : "One sentence is all it takes to build"} <span className="text-accent">{de ? "dein Spiel" : "your game"}</span>
          </>
        }
        sub={de ? "Horror mit Story, Tycoon, Obby, Flugzeuge oder etwas ganz Neues. Risebrick baut es, testet es und zeigt es dir, bevor es live geht." : "Story-driven horror, a tycoon, an obby, planes or something entirely new. Risebrick builds it, tests it and shows it to you before it goes live."}
      />
      <IdeaBuilder live={connected} />
    </>
  );
}
