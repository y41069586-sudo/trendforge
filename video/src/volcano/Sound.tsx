/** Voice and small effects, on purpose no music. */
import { Audio, Sequence, staticFile } from "remotion";
import { VO, at } from "./kit";
import { LEAD, TITLE } from "./sceneHook";
import { STARTS } from "./sceneOne";

export function Sound({ moves }: { moves: number[] }) {
  const x = (a: number, file: string, volume: number) => ({ at: a, file, volume });
  const c = (s: string) => (w: string, n = 1) => at(s, w, n);
  const h = c("hook"), i = c("idea"), a = c("s1"), b = c("s2"), d = c("s3"), e = c("s4"), f = c("s5"), g = c("s6"), z = c("end");
  const keys = (from: number, to: number, v = 0.2) => Array.from({ length: Math.max(0, Math.floor((to - from) / 0.09)) }, (_, n) => x(from + n * 0.09, `key-${(n % 4) + 1}`, v));
  const run = (from: number, n: number, gap: number, file: string, v: number) => Array.from({ length: n }, (_, k) => x(from + k * gap, file, v));
  const fx = [
    ...moves.map((m, n) => x(m - 0.5, "whoosh", STARTS.includes(m) ? 0.34 : n % 2 ? 0.2 : 0.23)),
    ...STARTS.flatMap((s) => [x(s + 0.12, "impact", 0.34)]),
    // spoken title
    x(0.05 - LEAD, "whoosh-long", 0.2), x(TITLE.roblox - LEAD, "click", 0.4), x(TITLE.ai - LEAD, "impact", 0.36), x(TITLE.ai + 0.12 - LEAD, "coin", 0.3), x(-0.72, "whoosh-long", 0.4),
    // hook: words fly down and become the island
    x(0.05, "whoosh-long", 0.2), ...[0.42, 1, 1.55, 2.05, 2.55].map((q, n) => x(q + 0.35, n % 2 ? "click" : "impact", n % 2 ? 0.45 : 0.3)), x(h("friends"), "coin", 0.24),
    x(h("have", 1), "impact", 0.36), ...run(h("In") + 0.1, 6, 0.1, "click", 0.26), x(h("couldnt"), "click", 0.6), x(h("stops"), "impact", 0.3), x(h("itself"), "click", 0.5), x(h("fixes") + 0.15, "coin", 0.3), x(h("end"), "coin", 0.3), x(h("skip"), "whoosh", 0.24), x(h("save") + 0.22, "click", 0.7), x(h("save") + 0.3, "coin", 0.36),
    // idea
    x(i("mine"), "click", 0.36), x(i("sell"), "coin", 0.4), x(i("buy") + 0.2, "coin", 0.32), x(i("blows") - 0.05, "impact", 0.6), x(i("blows"), "whoosh-long", 0.34), x(i("Right"), "whoosh", 0.22), ...keys(i("Right") + 0.4, i("Lets") - 0.2),
    // step 1
    x(a("Roblox"), "click", 0.34), x(a("Claude"), "click", 0.34), x(a("free"), "coin", 0.26), x(a("cant"), "impact", 0.36), x(a("MCP"), "whoosh", 0.24), x(a("cable") + 0.1, "impact", 0.55), x(a("cable") + 0.18, "coin", 0.4),
    x(a("Baseplate") + 0.05, "click", 0.6), x(a("Look") - 0.1, "whoosh-long", 0.22), x(a("Thats"), "coin", 0.36), x(a("Click") + 0.18, "click", 0.75), x(a("dots") + 0.12, "click", 0.7), x(a("Servers") + 0.12, "click", 0.7), x(a("Studio", 4) + 0.1, "click", 0.7), x(a("Desktop") + 0.12, "click", 0.7), x(a("restart"), "whoosh", 0.26), x(a("green") + 0.38, "coin", 0.5), x(a("youre") + 0.05, "impact", 0.3), x(a("both", 2) - 0.35, "whoosh", 0.24),
    // step 2
    ...run(b("die") - 0.1, 5, 0.09, "tick", 0.5), ...keys(b("Make", 1), b("AI") - 0.5), x(b("AI") - 0.32, "click", 0.55), x(b("guess"), "click", 0.34), x(b("everything"), "click", 0.34),
    x(b("Who"), "tick", 0.5), x(b("What"), "tick", 0.5), x(b("What", 2), "tick", 0.5), x(b("And", 4), "tick", 0.5), x(b("miner"), "coin", 0.3), x(b("mine"), "coin", 0.3), x(b("better", 2), "coin", 0.3), x(b("erupts"), "impact", 0.42), x(b("Dont") - 0.05, "impact", 0.36), x(b("first"), "coin", 0.3), x(b("change") + 0.15, "click", 0.6), x(b("seconds"), "click", 0.6), x(b("seconds") + 0.25, "coin", 0.28),
    // step 3
    ...run(d("Because") + 0.1, 10, 0.06, "tick", 0.4), x(d("breaks"), "impact", 0.5), ...[d("Press"), d("Play", 2), d("Play", 3), d("volcano") + 0.95].flatMap((p) => [x(p + 0.05, "click", 0.66), x(p + 0.5, "coin", 0.26)]), x(d("volcano") + 0.6, "impact", 0.3), x(d("One", 2), "click", 0.44), x(d("one", 3), "click", 0.44), x(d("one", 4), "click", 0.44), ...run(d("save") + 0.25, 4, 0.16, "click", 0.36), x(d("back") - 0.2, "whoosh", 0.26), x(d("Until"), "riser", 0.26),
    // step 4
    x(e("erupts") - 0.1, "impact", 0.62), x(e("erupts"), "whoosh-long", 0.32), ...run(e("everybody"), 14, 0.13, "tick", 0.22), x(e("leaves"), "whoosh-long", 0.24), x(e("Relax"), "impact", 0.28), x(e("broken") + 0.15, "whoosh", 0.3),
    ...[e("did"), e("happened"), e("should")].map((q) => x(q - 0.1, "tick", 0.5)), ...[e("I"), e("left"), e("wait")].map((q) => x(q + 0.1, "click", 0.44)), x(e("zero") + 0.35, "coin", 0.4), x(e("trick"), "impact", 0.42), x(e("trick") + 0.1, "coin", 0.36),
    x(e("cable") + 0.2, "click", 0.4), x(e("play") + 0.12, "click", 0.75), x(e("errors") - 0.1, "whoosh", 0.22), x(e("screenshots") + 0.1, "shutter", 0.55), ...[e("Play", 2), e("find"), e("fix"), e("test")].map((q) => x(q, "click", 0.5)), x(e("again"), "coin", 0.3), x(e("Only"), "coin", 0.32),
    // step 5
    x(f("works"), "coin", 0.36), x(f("boring") - 0.1, "whoosh", 0.18), x(f("warm"), "whoosh-long", 0.22), ...[0, 1, 2, 3, 4].map((n) => x(f("little") + 0.05 + n * 0.17, "coin", 0.3)), x(f("deep"), "riser", 0.34), ...run(f("fly") - 0.2, 6, 0.2, "coin", 0.2), x(f("shakes"), "impact", 0.66), x(f("totally") - 0.1, "whoosh", 0.22), x(f("progress"), "coin", 0.36), x(f("forgets"), "impact", 0.36),
    // step 6
    x(g("File") + 0.06, "click", 0.65), x(g("Publish") + 0.15, "click", 0.7), x(g("only"), "impact", 0.32), x(g("File", 2) + 0.06, "click", 0.65), x(g("Invite") + 0.35, "click", 0.7), ...run(g("ten"), 10, 0.09, "click", 0.26), x(g("age", 2), "coin", 0.34), x(g("stuck"), "impact", 0.26), ...keys(g("next") - 0.15, g("prompt") + 0.25), x(g("prompt") + 0.35, "click", 0.6), x(g("prompt") + 0.6, "coin", 0.36), x(g("release") + 0.2, "impact", 0.62), x(g("release") + 0.3, "coin", 0.42), ...run(g("release") + 0.55, 12, 0.13, "tick", 0.34),
    // end
    ...run(z("So") + 0.2, 6, 0.16, "click", 0.34), x(z("works"), "coin", 0.42), x(z("Prompting"), "click", 0.3), x(z("testing"), "click", 0.3), x(z("fixing"), "click", 0.3), x(z("testing", 2), "click", 0.3), ...run(z("days") + 0.3, 14, 0.1, "tick", 0.44), x(z("weeks"), "impact", 0.36),
    x(z("why"), "riser", 0.24), x(z("Risebrick") - 0.05, "impact", 0.6), x(z("Risebrick") + 0.08, "coin", 0.46), ...keys(z("You", 2) + 0.1, z("and", 2) - 0.2), x(z("and", 2), "click", 0.75), ...[z("map"), z("scripts"), z("shop"), z("menus")].map((q) => x(q, "click", 0.44)), x(z("hours"), "coin", 0.36),
    x(z("out"), "impact", 0.5), x(z("waitlist") + 0.35, "click", 0.7), x(z("waitlist") + 0.5, "coin", 0.34), ...keys(z("risebrickcom"), z("risebrickcom") + 0.8), ...run(z("got") + 0.1, 6, 0.12, "click", 0.3), ...keys(z("sentence") - 0.3, z("sentence") + 0.1), ...run(z("Write"), 4, 0.36, "tick", 0.5), x(z("subscribe") + 0.35, "click", 0.7), x(z("subscribe") + 0.42, "coin", 0.4),
  ];
  return (
    <>
      <Sequence from={Math.round(TITLE.file * 60)} durationInFrames={170} layout="none"><Audio src={staticFile("voiceover/volcano-title.mp3")} /></Sequence>
      <Sequence from={Math.round((LEAD + VO) * 60)} layout="none"><Audio src={staticFile("voiceover/volcano.mp3")} /></Sequence>
      {fx.map((s, n) => <Sequence key={n} from={Math.max(0, Math.round((s.at + LEAD) * 60))} durationInFrames={120} layout="none"><Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.volume} /></Sequence>)}
    </>
  );
}
