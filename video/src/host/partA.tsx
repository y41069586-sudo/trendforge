import type React from "react";
import { staticFile, Img } from "remotion";
import { Ai, at, Beat, BLUE, Cam, Card, Caret, Chapter, clamp, Composer, CREAM, dive, Example, File, Foot, Glow, glide, In, INK, lerp, LIFT, Mark, Me, Mouse, Pill, Real, Rise, SANS, say, Say, settle, SKY, SOFT, Strip, Tick, Tile, Toggle, track, Txt, typed, Win, Word } from "./kit";

type P = { t: number };
export const DOCS = "Screens: Roblox documentation";

/* ------------------------------------------------------------ the first eight seconds: the game itself, and how big he is */
const BIG = say("every time you walk him") + 0.2, CUT = 4.05, CITY = 5.67, SHOW = say("and honestly you can");
const metres = (t: number) => { let v = 0.4; for (const [a, to] of [[BIG, 0.6], [BIG + 0.3, 0.8], [BIG + 0.6, 1.1], [CUT, 3], [CUT + 0.12, 4], [CUT + 0.42, 5], [CUT + 0.72, 6.2], [CUT + 1.02, 7.5]]) v = t < a ? v : lerp(v, to, settle(t, a, 0.22)); return t < CITY ? v : lerp(9, 82, settle(t, CITY, 1.7)); };
export function Hook({ t }: P) {
  const go = SHOW + 0.02, tell = say("you just tell claude"), zero = say("and it writes all"), hey = say("hey");
  if (t >= hey - 0.06) return null;
  const n = t < CUT ? "hookA" : t < CITY ? "hookB" : "hookC", since = t - (t < CUT ? 0 : t < CITY ? CUT : CITY), punch = 1 + 0.05 * (1 - settle(since, 0, 0.7)) * (t < CUT ? 0 : 1);
  const k = glide(t, go, go + 0.95), m = metres(t), cd = clamp((t - zero - 0.25) / 1.15), lines = Math.round(1000 * Math.pow(1 - cd, 2.2));
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      {k > 0 && <Glow n="hookC" t={t} o={0.55 * Math.min(1, k * 8)} />}
      <div style={{ position: "absolute", left: lerp(0, 905, k), top: lerp(0, 150, k), width: lerp(1920, 885, k), height: lerp(1080, 780, k), borderRadius: 40 * k, overflow: "hidden", boxShadow: k > 0 ? "0 50px 110px rgba(0,0,0,0.6)" : undefined }}>
        <Foot n={n} t={t} s={punch} x={51} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(rgba(0,0,0,0) 62%, rgba(4,6,16,0.62))", opacity: 1 - k }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 120, background: "linear-gradient(rgba(0,0,0,0), rgba(0,0,0,0.5))", opacity: k }} />
        <Txt x={38} y={lerp(1010, 722, k)} size={27} color="#fff" o={0.9 * settle(t, 0.5, 0.5)}>Animated example</Txt>
      </div>
      <div style={{ position: "absolute", left: 96, bottom: 96, opacity: 1 - glide(t, go - 0.1, go + 0.3), fontFamily: SANS, color: "#fff", textShadow: "0 6px 40px rgba(0,0,0,0.35)" }}>
        <div style={{ fontSize: 210, fontWeight: 800, letterSpacing: "-0.06em", lineHeight: 1, fontVariantNumeric: "tabular-nums", transformOrigin: "0 80%", transform: `scale(${1 + 0.05 * (1 - clamp((t - CITY) / 0.5)) * (t > CITY ? 1 : 0)})` }}>{m < 10 ? m.toFixed(1) : Math.round(m)}<span style={{ fontSize: 110, marginLeft: 22, letterSpacing: "-0.04em" }}>m tall</span></div>
      </div>
      <Say t={t} on="dark" show="You can make / a game / *like this*" p="you can make a game like this" x={110} align="left" y={318} size={118} lh={1.13} out={tell - 0.1} />
      {t > tell - 0.2 && t < zero + 0.3 && <div style={{ position: "absolute", left: 110, top: 372 + 60 * (1 - settle(t, tell - 0.1, 0.7)), width: 720, opacity: settle(t, tell - 0.1, 0.4) * (1 - glide(t, zero - 0.2, zero + 0.1)), fontFamily: SANS }}>
        <div style={{ fontSize: 40, fontWeight: 600, letterSpacing: "-0.02em", color: "rgba(255,255,255,0.66)", marginBottom: 26 }}>You tell Claude</div>
        <div style={{ background: "#fff", color: INK, borderRadius: 36, padding: "38px 42px", fontSize: 50, fontWeight: 550, lineHeight: 1.24, letterSpacing: "-0.03em", minHeight: 200, boxSizing: "border-box", boxShadow: "0 40px 90px rgba(0,0,0,0.5)" }}>{typed("I walk my dog, and he gets bigger every time.", t, tell + 0.1, zero - 0.35)}<Caret t={t} size={50} /></div>
      </div>}
      {t > zero && <>
        <div style={{ position: "absolute", left: 100, top: 300, fontFamily: SANS, fontWeight: 800, fontSize: 330, lineHeight: 1, letterSpacing: "-0.06em", color: "#fff", fontVariantNumeric: "tabular-nums", opacity: settle(t, zero + 0.1, 0.5), transform: `scale(${lerp(lines > 99 ? 0.72 : 0.86, 1, cd)})`, transformOrigin: "0 90%" }}>{lines.toLocaleString("en-US")}</div>
        <Say t={t} on="dark" show="lines of code" a={say("all the code for")} gap={0.14} x={116} align="left" y={660} size={84} />
      </>}
    </div>
  );
}
/* ------------------------------------------------------------ he says hello; finished picture against raw model */
export function Hello({ t }: P) {
  const a = say("hey") - 0.06, saw = say("what you just saw"), an = say("is an animation"), out = say("but the steps") - 0.1;
  if (t < a || t > out + 0.35) return null;
  const k = glide(t, saw - 0.15, saw + 0.75), w = track(t, [[0, [1.02]], [an - 0.1, [0.5], 0.9], [an + 1.35, [0.22], 1.1]])[0], W = 1500, H = 844;
  return (
    <Beat t={t} a={a} b={out}>
      <div style={{ position: "absolute", inset: 0, transform: `translateX(${-1960 * k}px)` }}>{t < saw + 0.9 && <Foot n="room1" t={t} s={1.05 - 0.05 * settle(t, a, 1.6)} />}</div>
      {k > 0 && <div style={{ position: "absolute", inset: 0, transform: `translateX(${1960 * (1 - k)}px)` }}>
        <Glow n="hookC" t={t} o={0.5} />
        <Card x={960} y={500} w={W} h={H} r={40} c="#000" shadow="0 60px 120px rgba(0,0,0,0.6)">
          <Foot n="hookC" t={t} />
          <div style={{ position: "absolute", inset: 0, clipPath: `inset(0 0 0 ${w * 100}%)` }}><Foot n="clay" t={t} /></div>
          <div style={{ position: "absolute", left: W * w - 3, top: 0, width: 6, height: H, background: "#fff" }} /><div style={{ position: "absolute", left: W * w - 36, top: H / 2 - 36, width: 72, height: 72, borderRadius: 72, background: "#fff", boxShadow: "0 10px 30px rgba(0,0,0,0.3)", display: "grid", placeItems: "center" }}><svg width={40} height={40} viewBox="0 0 24 24" fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"><path d="M9 7l-5 5 5 5M15 7l5 5-5 5" /></svg></div>
        </Card>
        <Pill t={t} a={an} x={960} y={1000} size={36}>My animation, not a finished game</Pill>
      </div>}
    </Beat>
  );
}
/* ------------------------------------------------------------ but the steps are real */
export function RealSteps({ t }: P) {
  const a = say("but the steps"), b = say("and by the way") - 0.12;
  const pics: [string, number, number, string][] = [["page0.jpg", 1440, 810, "top"], ["real/mcp-wait.png", 1194, 844, "top"], ["real/publish.png", 1260, 1092, "top"]];
  return (
    <Beat t={t} a={a - 0.3} b={b}>
      <Say t={t} show="The steps *are real*" p="the steps are real" y={120} size={140} />
      <div style={{ position: "absolute", inset: 0, perspective: 2200 }}>
        {pics.map(([n, , , pos], i) => { const k = settle(t, a + 0.75 + i * 0.16, 1.1), d = i - 1; return <div key={n} style={{ position: "absolute", left: 960 + d * 575 - 290, top: 420 + (1 - k) * 320, width: 580, height: 430, borderRadius: 26, overflow: "hidden", boxShadow: LIFT, opacity: clamp(k * 2), background: "#191a1f", transform: `rotateY(${-d * 24}deg) scale(${d ? 0.96 : 1.06}) translateZ(${-14 * (t - a)}px)` }}><Img src={staticFile(`props/dog/${n}`)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: pos }} /></div>; })}
      </div>
      {["Get the skill", "Connect Claude", "Publish"].map((n, i) => <Txt key={n} x={960 + (i - 1) * 600 - 300} w={600} y={915} align="center" size={38} weight={640} o={settle(t, a + 1.2 + i * 0.16, 0.5)}>{n}</Txt>)}
    </Beat>
  );
}
/* ------------------------------------------------------------ Risebrick */
export function Tool({ t }: P) {
  const a = say("were also building a"), nm = say("called risebrick", 1), one = say("from one sentence"), soon = say("its not out yet"), b = say("today were doing it") - 0.25, all = say("which is supposed to do"), k = glide(t, all - 0.1, all + 0.75), idea = "A game where you walk your dog and he gets bigger";
  return (
    <Beat t={t} a={a - 0.4} b={b}>
      <Say t={t} on="blue" show="We’re also building" p="were also building" y={300} size={104} out={all - 0.15} />
      <div style={{ position: "absolute", left: 0, right: 0, top: lerp(470, 236, k), display: "flex", justifyContent: "center", alignItems: "center", gap: 40, opacity: clamp((t - nm + 0.15) / 0.3), transform: `translateY(${(1 - settle(t, nm - 0.15, 0.8)) * 60}px) scale(${lerp(1, 0.7, k)})` }}><Mark w={210} /><Word size={190} /></div>
      <Rise t={t} a={all + 0.15} x={960} y={610} w={1420} h={210} r={52} dy={260}>
        <div style={{ position: "absolute", left: 58, top: 0, bottom: 0, display: "flex", alignItems: "center", fontSize: 47, fontWeight: 560, letterSpacing: "-0.035em", whiteSpace: "nowrap" }}><span>{typed(idea, t, all + 0.5, one + 0.75)}<Caret t={t} size={47} /></span></div>
        <div style={{ position: "absolute", right: 46, top: 54, width: 102, height: 102, borderRadius: 30, background: BLUE, display: "grid", placeItems: "center", opacity: t > one + 0.75 ? 1 : 0.35 }}><svg width={52} height={52} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M6 11l6-6 6 6" /></svg></div>
      </Rise>
      <Pill t={t} a={soon} x={960} y={830} size={44}>Coming soon</Pill>
    </Beat>
  );
}
/* ------------------------------------------------------------ five steps, then into the first */
export const D1 = [say("okay step one is") - 0.85, say("okay step one is") - 0.02] as const;
export const Five = ({ t }: P) => { const w = say("today were doing it"), f = say("it takes five steps", 1); return <Strip t={t} a={w - 0.3} z0={D1[0]} z1={D1[1]} done={0} from={(i) => f - 0.1 + i * 0.13}><Say t={t} show="Five steps, *with Claude*" a={w} gap={0.16} y={190} size={140} /></Strip>; };

