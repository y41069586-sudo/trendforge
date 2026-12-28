import type React from "react";
import { Img, staticFile } from "remotion";
import { at, Beat, BLUE, bump, Cam, Card, Caret, clamp, Composer, File, glide, In, INK, lerp, Mark, Mouse, Pill, Real, RED, Rise, SANS, SERIF, settle, SKY, SOFT, Tick, Tile, Toggle, track, Txt, typed, Win, Word, Example } from "../host/kit";
import { Sheet } from "../host/partA";
import { Docs, Pop, Studio } from "../host/partB";
import { Foot, LAST, say, Say, WORDS } from "./kit";

type P = { t: number };
export const DURATION = LAST + 10;
/** full picture; nothing blends over a cut between two shots */
const Full = ({ t, n, a, b, children, s0 = 1, tag = true }: P & { n: string; a: number; b: number; children?: React.ReactNode; s0?: number; tag?: boolean }) => t < a || t >= b ? null : <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#cfd9e6" }}><Foot n={n} t={t} s={s0 === 1 ? 1 : lerp(s0, 1, settle(t, a, 1.2))} />{tag && <Example text="Claude’s map, my light and my character" />}{children}</div>;
const Up = ({ t, a, dy = 60, children, d = 0.7 }: P & { a: number; dy?: number; d?: number; children: React.ReactNode }) => { const k = settle(t, a, d); return t < a ? null : <div style={{ position: "absolute", inset: 0, opacity: clamp(k * 1.7), transform: `translateY(${((1 - k) * dy).toFixed(1)}px)` }}>{children}</div>; };
/** words of the voice, one after the other, inside a block of text; from/to = spoken words */
const Spoken = ({ t, from, n, mark = [] }: P & { from: number; n: number; mark?: [number, number][] }) => <>{WORDS.slice(from, from + n).map((w, i) => { const k = settle(t, w.s - 0.12, 0.45), hot = mark.some(([a, b]) => i >= a && i <= b); return <span key={i} style={{ opacity: clamp((t - w.s + 0.12) / 0.22), color: hot ? BLUE : undefined, display: "inline-block", whiteSpace: "pre", transform: `translateY(${((1 - k) * 14).toFixed(1)}px)` }}>{w.w}{" "}</span>; })}</>;
const iOf = (p: string) => { const s = say(p); return WORDS.findIndex((w) => w.s === s); };

/* ------------------------------------------------------------ the game, from the first picture on */
const OPUS = say("claude opus") - 0.12, THREE = say("it took three") - 0.1, SNEAK = say("you sneak past a") - 0.1, GRAB = say("you grab the fish") - 0.05, RUN = say("and you run home before") - 0.02, GROW = say("and every time you make it") - 0.05;
export const T_FILE = say("what helped claude") - 0.1;
export function Hook({ t }: P) {
  if (t >= T_FILE + 0.35) return null;
  const facts = [["3", "messages", say("three messages")], ["< 8", "minutes", say("less than eight")], ["0", "lines of code by me", say("write a single line")]] as const;
  return (<>
    <Full t={t} n="hook1" a={0} b={OPUS} tag={false} />
    <Full t={t} n="hook2" a={OPUS} b={THREE}><Pill t={t} a={say("claude opus")} x={960} y={130} size={56}>Built by Claude Opus 5.6</Pill></Full>
    <Full t={t} n="hook3" a={THREE} b={SNEAK} tag={false}>
      {facts.map(([n, l, a], i) => <Rise key={l} t={t} a={a - 0.12} x={300 + i * 424} y={905} w={396} h={210} r={40} dy={120} d={0.7}><div style={{ position: "absolute", left: 38, top: 20, fontSize: 104, lineHeight: 1.05, fontWeight: 800, letterSpacing: "-0.055em", color: BLUE }}>{n}</div><div style={{ position: "absolute", left: 40, top: 134, fontSize: 38, fontWeight: 620, letterSpacing: "-0.03em" }}>{l}</div></Rise>)}
    </Full>
    <Full t={t} n="sneak" a={SNEAK} b={GRAB}><Pill t={t} a={SNEAK + 0.12} x={960} y={960} size={48}><b style={{ color: BLUE }}>1</b>Sneak past the cat</Pill></Full>
    <Full t={t} n="grab" a={GRAB} b={RUN}><Pill t={t} a={GRAB + 0.1} x={960} y={960} size={48}><b style={{ color: BLUE }}>2</b>Grab the fish</Pill></Full>
    <Full t={t} n="flee" a={RUN} b={GROW}><Pill t={t} a={RUN + 0.1} x={960} y={960} size={48}><b style={{ color: BLUE }}>3</b>Run home</Pill></Full>
    {t >= GROW && <Beat t={t} a={GROW} b={T_FILE}><Full t={t} n="bigger" a={GROW} b={T_FILE + 1}><Pill t={t} a={say("the next fish gets bigger", 2) - 0.1} x={960} y={985} size={48}>Every round, a bigger fish</Pill></Full></Beat>}
  </>);
}

