import { ButtonLink } from "@/components/ui/Button";

/** Shown until the first game is live. */
export function EmptyGames({ de }: { de: boolean }) {
  return (
    <div className="card-game flex flex-col items-start gap-4 rounded-[20px] p-7 sm:p-9">
      <h2 className="text-display text-[1.35rem] font-black text-fg">{de ? "Hier steht bald dein erstes Spiel" : "Your first game goes here"}</h2>
      <p className="max-w-[34rem] text-[15px] leading-relaxed text-fg-2">
        {de ? "Beschreib eine Idee in einem Satz. Sobald ein Spiel live ist, siehst du hier jeden Tag die Spielerzahl und jeden Montag eine Ansage." : "Describe an idea in one sentence. Once a game is live, you’ll see its player count every day and a recommendation every Monday."}
      </p>
      <ButtonLink href={de ? "/de/dashboard/idea" : "/en/dashboard/idea"}>{de ? "Idee beschreiben" : "Describe your idea"}</ButtonLink>
    </div>
  );
}