/* ------------------------------------------------------------ step 1 */
export const Sheet = ({ t, hi }: { t: number; hi: [number, number] }) => {
  const L: [string, string, number][] = [["Roblox game builder", "h", 0], ["You help one person make one small Roblox game", "p", 0], ["that is fun in the first ten seconds.", "p", 0], ["Three rules", "s", 0], ["1.  The idea comes first, not the code.", "p", 1], ["2.  Build one small piece at a time.", "p", 2], ["3.  Play it before you build more.", "p", 0], ["Step 1: Ten ideas", "s", 0], ["If the user has no idea yet, give exactly ten.", "p", 0]];
  let y = 64;
  return <>{L.map(([s, c, h], i) => { const top = y, fs = c === "h" ? 62 : c === "s" ? 42 : 36; y += c === "h" ? 104 : c === "s" ? 74 : 60; if (L[i + 1]?.[1] === "s") y += 26; const k = h ? glide(t, hi[h - 1], hi[h - 1] + 0.6) : 0; return <div key={i} style={{ position: "absolute", left: 70, top, fontSize: fs, lineHeight: 1.25, fontWeight: c === "p" ? 480 : 780, letterSpacing: c === "p" ? "-0.02em" : "-0.04em", color: c === "p" ? "#33353d" : INK, whiteSpace: "pre" }}>{h ? <span style={{ position: "absolute", left: -10, right: -12, top: -4, bottom: -4, borderRadius: 10, background: "#bfe0ff", transform: `scaleX(${k})`, transformOrigin: "0 50%" }} /> : null}<span style={{ position: "relative" }}>{s}</span></div>; })}</>;
};
export function StepOne({ t }: P) {
  const get = say("getting the skill"), sk = say("a skill is basically"), ins = say("with instructions that you"), pl = say("how to plan a"), sm = say("in small pieces"), made = say("we made it its"), free = say("its free and its", 1), link = say("the first link in"), open = say("so you open this"), mail = say("type in your email"), file = say("you get the file"), also = say("also puts you on", 3), cl = say("then you open claude"), cus = say("click on customize", 2), ski = say("then on skills", 2), up = say("you upload the file", 1), un = say("you dont even have"), done = say("and thats already step one");
  const cs = track(t, [[0, [960, 540, 1]], [pl - 0.7, [1240, 560, 1.34], 1.1]]);
  const mv = glide(t, sk - 0.25, sk + 0.6);
  // the real sign-up page
  const pg = track(t, [[0, [960, 540, 1]], [mail - 0.55, [690, 640, 1.75], 1.0], [also - 0.55, [960, 540, 1], 0.9]]), px = (x: number, y: number) => at(pg, 180 + x * 1.0833, 100 + 60 + y * 1.0833), box = px(163, 598), btn = px(636, 540), fld = px(330, 545), chk = file - 0.55, clk = file + 0.05;
  // Claude, Customize, Skills
  const cc = track(t, [[0, [960, 540, 1]], [ski - 0.3, [1090, 520, 1.3], 1.0], [un + 0.7, [960, 540, 1], 0.9]]), C = (x: number, y: number) => at(cc, 210 + x, 90 + 52 + y), pCus = C(110, 218), pSk = C(505, 172), drop = up + 0.75, inn = settle(t, drop + 0.05, 0.6), g = glide(t, up - 0.55, drop);
  const nav = (y: number, n: string, hit: boolean) => <div style={{ position: "absolute", left: 18, top: y, width: 264, height: 52, borderRadius: 12, background: hit ? "#e9e7e0" : "transparent", display: "flex", alignItems: "center", paddingLeft: 20, boxSizing: "border-box", fontSize: 25, fontWeight: hit ? 620 : 480, letterSpacing: "-0.02em" }}>{n}</div>;
  return (<>
    <Beat t={t} a={D1[1]} b={sk + 0.02} out={0.01} cut><Chapter t={t} a={D1[1]} b={sk - 0.12} n={1} icon={<div style={{ opacity: 1 }} />} show="Get *the free skill*" at={get} gap={0.14} /></Beat>
    {/* the file stays, the page unfolds next to it */}
    {t >= D1[1] && <Beat t={t} a={D1[1]} b={made - 0.15}><Cam c={cs}>
      <File x={lerp(960, 420, mv)} y={lerp(360, 480, mv)} h={lerp(400, 500, mv) * lerp(1.2, 1, settle(t, D1[1], 1))} />
      <Say t={t} on="blue" show="A small file" p="a small file" x={420} y={790} size={64} /><Say t={t} on="blue" show="*with instructions*" p="with instructions" x={420} y={860} size={64} />
      <Rise t={t} a={ins - 0.15} x={1300} y={540} w={960} h={820} dy={420} r={30}><Sheet t={t} hi={[pl - 0.05, sm - 0.35]} /></Rise>
    </Cam></Beat>}
    <Beat t={t} a={made - 0.1} b={open - 0.25}>
      <Say t={t} show="We made it." p="we made it" y={270} size={150} out={free - 0.1} /><Say t={t} show="It’s *free*" p="its free" y={270} size={170} />
      <Rise t={t} a={link - 0.35} x={960} y={690} w={1180} h={330} dy={200}>
        <Txt x={56} y={40} size={32} weight={680}>Description</Txt>
        <div style={{ position: "absolute", left: 40, top: 100, width: 1100, height: 92, borderRadius: 20, background: "#e6f1ff", transform: `scaleX(${glide(t, link + 0.15, link + 0.75)})`, transformOrigin: "0 50%" }} />
        <Txt x={62} y={119} size={42} weight={640}>Free skill: <span style={{ color: BLUE }}>risebrick.com/skill</span></Txt>
        {[820, 610].map((w, i) => <div key={w} style={{ position: "absolute", left: 60, top: 226 + i * 40, width: w, height: 16, borderRadius: 9, background: "#e8eaf0" }} />)}
      </Rise>
      <Mouse t={t} a={link + 0.1} keys={[[link + 0.1, 1500, 1010], [open - 0.75, 900, 704]]} clicks={[open - 0.35]} s={74} />
    </Beat>
    <Beat t={t} a={open - 0.15} b={cl - 0.2}>
      <Cam c={pg}><Win t={t} a={open - 0.15} w={1560} h={938} y={569} bar={60} c="#fff" title={<div style={{ background: "#f0f1f4", borderRadius: 12, padding: "7px 120px", fontSize: 21 }}>risebrick.com/skill</div>}>
        <Img src={staticFile(`props/dog/page${t > chk ? 1 : 0}.jpg`)} style={{ width: 1560, height: 877.5, display: "block", maxWidth: "none" }} />
        {t > mail && <div style={{ position: "absolute", left: 165, top: 557, width: 431, height: 56, borderRadius: 15, background: "#fff", display: "flex", alignItems: "center", paddingLeft: 19, boxSizing: "border-box", fontSize: 23, letterSpacing: "-0.01em" }}><span>{typed("you@example.com", t, mail + 0.05, mail + 0.65)}<Caret t={t} size={23} on={t < chk} /></span></div>}
      </Win></Cam>
      <Mouse t={t} a={open + 0.5} keys={[[open + 0.5, 1500, 1040], [mail - 0.02, fld[0], fld[1]], [chk - 0.05, box[0], box[1]], [clk - 0.05, btn[0], btn[1]], [also, 1300, 900]]} clicks={[mail, chk, clk]} />
      <Rise t={t} a={clk + 0.55} x={960} y={540} w={860} h={250} r={40} dy={300} z={5}><div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 44, paddingLeft: 210 }}><div><div style={{ fontSize: 50, fontWeight: 720, letterSpacing: "-0.04em" }}>roblox-game.zip</div><div style={{ fontSize: 32, color: SOFT, marginTop: 6, letterSpacing: "-0.02em" }}>In your inbox</div></div></div><File x={120} y={122} h={170} /></Rise>
      <Pill t={t} a={also + 0.1} x={960} y={770} size={40}><Tick s={46} k={settle(t, also + 0.3, 0.5)} />On the Risebrick waitlist too</Pill>
    </Beat>
    <Beat t={t} a={cl - 0.15} b={done - 0.15}>
      <Cam c={cc}><Win t={t} a={cl - 0.15} w={1500} h={900} title="Claude">
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 300, background: "#f3f1ec", borderRight: "1px solid #e8e5dd" }}>{nav(28, "New chat", false)}{nav(88, "Projects", false)}{nav(192, "Customize", t > cus + 0.1)}</div>
        <div style={{ position: "absolute", left: 300, right: 0, top: 0, bottom: 0, opacity: 1 - clamp((t - cus - 0.12) * 7) }}><div style={{ position: "absolute", left: 0, right: 0, top: 290, textAlign: "center", fontSize: 50, fontWeight: 560, letterSpacing: "-0.035em" }}>What are we making?</div><Composer t={t} x={170} y={400} w={860} hint="Write a message…" /></div>
        {t > cus + 0.12 && <In t={t} a={cus + 0.12} style={{ position: "absolute", left: 380, right: 80, top: 50, bottom: 0 }}>
          <div style={{ fontSize: 46, fontWeight: 720, letterSpacing: "-0.04em" }}>Customize</div>
          <div style={{ display: "flex", gap: 12, marginTop: 34, fontSize: 25, fontWeight: 600, letterSpacing: "-0.02em" }}><div style={{ padding: "10px 26px", borderRadius: 14, background: t > ski + 0.1 ? INK : "#ebe9e3", color: t > ski + 0.1 ? "#fff" : INK }}>Skills</div><div style={{ padding: "10px 26px", borderRadius: 14, background: "#ebe9e3", color: "#86847d" }}>Connectors</div></div>
          {t > ski + 0.12 && <In t={t} a={ski + 0.12} style={{ position: "absolute", left: 0, right: 0, top: 200 }}>
            <div style={{ height: 300, borderRadius: 26, border: `3px dashed ${g > 0.1 && inn <= 0 ? BLUE : "#cfccc3"}`, background: g > 0.1 && inn <= 0 ? "#eef6ff" : "transparent", display: "grid", placeItems: "center", fontSize: 31, fontWeight: 560, color: "#8b8980", letterSpacing: "-0.02em", opacity: 1 - inn }}>Upload a skill</div>
            {inn > 0 && <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 150, borderRadius: 26, background: "#fff", boxShadow: "0 14px 40px rgba(30,30,60,0.10)", opacity: inn, transform: `scale(${lerp(0.96, 1, inn)})`, display: "flex", alignItems: "center", paddingRight: 44 }}><File x={88} y={74} h={96} /><div style={{ marginLeft: 164, flex: 1 }}><div style={{ fontSize: 36, fontWeight: 700, letterSpacing: "-0.035em" }}>roblox-game</div><div style={{ fontSize: 24, color: "#86847d", marginTop: 2, letterSpacing: "-0.02em" }}>Plans and builds a small, playable Roblox game</div></div><Toggle on={settle(t, drop + 0.5, 0.45)} s={1.35} /></div>}
          </In>}
        </In>}
      </Win></Cam>
      {t > ski && t < drop + 0.15 && <File x={lerp(2060, C(840, 400)[0], g)} y={lerp(1010, C(0, 400)[1], g)} h={270} rot={lerp(14, 0, g)} k={1 - 0.45 * glide(t, drop - 0.12, drop + 0.15)} o={1 - glide(t, drop, drop + 0.15)} z={40} />}
      <Mouse t={t} a={cl + 0.4} keys={[[cl + 0.4, 1240, 980], [cus - 0.02, pCus[0], pCus[1]], [ski + 0.02, pSk[0], pSk[1]], [up - 0.55, 1760, 960], [drop, C(870, 440)[0], C(870, 440)[1]], [un + 1, 1500, 980]]} clicks={[cus + 0.05, ski + 0.08]} />
      <Pill t={t} a={un + 0.25} x={960} y={985} size={40}>No need to unzip it</Pill>
    </Beat>
  </>);
}
export const D2 = [say("step two is the") - 0.8, say("step two is the") + 0.02] as const;
export const Two = ({ t }: P) => <Strip t={t} a={say("and thats already step one") - 0.12} z0={D2[0]} z1={D2[1]} done={1}><Say t={t} show="Step one, *done*" a={say("and thats already step one", 3)} gap={0.2} y={190} size={140} out={say("you only have to") - 0.1} /><Say t={t} show="Only *once*" a={say("you only have to", 1)} gap={0.5} y={190} size={140} /></Strip>;

