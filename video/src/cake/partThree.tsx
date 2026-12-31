/** Step 4 build, step 5 fix, the finished street */
import type React from "react";
import { PlayKey, Step } from "./partTwo";
import { Loop, Pill } from "./partOne";
import { Bg, C, Card, Chat, ClaudeIcon, Cross, Cursor, DEEP, GREEN, HOT, Halo, INK, LIME, Mine, NIGHT, Plate, Preview, SANS, Say, type Shot, Sprinkles, Tick, Toy, Txt, bump, clamp, glide, lerp, say, settle, spring } from "./kit";

type P = { t: number };
const W: React.CSSProperties = { position: "absolute", inset: 0 };

/* ---------------------------------------------------------------- step 4 */
export const S = { a: say("step 4"), say: say("say build it"), bi: say("say build it", 1), trick: say("and heres the trick"), no: say("claude doesnt build everything"), once: say("claude doesnt build everything", 4), st: say("first just the street"), ov: say("then the oven"), ck: say("then one single cake"), gr: say("it grows its a house"), ho: say("its a house and"), mv: say("and somebody moves in"), co: say("thats your first coin"), af: say("after every step"), pl: say("claude presses play"), chk: say("and checks it"), only: say("only then comes the"), nx: say("comes the next one", 2), bec: say("because if you ask"), all: say("you also get all"), bugs: say("all the bugs at once", 2) };
function BuildIt({ t }: P) {
  const sent = S.bi + 0.75;
  return (
    <Bg c={C.sky}>
      <Chat t={t} x={310} y={150} w={1300} h={780} typed="build it" from={S.bi - 0.05} to={S.bi + 0.45} sent={sent}>
        <div style={{ ...W, display: "flex", flexDirection: "column", padding: "50px 46px", fontFamily: SANS }}><Mine t={t} a={sent}><span style={{ fontSize: 64, fontWeight: 650 }}>build it</span></Mine></div>
        {t < sent + 0.1 && <div style={{ ...W, display: "grid", placeItems: "center", opacity: 1 - glide(t, sent - 0.15, sent + 0.1) }}><ClaudeIcon size={210} spin={t * 18} /></div>}
      </Chat>
    </Bg>
  );
}
function NotAll({ t }: P) {
  const f = Math.max(0, t - S.once + 0.05), items: [string, number, number, number][] = [["castle", 960, 330, 420], ["tower", 640, 400, 420], ["bakery", 1280, 420, 400], ["house", 800, 640, 360], ["candy", 1120, 650, 380], ["bus", 1430, 690, 330], ["cake2", 500, 690, 260]];
  return (
    <Bg c={C.lemon}>
      {items.map(([n, x, y, s], i) => <div key={n} style={{ ...W, transform: `translate(${(x - 960) * f * 2.2}px, ${1500 * f * f - 420 * f}px)` }}><Toy t={t} n={n} x={x} y={y + 60} s={s} a={S.trick - 0.25 + i * 0.05} rot={(i % 2 ? 1 : -1) * 90 * f} shadow={0} /></div>)}
      <Say t={t} show="Not everything / *at* *once.*" a={S.once} y={350} size={190} accent={HOT} />
    </Bg>
  );
}
const LIST: [string, string, number][] = [["Street", "land", S.st + 0.4], ["Oven", "bakery", S.ov + 0.3], ["One cake", "cake", S.ck + 0.35], ["It grows", "house", S.ho + 0.1], ["Moves in", "kid2", S.mv + 0.5], ["First coin", "coin", S.co + 0.55]];
function BuildList({ t }: P) {
  return (
    <Bg c={C.pink}>
      <Card x={80} y={120} w={1240} h={840} r={50}><Plate t={t} span="build" /><Preview /></Card>
      {LIST.map(([name, toy, a], i) => {
        const k = spring(t, a - 0.12), done = settle(t, a + 0.55, 0.5);
        return (
          <div key={name} style={{ position: "absolute", left: 1370, top: 120 + i * 142, width: 480, height: 124, borderRadius: 36, background: `rgba(255,255,255,${lerp(0.4, 1, clamp(k))})`, boxShadow: k > 0.1 ? "0 16px 30px -14px rgba(90,20,50,0.35)" : undefined, transform: `scale(${1 + 0.05 * bump(t, a - 0.1, 0.4)})` }}>
            <Txt x={34} y={32} size={48} weight={700} o={clamp(k * 1.5)} style={{ letterSpacing: "-0.045em" }}>{name}</Txt>
            <div style={{ position: "absolute", left: 356, top: 8, width: 108, height: 108 }}><div style={{ ...W, opacity: 1 - clamp(done * 3) }}><Toy t={t} n={toy} x={54} y={54} s={112} a={a - 0.1} shadow={0} still /></div><div style={{ position: "absolute", left: 24, top: 24, opacity: clamp(done * 3) }}><Tick size={60} k={done} /></div></div>
          </div>
        );
      })}
    </Bg>
  );
}
function CheckStep({ t }: P) {
  const go = glide(t, S.only - 0.05, S.nx + 0.3), x = lerp(0, -760, go);
  const tile = (i: number, n: string) => <div style={{ position: "absolute", left: 960 - 300 + i * 760 + x, top: 330, width: 600, height: 560, borderRadius: 70, background: "#fff", boxShadow: "0 40px 70px -30px rgba(50,15,45,0.3)", transform: `scale(${lerp(0.86, 1, i === 0 ? 1 - go : i === 1 ? go : 0)})` }}><Toy t={t} n={n} x={300} y={290} s={450} still /></div>;
  return (
    <Bg c={C.mint}>
      {tile(-1, "bakery")}{tile(0, "cake")}{tile(1, "house")}{tile(2, "tower")}
      <PlayKey t={t} a={S.pl + 0.2} x={1240 + x * 2} y={860} s={200 * spring(t, S.pl - 0.4) + 0.01} />
      <div style={{ position: "absolute", left: 610 + x, top: 280, transform: `scale(${spring(t, S.chk - 0.05)})` }}><Tick size={150} k={settle(t, S.chk, 0.6)} /></div>
      <Say t={t} show="After every step: *play.*" a={S.af} y={100} size={128} out={S.only - 0.15} />
      <Say t={t} show="Only then, the *next* one." a={S.only} y={100} size={128} />
    </Bg>
  );
}
const Bug = ({ s }: { s: number }) => <svg width={s} height={s} viewBox="0 0 100 100"><path d="M22 34 10 24M20 54H6M24 72 11 84M78 34 90 24M80 54H94M76 72 89 84" stroke={INK} strokeWidth={6} strokeLinecap="round" /><ellipse cx={50} cy={56} rx={30} ry={33} fill="#ff4a5e" /><circle cx={50} cy={26} r={17} fill={INK} /><path d="M50 26V88" stroke="#b81f38" strokeWidth={5} /><circle cx={37} cy={50} r={6} fill="#b81f38" /><circle cx={63} cy={50} r={6} fill="#b81f38" /><circle cx={38} cy={70} r={6} fill="#b81f38" /><circle cx={62} cy={70} r={6} fill="#b81f38" /><circle cx={43} cy={22} r={4} fill="#fff" /><circle cx={57} cy={22} r={4} fill="#fff" /></svg>;
function AllBugs({ t }: P) {
  return (
    <Bg c={C.lilac}>
      <Toy t={t} n="land" x={960} y={740} s={900} a={S.bec - 0.3} />
      <Toy t={t} n="castle" x={1140} y={520} s={440} a={S.bec + 0.35} from={0.3} /><Toy t={t} n="tower" x={800} y={510} s={440} a={S.bec + 0.45} from={0.3} /><Toy t={t} n="bakery" x={960} y={690} s={330} a={S.bec + 0.55} from={0.3} />
      {t > S.all && Array.from({ length: 34 }, (_, i) => {
        const a = S.all + 0.1 + i * 0.045, k = spring(t, a, 8, 7), an = i * 2.4, rnd = (m: number) => Math.abs(Math.sin((i + 1) * m) * 43758.5) % 1, x = 90 + ((i % 9) + rnd(12.99)) * 193, y = 330 + (Math.floor(i / 9) + rnd(78.23)) * 172, w = Math.sin(t * 13 + i);
        return k <= 0 ? null : <div key={i} style={{ position: "absolute", left: x - 60 + Math.sin(t * 1.7 + i) * 16, top: y - 60, transform: `scale(${k * (0.75 + (i % 3) * 0.2)}) rotate(${an * 57 + w * 7}deg)` }}><Bug s={120} /></div>;
      })}
      <Say t={t} show="All at once?" a={S.bec + 0.2} y={90} size={140} out={S.all - 0.1} />
      <Say t={t} show="All the *bugs* at once." p="all the bugs at once" y={90} size={140} accent={HOT} />
    </Bg>
  );
}

