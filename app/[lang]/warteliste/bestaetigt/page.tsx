import { getLanguage } from "@/lib/server-language";
import type { Metadata } from "next";
import { BlockPile } from "@/components/blocks/iso";
import { ButtonLink } from "@/components/ui/Button";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLanguage();
  const de = locale === "de";
  return { title: (de ? "Du bist dabei" : "You’re on the list"), robots: { index: false } };
}

export default async function ConfirmedPage() {
  const locale = await getLanguage();
  const de = locale === "de";
  return (
    <div className="card-game flex flex-col items-center !rounded-[22px] px-7 pt-9 pb-8 text-center sm:px-10">
      <BlockPile cubes={[[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0.5, 0.5, 1]]} color="#a6ff4d" size={92} />
      <h1 className="text-display mt-6 text-[2.2rem] leading-tight font-black text-fg">
        {de ? "Du bist" : "You’re"} <span className="text-accent">{de ? "dabei" : "in"}</span>
      </h1>
      <p className="mt-3 text-[15.5px] leading-relaxed text-fg-2">
        {de ? "Deine E-Mail ist bestätigt und du stehst auf der Warteliste. Wir melden uns, sobald Risebrick startet. Founding Devs kommen zuerst rein." : "Your email is confirmed and you’re on the waitlist. We’ll let you know when Risebrick launches. Founding Devs get access first."}
      </p>
      <ButtonLink href={de ? "/de" : "/en"} size="lg" className="mt-7 w-full sm:w-auto">
        {de ? "Zurück zu Risebrick" : "Back to Risebrick"}
      </ButtonLink>
    </div>
  );
}