/* ------------------------------------------------------------ step 2 */
const TEN = ["You walk a dog, and he gets bigger than the city", "You bake a cake, and it grows into a house", "You plant a seed, and it grows into a rocket", "You dig a hole, and you fall into a candy world", "You stack boxes, and you reach another planet", "You feed a fish, and it swallows your boat", "You shovel snow, and you find a frozen castle", "You blow a bubble, and it lifts your house", "You paint a door, and it opens to a new place", "You wash a car, and it turns into a robot"];
const Icon = ({ n }: { n: string }) => <Tile n={n} x={960} y={370} s={330} />;
export function StepTwo({ t }: P) {
  const idea = say("the idea and i"), most = say("the most important one"), want = say("you want a game"), one = say("understand in one sentence", 2), like = say("like with our dog"), walk = say("you walk him and"), know = say("you know right away"), how = say("how big he can"), iff = say("and if you dont"), fine = say("thats totally fine"), nw = say("just open a new"), mk = say("make me a roblox", 0), bec = say("because claude has the"), ten = say("ten ideas first"), pick = say("you pick the one"), dog = say("im going with the");
  const X = 1395, W = 850, H = 780, fg = like - 0.15, send = bec - 0.25;
  const cc = track(t, [[0, [960, 540, 1]], [mk - 0.55, [960, 800, 1.7], 0.9], [send + 0.15, [960, 540, 1.18], 0.9], [ten - 0.35, [900, 610, 1.62], 1.2]]), roll = track(t, [[0, [0]], [ten + 1.15, [-150], 1.6], [pick + 0.3, [0], 1.3]])[0], row = at(cc, 700, 498), hit = t > dog - 0.42;
  return (<>
    <Chapter t={t} a={D2[1]} b={want - 0.15} n={2} icon={<Icon n="idea" />} show="Find *the idea*" at={idea - 0.35} gap={0.16} sub={<Pill t={t} a={most} x={960} y={900} size={40}>The most important step</Pill>} />
    <Beat t={t} a={want - 0.1} b={like - 0.2}><Say t={t} show="People get it" a={say("people understand in one")} gap={0.16} y={370} size={160} /><Say t={t} show="*in one sentence*" p="in one sentence" y={550} size={160} /></Beat>
    <Beat t={t} a={fg} b={iff - 0.2}>
      <Say t={t} show="You walk him," p="you walk him" x={120} align="left" y={400} size={118} out={know - 0.25} /><Say t={t} show="and he gets / *bigger*" p="and he gets bigger" x={120} align="left" y={525} size={118} out={know - 0.25} />
      <Say t={t} show="You know / *what to do*" a={know} gap={0.3} x={120} align="left" y={430} size={124} out={how - 0.5} />
      <Say t={t} show="How big / *can he get?*" p="how big he can" a={how - 0.1} gap={0.17} x={120} align="left" y={430} size={124} />
      <Rise t={t} a={fg} x={X} y={540} w={W} h={H} r={40}>{t < how - 0.35 ? <Foot n="grows" t={195.4 + (t - fg) * (t < know ? 0.92 : 0.92)} x={56} /> : <Foot n="hookC" t={7 + t - how} x={52} s={1.06 - 0.06 * settle(t, how - 0.35, 1.2)} />}</Rise>
    </Beat>
    <Beat t={t} a={iff - 0.15} b={nw - 0.2}><Say t={t} show="No idea *yet?*" a={say("have an idea yet")} gap={0.26} y={430} size={170} out={fine - 0.05} /><Say t={t} show="That’s *fine*" a={fine + 0.05} gap={0.3} y={430} size={170} /></Beat>
    <Beat t={t} a={nw - 0.15} b={dog - 0.02} out={0.02} cut>
      <Cam c={cc}><Win t={t} a={nw - 0.15} w={1500} h={920} title={t > send + 0.6 ? "Make me a Roblox game" : "New chat"}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 330, textAlign: "center", fontSize: 50, fontWeight: 560, letterSpacing: "-0.035em", opacity: 1 - clamp((t - send) * 6) }}>What are we making?</div>
        <div style={{ position: "absolute", left: 300, width: 900, top: 26, opacity: clamp((t - send) * 6), transform: `translateY(${lerp(0, -148, glide(t, ten - 0.4, ten + 0.6)) + roll * 0}px)` }}>
          {t > send && <In t={t} a={send}><Me>make me a Roblox game</Me></In>}
          {t > send && <In t={t} a={send + 0.55} style={{ marginTop: 26 }}><div style={{ display: "inline-flex", alignItems: "center", gap: 14, background: "#fff", border: "1px solid #e6e3da", borderRadius: 14, padding: "10px 20px 10px 14px", fontSize: 22, fontWeight: 560, letterSpacing: "-0.015em" }}><span style={{ position: "relative", width: 26, height: 32 }}><File x={13} y={16} h={32} /></span>Using roblox-game</div></In>}
          <In t={t} a={say("doesnt just start building", 1)} style={{ marginTop: 24 }}><Ai>Before I build anything, let’s find the right idea.</Ai></In>
          <In t={t} a={ten - 0.25} style={{ marginTop: 14 }}><Ai dot={false}>Which one would you play yourself?</Ai></In>
        </div>
        {t > ten - 0.2 && <div style={{ position: "absolute", left: 270, width: 960, top: 160, bottom: 126, overflow: "hidden" }}><div style={{ transform: `translateY(${roll}px)`, padding: "30px 30px 0" }}>
          {TEN.map((s, i) => { const on = i === 0 && hit; return <In key={s} t={t} a={ten - 0.05 + i * 0.11}><div style={{ display: "flex", gap: 16, height: 56, alignItems: "center", fontSize: 26, letterSpacing: "-0.02em", fontWeight: on ? 640 : 480, color: on ? BLUE : INK, background: on ? "#e6f1ff" : "transparent", borderRadius: 12, margin: "0 -14px", padding: "0 14px" }}><span style={{ width: 36, textAlign: "right", color: on ? BLUE : "#a3a29d", fontWeight: 560 }}>{i + 1}.</span>{s}</div></In>; })}</div></div>}
        <Composer t={t} x={300} y={752} w={900} hint={t < send ? "Write a message…" : undefined} text={t < send ? typed("make me a Roblox game", t, mk - 0.25, send - 0.45) : ""} ca={t > nw + 0.8 && t < send} press={t > send - 0.15 && t < send + 0.15 ? 1 : 0} />
      </Win></Cam>
      <Mouse t={t} a={nw + 0.3} b={dog + 1} keys={[[nw + 0.3, 1500, 1030], [mk - 0.5, 1180, 950], [send - 0.12, at(cc, 1154, 934)[0], at(cc, 1154, 934)[1]], [ten + 0.1, 1560, 900], [pick + 1.0, 1500, 700], [dog - 0.5, row[0] + 250, row[1] - 232]]} clicks={[send - 0.04, dog - 0.44]} />
    </Beat>
  </>);
}
/* ------------------------------------------------------------ he is a bit too big for the room */
export const D3 = [say("we connect claude to") - 0.95, say("we connect claude to") - 0.15] as const;
export const Room2 = ({ t }: P) => { const a = say("im going with the"), b = say("anyway step three") - 0.1; return t < a - 0.02 || t > b + 0.3 ? null : <Beat t={t} a={a - 0.02} b={b}><Foot n="room2" t={t} s={1.05 - 0.05 * settle(t, a, 1.4)} /><Example /></Beat>; };
export const Three = ({ t }: P) => <Strip t={t} a={say("anyway step three") - 0.08} z0={D3[0]} z1={D3[1]} done={2}><Say t={t} show="Step *three*" p="step three" y={190} size={140} /></Strip>;
export { CREAM, SKY, dive };
