/** Step 5 fix, with and without the file, publish, your own, Risebrick and the ending */
import type React from "react";
import { at, Cam, Real, track, typed } from "../host/kit";
import { Bg, bump, C, Card, clamp, Cross, Cursor, DEEP, glide, GREEN, Halo, HOT, INK, lerp, Lift, LIME, Mark, NIGHT, SANS, SERIF, settle, type Shot, spring, Sprinkles, Tick, Toy as CakeToy, Txt } from "../cake/kit";
import { Bubble, Foot, Full, iOf, LAST, Loud, MINE, No, Note, Num, type P, Say, say, SkillFile, Spoken, Step, Tag, Toy, WORDS } from "./kit";
import { Letter } from "./partTwo";

/* ---------------------------------------------------------------- step 5 */
const V = { a: say("step 5 something will") - 0.1, some: say("something will still break", 1), photo: say("here the house was") - 0.25, front: say("right in front of the cat"), moved: say("so claude moved the house") - 0.1, beam: say("and theres a beam of light") - 0.15, fol: say("claude followed it like"), thr: say("straight through the leaves"), cr: [0, 1, 2].map((i) => say("crunch crunch crunch", i)), now: say("so now it goes around") - 0.1, last: say("it only found that") - 0.12 };
const Five = ({ t }: P) => <Step t={t} n={5} a={V.a - 0.1} show="Something / *will* *break*" p="something will still break" c={C.mint} y={130}><Toy t={t} n="hidden" x={1310} y={770} w={920} a={V.some} from={0.3} rot={3 * Math.sin((t - V.some) * 24) * Math.exp(-Math.max(0, t - V.some) * 3)} /></Step>;
function Photo({ t }: P) {
  const k = spring(t, V.photo + 0.05, 8, 7), fl = bump(t, V.photo + 0.1, 0.3);
  return (
    <Bg c={NIGHT}>
      <div style={{ position: "absolute", left: 280, top: 70, width: 1360, height: 850, background: "#fff", borderRadius: 30, boxShadow: "0 60px 110px -20px rgba(0,0,0,0.7)", transform: `rotate(${lerp(-14, -2.5, k)}deg) scale(${k})` }}><div style={{ position: "absolute", left: 28, right: 28, top: 28, height: 720, overflow: "hidden", borderRadius: 14 }}><Foot n="photo" t={t} /></div><Txt x={44} y={766} size={44} weight={650}>What Claude saw</Txt></div>
      {fl > 0 && <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: fl * 0.7 }} />}
      <Tag t={t} a={V.front - 0.1} x={1240} y={930} size={64} bg="#ff4a5e" c="#fff"><Cross size={66} c="#c2213a" />The house hides the cat</Tag>
    </Bg>
  );
}
const Fixed = ({ t }: P) => (
  <>
    <Full t={t} n="moved" a={0} b={V.beam} note={MINE}><Tag t={t} a={say("moved the house and") + 0.65} x={960} y={940} size={66}><Tick size={70} k={settle(t, say("moved the house and") + 0.9, 0.5)} />Now you see it</Tag></Full>
    <Full t={t} n="shine" a={V.beam} b={1e9} note={MINE}><Tag t={t} a={say("shows new players the", 1)} b={V.fol - 0.3} x={960} y={940} size={62}>The light shows you the way</Tag><Tag t={t} a={V.fol} b={V.thr - 0.3} x={960} y={940} size={62}>Claude tries it like a new player</Tag>
      {V.cr.map((a, i) => t < (V.cr[i + 1] ?? 1e9) ? <Loud key={i} t={t} a={a - 0.03} x={[560, 1330, 600][i]} y={[620, 470, 400][i]} s={210}>Crunch</Loud> : null)}
      <Tag t={t} a={V.now + 0.8} x={960} y={940} size={62}><Tick size={66} k={settle(t, V.now + 1.05, 0.5)} />Now it goes around the leaves</Tag></Full>
  </>
);
const L = { bec: say("because of my last message"), i0: iOf("keep going until everything"), i1: iOf("then play it once yourself and"), i2: iOf("if you only take one"), take: say("take that message"), dont: say("dont open the code") - 0.25 }, KEEP = WORDS[L.i0].s;
const LastMessage = ({ t }: P) => (
  <Bg c={DEEP}>
    <Say t={t} show="It only *found* that" p="it only found that" y={420} size={190} color="#fff" accent={LIME} out={L.bec - 0.12} /><Say t={t} show="because of my / *last* *message*" p="because of my last message" y={320} size={190} color="#fff" accent={LIME} out={KEEP - 0.6} />
    <Toy t={t} n="boywave" x={230} y={790} w={290} a={KEEP - 0.35} shadow={0} />
    <Letter t={t} a={KEEP - 0.35} size={88} h={680}><div><Spoken t={t} from={L.i0} n={L.i1 - L.i0} /></div><div><Spoken t={t} from={L.i1} n={L.i2 - L.i1} mark={[[1, 4], [6, 9]]} /></div></Letter>
    <Tag t={t} a={L.take} x={1115} y={962} size={76} bg={LIME}>Copy this one</Tag>
  </Bg>
);