/* ---------------------------------------------------------------- step 5 */
export const F = { a: say("step 5 something"), so: say("something will still break"), here: say("here the second house"), dont: say("dont open the code"), just: say("just say what you see"), h: say("the houses are stacking"), own: say("give every cake its own"), spot: say("cake its own spot", 3), find: say("claude finds the mistake"), fix: say("fixes it"), play: say("and plays again"), al: say("and this works for almost"), q1: say("the coin is too small"), sm: say("the coin is too small", 4), q2: say("i dont know where"), q3: say("nothing happens when i"), s1: say("say the coin"), s2: say("say i dont"), s3: say("say nothing"), pl: say("talk like a player"), pr: say("not like a programmer") };
function BugFilm({ t }: P) { return <Bg c={C.pink}><Plate t={t} span="bug" /><Preview /><Pill x={960} y={960} k={spring(t, F.here + 1.5)} size={64}><Cross size={64} />Two houses, one spot</Pill></Bg>; }
function NoOpen({ t }: P) {
  const shut = glide(t, F.just - 0.45, F.just + 0.15), see = spring(t, F.just + 0.1);
  return (
    <Bg c={C.lemon}>
      <Card x={410} y={330} w={1100} h={620} r={44} style={{ background: NIGHT, transform: `translateY(${shut * 900}px) rotate(${shut * 8}deg)` }}>
        {[520, 760, 640, 420, 700, 560, 300].map((w, i) => <div key={i} style={{ position: "absolute", left: 80 + (i % 3) * 56, top: 70 + i * 70, width: w, height: 28, borderRadius: 14, background: ["#5b6590", "#8d6ad6", "#4c9f7d"][i % 3], opacity: 0.8 }} />)}
        <div style={{ position: "absolute", left: 450, top: 210 }}><Cross size={200} k={spring(t, F.dont + 0.25)} /></div>
      </Card>
      <Say t={t} show="Don't open the *code.*" p="dont open the code" y={120} size={140} accent={HOT} out={F.just - 0.3} />
      <Say t={t} show="Just say / what you *see.*" y={110} size={150} accent={HOT} />
      <div style={{ ...W, transform: `scale(${see})`, transformOrigin: "960px 760px" }}><svg width={620} height={380} viewBox="0 0 310 190" style={{ position: "absolute", left: 650, top: 560 }}><path d="M10 95Q155 -45 300 95Q155 235 10 95Z" fill="#fff" stroke={INK} strokeWidth={9} /><circle cx={155 + Math.sin(t * 5) * 26} cy={95} r={50} fill={GREEN} /><circle cx={155 + Math.sin(t * 5) * 30} cy={95} r={24} fill={INK} /><circle cx={166 + Math.sin(t * 5) * 30} cy={84} r={8} fill="#fff" /></svg></div>
    </Bg>
  );
}
function FixChat({ t }: P) {
  const m1 = F.own - 0.25, m2 = F.spot + 0.65, line = (a: number, txt: string) => { const k = spring(t, a); return t < a ? null : <div key={txt} style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 46, fontWeight: 620, letterSpacing: "-0.035em", opacity: clamp(k * 2), transform: `translateY(${(1 - k) * 34}px)` }}><Tick size={54} k={settle(t, a + 0.05, 0.5)} />{txt}</div>; };
  const z = 1, first = t < m1;
  return (
    <Bg c={C.sky}>
      <Chat t={t} x={lerp(360, 70, z)} y={120} w={lerp(1200, 820, z)} h={840} typed={first ? "The houses are stacking." : "Give every cake its own spot."} from={first ? F.h - 0.1 : F.own - 0.05} to={first ? F.h + 1.15 : F.spot + 0.35} sent={first ? m1 : m2}>
        <div style={{ ...W, display: "flex", flexDirection: "column", gap: 20, padding: "42px 40px", fontFamily: SANS }}>
          <Mine t={t} a={m1}>The houses are stacking.</Mine><Mine t={t} a={m2}>Give every cake its own spot.</Mine>
          <div style={{ marginTop: 26, display: "flex", flexDirection: "column", gap: 24 }}>{line(F.find + 0.35, "Found the mistake")}{line(F.fix + 0.1, "Fixed")}{line(F.play + 0.3, "Played again")}</div>
        </div>
      </Chat>
      <Card x={lerp(2000, 950, z)} y={120} w={900} h={840} r={50}><Plate t={t} span="fix" /><Preview /></Card>
    </Bg>
  );
}
const Bubble = ({ t, a, x, children }: P & { a: number; x: number; children: React.ReactNode }) => { const k = spring(t, a - 0.1); return <div style={{ position: "absolute", left: x, top: 120, width: 1920, display: "flex", justifyContent: "center", transform: `scale(${k})`, transformOrigin: "50% 100%" }}><div style={{ position: "relative", background: "#fff", borderRadius: 60, padding: "36px 64px 44px", fontFamily: SANS, fontWeight: 650, fontSize: 104, letterSpacing: "-0.05em", boxShadow: "0 30px 60px -24px rgba(50,15,45,0.35)" }}>{children}<div style={{ position: "absolute", left: "46%", bottom: -40, borderLeft: "30px solid transparent", borderRight: "50px solid transparent", borderTop: "54px solid #fff" }} /></div></div>; };
function Talk({ t }: P) {
  const x = (glide(t, F.s2 - 0.4, F.s2 + 0.35) + glide(t, F.s3 - 0.4, F.s3 + 0.35)) * -1920, big = spring(t, F.sm + 0.02), arrow = settle(t, F.q2 + 0.75, 0.7), push = F.q3 + 0.35, works = spring(t, F.q3 + 1.05);
  const walk = glide(t, F.q2 + 0.85, F.q2 + 1.9);
  return (
    <Bg c={C.pink}>
      <div style={{ ...W, width: 5760, transform: `translateX(${x}px)` }}>
        <div style={{ ...W, width: 1920, background: C.pink }} /><div style={{ position: "absolute", left: 1920, top: 0, bottom: 0, width: 1920, background: C.mint }} /><div style={{ position: "absolute", left: 3840, top: 0, bottom: 0, width: 1920, background: C.lemon }} />
        <Bubble t={t} a={F.q1} x={0}>The coin is too small</Bubble>
        <Toy t={t} n="kid1" x={700} y={760} s={520} a={F.al - 0.2} /><Halo x={1230} y={740} r={250} />
        <Toy t={t} n="coin" x={1230} y={740} s={lerp(90, 400, big)} a={F.al} rot={Math.sin(t * 3) * 6} />
        <Bubble t={t} a={F.q2} x={1920}>I don&apos;t know where to go</Bubble>
        <Toy t={t} n="land" x={2880} y={810} s={1050} still />
        <Toy t={t} n="bakery" x={3150} y={640} s={330} still />
        <svg width={1920} height={1080} style={{ position: "absolute", left: 1920, top: 0 }}><path d="M690 800C820 860 960 850 1090 760" fill="none" stroke="#fff" strokeWidth={30} strokeLinecap="round" strokeDasharray={480} strokeDashoffset={480 * (1 - arrow)} /><path d="M1040 728 1104 748 1094 814" fill="none" stroke="#fff" strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" opacity={clamp((arrow - 0.8) * 5)} /></svg>
        <Toy t={t} n="kid3" x={lerp(2600, 2990, walk)} y={lerp(670, 640, walk) - Math.abs(Math.sin(walk * 14)) * 24} s={260} still />
        <Bubble t={t} a={F.q3} x={3840}>Nothing happens when I click</Bubble>
        <PlayKey t={t} a={push} x={4560} y={720} s={330} />
        <Toy t={t} n="chef" x={5120} y={720 - Math.abs(Math.sin((t - F.q3 - 1.05) * 7)) * 60 * clamp(works)} s={440} a={F.s3} />
        <Sprinkles t={t} a={F.q3 + 1.1} x={5120} y={660} r={420} />
        <Cursor t={t} size={90} path={[[F.s3, 5000, 1000], [push, 4570, 740, true], [push + 0.7, 4570, 740, true]]} />
      </div>
      <Say t={t} show="Works for *almost* everything." a={F.al + 0.2} y={150} size={128} accent={HOT} out={F.s1 - 0.1} />
    </Bg>
  );
}
function Player({ t }: P) {
  const no = settle(t, F.pr + 0.3, 0.7);
  return (
    <Bg c={DEEP}>
      <Halo x={560} y={660} r={330} c="rgba(255,255,255,0.13)" k={spring(t, F.pl - 0.2)} /><Halo x={1360} y={660} r={330} c="rgba(255,255,255,0.13)" k={spring(t, F.pr - 0.3)} />
      <Toy t={t} n="kid2" x={560} y={690} s={560} a={F.pl - 0.15} shadow={0} />
      <Card x={1130} y={500} w={460} h={330} r={34} style={{ background: NIGHT, transform: `scale(${spring(t, F.pr - 0.2) * lerp(1, 0.92, no)}) rotate(${no * 5}deg)` }}>{[300, 220, 340, 180].map((w, i) => <div key={i} style={{ position: "absolute", left: 44 + (i % 2) * 30, top: 56 + i * 60, width: w, height: 22, borderRadius: 11, background: ["#5b6590", "#8d6ad6", "#4c9f7d"][i % 3] }} />)}</Card>
      <div style={{ position: "absolute", left: 760, top: 420, transform: `scale(${spring(t, F.pl + 0.6)})` }}><Tick size={130} k={settle(t, F.pl + 0.6, 0.5)} c="#39c46d" /></div>
      <div style={{ position: "absolute", left: 1530, top: 420 }}><Cross size={130} k={spring(t, F.pr + 0.45)} /></div>
      <Say t={t} show="Talk like a *player.*" p="talk like a player" y={110} size={140} color="#fff" accent={LIME} />
      <Txt x={260} y={960} w={600} align="center" size={56} color="#fff" o={clamp((t - F.pl - 0.3) * 4)}>Player</Txt><Txt x={1060} y={960} w={600} align="center" size={56} color="#9fc7ae" o={clamp((t - F.pr) * 4)}>Programmer</Txt>
    </Bg>
  );
}

