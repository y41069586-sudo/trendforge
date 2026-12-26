/** Three quick things, publish, Risebrick, the end */
import type React from "react";
import { Img, staticFile } from "remotion";
import { Loop, Pill, Shots } from "./partOne";
import { Bg, C, Card, Cursor, DEEP, GREEN, HOT, Halo, INK, LIME, Lift, Mark, NIGHT, Plate, Preview, SANS, SERIF, Say, type Shot, SkillFile, Sprinkles, StudioIcon, Tick, Toggle, Toy, Txt, bump, clamp, glide, lerp, say, settle, spring } from "./kit";

type P = { t: number };
const W: React.CSSProperties = { position: "absolute", inset: 0 };
export const G = { a: say("but before you publish"), three: say("do three quick things", 1), one: say("one make it feel"), feel: say("make it feel good"), tell: say("tell claude when i"), when: say("when i get a coin"), pop: say("make it pop"), snd: say("play a sound", 2), same: say("same game but now"), now: say("but now every coin"), two: say("two make the start"), fast: say("make the start fast"), first: say("your first cake should"), ten: say("ten seconds not two"), min: say("not two minutes"), leave: say("new players leave quickly", 1), thr: say("three the name"), name: say("the name look"), look: say("look at those three"), n1: say("clean a pool throw"), n2: say("throw an egg into space grow"), n3: say("grow wings the name"), tells: say("the name tells you"), so: say("so im not calling"), im: say("im calling it bake"), bake: say("bake a house") };
function ThreeThings({ t }: P) {
  return (
    <Bg c={DEEP}>
      <Say t={t} show="Before you *publish*" p="before you publish" y={110} size={140} color="#fff" accent={LIME} />
      {["coin", "cake", ""].map((n, i) => { const k = spring(t, G.a + 0.35 + i * 0.42) * (1 + 0.05 * bump(t, G.three + i * 0.12, 0.35)); return <div key={i} style={{ position: "absolute", left: 960 - 270 + (i - 1) * 590, top: 390, width: 540, height: 540, borderRadius: 80, background: [C.lemon, C.sky, C.pink][i], transform: `scale(${k}) rotate(${(i - 1) * 3}deg)` }}><div style={{ position: "absolute", left: 40, top: 30, fontSize: 96, fontWeight: 700, letterSpacing: "-0.05em" }}>{i + 1}</div>{n ? <Toy t={t} n={n} x={290} y={300} s={340} still /> : <div style={{ position: "absolute", left: 0, right: 0, top: 170, textAlign: "center", fontFamily: SERIF, fontStyle: "italic", fontSize: 210 }}>Aa</div>}</div>; })}
    </Bg>
  );
}
const Num = ({ t, n, a, c = INK }: P & { n: number; a: number; c?: string }) => <div style={{ position: "absolute", left: 130, top: 110, width: 150, height: 150, borderRadius: 46, background: c, color: "#fff", display: "grid", placeItems: "center", fontSize: 102, fontWeight: 700, transform: `scale(${spring(t, a - 0.1)})` }}>{n}</div>;
export const POPS = [0, 0.62, 1.24, 1.86, 2.48].map((d) => G.now + 0.25 + d);
function Feel({ t }: P) {
  const txt = "When I get a coin, make it pop and play a sound", n = Math.round(clamp((t - G.when + 0.05) / (G.snd + 0.55 - G.when)) * txt.length), z = glide(t, G.same - 0.35, G.same + 0.35);
  const cnt = POPS.filter((p) => t > p).length, last = POPS[cnt - 1] ?? -9, hit = t - last;
  return (
    <Bg c={C.lemon}>
      <Num t={t} n={1} a={G.one} />
      <Say t={t} show="Make it / feel *good*" y={330} x={130} size={170} align="left" accent={HOT} />
      <Halo x={1350} y={lerp(560, 520, z)} r={330} />
      {cnt > 0 && [0, 1, 2].map((i) => { const q = clamp((hit - i * 0.07) / 0.55); return q > 0 && q < 1 ? <div key={i} style={{ position: "absolute", left: 1350 - 340, top: 520 - 340, width: 680, height: 680, borderRadius: "50%", border: `${18 * (1 - q)}px solid #ffb21f`, boxSizing: "border-box", transform: `scale(${0.6 + q * (0.6 + i * 0.12)})` }} /> : null; })}
      <Toy t={t} n="coin" x={1350} y={lerp(560, 520, z)} s={400 * (1 + (cnt ? 0.34 * bump(hit, 0, 0.32) : 0))} a={G.one - 0.05} still rot={cnt ? 14 * Math.sin(hit * 16) * Math.exp(-hit * 6) : 0} />
      {POPS.map((p, i) => { const q = clamp((t - p) / 0.9); return q > 0 && q < 1 ? <Txt key={i} x={1560} y={300 - q * 190} size={110} weight={700} color={GREEN} o={1 - glide(q, 0.6, 1)}>+1</Txt> : null; })}
      {POPS.map((p, i) => <Sprinkles key={i} t={t} a={p} x={1350} y={520} r={420} n={14} />)}
      <Card x={130} y={800} w={1240} h={150} r={46} style={{ display: "flex", alignItems: "center", padding: "0 52px", boxSizing: "border-box", fontSize: 50, fontWeight: 600, letterSpacing: "-0.045em", whiteSpace: "nowrap", transform: `translateY(${(1 - settle(t, G.tell - 0.2)) * 420 + z * 420}px)` }}>{txt.slice(0, n)}<span style={{ width: 5, height: 64, background: HOT, marginLeft: 5 }} /></Card>
      <div style={{ ...W, transform: `translateY(${(1 - z) * 400}px)` }}><Pill x={1350} y={940} k={1} size={64}><Img src={staticFile("props/toys/cake.webp")} style={{ width: 0 }} />{cnt} {cnt === 1 ? "coin" : "coins"}</Pill></div>
    </Bg>
  );
}
function Fast({ t }: P) {
  const p = clamp((t - G.ten + 0.3) / 1.0), bar = (y: number, k: number, name: string, c: string, el: React.ReactNode, a: number) => <div style={{ position: "absolute", left: 130, top: y, width: 1660, height: 200, opacity: clamp((t - a) * 5), transform: `translateY(${(1 - settle(t, a)) * 120}px)` }}><Txt x={0} y={0} size={64} weight={700}>{name}</Txt><div style={{ position: "absolute", left: 0, top: 96, width: 1360, height: 76, borderRadius: 38, background: "#fff", overflow: "hidden" }}><div style={{ width: `${k * 100}%`, height: 76, borderRadius: 38, background: c }} /></div>{el}</div>;
  const out = Math.max(0, t - G.leave);
  return (
    <Bg c={C.sky}>
      <Num t={t} n={2} a={G.two} />
      <Say t={t} show="Make the start *fast*" y={110} x={330} size={150} align="left" accent={HOT} />
      <div style={{ position: "absolute", left: 1590, top: 96, width: 250, height: 250, transformOrigin: "0 40%", transform: `scale(${spring(t, G.two + 0.15) * 0.84})` }}><div style={{ position: "absolute", left: 105, top: -26, width: 40, height: 36, borderRadius: 10, background: INK }} /><div style={{ ...W, borderRadius: "50%", background: "#fff", border: `16px solid ${INK}`, boxSizing: "border-box" }} /><div style={{ position: "absolute", left: 119, top: 42, width: 12, height: 88, borderRadius: 6, background: HOT, transformOrigin: "50% 83px", transform: `rotate(${(t - G.two) * 190}deg)` }} /></div>
      {bar(420, p, "10 seconds", GREEN, <><Toy t={t} n="cake" x={1520} y={100} s={270} a={G.ten + 0.7} /><Sprinkles t={t} a={G.ten + 0.75} x={1520} y={100} r={260} n={16} /></>, G.two + 0.45)}
      {bar(740, clamp((t - G.min + 0.2) / 40) + 0.03, "2 minutes", "#ff6b7d", null, G.two + 0.7)}
      {["kid1", "kid3", "kid4"].map((n, i) => { const o = Math.max(0, out - i * 0.13); return <Toy key={n} t={t} n={n} x={1470 + i * 130 + 900 * o * o + 160 * o} y={850 - Math.abs(Math.sin(o * 13)) * 34 * (o > 0 ? 1 : 0)} s={250} a={G.min + 0.1 + i * 0.08} />; })}
    </Bg>
  );
}
function Name({ t }: P) {
  const list: [string, number, string, string][] = [["pool", G.n1, "Clean", "a Pool"], ["egg", G.n2, "Throw", "an Egg Into Space"], ["wings", G.n3, "Grow", "Wings"]], hl = settle(t, G.tells + 0.2, 0.8);
  return (
    <Bg c={C.pink}>
      <Num t={t} n={3} a={G.thr} />
      <Say t={t} show="The *name*" p="the name look" a={G.name} y={110} x={330} size={150} align="left" accent={HOT} />
      {list.map(([n, a, v, r], i) => {
        const k = settle(t, G.thr + 0.2 + i * 0.14, 1);
        return (
          <div key={n} style={{ position: "absolute", left: 130, top: 330 + i * 228, width: 1660, height: 204, borderRadius: 48, background: "#fff", boxShadow: "0 18px 34px -18px rgba(90,20,50,0.35)", transform: `translateY(${(1 - k) * 800}px)` }}>
            <div style={{ position: "absolute", left: 22, top: 22, width: 284, height: 160, borderRadius: 30, overflow: "hidden" }}><Shots n={n} t={0} a={0} count={1} /></div>
            <div style={{ position: "absolute", left: 360, top: 46, fontSize: 92, lineHeight: "110px", fontWeight: 700, letterSpacing: "-0.05em", whiteSpace: "nowrap", opacity: clamp((t - a + 0.1) * 6), transform: `translateX(${(1 - settle(t, a - 0.1, 0.7)) * 90}px)` }}>
              <span style={{ position: "relative" }}><span style={{ position: "absolute", left: -14, right: -14, top: 4, bottom: -4, borderRadius: 24, background: LIME, transformOrigin: "0 50%", transform: `scaleX(${settle(t, G.tells + 0.2 + i * 0.1, 0.6) * hl})` }} /><span style={{ position: "relative" }}>{v}</span></span> {r}
            </div>
          </div>
        );
      })}
    </Bg>
  );
}
function Rename({ t }: P) {
  const cut = settle(t, G.so + 1.25, 0.5), up = glide(t, G.im - 0.35, G.im + 0.3);
  return (
    <Bg c={C.mint}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 400, textAlign: "center", fontSize: 210, fontWeight: 700, letterSpacing: "-0.06em", color: "#6f8f80", transform: `translateY(${-up * 700}px) scale(${spring(t, G.so - 0.05)})` }}><span style={{ position: "relative" }}>Cake Street<span style={{ position: "absolute", left: -20, right: -20, top: "52%", height: 24, borderRadius: 12, background: HOT, transformOrigin: "0 50%", transform: `scaleX(${cut}) rotate(-2deg)` }} /></span></div>
      <Halo x={960} y={690} r={340} k={spring(t, G.im)} />
      <Toy t={t} n="cake" x={960} y={690} s={420} a={G.im} b={G.bake + 0.5} />
      <Toy t={t} n="house" x={960} y={670} s={620} a={G.bake + 0.62} from={0.35} />
      <Sprinkles t={t} a={G.bake + 0.7} x={960} y={640} r={560} />
      <Say t={t} show="Bake a *House*" y={90} size={220} accent={HOT} />
    </Bg>
  );
}