/* ---------------------------------------------------------------- talk like a player */
const Y = { just: say("just say what you see"), coin: say("say the coin is") - 0.2, co: say("the coin is too small"), sm: say("the coin is too small", 4), lost: say("say i dont know") - 0.15, lo: say("i dont know where to"), pl: say("talk like a player") - 0.25, p: say("talk like a player", 3), no: say("not like a programmer") };
const CODE = [[380, 0], [620, 1], [540, 1], [300, 2], [700, 2], [460, 1], [220, 0]] as const, Lines = ({ s = 1 }: { s?: number }) => <>{CODE.map(([w, i], q) => <div key={q} style={{ position: "absolute", left: (64 + i * 54) * s, top: (64 + q * 62) * s, width: w * s, height: 26 * s, borderRadius: 14 * s, background: ["#8d6ad6", "#5b6590", "#4c9f7d"][q % 3] }} />)}</>;
function Code({ t }: P) {
  const f = Math.max(0, t - Y.just + 0.35);
  return (
    <Bg c={C.lemon}>
      <Say t={t} show="Don't open *the* *code*" p="dont open the code" y={100} size={170} accent={HOT} out={Y.just - 0.3} /><Say t={t} show="Just say what you *see*" p="just say what you see" y={100} size={170} accent={HOT} />
      <Halo x={960} y={690} r={350} k={spring(t, Y.just - 0.1)} />
      <div style={{ position: "absolute", left: 510, top: 400, width: 900, height: 540, borderRadius: 50, background: NIGHT, overflow: "hidden", boxShadow: "0 50px 90px -30px rgba(60,40,0,0.5)", transform: `translateY(${(1 - settle(t, L.dont, 1)) * 700 + 1500 * f * f}px) rotate(${22 * f * f}deg)` }}><Lines /></div>
      <Toy t={t} n="cat" x={1330} y={810} w={720} a={Y.just + 0.1} /><Toy t={t} n="boywave" x={730} y={740} w={390} a={Y.just - 0.05} />
    </Bg>
  );
}
const TooSmall = ({ t }: P) => {
  const big = spring(t, Y.sm + 0.75);
  return <Bg c={C.pink}><Halo x={1350} y={700} r={320} /><Toy t={t} n="boywave" x={560} y={730} w={410} a={Y.coin + 0.05} /><CakeToy t={t} n="coin" x={1350} y={700} s={lerp(120, 480, big)} a={Y.coin + 0.3} /><Sprinkles t={t} a={Y.sm + 0.8} x={1350} y={700} r={430} /><Bubble t={t} a={Y.co - 0.12} x={860} y={250} size={118}>The coin is too small</Bubble></Bg>;
};
const Lost = ({ t }: P) => (
  <Bg c={C.sky}>
    <Halo x={1420} y={720} r={310} /><Toy t={t} n="boywave" x={560} y={730} w={410} a={Y.lost + 0.05} /><Toy t={t} n="stand" x={1420} y={720} w={500} a={Y.lost + 0.3} />
    <svg width={420} height={140} viewBox="0 0 420 140" style={{ position: "absolute", left: 760, top: 670, clipPath: `inset(-20px ${(100 - 106 * glide(t, Y.lo + 0.7, Y.lo + 1.3)).toFixed(1)}% -20px 0)` }}><path d="M20 70H380M316 6L388 70L316 134" fill="none" stroke={HOT} strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" /></svg>
    <Bubble t={t} a={Y.lo - 0.12} x={900} y={250} size={118}>I don&apos;t know where to go</Bubble>
  </Bg>
);
const Player = ({ t }: P) => (
  <Bg c={C.lilac}>
    <Say t={t} show="Talk like a *player*" p="talk like a player" y={100} size={180} accent={HOT} />
    <div style={{ position: "absolute", left: 230, top: 370, width: 680, height: 590, borderRadius: 80, background: "#fff", boxShadow: "0 40px 70px -30px rgba(60,30,90,0.4)", transform: `scale(${spring(t, Y.p - 0.4)}) rotate(-3deg)` }}><Toy t={t} n="boywave" x={340} y={300} w={360} a={Y.p - 0.25} shadow={0} /><div style={{ position: "absolute", right: -34, top: -34 }}><Tick size={150} k={spring(t, Y.p + 0.1)} /></div></div>
    <div style={{ position: "absolute", left: 1010, top: 370, width: 680, height: 590, borderRadius: 80, background: NIGHT, transform: `scale(${spring(t, Y.no - 0.1)}) rotate(3deg)` }}><div style={{ position: "absolute", inset: 0, borderRadius: 80, overflow: "hidden", opacity: 0.8 }}><Lines s={0.78} /></div><div style={{ position: "absolute", right: -34, top: -34 }}><Cross size={150} k={spring(t, Y.no + 0.3)} /></div></div>
  </Bg>
);