/* ------------------------------------------------------------ the free file */
export const T_HON = say("and just so nobody") - 0.35;
export function Free({ t }: P) {
  const f = say("a free file and", 0), its = say("its at risebrick"), link = say("the first link in"), mail = say("type in your email"), get = say("you get the file");
  const mv = glide(t, its - 0.5, its + 0.25), open = mail - 0.55, pg = track(t, [[0, [960, 540, 1]], [open + 0.05, [690, 640, 1.7], 0.95]]), px = (x: number, y: number) => at(pg, 180 + x * 1.0833, 100 + 60 + y * 1.0833), fld = px(330, 545), btn = px(636, 540), clk = get - 0.12;
  return (<>
    <Beat t={t} a={T_FILE} b={open - 0.05}>
      <Up t={t} a={T_FILE + 0.05} dy={160} d={1}><File x={lerp(960, 420, mv)} y={lerp(400, 540, mv)} h={lerp(440, 540, mv)} rot={-4} /></Up>
      <Say t={t} on="blue" show="One *free file*" a={f - 0.15} gap={0.17} y={730} size={150} out={its - 0.35} />
      <Txt x={760} y={250} size={46} weight={600} color={SKY} o={settle(t, its, 0.5)}>Get it here</Txt>
      <Rise t={t} a={its - 0.1} x={1295} y={410} w={1070} h={150} r={75} dy={200}><div style={{ position: "absolute", left: 60, top: 0, bottom: 0, display: "flex", alignItems: "center", fontSize: 82, fontWeight: 760, letterSpacing: "-0.05em", whiteSpace: "pre" }}><span>{typed("risebrick.com", t, its + 0.15, say("dot com slash", 1) + 0.25)}</span><span style={{ color: BLUE }}>{typed("/skill", t, say("dot com slash", 2), say("slash skill thats", 1) + 0.35)}</span><Caret t={t} size={80} c={BLUE} /></div></Rise>
      <Rise t={t} a={link - 0.25} x={1295} y={690} w={1070} h={300} dy={200}>
        <Txt x={56} y={38} size={32} weight={680}>Description</Txt>
        <div style={{ position: "absolute", left: 40, top: 96, width: 990, height: 88, borderRadius: 20, background: "#e6f1ff", transform: `scaleX(${glide(t, link + 0.1, link + 0.7)})`, transformOrigin: "0 50%" }} />
        <Txt x={62} y={113} size={41} weight={640}>Free file: <span style={{ color: BLUE }}>risebrick.com/skill</span></Txt>
        {[760, 560].map((w, i) => <div key={w} style={{ position: "absolute", left: 60, top: 212 + i * 38, width: w, height: 16, borderRadius: 9, background: "#e8eaf0" }} />)}
      </Rise>
      <Mouse t={t} a={link + 0.2} keys={[[link + 0.2, 1700, 1010], [link + 1.0, 1250, 690]]} clicks={[open - 0.2]} s={74} />
    </Beat>
    <Beat t={t} a={open} b={T_HON}>
      <Cam c={pg}><Win t={t} a={open} w={1560} h={938} y={569} bar={60} c="#fff" title={<div style={{ background: "#f0f1f4", borderRadius: 12, padding: "7px 120px", fontSize: 21 }}>risebrick.com/skill</div>}>
        <Img src={staticFile(`props/dog/page${t > get - 0.4 ? 1 : 0}.jpg`)} style={{ width: 1560, height: 877.5, display: "block", maxWidth: "none" }} />
        {t > mail && <div style={{ position: "absolute", left: 165, top: 557, width: 431, height: 56, borderRadius: 15, background: "#fff", display: "flex", alignItems: "center", paddingLeft: 19, boxSizing: "border-box", fontSize: 23, letterSpacing: "-0.01em" }}><span>{typed("you@example.com", t, mail + 0.05, mail + 0.7)}<Caret t={t} size={23} on={t < clk} /></span></div>}
      </Win></Cam>
      <Mouse t={t} a={open + 0.2} keys={[[open + 0.2, 1500, 1040], [mail, fld[0], fld[1]], [clk - 0.04, btn[0], btn[1]]]} clicks={[mail + 0.02, clk]} />
      <Rise t={t} a={clk + 0.45} x={960} y={500} w={900} h={260} r={42} dy={300} z={5}><div style={{ position: "absolute", left: 220, top: 60 }}><div style={{ fontSize: 54, fontWeight: 720, letterSpacing: "-0.04em" }}>roblox-game.zip</div><div style={{ fontSize: 34, color: SOFT, marginTop: 6, letterSpacing: "-0.02em" }}>In your inbox</div></div><File x={122} y={128} h={176} /></Rise>
    </Beat>
  </>);
}

/* ------------------------------------------------------------ what is Claude's and what is mine */
export const T_TOOL = say("by the way im also") - 0.05;
export function Honest({ t }: P) {
  const map = say("the map the cat and") + 0.1, cat = say("the map the cat and", 2), rules = say("the map the cat and", 5), light = say("i only gave it nicer"), me = say("and i put my own character") - 0.35;
  if (t < T_HON || t > T_TOOL + 0.35) return null;
  const w = track(t, [[0, [1.02]], [light + 0.1, [-0.02], 1.7]])[0] * 1920;
  const lit = (n: string) => <Img src={staticFile(`props/cat/lit_${n}.webp`)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
  return (<>
    <Full t={t} n="me1" a={T_HON} b={map} tag={false} />
    {t >= map && t < me && <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>{lit("01140")}<div style={{ position: "absolute", inset: 0, clipPath: `inset(0 ${Math.max(0, 1920 - w)}px 0 0)` }}>{lit("01110")}</div>
      {w > 0 && w < 1920 && <div style={{ position: "absolute", left: w - 4, top: 0, bottom: 0, width: 8, background: "#fff", boxShadow: "0 0 30px rgba(0,0,0,0.25)" }} />}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 1080, opacity: 1 - glide(t, light - 0.2, light + 0.1) }}>{([["The map", map], ["The cat", cat], ["The rules", rules]] as const).map(([l, a], i) => <Pill key={l} t={t} a={a + 0.05} x={560 + i * 400} y={120} size={48}><Tick s={52} k={settle(t, a + 0.25, 0.5)} />{l}</Pill>)}<Pill t={t} a={say("really what claude made", 2) - 0.1} x={960} y={250} size={44} c={BLUE} color="#fff">Made by Claude</Pill></div>
      <Pill t={t} a={light + 0.2} x={960} y={120} size={48}>Only the light is mine</Pill>
    </div>}
    {t >= me && <Beat t={t} a={me} b={T_TOOL}><Full t={t} n="me1b" a={me} b={T_TOOL + 1} tag={false}><Pill t={t} a={say("my own character in") - 0.1} x={620} y={960} size={48}>And this is my character</Pill></Full></Beat>}
  </>);
}

/* ------------------------------------------------------------ Risebrick */
export const T_WHAT = say("so what is that file") - 0.25;
export function Tool({ t }: P) {
  const nm = say("called risebrick which", 1), all = say("which is supposed to do"), one = say("in one place"), soon = say("its not out yet"), wait = say("on the waitlist too", 2), k = glide(t, all - 0.1, all + 0.75);
  return (
    <Beat t={t} a={T_TOOL} b={T_WHAT}>
      <Say t={t} on="blue" show="I’m also building" p="im also building" y={300} size={104} out={all - 0.15} />
      <div style={{ position: "absolute", left: 0, right: 0, top: lerp(470, 236, k), display: "flex", justifyContent: "center", alignItems: "center", gap: 40, opacity: clamp((t - nm + 0.15) / 0.3), transform: `translateY(${(1 - settle(t, nm - 0.15, 0.8)) * 60}px) scale(${lerp(1, 0.7, k)})` }}><Mark w={210} /><Word size={190} /></div>
      <Rise t={t} a={all + 0.15} x={960} y={600} w={1420} h={210} r={52} dy={260}>
        <div style={{ position: "absolute", left: 58, top: 0, bottom: 0, display: "flex", alignItems: "center", fontSize: 47, fontWeight: 560, letterSpacing: "-0.035em", whiteSpace: "nowrap" }}><span>{typed("A game where you steal a fish from a giant cat", t, all + 0.4, one + 0.4)}<Caret t={t} size={47} /></span></div>
        <div style={{ position: "absolute", right: 46, top: 54, width: 102, height: 102, borderRadius: 30, background: BLUE, display: "grid", placeItems: "center", opacity: t > one + 0.4 ? 1 : 0.35 }}><svg width={52} height={52} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M6 11l6-6 6 6" /></svg></div>
      </Rise>
      <Pill t={t} a={soon} x={960} y={810} size={44}>Not out yet</Pill>
      <Pill t={t} a={wait - 0.35} x={960} y={920} size={44}><Tick s={50} k={settle(t, wait - 0.1, 0.5)} />Free file = you’re on the waitlist</Pill>
    </Beat>
  );
}

