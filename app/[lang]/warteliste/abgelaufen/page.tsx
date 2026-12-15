import { getLanguage } from "@/lib/server-language";
import type { Metadata } from "next";
import { BlockPile } from "@/components/blocks/iso";
import { ButtonLink } from "@/components/ui/Button";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLanguage();
  const de = locale === "de";
  return { title: (de ? "Link nicht gültig" : "Invalid link"), robots: { index: false } };
}

export default async function ExpiredPage() {
  const locale = await getLanguage();
  const de = locale === "de";
  return (
    <div className="card-game flex flex-col items-center !rounded-[22px] px-7 pt-9 pb-8 text-center sm:px-10">
      <BlockPile cubes={[[0, 0, 0], [1, 0, 0], [2, 0, 0], [2, 0, 1]]} color="#a9aeb6" size={92} maxHeight={80} />
      <h1 className="text-display mt-6 text-[2rem] leading-tight font-black text-fg">
        {de ? "Das hat nicht" : "Something went"} <span className="text-accent">{de ? "geklappt" : "wrong"}</span>
      </h1>
      <p className="mt-3 text-[15.5px] leading-relaxed text-fg-2">
        {de ? "Der Link ist abgelaufen oder wurde schon benutzt, oder bei uns hat kurz etwas gehakt. Trag dich einfach nochmal ein, dann kommt eine neue Mail." : "This link may have expired or already been used, or there may have been a temporary problem. Sign up again for a new email."}
      </p>
      <ButtonLink href={de ? "/de/#warteliste" : "/en/#warteliste"} size="lg" className="mt-7 w-full sm:w-auto">
        {de ? "Nochmal eintragen" : "Sign up again"}
      </ButtonLink>
    </div>
  );
}