/* ---------------------------------------------------------------- the street */
export const T = { a: say("and this is cake street"), c: say("this is cake street", 2), s: say("a strawberry cake becomes"), sh: say("a small house a", 2), ch: say("a chocolate cake becomes"), cht: say("becomes a tower", 2), w: say("and the wedding cake"), wc: say("becomes a castle", 2), r: say("every house pays rent"), o: say("rent buys a bigger oven", 4) };
function Town({ t }: P) {
  const z = glide(t, T.s - 0.6, T.s + 0.35);
  const row = (i: number, a: number, b: number, from: string, to: string) => {
    const k = settle(t, a - 0.1, 0.9);
    return (
      <div key={i} style={{ position: "absolute", left: 1390, top: 90 + i * 230, width: 460, height: 206, borderRadius: 46, background: "#fff", boxShadow: "0 18px 34px -16px rgba(60,20,50,0.35)", transform: `translateX(${(1 - k) * 640}px)` }}>
        <Toy t={t} n={from} x={108} y={104} s={170} still shadow={0} />
        <svg width={90} height={60} viewBox="0 0 90 60" style={{ position: "absolute", left: 192, top: 74 }}><path d="M8 30H74M54 10 76 30 54 50" fill="none" stroke={INK} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" opacity={clamp((t - b + 0.3) * 5)} /></svg>
        <Toy t={t} n={to} x={360} y={98} s={196} a={b - 0.1} from={0.2} shadow={0} still />
      </div>
    );
  };
  return (
    <Bg c={C.mint}>
      <Card x={lerp(0, 70, z)} y={lerp(0, 90, z)} w={lerp(1920, 1270, z)} h={lerp(1080, 896, z)} r={50 * z}><Plate t={t} span="town" /><Preview /></Card>
      <Pill x={lerp(960, 705, z)} y={lerp(930, 210, z)} k={spring(t, T.c - 0.1) * (1 - z)} size={120}>Cake Street</Pill>
      {row(0, T.s, T.sh, "cake", "house")}{row(1, T.ch, T.cht, "cake2", "tower")}{row(2, T.w, T.wc, "cake3", "castle")}{row(3, T.r, T.o, "coin", "bakery")}
    </Bg>
  );
}