/* ------------------------------------------------------------ what a skill is, and where it goes */
export const T_STU = say("then claude needs a way") - 0.25;
export function Skill({ t }: P) {
  const called = say("its called a skill"), basic = say("its basically a set"), mine = say("mine tells it to"), one = say("one small piece at"), play = say("to play the game before"), go = say("in claude you go") - 0.2, cus = say("to customize then", 1), ski = say("then to skills", 2), up = say("you upload it thats"), all = say("thats all then");
  const mv = glide(t, basic - 0.25, basic + 0.6), cs = track(t, [[0, [960, 540, 1]], [one - 0.6, [1240, 560, 1.32], 1.1]]);
  const cc = track(t, [[0, [960, 540, 1]], [ski - 0.3, [1090, 520, 1.3], 1.0], [all - 0.1, [960, 540, 1], 0.9]]), C = (x: number, y: number) => at(cc, 210 + x, 90 + 52 + y), pCus = C(110, 218), pSk = C(505, 172), drop = up + 0.45, inn = settle(t, drop + 0.05, 0.6), g = glide(t, up - 0.5, drop);
  const nav = (y: number, n: string, hit: boolean) => <div style={{ position: "absolute", left: 18, top: y, width: 264, height: 52, borderRadius: 12, background: hit ? "#e9e7e0" : "transparent", display: "flex", alignItems: "center", paddingLeft: 20, boxSizing: "border-box", fontSize: 25, fontWeight: hit ? 620 : 480, letterSpacing: "-0.02em" }}>{n}</div>;
  return (<>
    <Beat t={t} a={T_WHAT} b={called - 0.15}><Say t={t} show="So what is / *that file?*" p="so what is that file" y={370} size={170} /></Beat>
    <Beat t={t} a={called - 0.1} b={go - 0.1}><Cam c={cs}>
      <Up t={t} a={called - 0.05} dy={140}><File x={lerp(960, 420, mv)} y={lerp(370, 500, mv)} h={lerp(430, 520, mv)} o={1 - glide(t, one - 0.6, one)} /></Up>
      <Say t={t} show="It’s called *a skill*" p="its called a skill" y={700} size={140} out={basic - 0.2} />
      <Say t={t} show="Instructions *for Claude*" a={say("set of instructions that", 2)} gap={0.2} x={420} y={830} size={60} out={one - 0.5} />
      <Rise t={t} a={basic + 0.25} x={1300} y={540} w={960} h={820} dy={420} r={30}><Sheet t={t} hi={[9999, one]} />{(() => { const k = glide(t, play, play + 0.6); return <div style={{ position: "absolute", left: 60, top: 510, width: 700, height: 52, borderRadius: 10, background: "#bfe0ff", mixBlendMode: "multiply", transform: `scaleX(${k})`, transformOrigin: "0 50%" }} />; })()}</Rise>
    </Cam>
      <Pill t={t} a={mine + 0.1} b={one - 0.3} x={1300} y={1010} size={40}>This is what mine says</Pill>
    </Beat>
    <Beat t={t} a={go} b={T_STU}>
      <Cam c={cc}><Win t={t} a={go} w={1500} h={900} title="Claude">
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 300, background: "#f3f1ec", borderRight: "1px solid #e8e5dd" }}>{nav(28, "New chat", false)}{nav(88, "Projects", false)}{nav(192, "Customize", t > cus + 0.1)}</div>
        <div style={{ position: "absolute", left: 300, right: 0, top: 0, bottom: 0, opacity: 1 - clamp((t - cus - 0.12) * 7) }}><div style={{ position: "absolute", left: 0, right: 0, top: 290, textAlign: "center", fontSize: 50, fontWeight: 560, letterSpacing: "-0.035em" }}>What are we making?</div><Composer t={t} x={170} y={400} w={860} hint="Write a message…" /></div>
        {t > cus + 0.12 && <In t={t} a={cus + 0.12} style={{ position: "absolute", left: 380, right: 80, top: 50, bottom: 0 }}>
          <div style={{ fontSize: 46, fontWeight: 720, letterSpacing: "-0.04em" }}>Customize</div>
          <div style={{ display: "flex", gap: 12, marginTop: 34, fontSize: 25, fontWeight: 600, letterSpacing: "-0.02em" }}><div style={{ padding: "10px 26px", borderRadius: 14, background: t > ski + 0.1 ? INK : "#ebe9e3", color: t > ski + 0.1 ? "#fff" : INK }}>Skills</div><div style={{ padding: "10px 26px", borderRadius: 14, background: "#ebe9e3", color: "#86847d" }}>Connectors</div></div>
          {t > ski + 0.12 && <In t={t} a={ski + 0.12} style={{ position: "absolute", left: 0, right: 0, top: 200 }}>
            <div style={{ height: 300, borderRadius: 26, border: `3px dashed ${g > 0.1 && inn <= 0 ? BLUE : "#cfccc3"}`, background: g > 0.1 && inn <= 0 ? "#eef6ff" : "transparent", display: "grid", placeItems: "center", fontSize: 31, fontWeight: 560, color: "#8b8980", letterSpacing: "-0.02em", opacity: 1 - inn }}>Upload a skill</div>
            {inn > 0 && <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 150, borderRadius: 26, background: "#fff", boxShadow: "0 14px 40px rgba(30,30,60,0.10)", opacity: inn, transform: `scale(${lerp(0.96, 1, inn)})`, display: "flex", alignItems: "center", paddingRight: 44 }}><File x={88} y={74} h={96} /><div style={{ marginLeft: 164, flex: 1 }}><div style={{ fontSize: 36, fontWeight: 700, letterSpacing: "-0.035em" }}>roblox-game</div><div style={{ fontSize: 24, color: "#86847d", marginTop: 2, letterSpacing: "-0.02em" }}>Plans and builds a small, playable Roblox game</div></div><Toggle on={settle(t, drop + 0.4, 0.45)} s={1.35} /></div>}
          </In>}
        </In>}
      </Win></Cam>
      {t > ski && t < drop + 0.15 && <File x={lerp(2060, C(840, 400)[0], g)} y={lerp(1010, C(0, 400)[1], g)} h={270} rot={lerp(14, 0, g)} k={1 - 0.45 * glide(t, drop - 0.12, drop + 0.15)} o={1 - glide(t, drop, drop + 0.15)} z={40} />}
      <Mouse t={t} a={go + 0.4} keys={[[go + 0.4, 1240, 980], [cus - 0.02, pCus[0], pCus[1]], [ski + 0.02, pSk[0], pSk[1]], [up - 0.5, 1760, 960], [drop, C(870, 440)[0], C(870, 440)[1]], [all + 0.8, 1500, 980]]} clicks={[cus + 0.05, ski + 0.08]} />
    </Beat>
  </>);
}