/* ---------------------------------------------------------------- publish */
export const U = { a: say("when youre happy click"), file: say("click file then", 1), pub: say("then publish to roblox", 1), open: say("make it public and"), pb: say("make it public and", 2), send: say("and send your friends"), link: say("your friends the link", 3) };
function Publish({ t }: P) {
  const menu = settle(t, U.file + 0.2, 0.6) * (1 - glide(t, U.pub + 0.75, U.pub + 0.95)), dlg = settle(t, U.pub + 0.8, 0.8), on = settle(t, U.pb + 0.35, 0.4), z = glide(t, U.send - 0.3, U.send + 0.5), s = lerp(1.45, 1.05, glide(t, U.pub + 0.6, U.pub + 1.4)), fx = lerp(560, 810, clamp((1.45 - s) / 0.4)), fy = lerp(304, 440, clamp((1.45 - s) / 0.4));
  const kid = (n: string, x: number, i: number) => <Toy t={t} n={n} x={x} y={860} s={330} a={U.link - 0.1 + i * 0.12} />;
  return (
    <Bg c={C.lilac}>
      <div style={{ ...W, transform: `translateY(${-z * 330}px) scale(${1 - 0.3 * z})` }}>
        <Card x={150} y={100} w={1620} h={880} r={44} style={{ background: "#23252c" }}>
          <div style={{ position: "absolute", width: 1620, height: 880, transformOrigin: "0 0", transform: `translate(${810 - fx * s}px, ${440 - fy * s}px) scale(${s})` }}>
            <div style={{ position: "absolute", left: 0, top: 104, width: 1620, height: 776, background: "linear-gradient(#a9d8ff,#e8f5ff 50%,#93dda4 50%)" }}><Toy t={t} n="tower" x={790} y={330} s={360} still /><Toy t={t} n="house" x={985} y={420} s={330} still /><Toy t={t} n="castle" x={1350} y={350} s={470} still /></div>
            <div style={{ position: "absolute", left: 0, top: 0, right: 0, height: 104, background: "#23252c", color: "#fff", display: "flex", alignItems: "center", gap: 46, padding: "0 40px", fontSize: 34, fontWeight: 650 }}><StudioIcon size={58} /><span style={{ background: menu > 0.1 ? "#4a7dff" : "transparent", borderRadius: 14, padding: "10px 20px 12px" }}>File</span><span style={{ color: "#8f94a3" }}>Home</span><span style={{ color: "#8f94a3" }}>Model</span><span style={{ color: "#8f94a3" }}>Test</span></div>
            <div style={{ position: "absolute", left: 140, top: 112, width: 540, borderRadius: 26, background: "#fff", padding: "16px 0", fontSize: 40, fontWeight: 620, letterSpacing: "-0.03em", opacity: clamp(menu * 2), transformOrigin: "0 0", transform: `scale(${lerp(0.7, 1, menu)})`, boxShadow: "0 24px 50px rgba(0,0,0,0.35)" }}>{["New", "Open", "Save", "Publish to Roblox"].map((m, i) => <div key={m} style={{ padding: "15px 34px 19px", background: i === 3 && t > U.pub ? "#dbe7ff" : undefined }}>{m}</div>)}</div>
            <div style={{ ...W, background: "rgba(20,20,30,0.4)", opacity: dlg }} />
            <div style={{ position: "absolute", left: 370, top: 190, width: 880, height: 500, borderRadius: 40, background: "#fff", opacity: clamp(dlg * 2), transform: `translateY(${(1 - dlg) * 90}px) scale(${lerp(0.9, 1, dlg)})` }}>
              <Toy t={t} n="house" x={150} y={150} s={230} still shadow={0} /><Txt x={280} y={90} size={76} weight={700} style={{ letterSpacing: "-0.05em" }}>Bake a House</Txt>
              <div style={{ position: "absolute", left: 40, right: 40, top: 300, height: 140, borderRadius: 32, background: "#f1f2f6", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 44px", fontSize: 52, fontWeight: 650, letterSpacing: "-0.04em" }}>Public<Toggle on={on} s={1.7} /></div>
            </div>
            <Cursor t={t} size={72} path={[[U.a, 700, 600], [U.file + 0.12, 180, 62, true], [U.pub + 0.55, 400, 400, true], [U.pb + 0.3, 1140, 570, true], [U.send, 1240, 740]]} />
          </div>
        </Card>
      </div>
      {kid("kid1", 420, 0)}{kid("kid2", 780, 1)}{kid("kid3", 1140, 2)}{kid("kid4", 1500, 3)}
      <Sprinkles t={t} a={U.link + 0.2} x={960} y={760} r={760} n={40} />
    </Bg>
  );
}

/* ---------------------------------------------------------------- Risebrick */
export const K = { a: say("now that was five"), five: say("that was five steps", 2), w: say("with risebrick it will"), r: say("with risebrick it will", 1), one: say("it will be one", 3), ty: say("you type your sentence"), plan: say("makes the plan", 2), map: say("builds the map", 2), scr: say("writes the scripts", 2), tst: say("tests the game", 2), on: say("puts it on roblox", 3), no: say("its not out yet"), but: say("but you already know"), early: say("how to get in early", 4), get: say("get the skill and youre"), list: say("youre on the list", 3), url: say("risebrick.com slash skill") };
const COL = [C.lemon, C.pink, C.mint, C.sky, C.lilac], NAMES = ["Skill", "Connect", "Idea", "Build", "Fix"];
function FiveToOne({ t }: P) {
  const m = glide(t, K.w - 0.15, K.r + 0.25), k = spring(t, K.r + 0.12);
  return (
    <Bg c={NIGHT}>
      {NAMES.map((n, i) => <div key={n} style={{ position: "absolute", left: 960 - 160 + (i - 2) * 350 * (1 - m), top: 400, width: 320, height: 360, borderRadius: 56, background: COL[i], transform: `scale(${spring(t, K.a + 0.1 + i * 0.13) * (1 - 0.55 * m)}) rotate(${(i - 2) * 9 * m}deg)`, opacity: 1 - glide(t, K.r + 0.1, K.r + 0.25) }}><div style={{ position: "absolute", left: 0, right: 0, top: 34, textAlign: "center", fontSize: 180, lineHeight: 1, fontWeight: 700, letterSpacing: "-0.06em" }}>{i + 1}</div><div style={{ position: "absolute", left: 0, right: 0, bottom: 36, textAlign: "center", fontSize: 50, fontWeight: 650, letterSpacing: "-0.04em" }}>{n}</div></div>)}
      <div style={{ position: "absolute", left: 960 - 270, top: 300, transform: `scale(${k})` }}><Mark w={540} /></div>
      <Say t={t} show="Five steps" a={K.five - 0.3} y={150} size={150} color="#fff" out={K.w - 0.2} />
      <Say t={t} show="With Risebrick: *one*" a={K.r - 0.1} y={820} size={150} color="#fff" accent={LIME} />
    </Bg>
  );
}
function Machine({ t }: P) {
  const txt = "You bake a cake, and it grows into a house", n = Math.round(clamp((t - K.ty) / 1.1) * txt.length), go = K.plan - 0.3;
  const steps: [string, number, string][] = [["Plan", K.plan, "seed"], ["Map", K.map, "land"], ["Scripts", K.scr, "bakery"], ["Test", K.tst, "chef"], ["Roblox", K.on, "castle"]];
  return (
    <Bg c={NIGHT}>
      <div style={{ position: "absolute", left: 130, top: 90, display: "flex", alignItems: "center", gap: 24 }}><Mark w={100} /><span style={{ fontFamily: "Montserrat", fontWeight: 900, fontSize: 72, letterSpacing: "-0.05em", color: "#fff" }}>risebrick</span></div>
      <Txt x={1290} y={112} w={500} align="right" size={36} color="#8b90a3">Planned, not out yet</Txt>
      <div style={{ position: "absolute", left: 130, top: 240, width: 1660, height: 190, borderRadius: 50, background: "#191c25", border: "4px solid #2d3240", boxSizing: "border-box", display: "flex", alignItems: "center", padding: "0 40px 0 60px", color: "#fff", fontSize: 62, fontWeight: 600, letterSpacing: "-0.045em", whiteSpace: "nowrap" }}><span>{txt.slice(0, n)}</span><span style={{ width: 6, height: 76, background: LIME, marginLeft: 6, opacity: t < go ? 1 : 0 }} /><div style={{ marginLeft: "auto", width: 118, height: 118, borderRadius: 38, background: LIME, display: "grid", placeItems: "center", transform: `scale(${1 - 0.16 * bump(t, go - 0.1, 0.3)})` }}><svg width={60} height={60} viewBox="0 0 24 24" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="M12 20V5M5 11.500 12 4.500l7 7" /></svg></div></div>
      {steps.map(([name, a, toy], i) => { const k = spring(t, a - 0.12), d = settle(t, a + 0.35, 0.5); return <div key={name} style={{ position: "absolute", left: 130 + i * 336, top: 520, width: 316, height: 430, borderRadius: 50, background: k > 0.02 ? COL[i] : "#14161e", border: k > 0.02 ? undefined : "4px solid #232733", boxSizing: "border-box", transform: `scale(${1 + 0.06 * bump(t, a - 0.1, 0.4)})` }}><Toy t={t} n={toy} x={158} y={165} s={260} a={a - 0.1} from={0.2} shadow={0} />{k > 0.02 && <div style={{ position: "absolute", left: 0, right: 0, bottom: 38, display: "flex", justifyContent: "center", alignItems: "center", gap: 14, fontSize: 52, fontWeight: 680, letterSpacing: "-0.045em" }}><Tick size={46} k={d} />{name}</div>}</div>; })}
    </Bg>
  );
}
function NotOut({ t }: P) {
  const z = glide(t, K.but - 0.3, K.but + 0.4), u = glide(t, K.url - 0.45, K.url + 0.15);
  return (
    <Bg c={NIGHT}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 330, display: "grid", placeItems: "center", opacity: 1 - z }}><div style={{ transform: `rotate(-5deg) scale(${lerp(2.2, 1, settle(t, K.no + 0.1, 0.5))})`, opacity: clamp((t - K.no - 0.05) * 9), border: `16px solid ${LIME}`, borderRadius: 50, padding: "30px 80px 48px", color: LIME, fontSize: 230, lineHeight: 1, fontWeight: 700, letterSpacing: "-0.06em" }}>Not out yet</div></div>
      <Say t={t} show="Get in *early*" a={K.but + 0.3} y={110} size={150} color="#fff" accent={LIME} />
      <div style={{ ...W, transform: `translateY(${-u * 40}px)` }}>
        <Lift style={{ left: 480, top: 370, transform: `scale(${spring(t, K.but + 0.5)}) rotate(-6deg)` }}><SkillFile s={0.95} /></Lift>
        <svg width={260} height={100} viewBox="0 0 260 100" style={{ position: "absolute", left: 850, top: 540 }}><path d="M14 50H230M184 10 234 50 184 90" fill="none" stroke={LIME} strokeWidth={20} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={420} strokeDashoffset={420 * (1 - settle(t, K.get + 0.55, 0.7))} /></svg>
        <div style={{ position: "absolute", left: 1170, top: 430, transform: `scale(${spring(t, K.list - 0.15)})`, width: 330, height: 330, borderRadius: 80, background: "#fff", display: "grid", placeItems: "center" }}><Mark w={200} /><div style={{ position: "absolute", right: -40, top: -40 }}><Tick size={110} k={settle(t, K.list + 0.15, 0.5)} /></div></div>
      </div>
      <Pill x={960} y={900} k={spring(t, K.url - 0.35)} bg={LIME} size={104}>risebrick.com/skill</Pill>
    </Bg>
  );
}

