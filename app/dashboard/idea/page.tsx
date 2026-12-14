import type { Metadata } from "next";
import { BuildSteps } from "@/components/dashboard/BuildSteps";
import { IdeaBuilder } from "@/components/dashboard/IdeaBuilder";
import { PageHeader } from "@/components/dashboard/PageHeader";

export const metadata: Metadata = { title: "Eigene Idee" };

export default function IdeaPage() {
  return (
    <>
      <BuildSteps steps={["Idee beschreiben", "Bauen"]} current={0} className="mb-7" />
      <PageHeader
        title={
          <>
            Ein Satz reicht für <span className="text-accent">dein Spiel</span>
          </>
        }
        sub="Horror mit Story, Tycoon, Obby, Flugzeuge oder etwas ganz Neues. Risebrick baut es, testet es und zeigt es dir, bevor es live geht."
      />
      <IdeaBuilder />
    </>
  );
}