/* ------------------------------------------------------------ into Roblox Studio */
export const T_MSG = say("and this is the first message") - 0.25;
export function Connect({ t }: P) {
  const way = say("a way into roblox", 1), ins = say("in studio you open the"), as = say("the assistant you click", 1), dots = say("on the three dots", 1), man = say("on manage mcp servers"), sw = say("you turn on claude"), now = say("from now on it"), st = man + 1.35;
  const c1 = track(t, [[0, [960, 540, 0.94]], [as - 0.5, [1420, 330, 1.75], 0.95], [as + 0.75, [1300, 600, 1.2], 0.9], [dots - 0.15, [1420, 720, 1.65], 0.9]]), P1 = (x: number, y: number) => at(c1, x, y), ico = P1(80 + 1781 * 0.9167, 40 + 27 * 0.9167), pn = settle(t, as + 0.5, 0.7), dot = P1(1759, 933), op = Math.max(dots + 0.7, as + 1.5), mn = settle(t, op, 0.45), row = P1(1500, 838);
  const c2 = track(t, [[0, [960, 540, 0.98]], [sw - 0.75, [1180, 300, 1.75], 0.9], [sw + 0.95, [960, 540, 0.98], 0.9]]), off = at(c2, 330 + 1087 * 1.05, 89 + 117 * 1.05), flip = t > sw + 0.4;
  return (<>
    <Beat t={t} a={T_STU} b={ins - 0.2}>
      <Say t={t} show="Now *into Studio*" a={way - 0.1} gap={0.2} y={190} size={140} />
      <Pop t={t} a={T_STU + 0.1} n="chat" look="ink" x={520} y={600} s={270} label="Claude" /><Pop t={t} a={way + 0.2} n="studio" x={1400} y={600} s={270} label="Roblox Studio" />
      <div style={{ position: "absolute", left: 690, width: 540, top: 597, height: 6, borderRadius: 6, background: "#d5dbe8", transform: `scaleX(${settle(t, way + 0.4, 0.9)})`, transformOrigin: "0 50%" }} />
    </Beat>
    <Beat t={t} a={ins - 0.2} b={st} cut>
      <Cam c={c1}>
        <Rise t={t} a={ins - 0.2} x={960} y={540} w={1760} h={1000} r={22} dy={700} c="transparent"><div style={{ position: "absolute", left: -80, top: -40, width: 1920, height: 1080 }}><Studio>{pn > 0 && t > as + 0.48 && <Real n="real/assistant.png" x={1760 - 706 * pn} y={40} w={690} h={810.8} r={16} style={{ boxShadow: "0 40px 80px rgba(0,0,0,0.5)" }} />}</Studio></div></Rise>
        {t > op && <div style={{ position: "absolute", left: 1210, top: 796, width: 480, height: 84, borderRadius: 14, background: t > man + 0.7 ? "#5a5c66" : "#44464e", boxShadow: "0 26px 60px rgba(0,0,0,0.55)", opacity: mn, transform: `translateY(${(1 - mn) * 20}px)`, display: "flex", alignItems: "center", paddingLeft: 30, boxSizing: "border-box", color: "#fff", fontFamily: SANS, fontSize: 37, fontWeight: 540, letterSpacing: "-0.02em" }}>Manage MCP Servers</div>}
      </Cam>
      <Mouse t={t} a={ins + 0.2} keys={[[ins + 0.2, 1300, 1000], [as + 0.3, ico[0], ico[1]], [as + 0.9, ico[0] - 60, ico[1] + 160], [op - 0.15, dot[0], dot[1]], [man + 0.65, row[0], row[1]]]} clicks={[as + 0.38, op - 0.08, man + 0.85]} />
      <Docs t={t} a={ins + 0.5} b={as - 0.3} />
    </Beat>
    <Beat t={t} a={st} b={now - 0.2}>
      <Cam c={c2}><Card x={960.5} y={540} w={1261} h={902} r={24} c="#191a1f" k={lerp(0.94, 1, settle(t, st, 0.7))}>{!flip ? <Real n="real/mcp-off.png" x={0} y={0} w={1261} h={902} /> : <Real n="real/mcp-wait.png" x={0} y={0} w={1261} h={891} />}</Card></Cam>
      <Mouse t={t} a={st - 0.01} keys={[[st, row[0], row[1]], [sw + 0.22, off[0], off[1]], [now, 1500, 900]]} clicks={[sw + 0.34]} />
    </Beat>
    <Beat t={t} a={now - 0.15} b={T_MSG - 0.05}>
      <div style={{ position: "absolute", left: 640, width: 640, top: 477, height: 6, borderRadius: 6, background: "rgba(255,255,255,0.9)" }} />
      <Pop t={t} a={now - 0.12} n="chat" look="ink" x={520} y={480} s={270} label="Claude" on="blue" /><Pop t={t} a={now} n="studio" x={1400} y={480} s={270} label="Your project" on="blue" />
      {[0, 1, 2].map((i) => { const u = ((t - now) * 0.62 + i / 3) % 1; return t > now + 0.3 ? <div key={i} style={{ position: "absolute", left: lerp(675, 1230, u) - 17, top: 463, width: 34, height: 34, borderRadius: 9, background: SKY, opacity: Math.sin(Math.PI * u) }} /> : null; })}
      <Say t={t} on="blue" show="It builds, *you watch*" a={say("it can build in", 2)} gap={0.3} y={800} size={104} />
    </Beat>
  </>);
}

/* ------------------------------------------------------------ the first message, word for word */
export const T_MAP = say("first it built the map") - 0.25;
const Letter = ({ t, a, children, h = 760 }: P & { a: number; h?: number; children: React.ReactNode }) => <Rise t={t} a={a} x={960} y={560} w={1500} h={h} r={56} dy={500}><div style={{ position: "absolute", left: 90, right: 80, top: 0, bottom: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap: 34, fontSize: 68, lineHeight: 1.24, fontWeight: 600, letterSpacing: "-0.042em" }}>{children}</div></Rise>;
export function Message({ t }: P) {
  const i0 = iOf("make me a roblox game in"), i1 = iOf("you sneak past a giant sleeping cat steal"), i2 = iOf("decide everything yourself"), i3 = iOf("and thats really all"), all = WORDS[i3].s, card = say("word for word", 2) + 0.1;
  return (<>
    <Beat t={t} a={T_MSG} b={all - 0.2}>
      <Say t={t} on="blue" show="My *first message*" a={say("this is the first message", 1)} gap={0.26} y={420} size={180} out={card - 0.1} />
      <Txt x={210} y={92} size={46} weight={600} color={SKY} o={settle(t, card + 0.15, 0.5)}>My first message, word for word</Txt>
      <Letter t={t} a={card}><div><Spoken t={t} from={i0} n={i1 - i0} /></div><div><Spoken t={t} from={i1} n={i2 - i1} mark={[[4, 6], [7, 9]]} /></div><div><Spoken t={t} from={i2} n={i3 - i2} /></div></Letter>
    </Beat>
    <Beat t={t} a={all - 0.15} b={T_MAP}><Say t={t} show="That’s *all it got*" a={say("thats really all it")} gap={0.24} y={430} size={180} /></Beat>
  </>);
}