/* ---------------------------------------------------------------- the end */
export const X = { a: say("so thats it one"), s: say("one small thing plus", 0, 2), p: say("plus one surprise", 0, 2), p2: say("plus one surprise", 2, 2), get: say("get the skill from the"), first: say("from the first link", 2), b: say("and build something tonight"), tell: say("and tell me in"), what: say("what should your cake"), into: say("your cake turn into", 3) };
function Recap({ t }: P) {
  const z = glide(t, X.get - 0.4, X.get + 0.3);
  return (
    <Bg c={C.lemon}>
      <div style={{ ...W, transform: `translateX(${-z * 1920}px)` }}>
        <Loop t={t} a={[X.s, X.s + 1.1]} x={500} y={500} r={230} /><Toy t={t} n="cake" x={500} y={500} s={260} a={X.a} shadow={0} />
        <Txt x={150} y={820} w={700} align="center" size={86} weight={680} o={clamp((t - X.s) * 5)} style={{ letterSpacing: "-0.05em" }}>One small thing</Txt>
        <Txt x={860} y={400} w={200} align="center" size={210} style={{ lineHeight: 0.9, transform: `scale(${spring(t, X.p - 0.1)})` }}>+</Txt>
        <Halo x={1420} y={500} r={290} k={spring(t, X.p + 0.1)} /><Toy t={t} n="house" x={1420} y={490} s={520} a={X.p2 - 0.15} from={0.3} shadow={0} />
        <div style={{ position: "absolute", left: 1070, top: 812, width: 700, textAlign: "center", fontFamily: SERIF, fontStyle: "italic", fontSize: 106, color: HOT, opacity: clamp((t - X.p2) * 5) }}>one surprise</div>
      </div>
      <div style={{ ...W, transform: `translateX(${(1 - z) * 1920}px)` }}>
        <Lift style={{ left: 1290, top: 270, transform: `rotate(6deg) scale(${1 + 0.05 * bump(t, X.first, 0.4)})` }}><SkillFile s={1.25} /></Lift>
        <Say t={t} show="First link / *below*" a={X.first - 0.1} y={300} x={140} size={170} align="left" accent={HOT} />
        <div style={{ position: "absolute", left: 140, top: 720, padding: "22px 44px 30px", borderRadius: 34, background: LIME, fontSize: 84, fontWeight: 700, letterSpacing: "-0.05em", transformOrigin: "0 50%", transform: `scale(${spring(t, X.first + 0.3)})` }}>risebrick.com/skill</div>
      </div>
    </Bg>
  );
}
function End({ t }: P) {
  const txt = "My cake turns into ", n = Math.round(clamp((t - X.into - 0.5) / 0.9) * txt.length), ideas = ["a dragon", "a school", "a spaceship", "a volcano"], j = Math.floor(Math.max(0, t - X.into - 1.5) / 1.1) % 4;
  return (
    <Bg c={C.pink}>
      <Card x={260} y={250} w={1400} h={760} r={56}><Plate t={t} span="end" /><Preview top /></Card>
      <Say t={t} show="What should *your* cake turn into?" p="what should your cake turn into" y={80} size={112} accent={HOT} />
      <Card x={410} y={lerp(1180, 838, settle(t, X.tell + 0.3, 1))} w={1100} h={136} r={68} style={{ display: "flex", alignItems: "center", gap: 28, padding: "0 40px 0 26px", boxSizing: "border-box", fontSize: 48, fontWeight: 600, letterSpacing: "-0.04em" }}><div style={{ width: 88, height: 88, borderRadius: 44, background: C.sky, overflow: "hidden", position: "relative", flexShrink: 0 }}><Toy t={t} n="kid1" x={44} y={66} s={130} still shadow={0} /></div><span style={{ color: n ? INK : "#a498a0", whiteSpace: "nowrap" }}>{n ? txt.slice(0, n) : "Add a comment"}{t > X.into + 1.5 && <b style={{ color: HOT }}>{ideas[j]}</b>}</span></Card>
    </Bg>
  );
}

export const FOUR: Shot[] = [
  { a: G.a - 0.25, C: ThreeThings, tr: "up" },
  { a: G.one - 0.3, C: Feel, tr: "left", d: 0.7 },
  { a: G.two - 0.35, C: Fast, tr: "left" },
  { a: G.thr - 0.35, C: Name, tr: "left" },
  { a: G.so - 0.3, C: Rename, tr: "up" },
  { a: U.a - 0.25, C: Publish, tr: "left" },
  { a: K.a - 0.25, C: FiveToOne, tr: "up" },
  { a: K.ty - 0.35, C: Machine, tr: "up" },
  { a: K.no - 0.25, C: NotOut, tr: "zoom", d: 0.6 },
  { a: X.a - 0.25, C: Recap, tr: "up" },
  { a: X.tell - 0.2, C: End, tr: "zoom", d: 0.9 },
];
