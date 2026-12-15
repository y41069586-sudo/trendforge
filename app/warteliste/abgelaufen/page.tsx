import type { Metadata } from "next";
import { BlockPile } from "@/components/blocks/iso";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Link nicht gültig", robots: { index: false } };

export default function ExpiredPage() {
  return (
    <div className="card-game flex flex-col items-center !rounded-[22px] px-7 pt-9 pb-8 text-center sm:px-10">
      <BlockPile cubes={[[0, 0, 0], [1, 0, 0], [2, 0, 0], [2, 0, 1]]} color="#a9aeb6" size={92} maxHeight={80} />
      <h1 className="text-display mt-6 text-[2rem] leading-tight font-black text-fg">
        Das hat nicht <span className="text-accent">geklappt</span>
      </h1>
      <p className="mt-3 text-[15.5px] leading-relaxed text-fg-2">
        Der Link ist abgelaufen oder wurde schon benutzt, oder bei uns hat kurz etwas gehakt. Trag dich einfach nochmal ein, dann kommt eine neue Mail.
      </p>
      <ButtonLink href="/#warteliste" size="lg" className="mt-7 w-full sm:w-auto">
        Nochmal eintragen
      </ButtonLink>
    </div>
  );
}
