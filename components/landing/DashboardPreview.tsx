import { localized } from "@/lib/language";
import { getLanguage } from "@/lib/server-language";
import { InView } from "@/components/ui/InView";
import { Reveal } from "@/components/ui/Reveal";
import { userGames as userGamesByLanguage } from "@/lib/mock/games";
import { formatPercent as formatPercentByLanguage } from "@/lib/utils";
import { PhoneLockScreen } from "./PhoneLockScreen";
import { SectionHeading } from "./SectionHeading";

const STEPSByLanguage = localized((de) => ([
  {
    title: (de ? "Jeden Tag gemessen" : "Daily tracking"),
    text: (de ? "Risebrick schaut jeden Tag, wie viele Leute dein Spiel spielen." : "Risebrick checks how many people play your game every day."),
  },
  {
    title: (de ? "Montag, 9 Uhr" : "Monday, 9 AM"),
    text: (de ? "Deine Woche wird mit dem Trend verglichen: wächst dein Spiel, hält es sich oder geht es runter?" : "Risebrick compares your week with the trend to see if your game is growing, holding steady or declining."),
  },
  {
    title: (de ? "Eine klare Ansage" : "One clear recommendation"),
    text: (de ? "Du bekommst genau eine Antwort aufs Handy, mit Grund und nächstem Schritt." : "Get a recommendation on your phone, along with the reason and the next step."),
  },
]));

const VERDICTSByLanguage = localized((de) => ([
  {
    word: (de ? "Updaten" : "Update"),
    text: (de ? "Spieler steigen, jetzt nachlegen." : "Player numbers are up. Time to update."),
    key: "bg-[linear-gradient(180deg,#b9ff70,#9cf242)] text-[#0a1404] shadow-[inset_0_1.5px_0_rgb(255_255_255/0.55),0_3px_0_#3f8a12]",
  },
  {
    word: (de ? "Behalten" : "Keep"),
    text: (de ? "Läuft stabil, nichts tun." : "Steady performance. No changes needed."),
    key: "bg-[linear-gradient(180deg,#9cc6ff,#6ca8ff)] text-[#06142b] shadow-[inset_0_1.5px_0_rgb(255_255_255/0.5),0_3px_0_#2f5fb5]",
  },
  {
    word: (de ? "Einstellen" : "Retire"),
    text: (de ? "Trend vorbei, nächstes Spiel." : "The trend has passed. Move on."),
    key: "bg-[linear-gradient(180deg,#eef0f3,#c9cdd3)] text-[#111316] shadow-[inset_0_1.5px_0_rgb(255_255_255/0.6),0_3px_0_#6b7079]",
  },
]));

const WALLPAPER =
  "radial-gradient(120% 70% at 15% 105%, #7be23a 0%, #2f7a17 30%, transparent 62%), radial-gradient(90% 60% at 100% 75%, #1d5c2a 0%, transparent 60%), radial-gradient(110% 60% at 70% -5%, #24402a 0%, transparent 60%), linear-gradient(180deg, #08130b 0%, #0c2410 55%, #164d14 100%)";

/**
 * After the launch: how the Monday verdict works, in three plain steps, next
 * to the one message you get. Static, no scroll tricks. Example numbers.
 */
export async function DashboardPreview() {
  const locale = await getLanguage();
  const de = locale === "de";
  const STEPS = STEPSByLanguage[locale];
  const VERDICTS = VERDICTSByLanguage[locale];
  const userGames = userGamesByLanguage[locale];
  const formatPercent = formatPercentByLanguage[locale];
  const g = userGames.find((x) => x.recommendation?.action === "update");
  const values = g?.snapshots.map((s) => s.playing) ?? [];
  const n = values.length;
  const prev = values[Math.max(0, n - 8)];
  const delta = formatPercent(prev ? values[n - 1] / prev - 1 : 0);
  const game = g?.generation.theme ?? (de ? "Dein Spiel" : "Your game");

  return (
    <section id="dashboard" className="relative py-24 sm:py-32">
      <div className="mx-auto grid max-w-6xl items-center gap-x-12 gap-y-14 px-5 sm:px-8 lg:grid-cols-2">
        <div>
          <SectionHeading
            align="left"
            className="mb-10"
            title={
              <>
                {de ? "Jeden Montag eine" : "Every Monday, one"}{" "}
                <span className="text-accent">{de ? "klare Ansage" : "clear recommendation"}</span>
              </>
            }
            sub={de ? "Nach dem Launch musst du nicht raten, ob sich dein Spiel noch lohnt." : "After launch, you’ll know whether your game is worth more of your time."}
          />

          <Reveal>
            <ol className="flex flex-col gap-7">
              {STEPS.map((step, i) => (
                <li key={step.title} className="flex gap-4">
                  <span className="brick mt-1.5 h-7 w-9 shrink-0 text-[15px]">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-display text-[19px] font-extrabold text-fg">
                      {step.title}
                    </h3>
                    <p className="mt-1 max-w-md text-[15.5px] leading-relaxed text-fg-2">
                      {step.text}
                    </p>
                    {i === STEPS.length - 1 && (
                      <ul className="mt-4 flex flex-col gap-2.5">
                        {VERDICTS.map((v) => (
                          <li
                            key={v.word}
                            className="flex items-center gap-3 text-[15px] text-fg-2"
                          >
                            <span
                              className={`text-display w-[6.4rem] shrink-0 rounded-[9px] py-1.5 text-center text-[13.5px] font-extrabold ${v.key}`}
                            >
                              {v.word}
                            </span>
                            {v.text}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>

        {/* The message itself: one notification on a lock screen */}
        <figure className="relative mx-auto">
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-x-10 -inset-y-20 lg:-inset-x-16 bg-[radial-gradient(closest-side,rgb(166_255_77/0.18),rgb(166_255_77/0.05)_55%,transparent)]"
          />
          <InView
            amount={0.5}
            className="relative h-[calc(616px*var(--s))] w-[calc(300px*var(--s))] [--s:0.72] sm:[--s:0.8] lg:[--s:0.9]"
          >
            <div
              className="absolute top-0 left-0 origin-top-left"
              style={{ transform: "scale(var(--s))" }}
            >
              <PhoneLockScreen
                active="update"
                date={de ? "Montag, 15. Dezember" : "Monday, December 15"}
                time="9:00"
                wallpapers={[{ key: "update", background: WALLPAPER }]}
                notification={{
                  key: "update",
                  title: "Risebrick",
                  body: (de ? `${game}: Updaten. ${delta} Spieler diese Woche, dein Update-Vorschlag liegt bereit.` : `${game}: Update. ${delta} players this week. Your update suggestion is ready.`),
                }}
              />
            </div>
          </InView>
          <figcaption className="relative mt-6 text-center text-[13px] text-subtle">
            <span className="text-warn">{de ? "Beispiel" : "Example"}</span>{de ? ": Mitteilung für ein erfundenes Spiel." : ". Sample notification for a fictional game."}
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
