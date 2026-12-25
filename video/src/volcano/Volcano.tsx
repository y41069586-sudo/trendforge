/**
 * "How to make Roblox games with AI" (16:9, 60 fps, about 5:30). One idea, a volcano island, grows into a game
 * in six steps. Everything on screen is drawn, no generated game is shown; the Studio path follows the Roblox docs.
 */
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Mascot, Plane, type Shot } from "./kit";
import SHOWS from "./shows.json";
import { Bro, I, Idea, LostButton, NoMess, Opening, PlaysItself, SaveIt, Shortcut, SixSteps, T, LEAD, Title } from "./sceneHook";
import { A1, A2, Apps, BadPrompt, Ch1, Ch2, FourQuestions, LastLine, Plan, Progress, STARTS, StudioWay } from "./sceneOne";
import { A3, A4, A5, A6, Alive, AutoPlay, BoatLeaves, BugReport, Ch3, Ch4, Ch5, Ch6, Dull, GoingGreat, LoopScene, PieceByPiece, Progressing, Publish, RelaxScene, Release, SameGame, SavePoints, TenThings, TrickScene, Watch, YourTest } from "./sceneTwo";
import { E, EndCard, Grind, OnePrompt, OneSentence, Reveal, WaitlistScene, WholeWay, YourIdea } from "./sceneEnd";
import { Sound } from "./Sound";

/** time 0 is where the voice track starts; the title runs before it in negative time */
export const VOLCANO_SECONDS = 331 + LEAD;
const SHOTS: Shot[] = [
  { a: -LEAD, x: 0, y: -1, C: Title },
  { a: -0.12, x: 0, y: 0, d: 1.05, C: Opening },
  { a: T.bro + 0.1, x: 1, y: 0, C: Bro },
  { a: T.steps, x: 1, y: 1, C: SixSteps },
  { a: T.button, x: 2, y: 1, C: LostButton },
  { a: T.prompt, x: 3, y: 1, C: NoMess },
  { a: T.trick, x: 3, y: 0, C: PlaysItself },
  { a: T.stay, x: 4, y: 0, C: Shortcut },
  { a: T.save, x: 4, y: 1, C: SaveIt },
  { a: I.a, x: 5, y: 1, d: 1.2, C: Idea },
  { a: STARTS[0], x: 6, y: 1, C: Ch1 },
  { a: A1.apps, x: 7, y: 1, C: Apps },
  { a: A1.studio, x: 7, y: 2, d: 1.1, C: StudioWay },
  { a: STARTS[1], x: 8, y: 2, C: Ch2 },
  { a: A2.type, x: 9, y: 2, C: BadPrompt },
  { a: A2.four, x: 9, y: 3, C: FourQuestions },
  { a: A2.doc, x: 10, y: 3, C: LastLine },
  { a: A2.plan, x: 11, y: 3, C: Plan },
  { a: STARTS[2], x: 11, y: 2, C: Ch3 },
  { a: A3.ten, x: 12, y: 2, C: TenThings },
  { a: A3.build, x: 12, y: 1, d: 1.1, C: PieceByPiece },
  { a: A3.save, x: 13, y: 1, C: SavePoints },
  { a: A3.great, x: 14, y: 1, C: GoingGreat },
  { a: STARTS[3], x: 14, y: 0, C: Ch4 },
  { a: A4.run, x: 15, y: 0, C: BoatLeaves },
  { a: A4.sceptic, x: 16, y: 0, C: RelaxScene },
  { a: A4.report, x: 16, y: 1, C: BugReport },
  { a: A4.trick, x: 17, y: 1, C: TrickScene },
  { a: A4.auto, x: 18, y: 1, C: AutoPlay },
  { a: A4.loop, x: 18, y: 2, C: LoopScene },
  { a: A4.last, x: 19, y: 2, C: YourTest },
  { a: A5.dull, x: 20, y: 2, C: Dull },
  { a: STARTS[4], x: 20, y: 3, C: Ch5 },
  { a: A5.alive, x: 21, y: 3, d: 1.1, C: Alive },
  { a: A5.same, x: 22, y: 3, C: SameGame },
  { a: A5.save, x: 22, y: 2, C: Progressing },
  { a: STARTS[5], x: 23, y: 2, C: Ch6 },
  { a: A6.pub, x: 24, y: 2, C: Publish },
  { a: A6.watch, x: 24, y: 1, C: Watch },
  { a: A6.rel, x: 25, y: 1, C: Release },
  { a: E.way, x: 25, y: 0, C: WholeWay },
  { a: E.grind, x: 26, y: 0, C: Grind },
  { a: E.reveal, x: 26, y: 1, C: Reveal },
  { a: E.one, x: 27, y: 1, C: OnePrompt },
  { a: E.wait, x: 27, y: 2, C: WaitlistScene },
  { a: E.six, x: 28, y: 2, C: OneSentence },
  { a: E.ask, x: 28, y: 1, C: YourIdea },
  { a: E.sub, x: 29, y: 1, C: EndCard },
];
SHOTS.forEach((s, i) => { if (i && s.a < SHOTS[i - 1].a + 0.8) throw new Error(`scene ${i} starts too early: ${s.a.toFixed(2)} after ${SHOTS[i - 1].a.toFixed(2)}`); });
export function Volcano({ sound = true, mascot = true }: { sound?: boolean; mascot?: boolean }) {
  const t = useCurrentFrame() / 60 - LEAD;
  return (
    <AbsoluteFill style={{ background: "#fbfbfc", overflow: "hidden" }}>
      <Plane t={t} shots={SHOTS} />
      {mascot && <Mascot t={t} shows={SHOWS} />}
      <Progress t={t} />
      {sound && <Sound moves={SHOTS.slice(2).map((s) => s.a)} />}
    </AbsoluteFill>
  );
}