/* ------------------------------------------------------------ the map */
export const T_RULES = say("then came the rules") - 0.12;
export function Map({ t }: P) {
  const br = say("the cat even breathes") - 0.12, L = [["A garden with a fence", say("a garden with a")], ["A house where you’re safe", say("a little house where")], ["One path, right past the cat", say("and this path that", 1)]] as const;
  return (<>
    <Full t={t} n="build" a={T_MAP} b={br}>{L.map(([s, a], i) => <Pill key={s} t={t} a={a} b={(L[i + 1]?.[1] ?? 1e9) - 0.3} x={960} y={970} size={48}>{s}</Pill>)}</Full>
    <Full t={t} n="breathe" a={br} b={T_RULES}><Pill t={t} a={say("even breathes") - 0.05} x={960} y={970} size={48}>It breathes while it sleeps</Pill></Full>
  </>);
}

/* ------------------------------------------------------------ the rules */
export const T_FAV = say("but this is my favorite") - 0.15;
export function Rules({ t }: P) {
  const run = say("when you run you") - 0.1, bar = say("fills up this bar", 2), full = say("when the bar is full") - 0.12, wake = say("the cat wakes up", 2) - 0.1, leaf = say("there are also dry leaves") - 0.15, cr = say("and they crunch even", 2), line = say("and once you have the") - 0.12, blue = say("over the blue line", 2) + 0.35;
  const lv = Math.min(0.86, 0.09 + 0.77 * glide(t, run, bar + 0.8)) + 0.14 * glide(t, full, wake - 0.05), w8 = clamp((lv - 0.55) / 0.4), hit = t > wake;
  const Bar = <div style={{ position: "absolute", left: 460, top: 900, width: 1000, opacity: settle(t, run, 0.5), transform: `translateX(${hit && t < wake + 0.5 ? 7 * Math.sin(t * 70) * (1 - (t - wake) / 0.5) : 0}px) translateY(${(1 - settle(t, run, 0.6)) * 90}px)`, fontFamily: SANS }}>
    <div style={{ height: 112, borderRadius: 56, background: "#fff", boxShadow: "0 24px 60px -14px rgba(20,40,20,0.45)", position: "relative" }}><span style={{ position: "absolute", left: 48, top: 32, fontSize: 42, fontWeight: 720, letterSpacing: "-0.04em", color: INK }}>{hit ? "Awake!" : "Noise"}</span>
      <div style={{ position: "absolute", left: 230, right: 40, top: 38, height: 36, borderRadius: 36, background: "#e6e9f0", overflow: "hidden" }}><div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${lv * 100}%`, borderRadius: 36, background: BLUE }} /><div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${lv * 100}%`, borderRadius: 36, background: "#ff9d1c", opacity: w8 }} /></div></div>
  </div>;
  return (<>
    <Full t={t} n="noise" a={T_RULES} b={full}>{Bar}</Full>
    <Full t={t} n="awake" a={full} b={leaf}>{Bar}</Full>
    <Full t={t} n="leaf" a={leaf} b={line}><Pill t={t} a={say("dry leaves on") - 0.05} b={cr - 0.15} x={1280} y={960} size={48}>Dry leaves</Pill>{t > cr - 0.02 && <Crunch t={t} a={cr - 0.02} x={1330} y={620} />}</Full>
    <Full t={t} n="line" a={line} b={T_FAV + 0.3}>
      <div style={{ position: "absolute", left: 460, top: 900, width: 1000, height: 112, borderRadius: 56, background: "#fff", boxShadow: "0 24px 60px -14px rgba(20,40,20,0.45)", opacity: settle(t, line + 0.2, 0.5) * (1 - glide(t, blue + 0.5, blue + 0.8)), transform: `translateY(${(1 - settle(t, line + 0.2, 0.6)) * 90}px)`, fontFamily: SANS }}><span style={{ position: "absolute", left: 48, top: 32, fontSize: 42, fontWeight: 720, letterSpacing: "-0.04em", color: INK }}>{t > blue ? "Safe" : "6 seconds"}</span><div style={{ position: "absolute", left: 300, right: 40, top: 38, height: 36, borderRadius: 36, background: "#e6e9f0", overflow: "hidden" }}><div style={{ position: "absolute", inset: 0, transformOrigin: "0 50%", transform: `scaleX(${1 - 0.93 * clamp((t - line - 0.35) / (blue - line - 0.35))})`, background: BLUE, borderRadius: 36 }} /></div></div>
    </Full>
  </>);
}
const Crunch = ({ t, a, x, y, s = 170 }: P & { a: number; x: number; y: number; s?: number }) => { const k = settle(t, a, 0.35), o = 1 - glide(t, a + 0.85, a + 1.15); return o <= 0 ? null : <div style={{ position: "absolute", left: x - 700, width: 1400, top: y - s / 2, textAlign: "center", fontFamily: SERIF, fontStyle: "italic", fontWeight: 560, fontSize: s, lineHeight: 1, letterSpacing: "-0.02em", color: "#fff", textShadow: "0 8px 40px rgba(40,20,0,0.65), 0 2px 8px rgba(40,20,0,0.5)", opacity: o * clamp(k * 2), transform: `rotate(-5deg) scale(${lerp(0.55, 1, k) + 0.05 * bump(t, a + 0.05, 0.3)})` }}>Crunch</div>; };

/* ------------------------------------------------------------ my favourite part */
export const T_PERF = say("it wasnt perfect though") - 0.12;
const CoinIcon = ({ s }: { s: number }) => <span style={{ width: s, height: s, borderRadius: s, background: "#f0b429", boxShadow: `inset 0 0 0 ${s * 0.17}px #d8961a`, display: "block", flexShrink: 0 }} />;
export function Favourite({ t }: P) {
  const nev = say("because i never asked"), row = say("every fish you bring") - 0.15, mon = say("and in the end youre") + 0.15, coin = say("you also earn coins") - 0.12, sock = say("you can buy soft socks", 2), who = say("i mean who comes") - 0.12;
  return (<>
    <Beat t={t} a={T_FAV} b={row}><Say t={t} show="My *favorite part*" p="my favorite part" y={410} size={170} out={nev - 0.1} /><Say t={t} show="I never *asked for it*" p="i never asked for it" y={410} size={170} /></Beat>
    <Full t={t} n="row" a={row} b={mon}><Pill t={t} a={say("makes the next one bigger") - 0.05} b={say("start with a sardine") - 0.2} x={960} y={985} size={48}>Each fish is bigger than the last</Pill><Pill t={t} a={say("start with a sardine")} x={960} y={985} size={48}>It starts with a sardine</Pill></Full>
    <Full t={t} n="monster" a={mon} b={coin}><Pill t={t} a={say("a monster thats as", 1) - 0.1} x={960} y={985} size={48}>The Monster Fish</Pill></Full>
    <Full t={t} n="socks" a={coin} b={who}><Pill t={t} a={say("earn coins and with", 1) - 0.1} b={sock - 0.15} x={1400} y={140} size={48}><CoinIcon s={50} />Coins</Pill><Pill t={t} a={sock - 0.05} x={1400} y={140} size={48}>Soft socks: you sneak faster</Pill></Full>
    {t >= who && <Beat t={t} a={who} b={T_PERF}><Full t={t} n="me2" a={who} b={T_PERF + 1} tag={false} /></Beat>}
  </>);
}