export const THREE: Shot[] = [
  { a: S.a - 0.3, C: ({ t }) => <Step t={t} n={4} a={S.a} title="Build / *it*" ta={S.a + 0.25} c={C.pink} ts={620} toy={<Toy t={t} n="bakery" x={310} y={290} s={600} a={S.a + 0.15} />} />, tr: "left", d: 0.6 },
  { a: S.say - 0.05, C: BuildIt, tr: "up", d: 0.6 },
  { a: S.trick - 0.05, C: NotAll, tr: "left", d: 0.7 },
  { a: S.st - 0.35, C: BuildList, tr: "up" },
  { a: S.af - 0.1, C: CheckStep, tr: "left" },
  { a: S.bec - 0.25, C: AllBugs, tr: "up" },
  { a: F.a - 0.3, C: ({ t }) => <Step t={t} n={5} a={F.a} title="Something / *breaks*" ta={F.a + 0.35} c={C.lemon} ts={560} toy={<><Toy t={t} n="house" x={420} y={390} s={390} a={F.a + 0.2} /><Toy t={t} n="house" x={465} y={165} s={390} a={F.a + 0.75} rot={9} shadow={0} /></>} />, tr: "left", d: 0.6 },
  { a: F.here - 0.45, C: BugFilm, tr: "zoom" },
  { a: F.dont - 0.1, C: NoOpen, tr: "up", d: 0.7 },
  { a: F.h - 0.35, C: FixChat, tr: "left" },
  { a: F.al - 0.2, C: Talk, tr: "up", d: 0.7 },
  { a: F.pl - 0.25, C: Player, tr: "up" },
  { a: T.a - 0.25, C: Town, tr: "zoom", d: 0.9 },
];
export { Loop };
