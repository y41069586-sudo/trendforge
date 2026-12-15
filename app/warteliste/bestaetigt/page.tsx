import type { Metadata } from "next";
import { BlockPile } from "@/components/blocks/iso";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Du bist dabei", robots: { index: false } };

export default function ConfirmedPage() {
  return (
    <div className="card-game flex flex-col items-center !rounded-[22px] px-7 pt-9 pb-8 text-center sm:px-10">
      <BlockPile cubes={[[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0.5, 0.5, 1]]} color="#a6ff4d" size={92} />
      <h1 className="text-display mt-6 text-[2.2rem] leading-tight font-black text-fg">
        Du bist <span className="text-accent">dabei</span>
      </h1>
      <p className="mt-3 text-[15.5px] leading-relaxed text-fg-2">
        Deine E-Mail ist bestätigt und du stehst auf der Warteliste. Wir melden uns, sobald Risebrick startet. Founding Devs kommen zuerst rein.
      </p>
      <ButtonLink href="/" size="lg" className="mt-7 w-full sm:w-auto">
        Zurück zu Risebrick
      </ButtonLink>
    </div>
  );
}