/* ------------------------------------------------------------ what went wrong */
export const T_LASTMSG = say("it only found that") - 0.12;
export function Mistakes({ t }: P) {
  const pic = say("claude took a picture") - 0.15, mv = say("so it moved the house") - 0.1, then = say("then it played a round") - 0.12, easy = say("was way too easy", 1), less = say("so it gave you less"), best = say("and the best mistake") - 0.12, beam = say("theres a beam of light") - 0.15, cr = say("crunch crunch crunch"), now = say("so now it goes around") - 0.1;
  const k = settle(t, pic + 0.35, 0.9), flash = bump(t, pic + 0.3, 0.3), sec = t < less + 0.45 ? 8 : 6, z = settle(t, less + 0.45, 0.5);
  const crs = [0, 1, 2].map((i) => say("crunch crunch crunch", i));
  return (<>
    <Beat t={t} a={T_PERF} b={pic}><Say t={t} show="It wasn’t *perfect*" p="it wasnt perfect" y={420} size={180} /></Beat>
    <Beat t={t} a={pic} b={mv} cut>
      <div style={{ position: "absolute", left: 960 - 660, top: 540 - 420, width: 1320, height: 830, background: "#fff", borderRadius: 22, boxShadow: "0 60px 110px -20px rgba(0,16,60,0.55)", opacity: clamp(k * 2), transform: `rotate(${lerp(-9, -2, k)}deg) scale(${lerp(0.72, 1, k)})` }}><div style={{ position: "absolute", left: 28, right: 28, top: 28, height: 711, overflow: "hidden", borderRadius: 8 }}><Foot n="photo" t={t} /></div><Txt x={40} y={758} size={36} weight={600}>What Claude saw</Txt></div>
      {flash > 0 && <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: flash * 0.7 }} />}
      <Pill t={t} a={say("right in front of the cat") - 0.1} x={960} y={985} size={46} c={RED} color="#fff">The house hides the cat</Pill>
    </Beat>
    <Full t={t} n="moved" a={mv} b={then}><Pill t={t} a={say("moved the house then") + 0.75} x={960} y={985} size={48}><Tick s={52} k={settle(t, say("moved the house then") + 0.95, 0.5)} />Much better</Pill></Full>
    <Beat t={t} a={then} b={best - 0.1}>
      <Rise t={t} a={then} x={1290} y={540} w={1060} h={740} r={40} dy={200}><Foot n="flee" t={lerp(18.2, 20.25, clamp((t - then) / 5.5))} x={60} /></Rise>
      <Say t={t} on="blue" show="Time to / *get home*" a={then + 0.35} gap={0.2} x={110} align="left" y={210} size={104} />
      <Up t={t} a={easy - 0.5}><div style={{ position: "absolute", left: 104, top: 480, fontFamily: SANS, fontWeight: 800, fontSize: 330, lineHeight: 1, letterSpacing: "-0.06em", color: "#fff", transform: `scale(${sec === 6 ? lerp(0.7, 1, z) : 1})`, transformOrigin: "0 80%" }}>{sec}<span style={{ fontSize: 110, letterSpacing: "-0.04em", marginLeft: 20 }}>sec</span></div></Up>
      <Pill t={t} a={easy} b={less - 0.05} x={390} y={900} size={42}>Way too easy</Pill><Pill t={t} a={less + 0.6} x={390} y={900} size={42}><Tick s={46} k={settle(t, less + 0.8, 0.5)} />Now you have to run</Pill>
    </Beat>
    <Beat t={t} a={best} b={beam}><Say t={t} show="The *best mistake*" p="the best mistake" y={420} size={180} /></Beat>
    <Full t={t} n="shine" a={beam} b={T_LASTMSG + 0.3}><Pill t={t} a={say("shows new players the", 1)} b={say("claude followed it like") - 0.15} x={960} y={985} size={48}>The light shows new players the way</Pill><Pill t={t} a={say("claude followed it like")} b={say("straight through the leaves") - 0.2} x={960} y={985} size={48}>Claude tries it like a new player</Pill>
      {crs.map((a, i) => t > a - 0.03 && t < (crs[i + 1] ?? cr + 9) ? <Crunch key={i} t={t} a={a - 0.03} x={[560, 1330, 600][i]} y={[620, 470, 400][i]} s={190} /> : null)}
      <Pill t={t} a={now + 1.2} x={960} y={985} size={48}><Tick s={52} k={settle(t, now + 1.4, 0.5)} />Now it goes around the leaves</Pill></Full>
  </>);
}

/* ------------------------------------------------------------ the last message */
export const T_CMP = say("i also wanted to know") - 0.25;
export function LastMessage({ t }: P) {
  const i0 = iOf("keep going until everything"), i1 = iOf("then play it once yourself and"), i2 = iOf("if you only take one"), one = WORDS[i2].s, take = say("take that message"), k = settle(t, take, 0.6);
  return (
    <Beat t={t} a={T_LASTMSG} b={T_CMP}>
      <Say t={t} on="blue" show="Because of my / *last message*" p="because of my last message" y={320} size={170} out={WORDS[i0].s - 0.5} />
      <Txt x={210} y={150} size={46} weight={600} color={SKY} o={settle(t, WORDS[i0].s - 0.2, 0.5)}>My last message</Txt>
      <Letter t={t} a={WORDS[i0].s - 0.45} h={620}><div style={{ fontSize: 78 }}><Spoken t={t} from={i0} n={i1 - i0} /></div><div style={{ fontSize: 78 }}><Spoken t={t} from={i1} n={i2 - i1} mark={[[1, 4], [6, 9]]} /></div></Letter>
      {t > one && <div style={{ position: "absolute", left: 210, top: 250, width: 1500, height: 620, borderRadius: 56, boxShadow: `0 0 0 ${10 * k}px ${SKY}`, opacity: k }} />}
      <Pill t={t} a={take} x={960} y={960} size={50}>Copy this one</Pill>
    </Beat>
  );
}

