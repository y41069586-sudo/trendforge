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
        {de ? "Dieser Link funktioniert nicht mehr. Über das Formular kannst du dich direkt auf die Warteliste setzen lassen." : "This link is no longer available. You can now join the waitlist directly using the form."}
      </p>
      <ButtonLink href={de ? "/de/#warteliste" : "/en/#warteliste"} size="lg" className="mt-7 w-full sm:w-auto">
        {de ? "Nochmal eintragen" : "Sign up again"}
      </ButtonLink>
    </div>
  );
}