/* ---------------------------------------------------------------- with and without the file */
const M = { cmp: say("i also sent the same") - 0.25, wo: say("without the file and"), good: say("and honestly that game") - 0.15, dark: say("youre a mouse in") - 0.25, eye: say("the cat opens one eye", 2), buy: say("but there was nothing to") - 0.12, not: say("nothing to buy"), sav: say("nothing got saved"), wit: say("with the file you") - 0.25, keep: say("you keep your coins"), rea: say("a reason to come"), prom: say("now what i cant promise") - 0.2 };
const Same = ({ t }: P) => (
  <Bg c={C.cream}>
    <Say t={t} show="The same *3* *messages*" p="the same three messages" y={90} size={160} accent={HOT} />
    {[0, 1].map((i) => <div key={i} style={{ position: "absolute", left: i ? 1000 : 160, top: 330, width: 760, height: 660, borderRadius: 80, background: i ? INK : C.pink, boxShadow: "0 40px 70px -30px rgba(90,60,20,0.4)", transform: `scale(${spring(t, M.cmp + 0.25 + i * 0.14)}) rotate(${i ? 2 : -2}deg)` }}><div style={{ position: "absolute", left: 242, top: 56, opacity: i ? 0.22 : 1, transform: "rotate(-4deg)" }}><SkillFile s={0.82} /></div>{i > 0 && <div style={{ position: "absolute", left: 280, top: 140 }}><Cross size={200} k={spring(t, M.wo)} /></div>}<Txt x={0} w={760} y={510} align="center" size={78} weight={680} color={i ? "#fff" : INK} style={{ letterSpacing: "-0.055em" }}>{i ? "Without the file" : "With the file"}</Txt></div>)}
  </Bg>
);
const Mouse = ({ t }: P) => <Full t={t} n="dark" a={0} b={1e9} note="The game without the file. My light and character"><Tag t={t} a={M.good + 0.35} b={M.dark + 0.6} x={960} y={930} size={84} bg={LIME}>Also a good game</Tag><Tag t={t} a={M.eye} x={960} y={930} size={66}>One eye is open</Tag></Full>;
function Without({ t }: P) {
  const gone = M.sav + 0.2, n = Math.round(94 * clamp(1 - (t - gone) / 0.6)), row = (s: string, a: number, y: number) => { const k = spring(t, a - 0.05); return <div style={{ position: "absolute", left: 150, top: y, display: "flex", alignItems: "center", gap: 40, fontSize: 118, fontWeight: 680, letterSpacing: "-0.055em", color: "#fff", whiteSpace: "nowrap", opacity: clamp(k * 2), transform: `translateX(${(1 - k) * -200}px)` }}><No s={118} k={k} c="#ff4a5e" />{s}</div>; };
  return (
    <Bg c={NIGHT}>
      <Tag t={t} a={M.buy + 0.15} x={390} y={200} size={56} bg="#262938" c="#fff">Without the file</Tag>
      {row("Nothing to buy", M.not, 390)}{row("Nothing saved", M.sav, 610)}
      <div style={{ opacity: 1 - 0.7 * glide(t, gone, gone + 0.6) }}><CakeToy t={t} n="coin" x={1480} y={430} s={420} a={M.buy + 0.3} shadow={0} /></div>
      <Txt x={1180} w={600} y={690} align="center" size={230} weight={700} color="#fff" o={clamp((t - M.buy - 0.5) * 5)} style={{ letterSpacing: "-0.07em", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{n}</Txt>
    </Bg>
  );
}
function With({ t }: P) {
  const m = Math.round(94 * settle(t, M.keep - 0.1, 0.9));
  return (
    <Bg c={C.mint}>
      <Tag t={t} a={M.wit + 0.15} x={960} y={130} size={56} bg={INK} c="#fff">With the file</Tag>
      <Halo x={960} y={480} r={300} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 290, display: "flex", justifyContent: "center", alignItems: "center", gap: 50, transform: `scale(${spring(t, M.keep - 0.25)})` }}><div style={{ position: "relative", width: 330, height: 360 }}><CakeToy t={t} n="coin" x={165} y={180} s={390} still /></div><div style={{ fontSize: 340, fontWeight: 700, letterSpacing: "-0.075em", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{m}</div></div>
      <Tag t={t} a={M.keep + 0.7} x={1500} y={300} size={58} rot={6}><Tick size={62} k={settle(t, M.keep + 0.9, 0.5)} />Saved</Tag>
      <Say t={t} show="A reason to *come* *back*" a={M.rea} y={800} size={160} accent={HOT} />
      <Sprinkles t={t} a={M.keep + 0.2} x={960} y={480} r={620} />
    </Bg>
  );
}

/* ---------------------------------------------------------------- what I cannot promise, publish */
const U = { my: say("my own test version"), real: say("not in the real one"), bef: say("so before you publish it") - 0.1, me: say("play it yourself and then play"), fr: say("play it with one friend"), hap: say("when youre happy click") - 0.25, file: say("click file then publish", 1), pub: say("click file then publish", 3), open: say("make it public and"), snd: say("send your friends the link"), own: say("and if you want your own") - 0.25 };
const Honest = ({ t }: P) => <Full t={t} n="me3" a={0} b={1e9}>{([["Tested in my own version of Studio", U.my, "#fff"], ["Not in the real Roblox Studio", U.real, C.lemon]] as const).map(([s, a, c], i) => { const k = spring(t, a - 0.1); return <div key={s} style={{ position: "absolute", left: 90, top: 730 + i * 136, height: 114, borderRadius: 42, background: c, color: INK, display: "flex", alignItems: "center", padding: "0 48px 6px", fontFamily: SANS, fontSize: 56, fontWeight: 660, letterSpacing: "-0.045em", boxShadow: "0 24px 50px -14px rgba(20,40,20,0.5)", transformOrigin: "0 50%", transform: `scale(${k})` }}>{s}</div>; })}</Full>;
function Before({ t }: P) {
  const z = glide(t, U.fr - 0.35, U.fr + 0.3);
  return (
    <Bg c={C.lilac}>
      <Say t={t} show="Before you / *publish* it" p="before you publish it" y={320} size={200} accent={HOT} out={U.me - 0.25} /><Say t={t} show="First, play it *yourself*" a={U.me - 0.05} y={90} size={160} accent={HOT} out={U.fr - 0.12} /><Say t={t} show="Then with *one* *friend*" a={U.fr} y={90} size={160} accent={HOT} />
      <Halo x={960} y={690} r={360} k={spring(t, U.me - 0.1)} />
      <Toy t={t} n="boywave" x={lerp(960, 690, z)} y={680} w={440} a={U.me - 0.1} /><Toy t={t} n="friend" x={1240} y={680} w={440} a={U.fr - 0.05} />
    </Bg>
  );
}
function Publish({ t }: P) {
  const c = track(t, [[0, [960, 540, 0.96]], [U.file - 0.35, [640, 350, 1.55], 0.8], [U.open - 0.35, [960, 540, 0.96], 0.9]]), Q = (x: number, y: number) => at(c, x, y), mn = spring(t, U.file + 0.36) * (1 - glide(t, U.open - 0.5, U.open - 0.3));
  return (
    <Bg c={C.sky}>
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${(1 - settle(t, U.hap - 0.2, 1.1)) * 900}px)` }}><Cam c={c}>
        <Card x={80} y={40} w={1760} h={1000} r={30} style={{ background: "#191a1f" }}><div style={{ position: "absolute", left: 24, top: 0, height: 66, display: "flex", alignItems: "center", gap: 8, color: "#fff", fontFamily: SANS, fontSize: 32, fontWeight: 560, letterSpacing: "-0.02em" }}>{["File", "Edit", "View", "Window"].map((n, i) => <span key={n} style={{ padding: "5px 18px 7px", borderRadius: 12, background: i === 0 && mn > 0.05 ? "#4a7dff" : "transparent" }}>{n}</span>)}</div><Real n="real/toolbar.png" x={0} y={66} w={1760} h={124.7} /><div style={{ position: "absolute", left: 0, right: 0, top: 191, bottom: 0, overflow: "hidden" }}><Real n="real/street.jpg" x={0} y={-60} w={1760} h={990} /></div></Card>
        {mn > 0.01 && <div style={{ position: "absolute", left: 104, top: 112, width: 500, borderRadius: 28, background: "#fff", boxShadow: "0 40px 80px rgba(0,0,0,0.5)", color: INK, fontFamily: SANS, fontSize: 42, fontWeight: 640, letterSpacing: "-0.035em", padding: "14px 0", transformOrigin: "0 0", transform: `scale(${mn})` }}>{["Save to File", "Save to Roblox", "Publish to Roblox"].map((n, i) => <div key={n} style={{ padding: "13px 34px 17px", background: i === 2 && t > U.pub + 0.3 ? LIME : "transparent" }}>{n}</div>)}</div>}
      </Cam></div>
      <Note x={1330} y={1024}><span style={{ opacity: 0.75 }}>Studio pictures: Roblox Creator Docs, CC BY 4.0</span></Note>
      <Tag t={t} a={U.open} x={960} y={430} size={96}><Tick size={100} k={settle(t, U.open + 0.25, 0.5)} />Make it public</Tag><Tag t={t} a={U.snd} x={960} y={650} size={96} bg={LIME}><Tick size={100} k={settle(t, U.snd + 0.25, 0.5)} />Send your friends the link</Tag>
      <Cursor t={t} size={80} path={[[U.hap + 0.4, 1300, 960], [U.file + 0.3, Q(144, 74)[0], Q(144, 74)[1], true], [U.pub + 0.55, Q(420, 306)[0], Q(420, 306)[1], true], [U.open - 0.6, Q(420, 306)[0], Q(420, 306)[1]]]} />
    </Bg>
  );
}

/* ---------------------------------------------------------------- change two things */
const O = { your: say("if you want your own", 2), take: say("take my first message"), two: say("change two things"), who: say("whos sleeping and what"), steal: say("what youre stealing maybe"), dr: say("a dragon and you"), gold: say("its gold or", 1), te: say("your teacher and you", 1), ph: say("your phone back", 1), five: say("now that was five") - 0.25 };
const Slot = ({ t, w, list, on, c }: P & { w: number; list: [string, number][]; on: number; c: string }) => { let i = 0; while (i + 1 < list.length && t >= list[i + 1][1]) i++; const k = i ? spring(t, list[i][1]) : 1, h = 1 + 0.1 * bump(t, on, 0.4); return <span style={{ position: "relative", display: "inline-block", width: w, height: 150, verticalAlign: "bottom", margin: "0 14px" }}><span style={{ position: "absolute", inset: "2px 0 0", borderRadius: 44, background: c, transform: `scale(${h})` }} /><span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, fontSize: 142, letterSpacing: "-0.02em", color: INK, transform: `scale(${lerp(0.5, 1, k)})`, whiteSpace: "nowrap", paddingBottom: 14 }}>{list[i][0]}</span></span>; };
const Yours = ({ t }: P) => (
  <Bg c={C.pink}>
    <Say t={t} show="Want your *own?*" a={O.your} y={90} size={170} accent={HOT} out={O.two - 0.3} /><Say t={t} show="Change *two* *things*" p="change two things" y={90} size={170} accent={HOT} />
    <Card x={170} y={340} w={1580} h={620} r={80} style={{ transform: `translateY(${(1 - settle(t, O.take - 0.15, 1)) * 760}px)` }}><div style={{ position: "absolute", left: 90, top: 70, fontFamily: SANS, color: INK, fontSize: 112, lineHeight: "160px", fontWeight: 680, letterSpacing: "-0.055em", whiteSpace: "nowrap" }}><div>You sneak past</div><div>a sleeping<Slot t={t} w={450} c={C.lemon} on={O.who} list={[["cat", 0], ["dragon", O.dr], ["teacher", O.te]]} /></div><div>and steal<Slot t={t} w={680} c={C.mint} on={O.steal} list={[["a fish", 0], ["its gold", O.gold], ["your phone", O.ph]]} /></div></div></Card>
  </Bg>
);

/* ---------------------------------------------------------------- Risebrick */
const Z = { five: say("now that was five", 3), w: say("with risebrick it will"), one: say("it will be one", 3), ty: say("you type your sentence"), its: say("its not out yet"), early: say("but you already know") - 0.2, get: say("get the skill and youre"), list: say("on the list risebrickcom", 2), url: say("risebrickcom slash skill"), tell: say("and tell me in the comments") - 0.2, what: say("what should i steal next"), end: say("because i think im done") - 0.3 };
const COL = [C.lemon, C.sky, C.lilac, C.mint, C.pink], NAMES = ["Skill", "Connect", "Message", "Build", "Fix"];
function FiveToOne({ t }: P) {
  const m = glide(t, Z.w - 0.15, Z.w + 0.6), k = spring(t, Z.w + 0.45);
  return (
    <Bg c={NIGHT}>
      <Say t={t} show="Five steps" a={Z.five - 0.1} y={120} size={170} color="#fff" out={Z.w - 0.2} />
      {NAMES.map((n, i) => <div key={n} style={{ position: "absolute", left: 960 - 165 + (i - 2) * 356 * (1 - m), top: 400, width: 330, height: 400, borderRadius: 64, background: COL[i], transform: `translateY(${Math.sin(t * 2 + i) * 6}px) scale(${spring(t, O.five + 0.2 + i * 0.13) * (1 - 0.55 * m)}) rotate(${(i - 2) * 9 * m}deg)`, opacity: 1 - glide(t, Z.w + 0.42, Z.w + 0.6) }}><div style={{ position: "absolute", left: 0, right: 0, top: 40, textAlign: "center", fontSize: 210, lineHeight: 1, fontWeight: 700, letterSpacing: "-0.06em" }}>{i + 1}</div><div style={{ position: "absolute", left: 0, right: 0, bottom: 38, textAlign: "center", fontSize: 56, fontWeight: 660, letterSpacing: "-0.045em" }}>{n}</div></div>)}
      <div style={{ position: "absolute", left: 960 - 260, top: 210, transform: `scale(${k})` }}><Mark w={520} /></div>
      <Say t={t} show="With Risebrick: *one*" a={Z.w + 0.35} y={760} size={180} color="#fff" accent={LIME} />
      <Tag t={t} a={Z.one + 0.2} x={960} y={1010} size={42} bg="#262938" c="#fff">Planned, not out yet</Tag>
    </Bg>
  );
}
function Machine({ t }: P) {
  const G = [["Plan", say("it makes the plan", 3)], ["Map", say("builds the map writes", 2)], ["Scripts", say("writes the scripts tests", 2)], ["Test", say("tests the game and")], ["Roblox", say("puts it on roblox", 3)]] as const, go = G[0][1] - 0.6, off = glide(t, Z.its - 0.35, Z.its + 0.1);
  return (
    <Bg c={C.cream}>
      <div style={{ position: "absolute", left: 130, top: 76, display: "flex", alignItems: "center", gap: 24 }}><Mark w={104} /><span style={{ fontFamily: "Montserrat", fontWeight: 900, fontSize: 76, letterSpacing: "-0.05em" }}>risebrick</span></div>
      <Txt x={1290} y={104} w={500} align="right" size={38} color="#8d7f6b">Planned, not out yet</Txt>
      <Card x={130} y={236} w={1660} h={200} r={60} style={{ display: "flex", alignItems: "center", padding: "0 40px 0 60px", boxSizing: "border-box", fontFamily: SANS, color: INK, fontSize: 68, fontWeight: 620, letterSpacing: "-0.05em", whiteSpace: "nowrap" }}><span>{typed("Steal a fish from a giant sleeping cat", t, Z.ty + 0.05, go - 0.2)}</span><span style={{ width: 6, height: 80, background: HOT, marginLeft: 6, opacity: t < go ? 1 : 0 }} /><div style={{ marginLeft: "auto", width: 124, height: 124, borderRadius: 40, background: LIME, display: "grid", placeItems: "center", transform: `scale(${1 - 0.18 * bump(t, go - 0.1, 0.3)})` }}><svg width={62} height={62} viewBox="0 0 24 24" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="M12 20V5M5 11.500 12 4.500l7 7" /></svg></div></Card>
      {G.map(([name, a], i) => { const k = spring(t, a - 0.12), d = settle(t, a + 0.35, 0.5), T = { t, a: a - 0.05, from: 0.2, shadow: 0 }; return <div key={name} style={{ position: "absolute", left: 130 + i * 336, top: 510, width: 316, height: 450, borderRadius: 60, background: "rgba(120,90,40,0.1)" }}>{k > 0.01 && <div style={{ position: "absolute", inset: 0, borderRadius: 60, background: COL[i], boxShadow: "0 30px 50px -26px rgba(90,60,20,0.5)", transform: `scale(${k})` }}>
        {i === 0 && [0, 1, 2].map((q) => <div key={q} style={{ position: "absolute", left: 50, top: 60 + q * 78, display: "flex", gap: 18, alignItems: "center" }}><Tick size={52} k={settle(t, a + 0.1 + q * 0.13, 0.4)} /><div style={{ width: [140, 100, 124][q], height: 24, borderRadius: 12, background: "rgba(60,45,10,0.25)" }} /></div>)}
        {i === 1 && <Toy {...T} n="house" x={158} y={178} w={250} />}
        {i === 2 && [170, 200, 130, 180, 110].map((w, q) => <div key={q} style={{ position: "absolute", left: 54, top: 62 + q * 48, width: w * settle(t, a + q * 0.08, 0.5), height: 26, borderRadius: 13, background: ["#8d6ad6", HOT, "#4c9f7d"][q % 3] }} />)}
        {i === 3 && <Toy {...T} n="boysneak" x={158} y={176} w={180} />}{i === 4 && <Toy {...T} n="catup" x={158} y={180} w={280} />}
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 38, display: "flex", justifyContent: "center", alignItems: "center", gap: 14, fontSize: 54, fontWeight: 680, letterSpacing: "-0.05em" }}><Tick size={48} k={d} />{name}</div>
      </div>}</div>; })}
      {off > 0 && <div style={{ position: "absolute", inset: 0, background: C.cream, opacity: off * 0.8 }} />}
      {t > Z.its - 0.1 && <div style={{ position: "absolute", left: 0, right: 0, top: 370, display: "grid", placeItems: "center" }}><div style={{ transform: `rotate(-5deg) scale(${lerp(1.9, 1, settle(t, Z.its - 0.02, 0.45))})`, opacity: clamp((t - Z.its + 0.08) * 9), background: INK, borderRadius: 60, padding: "34px 90px 56px", color: LIME, fontSize: 220, lineHeight: 1, fontWeight: 700, letterSpacing: "-0.065em" }}>Not out yet</div></div>}
    </Bg>
  );
}
const Early = ({ t }: P) => (
  <Bg c={DEEP}>
    <Say t={t} show="Get in *early*" a={Z.early + 0.35} y={90} size={190} color="#fff" accent={LIME} />
    <Lift style={{ left: 440, top: 340, transform: `scale(${spring(t, Z.early + 0.5)}) rotate(-6deg)` }}><SkillFile s={1.02} /></Lift>
    <svg width={260} height={100} viewBox="0 0 260 100" style={{ position: "absolute", left: 850, top: 520 }}><path d="M14 50H230M184 10 234 50 184 90" fill="none" stroke={LIME} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={420} strokeDashoffset={420 * (1 - settle(t, Z.get + 0.55, 0.7))} opacity={t > Z.get + 0.56 ? 1 : 0} /></svg>
    <div style={{ position: "absolute", left: 1170, top: 390, transform: `scale(${spring(t, Z.list - 0.2)}) rotate(4deg)`, width: 360, height: 360, borderRadius: 90, background: "#fff", display: "grid", placeItems: "center" }}><Mark w={220} /><div style={{ position: "absolute", right: -44, top: -44 }}><Tick size={124} k={spring(t, Z.list + 0.15)} /></div></div>
    <Tag t={t} a={Z.url - 0.35} x={960} y={920} bg={LIME} size={112}>risebrick.com/skill</Tag>
  </Bg>
);

/* ---------------------------------------------------------------- the end */
const HOLD = LAST + 1.7;
function Tell({ t }: P) {
  const n = typed("Steal the ", t, Z.what + 0.35, Z.what + 0.8), ideas = ["moon", "cookies", "crown"], j = Math.min(2, Math.floor(Math.max(0, t - Z.what - 0.85) / 0.55));
  return (
    <Bg c={C.lemon}>
      <Say t={t} show="Tell me in / *the* *comments*" p="tell me in the comments" y={210} size={180} accent={HOT} out={Z.what - 0.12} /><Say t={t} show="What should I / *steal* next?" p="what should i steal next" y={210} size={180} accent={HOT} />
      <Card x={320} y={690} w={1280} h={190} r={95} style={{ transform: `translateY(${(1 - settle(t, Z.tell + 0.25, 1)) * 500}px)`, display: "flex", alignItems: "center", gap: 36, padding: "0 60px 0 34px", boxSizing: "border-box", fontFamily: SANS, color: INK, fontSize: 70, fontWeight: 620, letterSpacing: "-0.05em", whiteSpace: "nowrap" }}><div style={{ width: 126, height: 126, borderRadius: 63, background: C.sky, overflow: "hidden", position: "relative", flexShrink: 0 }}><Toy t={t} n="friend" x={63} y={92} w={150} still shadow={0} /></div><span style={{ color: n ? INK : "#a498a0", whiteSpace: "pre" }}>{n || "Add a comment"}{t > Z.what + 0.85 && <b style={{ color: HOT }}>{ideas[j]}</b>}</span></Card>
    </Bg>
  );
}
const Wake = ({ t }: P) => <Full t={t} n="last" a={0} b={1e9} />;
const Out = ({ t }: P) => (
  <Bg c={NIGHT}>
    <div style={{ position: "absolute", left: 0, right: 0, top: 270, display: "flex", justifyContent: "center", alignItems: "center", gap: 50, transform: `scale(${spring(t, HOLD)})` }}><Mark w={270} /><div style={{ fontFamily: "Montserrat", fontWeight: 900, fontSize: 200, letterSpacing: "-0.055em", color: "#fff", lineHeight: 1, paddingBottom: 24 }}>risebrick</div></div>
    <Txt x={460} w={1000} y={570} align="center" size={64} color="#9a9cab" o={clamp((t - HOLD - 0.4) * 4)}>Coming soon</Txt>
    <Tag t={t} a={HOLD + 0.8} x={960} y={800} size={72} bg={LIME}>Free skill: first link below</Tag>
  </Bg>
);

export const THREE: Shot[] = [
  { a: V.a, C: Five, tr: "left" }, { a: V.photo, C: Photo, tr: "zoom", d: 0.6 }, { a: V.moved, C: Fixed, tr: "left", d: 0.7 }, { a: V.last, C: LastMessage, tr: "up" }, { a: L.dont, C: Code, tr: "left" }, { a: Y.coin, C: TooSmall, tr: "up" }, { a: Y.lost, C: Lost, tr: "left" }, { a: Y.pl, C: Player, tr: "up" },
  { a: M.cmp, C: Same, tr: "left" }, { a: M.good + 0.05, C: Mouse, tr: "zoom", d: 0.8 }, { a: M.buy, C: Without, tr: "up" }, { a: M.wit, C: With, tr: "iris" }, { a: M.prom, C: Honest, tr: "up" }, { a: U.bef, C: Before, tr: "left" }, { a: U.hap, C: Publish, tr: "up" }, { a: U.own, C: Yours, tr: "left" },
  { a: O.five, C: FiveToOne, tr: "up" }, { a: Z.ty - 0.25, C: Machine, tr: "iris" }, { a: Z.early, C: Early, tr: "up" }, { a: Z.tell, C: Tell, tr: "left" }, { a: Z.end, C: Wake, tr: "zoom", d: 0.6 }, { a: HOLD, C: Out, tr: "iris", d: 1 },
];
export { GREEN, Num };