/* ------------------------------------------------------------ with and without the file */
export const T_PROM = say("now what i cant promise") - 0.2;
export function Compare({ t }: P) {
  const same = say("the same three messages") - 0.1, wo = say("without it and"), good = say("and honestly that game") - 0.15, dark = say("youre a mouse in") - 0.25, buy = say("but there was nothing to") - 0.12, sav = say("nothing got saved"), gone = say("everything was gone"), wit = say("with the file you") - 0.2, keep = say("you keep your coins"), rea = say("a reason to come");
  const n = Math.round(94 * clamp(1 - (t - gone + 0.1) / 0.6)), m = Math.round(94 * settle(t, keep - 0.1, 0.8));
  const Line = ({ s, a, y }: { s: string; a: number; y: number }) => <Up t={t} a={a - 0.1} d={0.6}><div style={{ position: "absolute", left: 190, top: y, display: "flex", alignItems: "center", gap: 40, fontFamily: SANS, fontSize: 92, fontWeight: 740, letterSpacing: "-0.048em", color: INK }}><Tick s={96} k={settle(t, a + 0.1, 0.5)} no c="#a9aebb" />{s}</div></Up>;
  return (<>
    <Beat t={t} a={T_CMP} b={same}><Up t={t} a={T_CMP} dy={120}><File x={960} y={350} h={430} rot={-4} /></Up><Say t={t} show="Does it *make a difference?*" a={say("even makes a difference") - 0.3} gap={0.17} y={690} size={130} /></Beat>
    <Beat t={t} a={same} b={good}>
      <Say t={t} show="The same *3 messages*" p="the same three messages" a={same + 0.1} gap={0.2} y={150} size={130} />
      {[0, 1].map((i) => <Rise key={i} t={t} a={same + 0.25 + i * 0.12} x={i ? 1390 : 530} y={650} w={780} h={560} r={48} dy={240}>{i ? <div style={{ opacity: 1 }}><File x={390} y={230} h={300} o={0.16} /><svg width={780} height={460} style={{ position: "absolute", left: 0, top: 0 }}><path d="M250 360 530 100" stroke={INK} strokeWidth={18} strokeLinecap="round" pathLength={1} strokeDasharray="1 2" strokeDashoffset={1 - glide(t, wo, wo + 0.35)} /></svg></div> : <File x={390} y={230} h={300} />}<Txt x={0} w={780} y={430} align="center" size={58} weight={720} style={{ letterSpacing: "-0.045em" }}>{i ? "Without the file" : "With the file"}</Txt></Rise>)}
    </Beat>
    <Beat t={t} a={good} b={dark}><Say t={t} show="Also *a good game*" a={good + 0.2} gap={0.28} y={420} size={180} /></Beat>
    <Full t={t} n="dark" a={dark} b={buy + 0.3} tag={false}><Example text="The game without the file. Claude’s room, my light and my character" /><Pill t={t} a={say("the cat opens one eye", 2)} x={960} y={985} size={48}>One eye is open</Pill></Full>
    <Beat t={t} a={buy} b={wit}>
      <Txt x={194} y={190} size={46} weight={600} color={SOFT} o={settle(t, buy + 0.1, 0.5)}>Without the file</Txt>
      <Line s="Nothing to buy" a={say("nothing to buy")} y={300} /><Line s="Nothing saved" a={sav} y={460} /><Line s="All gone when you leave" a={gone} y={620} />
      <Rise t={t} a={sav - 0.3} x={1500} y={440} w={440} h={230} r={48} dy={160}><div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 30, fontSize: 120, fontWeight: 780, letterSpacing: "-0.05em" }}><CoinIcon s={96} />{n}</div></Rise>
    </Beat>
    <Beat t={t} a={wit} b={T_PROM}>
      <Txt x={460} w={1000} align="center" y={200} size={46} weight={600} color={SKY} o={settle(t, wit + 0.15, 0.5)}>With the file</Txt>
      <Rise t={t} a={keep - 0.25} x={960} y={460} w={620} h={280} r={60} dy={200}><div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 36, fontSize: 160, fontWeight: 780, letterSpacing: "-0.05em" }}><CoinIcon s={124} />{m}</div></Rise>
      <Pill t={t} a={keep + 0.45} x={960} y={660} size={42}><Tick s={46} k={settle(t, keep + 0.65, 0.5)} />Saved</Pill>
      <Say t={t} on="blue" show="A reason to *come back*" a={rea} gap={0.14} y={790} size={124} />
    </Beat>
  </>);
}

/* ------------------------------------------------------------ what I cannot promise, and how to publish */
export const T_OWN = say("and if you want to make your own") - 0.2;
export function Limits({ t }: P) {
  const bef = say("so before you publish it") - 0.1, fr = say("play it with one friend"), hap = say("when youre both happy") - 0.2, fil = say("click on file and", 1), pub = say("then on publish to", 1);
  const cs = track(t, [[0, [960, 540, 0.94]], [fil - 0.45, [640, 350, 1.55], 0.9]]), S = (x: number, y: number) => at(cs, x, y);
  return (<>
    <Full t={t} n="me3" a={T_PROM} b={bef + 0.3} tag={false}>{([["My own test version of Studio", say("my own test version")], ["Not in the real Roblox Studio", say("not in the real one")], ["Claude can’t hear the sounds", say("claude cant hear the")]] as const).map(([s, a], i) => <Up key={s} t={t} a={a - 0.1} dy={30}><div style={{ position: "absolute", left: 90, top: 640 + i * 118, height: 96, borderRadius: 48, background: "#fff", color: INK, display: "flex", alignItems: "center", gap: 20, padding: "0 44px 0 30px", fontFamily: SANS, fontSize: 45, fontWeight: 660, letterSpacing: "-0.035em", boxShadow: "0 18px 40px -8px rgba(20,40,20,0.4)" }}><span style={{ width: 22, height: 22, borderRadius: 22, background: BLUE }} />{s}</div></Up>)}</Full>
    <Beat t={t} a={bef} b={hap}>
      <Say t={t} show="Before you *publish*" p="before you publish" y={420} size={170} out={say("play it yourself and then play") - 0.2} /><Say t={t} show="First *play it*" a={say("play it yourself and then play")} gap={0.2} y={180} size={150} out={fr - 0.1} /><Say t={t} show="Then *with a friend*" a={fr} gap={0.2} y={180} size={150} />
      <Pop t={t} a={say("play it yourself and then play") - 0.1} n="play" look="blue" x={lerp(960, 640, glide(t, fr - 0.35, fr + 0.3))} y={650} s={300} label="You" /><Pop t={t} a={fr} n="play" x={1280} y={650} s={300} label="One friend" />
    </Beat>
    <Beat t={t} a={hap} b={T_OWN}>
      <Cam c={cs}><Rise t={t} a={hap} x={960} y={540} w={1760} h={1060} r={22} dy={700} c="#191a1f"><div style={{ position: "absolute", left: 24, top: 0, height: 60, display: "flex", alignItems: "center", gap: 8, color: "#fff", fontSize: 29, fontWeight: 520, letterSpacing: "-0.015em" }}>{["File", "Edit", "View", "Window"].map((n, i) => <span key={n} style={{ padding: "5px 18px 7px", borderRadius: 9, background: i === 0 && t > fil + 0.52 ? "#3a6cf0" : "transparent" }}>{n}</span>)}</div><Real n="real/toolbar.png" x={0} y={60} w={1760} h={124.7} /><div style={{ position: "absolute", left: 0, right: 0, top: 185, bottom: 0, overflow: "hidden" }}><Real n="real/street.jpg" x={0} y={-60} w={1760} h={990} /></div></Rise>
        {t > fil + 0.56 && <In t={t} a={fil + 0.56} dy={-10} style={{ position: "absolute", left: 104, top: 72, width: 460, borderRadius: 16, background: "#30323c", boxShadow: "0 40px 80px rgba(0,0,0,0.5)", color: "#fff", fontFamily: SANS, fontSize: 34, fontWeight: 500, letterSpacing: "-0.02em", padding: 10 }}>{["Save to File", "Save to Roblox", "Publish to Roblox"].map((n, i) => <div key={n} style={{ padding: "12px 22px 14px", borderRadius: 11, background: i === 2 && t > pub + 0.3 ? "#3a6cf0" : "transparent" }}>{n}</div>)}</In>}</Cam>
      <Mouse t={t} a={hap + 0.4} keys={[[hap + 0.4, 1300, 960], [fil + 0.4, S(136, 42)[0], S(136, 42)[1]], [pub + 0.4, S(380, 238)[0], S(380, 238)[1]]]} clicks={[fil + 0.5, pub + 0.75]} s={70} /><Docs t={t} a={hap + 0.5} b={fil - 0.4} />
    </Beat>
  </>);
}

/* ------------------------------------------------------------ change two things */
export const T_END = say("the file is the first link") - 0.2;
const Slot = ({ t, w, list, on }: P & { w: number; list: [string, number][]; on: number }) => { let i = 0; while (i + 1 < list.length && t >= list[i + 1][1]) i++; const k = i ? settle(t, list[i][1], 0.55) : 1, h = settle(t, on, 0.5); return <span style={{ position: "relative", display: "inline-block", width: w, height: 130, verticalAlign: "bottom", margin: "0 10px" }}><span style={{ position: "absolute", inset: "4px 0 2px", borderRadius: 30, background: "#e3f0ff", opacity: h, transform: `scale(${lerp(0.92, 1, h)})` }} /><span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontFamily: SERIF, fontStyle: "italic", fontWeight: 500, fontSize: 112, letterSpacing: "-0.014em", color: h > 0.3 ? BLUE : INK, opacity: clamp(k * 1.6), transform: `translateY(${(1 - k) * 34}px)`, whiteSpace: "nowrap" }}>{list[i][0]}</span></span>; };
export function Yours({ t }: P) {
  const two = say("change two things"), dr = say("a dragon and you"), gold = say("its gold or", 1), te = say("your teacher and you", 1), ph = say("your phone back", 1);
  return (
    <Beat t={t} a={T_OWN} b={T_END}>
      <Say t={t} show="Make *your own*" p="make your own" y={150} size={130} out={two - 0.3} /><Say t={t} show="Change *two things*" p="change two things" y={150} size={130} />
      <Rise t={t} a={say("take my first message") - 0.1} x={960} y={640} w={1560} h={560} r={56} dy={300}><div style={{ position: "absolute", left: 96, top: 88, fontSize: 92, lineHeight: "130px", fontWeight: 700, letterSpacing: "-0.048em", whiteSpace: "nowrap" }}><div>You sneak past</div><div>a sleeping<Slot t={t} w={420} on={two} list={[["cat", 0], ["dragon", dr], ["teacher", te]]} />and</div><div>steal<Slot t={t} w={560} on={two + 0.4} list={[["a fish", 0], ["its gold", gold], ["your phone", ph]]} /></div></div></Rise>
    </Beat>
  );
}

/* ------------------------------------------------------------ the ending */
export function Ending({ t }: P) {
  const link = say("the first link in the", 0, 2), tell = say("and tell me in the comments") - 0.15, what = say("what should i steal next"), room = say("because i think im done") - 0.3, hold = LAST + 1.7, k = settle(t, hold, 1.1);
  return (<>
    <Beat t={t} a={T_END} b={tell}><Up t={t} a={T_END + 0.05} dy={120}><File x={500} y={540} h={560} rot={-4} /></Up><Say t={t} on="blue" show="The free file" a={T_END + 0.2} gap={0.16} x={860} align="left" y={350} size={130} /><Say t={t} on="blue" show="*first link below*" a={link} gap={0.22} x={860} align="left" y={500} size={130} /></Beat>
    <Beat t={t} a={tell} b={room - 0.05}>
      <Say t={t} show="Tell me / *in the comments*" p="tell me in the comments" y={230} size={150} out={what - 0.2} /><Say t={t} show="What should I / *steal next?*" p="what should i steal next" y={230} size={150} />
      <Rise t={t} a={tell + 0.2} x={960} y={740} w={1240} h={170} r={85} dy={160}><div style={{ position: "absolute", left: 36, top: 35, width: 100, height: 100, borderRadius: 100, background: "linear-gradient(#5aa9ff, #0a6fe0)" }} /><div style={{ position: "absolute", left: 176, top: 0, bottom: 0, display: "flex", alignItems: "center", fontSize: 50, fontWeight: 520, letterSpacing: "-0.03em", color: t > what + 0.6 ? INK : "#a3a8b6" }}><span>{t > what + 0.6 ? typed("A whole pizza from a bear", t, what + 0.6, room - 0.3) : "Add a comment"}{t > what + 0.5 && <Caret t={t} size={50} c={BLUE} />}</span></div></Rise>
    </Beat>
    {t < hold + 1.2 && <Full t={t} n="last" a={room} b={1e9} tag={false} />}
    {t > hold && <div style={{ position: "absolute", inset: 0, opacity: k, background: "radial-gradient(1050px 620px at 50% 24%, rgba(74,142,212,0.42), rgba(74,142,212,0) 100%), linear-gradient(#004a94 0%, #0a56a4 45%, #2673c0 100%)" }}>
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${(1 - k) * 40}px)` }}><div style={{ position: "absolute", left: 0, right: 0, top: 380, display: "flex", justifyContent: "center", alignItems: "center", gap: 40 }}><Mark w={190} /><Word size={172} /></div><Txt x={460} w={1000} y={590} align="center" size={56} color={SKY} weight={600}>Coming soon</Txt></div>
      <Pill t={t} a={hold + 0.9} x={960} y={790} size={40}>Free file: first link in the description</Pill>
    </div>}
  </>);
}
