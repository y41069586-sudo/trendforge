/**
 * Scenes of the cat film. Editing like the cake film: a new stage with its own calm colour for almost every sentence, a number as tall as the picture for every step,
 * cut-out 3D things of the game, words that arrive with the voice. Type, windows and the blue accent stay those of the Host film.
 */
import type React from "react";
import { Img, staticFile } from "remotion";
import { at, BLUE, bump, Cam, Card, Caret, clamp, Composer, Example, File, glide, In, INK, lerp, LIFT, Mark, Mouse, Pill, Real, RED, Rise, SANS, SERIF, settle, SKY, SOFT, Tick, Toggle, track, Txt, typed, Win, Word } from "../host/kit";
import { Sheet } from "../host/partA";
import { Docs, Pop, Studio } from "../host/partB";
import { Digit, Foot, LAST, makeB, say, Say, type Seg, Toy, WORDS } from "./kit";

type P = { t: number };
export const DURATION = LAST + 10;

/* ------------------------------------------------------------ every stage: when it comes, its colour, how it moves in */
const T = {
  honest: say("and just so nobody") - 0.35, need: say("you need three things") - 0.1, s1: say("step 1 get the skill") - 0.25, link: say("its the first link in") - 0.2, mail: say("type in your email") - 0.35, wait: say("that also puts you on") - 0.25,
  claude: say("now open claude go") - 0.3, what: say("a skill is just a") - 0.3, s2: say("step 2 connect claude") - 0.3, stu: say("open an empty baseplate") - 0.35, watch: say("claude can build in your") - 0.2,
  s3: say("step three send") - 0.3, msg: say("this is mine word") - 0.2, all: say("and thats really all") - 0.15, s4: say("step four let") - 0.25, map: say("first it built the map") - 0.25, breathe: say("the cat even breathes") - 0.12, rules: say("then came the rules") - 0.12,
  fav: say("but this is my favorite") - 0.15, row: say("every fish you bring") - 0.15, s5: say("step 5 something will") - 0.1, photo: say("here the house was") - 0.25, moved: say("so claude moved the house") - 0.1, beam: say("and theres a beam of light") - 0.15,
  last: say("it only found that") - 0.12, dont: say("dont open the code") - 0.25, coin: say("say the coin is") - 0.2, lost: say("say i dont know") - 0.15, player: say("talk like a player") - 0.25,
  cmp: say("i also sent the same") - 0.25, good: say("and honestly that game") - 0.15, dark: say("youre a mouse in") - 0.25, buy: say("but there was nothing to") - 0.12, wit: say("with the file you") - 0.25, prom: say("now what i cant promise") - 0.2,
  bef: say("so before you publish it") - 0.1, hap: say("when youre happy click") - 0.25, own: say("and if you want your own") - 0.25, five: say("now that was five") - 0.25, type: say("you type your sentence") - 0.25, early: say("but you already know") - 0.2,
  tell: say("and tell me in the comments") - 0.2, end: say("because i think im done") - 0.3,
};
export const SEGS: Seg[] = [
  { a: 0, s: "blue", tr: "up" }, { a: T.need, s: "blue", tr: "up" }, { a: T.s1, s: "sun", tr: "left" }, { a: T.link, s: "sky", tr: "up" }, { a: T.mail, s: "blue", tr: "zoom" }, { a: T.wait, s: "dark", tr: "iris" }, { a: T.claude, s: "peach", tr: "up" }, { a: T.what, s: "white", tr: "left" },
  { a: T.s2, s: "mint", tr: "left" }, { a: T.stu, s: "blue", tr: "up" }, { a: T.watch, s: "sky", tr: "iris" }, { a: T.s3, s: "lilac", tr: "left" }, { a: T.msg, s: "blue", tr: "up" }, { a: T.all, s: "sun", tr: "zoom" }, { a: T.s4, s: "peach", tr: "left" }, { a: T.map, s: "mint", tr: "up" },
  { a: T.fav, s: "sun", tr: "iris" }, { a: T.row, s: "mint", tr: "up" }, { a: T.s5, s: "sky", tr: "left" }, { a: T.photo, s: "blue", tr: "up" }, { a: T.last, s: "blue", tr: "up" }, { a: T.dont, s: "white", tr: "left" }, { a: T.coin, s: "peach", tr: "up" }, { a: T.lost, s: "mint", tr: "left" }, { a: T.player, s: "blue", tr: "iris" },
  { a: T.cmp, s: "white", tr: "up" }, { a: T.good, s: "lilac", tr: "left" }, { a: T.buy, s: "white", tr: "up" }, { a: T.wit, s: "blue", tr: "left" }, { a: T.bef, s: "sun", tr: "up" }, { a: T.hap, s: "blue", tr: "zoom" }, { a: T.own, s: "peach", tr: "left" },
  { a: T.five, s: "dark", tr: "up" }, { a: T.type, s: "blue", tr: "iris" }, { a: T.early, s: "sun", tr: "up" }, { a: T.tell, s: "white", tr: "left" },
];
const B = makeB(SEGS);

/** full picture; nothing blends over a cut between two shots */
const Full = ({ t, n, a, b, children, s0 = 1, tag = true }: P & { n: string; a: number; b: number; children?: React.ReactNode; s0?: number; tag?: boolean }) => t < a || t >= b ? null : <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#cfd9e6" }}><Foot n={n} t={t} s={s0 === 1 ? 1 : lerp(s0, 1, settle(t, a, 1.2))} />{tag && <Example text="Claude’s map, my light and my character" />}{children}</div>;
const Up = ({ t, a, dy = 60, children, d = 0.7 }: P & { a: number; dy?: number; d?: number; children: React.ReactNode }) => { const k = settle(t, a, d); return t < a ? null : <div style={{ position: "absolute", inset: 0, opacity: clamp(k * 1.7), transform: `translateY(${((1 - k) * dy).toFixed(1)}px)` }}>{children}</div>; };
/** words of the voice, one after the other, inside a block of text; from/to = spoken words */
const Spoken = ({ t, from, n, mark = [] }: P & { from: number; n: number; mark?: [number, number][] }) => <>{WORDS.slice(from, from + n).map((w, i) => { const k = settle(t, w.s - 0.12, 0.45), hot = mark.some(([a, b]) => i >= a && i <= b); return <span key={i} style={{ opacity: clamp((t - w.s + 0.12) / 0.22), color: hot ? BLUE : undefined, display: "inline-block", whiteSpace: "pre", transform: `translateY(${((1 - k) * 14).toFixed(1)}px)` }}>{w.w}{" "}</span>; })}</>;
const iOf = (p: string) => { const s = say(p); return WORDS.findIndex((w) => w.s === s); };
const Letter = ({ t, a, children, h = 760 }: P & { a: number; h?: number; children: React.ReactNode }) => <Rise t={t} a={a} x={960} y={560} w={1500} h={h} r={56} dy={500}><div style={{ position: "absolute", left: 90, right: 80, top: 0, bottom: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap: 34, fontSize: 68, lineHeight: 1.24, fontWeight: 600, letterSpacing: "-0.042em" }}>{children}</div></Rise>;
const OPUS = say("claude opus") - 0.12, THREE = say("it took three") - 0.1, SNEAK = say("you sneak past a") - 0.1, GRAB = say("you grab the fish") - 0.05, RUN = say("and you run home before") - 0.02, GROW = say("and every time you make it") - 0.05;
export function Hook({ t }: P) {
  if (t >= T.honest + 0.35) return null;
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
    {t >= GROW && <B t={t} a={GROW} b={T.honest}><Full t={t} n="bigger" a={GROW} b={T.honest + 1}><Pill t={t} a={say("the next fish gets bigger", 2) - 0.1} x={960} y={985} size={48}>Every round, a bigger fish</Pill></Full></B>}
  </>);
}
export function Honest({ t }: P) {
  const you = say("so lets make you") - 0.1, map = say("the map the cat and") + 0.1, cat = say("the map the cat and", 2), rules = say("the map the cat and", 5), light = say("i only gave it nicer"), me = say("and i put my own character") - 0.35;
  if (t < T.honest || t > T.need + 0.35) return null;
  const w = track(t, [[0, [1.02]], [light + 0.1, [-0.02], 1.7]])[0] * 1920;
  const lit = (n: string) => <Img src={staticFile(`props/cat/lit_${n}.webp`)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
  return (<>
    <Full t={t} n="me1" a={T.honest} b={map} tag={false} />
    {t >= map && t < me && <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>{lit("01140")}<div style={{ position: "absolute", inset: 0, clipPath: `inset(0 ${Math.max(0, 1920 - w)}px 0 0)` }}>{lit("01110")}</div>
      {w > 0 && w < 1920 && <div style={{ position: "absolute", left: w - 4, top: 0, bottom: 0, width: 8, background: "#fff", boxShadow: "0 0 30px rgba(0,0,0,0.25)" }} />}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 1080, opacity: 1 - glide(t, light - 0.2, light + 0.1) }}>{([["The map", map], ["The cat", cat], ["The rules", rules]] as const).map(([l, a], i) => <Pill key={l} t={t} a={a + 0.05} x={560 + i * 400} y={120} size={48}><Tick s={52} k={settle(t, a + 0.25, 0.5)} />{l}</Pill>)}<Pill t={t} a={say("really what claude made", 2) - 0.1} x={960} y={250} size={44} c={BLUE} color="#fff">Made by Claude</Pill></div>
      <Pill t={t} a={light + 0.2} x={960} y={120} size={48}>Only the light is mine</Pill>
    </div>}
    {t >= me && <B t={t} a={me} b={T.need}><Full t={t} n="me1b" a={me} b={T.need + 1} tag={false}><Pill t={t} a={say("my own character in") - 0.1} b={you} x={620} y={960} size={48}>And this is my character</Pill><Pill t={t} a={you + 0.15} x={620} y={960} size={52}>Let’s make you one</Pill></Full></B>}
  </>);
}

const Rule = ({ t, a, n, children }: P & { a: number; n: number; children: React.ReactNode }) => <Pill t={t} a={a} x={960} y={120} size={50}><b style={{ color: BLUE }}>{n}</b>{children}</Pill>;
/** title card of a step: the number as tall as the picture, a few words, a thing of the game */
const Step = ({ t, a, b, n, show, p, y = 170, children }: P & { a: number; b: number; n: string; show: string; p: string; y?: number; children: React.ReactNode }) => <B t={t} a={a} b={b}><Digit t={t} a={a + 0.05} n={n} /><Say t={t} show={show} p={p} x={800} align="left" y={y} size={150} />{children}</B>;
/** what somebody says while playing */
const Bubble = ({ t, a, x, y, w, children }: P & { a: number; x: number; y: number; w: number; children: React.ReactNode }) => { const k = settle(t, a, 0.6); return t < a ? null : <div style={{ position: "absolute", left: x, top: y, width: w, height: 170, borderRadius: 56, background: "#fff", boxShadow: LIFT, display: "grid", placeItems: "center", fontFamily: SANS, fontSize: 74, fontWeight: 720, letterSpacing: "-0.045em", color: INK, whiteSpace: "nowrap", opacity: clamp(k * 2), transform: `scale(${lerp(0.7, 1, k)})`, transformOrigin: "15% 120%" }}>{children}<svg width={70} height={56} viewBox="0 0 70 56" style={{ position: "absolute", left: 90, top: 164 }}><path d="M0 0H70Q30 14 10 56Q18 20 0 0Z" fill="#fff" /></svg></div>; };

/* ------------------------------------------------------------ three things */
export function Need({ t }: P) {
  const c = say("claude roblox studio and this"), s = say("claude roblox studio and this", 1), f = say("and this skill the", 1), free = say("the skill is free", 2), one = say("in step 1 step", 0), k = glide(t, one - 0.35, one + 0.35);
  const out = 1 - glide(t, one - 0.35, one);
  return (
    <B t={t} a={T.need} b={T.s1}>
      <Say t={t} on="blue" show="You need *three things*" p="you need three things" y={150} size={150} out={one - 0.3} />
      <div style={{ position: "absolute", inset: 0, opacity: out }}><Pop t={t} a={c - 0.1} n="chat" look="ink" x={430} y={600} s={300} label="Claude" on="blue" /><Pop t={t} a={s - 0.1} n="studio" x={960} y={600} s={300} label="Roblox Studio" on="blue" />{t > f - 0.1 && <Txt x={1290} w={400} y={758} align="center" size={60} weight={650} color="#fff" o={settle(t, f, 0.5)}>This skill</Txt>}</div>
      {t > f - 0.15 && <File x={lerp(1490, 960, k)} y={lerp(590, 470, k) + (1 - settle(t, f - 0.15, 0.8)) * 160} h={lerp(320, 600, k)} rot={lerp(5, -4, k)} o={clamp((t - f + 0.15) * 5)} />}
      <Pill t={t} a={free - 0.1} b={one - 0.35} x={1490} y={925} size={44} c={SKY}>Free</Pill>
      <Say t={t} on="blue" show="Step 1" p="step 1 step" y={830} size={120} />
    </B>
  );
}

/* ------------------------------------------------------------ step 1: the skill */
export function One({ t }: P) {
  const get = say("get the skill its"), link = say("its the first link in", 2), mail = say("type in your email"), yours = say("the file is yours", 1), wl = say("the waitlist for risebrick"), rb = say("for risebrick thats", 1), tool = say("thats the tool were building"), end = say("and at the end ill");
  const pg = track(t, [[0, [960, 540, 1]], [mail - 0.2, [690, 640, 1.7], 0.95]]), px = (x: number, y: number) => at(pg, 180 + x * 1.0833, 100 + 60 + y * 1.0833), fld = px(330, 545), btn = px(636, 540), clk = yours - 0.15, mv = glide(t, tool - 0.3, tool + 0.4);
  return (<>
    <Step t={t} a={T.s1} b={T.link} n="1" show="Get *the skill*" p="get the skill its"><File x={1330} y={690 + (1 - settle(t, get - 0.2, 0.9)) * 260} h={560} rot={-5} o={clamp((t - get + 0.2) * 5)} /></Step>
    <B t={t} a={T.link} b={T.mail}>
      <Say t={t} show="The *first link*" p="the first link in" y={120} size={150} />
      <Rise t={t} a={T.link + 0.15} x={960} y={680} w={1500} h={560} r={48} dy={420}>
        <Txt x={80} y={54} size={44} weight={700}>Description</Txt>
        <div style={{ position: "absolute", left: 56, top: 140, width: 1388, height: 140, borderRadius: 30, background: "#dcecff", transform: `scaleX(${glide(t, link - 0.1, link + 0.5)})`, transformOrigin: "0 50%" }} />
        <Txt x={92} y={166} size={68} weight={680} style={{ letterSpacing: "-0.045em" }}>Free skill: <span style={{ color: BLUE }}>risebrick.com/skill</span></Txt>
        {[1180, 1300, 900].map((w, i) => <div key={w} style={{ position: "absolute", left: 88, top: 336 + i * 62, width: w, height: 24, borderRadius: 14, background: "#e8eaf0" }} />)}
      </Rise>
      <Mouse t={t} a={T.link + 0.5} keys={[[T.link + 0.5, 1700, 1040], [link + 0.75, 1130, 632]]} clicks={[T.mail - 0.12]} s={84} />
    </B>
    <B t={t} a={T.mail} b={T.wait}>
      <Cam c={pg}><Win t={t} a={T.mail} w={1560} h={938} y={569} dy={0} bar={60} c="#fff" title={<div style={{ background: "#f0f1f4", borderRadius: 12, padding: "7px 120px", fontSize: 21 }}>risebrick.com/skill</div>}>
        <Img src={staticFile(`props/dog/page${t > yours - 0.4 ? 1 : 0}.jpg`)} style={{ width: 1560, height: 877.5, display: "block", maxWidth: "none" }} />
        {t > mail && <div style={{ position: "absolute", left: 165, top: 557, width: 431, height: 56, borderRadius: 15, background: "#fff", display: "flex", alignItems: "center", paddingLeft: 19, boxSizing: "border-box", fontSize: 23, letterSpacing: "-0.01em" }}><span>{typed("you@example.com", t, mail + 0.05, mail + 0.7)}<Caret t={t} size={23} on={t < clk} /></span></div>}
      </Win></Cam>
      <Mouse t={t} a={T.mail + 0.1} keys={[[T.mail + 0.1, 1200, 1000], [mail, fld[0], fld[1]], [clk - 0.04, btn[0], btn[1]]]} clicks={[mail + 0.02, clk]} />
      <Rise t={t} a={clk + 0.4} x={960} y={500} w={900} h={260} r={42} dy={300} z={5}><div style={{ position: "absolute", left: 220, top: 60 }}><div style={{ fontSize: 54, fontWeight: 720, letterSpacing: "-0.04em" }}>roblox-game.zip</div><div style={{ fontSize: 34, color: SOFT, marginTop: 6, letterSpacing: "-0.02em" }}>In your inbox</div></div><File x={122} y={128} h={176} /></Rise>
    </B>
    <B t={t} a={T.wait} b={T.claude}>
      <Say t={t} on="dark" show="You’re on *the waitlist*" a={wl - 0.35} gap={0.17} y={lerp(300, 150, mv)} size={lerp(130, 92, mv)} out={tool - 0.35} />
      <div style={{ position: "absolute", left: 0, right: 0, top: lerp(560, 250, mv), display: "flex", justifyContent: "center", alignItems: "center", gap: 40, opacity: clamp((t - rb + 0.15) / 0.3), transform: `translateY(${(1 - settle(t, rb - 0.15, 0.8)) * 70}px)` }}><Mark w={210} /><Word size={190} /></div>
      <Toy t={t} n="boywave" a={tool} x={560} y={770} w={300} /><Toy t={t} n="cat" a={tool + 0.15} x={1260} y={810} w={620} />
      <Pill t={t} a={tool + 0.35} b={end - 0.2} x={960} y={985} size={46}>We’re building it. Not out yet</Pill><Pill t={t} a={end} x={960} y={985} size={46}>What it does: at the end</Pill>
          </B>
  </>);
}

/* ------------------------------------------------------------ into Claude, and what is inside */
export function Skill({ t }: P) {
  const op = say("now open claude go"), cus = say("go to customize then", 2), ski = say("customize then skills", 2), up = say("and upload the file", 1), drop = up + 0.45, inn = settle(t, drop + 0.05, 0.6), g = glide(t, up - 0.5, drop), go = T.claude;
  const cc = track(t, [[0, [960, 540, 1]], [ski - 0.3, [1090, 520, 1.3], 0.9], [drop + 0.9, [960, 540, 1], 0.9]]), C = (x: number, y: number) => at(cc, 210 + x, 90 + 52 + y), pCus = C(110, 218), pSk = C(505, 172);
  const nav = (y: number, n: string, hit: boolean) => <div style={{ position: "absolute", left: 18, top: y, width: 264, height: 52, borderRadius: 12, background: hit ? "#e9e7e0" : "transparent", display: "flex", alignItems: "center", paddingLeft: 20, boxSizing: "border-box", fontSize: 25, fontWeight: hit ? 620 : 480, letterSpacing: "-0.02em" }}>{n}</div>;
  const just = say("a skill is just a"), file = say("a skill is just a", 4), reads = say("claude reads before it"), mine = say("mine tells it to"), one = say("one small piece at"), play = say("to play the game before"), mv = glide(t, reads - 0.35, reads + 0.45), cs = track(t, [[0, [960, 540, 1]], [one - 0.6, [1240, 560, 1.32], 1.1]]);
  return (<>
    <B t={t} a={go} b={T.what}>
      <Cam c={cc}><Win t={t} a={go} w={1500} h={900} title="Claude" dy={300}>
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
      <Mouse t={t} a={op} keys={[[op, 1240, 980], [cus - 0.02, pCus[0], pCus[1]], [ski + 0.02, pSk[0], pSk[1]], [up - 0.5, 1760, 960], [drop, C(870, 440)[0], C(870, 440)[1]], [drop + 1.2, 1500, 980]]} clicks={[cus + 0.05, ski + 0.08]} />
    </B>
    <B t={t} a={T.what} b={T.s2}><Cam c={cs}>
      <File x={lerp(960, 420, mv)} y={lerp(400, 500, mv) + (1 - settle(t, just - 0.2, 0.9)) * 180} h={lerp(480, 520, mv)} o={clamp((t - just + 0.2) * 5) * (1 - glide(t, one - 0.6, one))} />
      <Say t={t} show="Just *a file*" a={file - 0.4} gap={0.2} y={740} size={150} out={reads - 0.25} />
      <Say t={t} show="Claude *reads it first*" a={reads + 0.2} gap={0.17} x={420} y={830} size={60} out={one - 0.5} />
      <Rise t={t} a={reads + 0.1} x={1300} y={540} w={960} h={820} dy={420} r={30}><Sheet t={t} hi={[9999, one]} />{(() => { const k = glide(t, play, play + 0.6); return <div style={{ position: "absolute", left: 60, top: 510, width: 700, height: 52, borderRadius: 10, background: "#bfe0ff", mixBlendMode: "multiply", transform: `scaleX(${k})`, transformOrigin: "0 50%" }} />; })()}</Rise>
    </Cam>
      <Pill t={t} a={mine + 0.1} b={one - 0.3} x={1300} y={1010} size={40}>This is what mine says</Pill>
    </B>
  </>);
}

/* ------------------------------------------------------------ step 2: into Roblox Studio */
export function Two({ t }: P) {
  const con = say("connect claude to roblox"), ro = say("to roblox studio open", 1), ins = say("open an empty baseplate"), as = say("and click assistant", 1), dots = say("click the three dots"), man = say("then manage mcp servers"), sw = say("and turn this on"), pk = say("now pick claude in"), gr = say("and when it turns green"), now = T.watch, st = man + 1.3;
  const c1 = track(t, [[0, [960, 540, 0.94]], [as - 0.3, [1420, 330, 1.75], 0.8], [as + 0.8, [1300, 600, 1.2], 0.8], [dots - 0.05, [1420, 720, 1.65], 0.8]]), P1 = (x: number, y: number) => at(c1, x, y), ico = P1(80 + 1781 * 0.9167, 40 + 27 * 0.9167), pn = settle(t, as + 0.55, 0.7), dot = P1(1759, 933), op = dots + 0.75, mn = settle(t, op, 0.45), row = P1(1500, 838);
  const c2 = track(t, [[0, [960, 540, 0.98]], [sw - 0.65, [1180, 300, 1.75], 0.8], [sw + 0.85, [960, 540, 0.98], 0.8], [pk - 0.05, [1000, 620, 1.35], 0.8], [gr - 0.35, [860, 330, 1.7], 0.9]]), off = at(c2, 330 + 1087 * 1.05, 89 + 117 * 1.05), flip = t > sw + 0.4, qc = Math.min(settle(t, pk - 0.1, 0.6), 1 - glide(t, gr - 0.35, gr)), Q = at(c2, 1390, 723), hit = pk + 0.95, on = gr + 0.25;
  return (<>
    <Step t={t} a={T.s2} b={T.stu} n="2" show="Connect / *Roblox Studio*" p="connect claude to roblox" y={140}>
      <div style={{ position: "absolute", left: 1010, width: 460, top: 727, height: 8, borderRadius: 8, background: "rgba(30,60,40,0.16)", transform: `scaleX(${settle(t, ro, 0.8)})`, transformOrigin: "0 50%" }} />
      <Pop t={t} a={con} n="chat" look="ink" x={960} y={730} s={250} label="Claude" /><Pop t={t} a={ro - 0.05} n="studio" x={1520} y={730} s={250} label="Studio" />
    </Step>
    <B t={t} a={T.stu} b={st} out={0.001}>
      <Cam c={c1}>
        <Rise t={t} a={T.stu} x={960} y={540} w={1760} h={1000} r={22} dy={200} c="transparent"><div style={{ position: "absolute", left: -80, top: -40, width: 1920, height: 1080 }}><Studio>{pn > 0 && t > as + 0.53 && <Real n="real/assistant.png" x={1760 - 706 * pn} y={40} w={690} h={810.8} r={16} style={{ boxShadow: "0 40px 80px rgba(0,0,0,0.5)" }} />}</Studio></div></Rise>
        {t > op && <div style={{ position: "absolute", left: 1210, top: 796, width: 480, height: 84, borderRadius: 14, background: t > man + 0.7 ? "#5a5c66" : "#44464e", boxShadow: "0 26px 60px rgba(0,0,0,0.55)", opacity: mn, transform: `translateY(${(1 - mn) * 20}px)`, display: "flex", alignItems: "center", paddingLeft: 30, boxSizing: "border-box", color: "#fff", fontFamily: SANS, fontSize: 37, fontWeight: 540, letterSpacing: "-0.02em" }}>Manage MCP Servers</div>}
      </Cam>
      <Pill t={t} a={ins + 0.55} b={as - 0.4} x={960} y={985} size={46}>An empty baseplate</Pill>
      <Mouse t={t} a={ins + 0.2} keys={[[ins + 0.2, 1300, 1000], [as + 0.35, ico[0], ico[1]], [as + 0.9, ico[0] - 60, ico[1] + 160], [op - 0.15, dot[0], dot[1]], [man + 0.65, row[0], row[1]]]} clicks={[as + 0.43, op - 0.08, man + 0.85]} />
      <Docs t={t} a={ins + 0.5} b={as - 0.3} />
    </B>
    <B t={t} a={st} b={now}>
      <Cam c={c2}><Card x={960.5} y={540} w={1261} h={902} r={24} c="#191a1f" k={lerp(0.94, 1, settle(t, st, 0.7))}><Real n={`real/mcp-${t > on ? "on" : flip ? "wait" : "off"}.png`} x={0} y={0} w={1261} h={flip ? 891 : 902} /></Card>
        {qc > 0.01 && <Card x={1110} y={690} w={760} h={250} r={22} c="#262934" k={lerp(0.95, 1, qc)} o={qc} style={{ color: "#fff" }}><Txt x={36} y={26} size={30} color="#a9aebe">Quick connect</Txt><div style={{ position: "absolute", left: 22, right: 22, top: 92, height: 132, borderRadius: 16, background: "#363a48", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 36px", fontSize: 50, fontWeight: 640, letterSpacing: "-0.035em" }}>Claude<div style={{ width: 92, height: 52, borderRadius: 52, background: "#5b5f6e", position: "relative", overflow: "hidden" }}><div style={{ position: "absolute", inset: 0, background: "#4a66ff", opacity: settle(t, hit, 0.35) }} /><div style={{ position: "absolute", top: 5, left: 5 + 40 * settle(t, hit, 0.35), width: 42, height: 42, borderRadius: 42, background: "#fff" }} /></div></div></Card>}</Cam>
      <Pill t={t} a={hit + 0.5} b={gr + 1} x={960} y={985} size={46}>Then close Claude and open it again</Pill>
      <Mouse t={t} a={st - 0.01} b={gr} keys={[[st, row[0], row[1]], [sw + 0.22, off[0], off[1]], [sw + 1.2, 1500, 900], [hit - 0.08, Q[0], Q[1]]]} clicks={[sw + 0.34, hit]} />
    </B>
    <B t={t} a={now} b={T.s3}>
      <Say t={t} show="It builds, *you watch*" a={say("claude can build in your", 2)} gap={0.3} y={120} size={140} />
      <Toy t={t} n="house" a={now + 0.25} x={560} y={690} w={620} /><Toy t={t} n="boywave" a={now + 0.5} x={1010} y={760} w={270} /><Toy t={t} n="cat" a={now + 0.75} x={1450} y={760} w={680} />
    </B>
  </>);
}

/* ------------------------------------------------------------ step 3: the first message, word for word */
export function Three({ t }: P) {
  const i0 = iOf("make me a roblox game in"), i1 = iOf("you sneak past a giant sleeping cat steal"), i2 = iOf("decide everything yourself"), i3 = iOf("and thats really all"), card = say("word for word make", 2) + 0.05, m = say("send the first message");
  return (<>
    <Step t={t} a={T.s3} b={T.msg} n="3" show="Send / *one message*" p="send the first" y={140}>
      <Rise t={t} a={m + 0.1} x={1300} y={740} w={900} h={230} r={64} dy={260}><div style={{ position: "absolute", left: 60, top: 0, bottom: 0, display: "flex", alignItems: "center", fontSize: 60, fontWeight: 600, letterSpacing: "-0.04em" }}><span>{typed("Make me a Roblox game", t, m + 0.35, T.msg)}<Caret t={t} size={60} c={BLUE} /></span></div></Rise>
    </Step>
    <B t={t} a={T.msg} b={T.all}>
      <Say t={t} on="blue" show="Word *for word*" p="word for word make" y={420} size={180} out={card - 0.02} />
      <Txt x={210} y={92} size={46} weight={600} color={SKY} o={settle(t, card + 0.15, 0.5)}>My first message, word for word</Txt>
      <Letter t={t} a={card}><div><Spoken t={t} from={i0} n={i1 - i0} /></div><div><Spoken t={t} from={i1} n={i2 - i1} mark={[[4, 6], [7, 9]]} /></div><div><Spoken t={t} from={i2} n={i3 - i2} /></div></Letter>
    </B>
    <B t={t} a={T.all} b={T.s4}><Say t={t} show="That’s *all it got*" a={say("thats really all it")} gap={0.2} y={190} size={180} /><Toy t={t} n="boyfish" a={T.all + 0.2} x={960} y={740} w={470} /></B>
  </>);
}

/* ------------------------------------------------------------ step 4: it builds */
export function Four({ t }: P) {
  const L = [["Fence", say("a garden with a", 2)], ["House", say("a little house where", 2)], ["Path", say("and this path that", 2)], ["Cat", say("right past the cat", 3)]] as const, k = settle(t, T.map, 0.9), full = glide(t, T.breathe - 0.5, T.breathe);
  return (<>
    <Step t={t} a={T.s4} b={T.map} n="4" show="Let it *build*" p="let it build"><Toy t={t} n="house" a={T.s4 + 0.35} x={1040} y={700} w={560} /><Toy t={t} n="cat" a={say("let it build", 1)} x={1530} y={790} w={600} /></Step>
    <B t={t} a={T.map} b={T.breathe}>
      <div style={{ position: "absolute", left: lerp(70, 0, full), top: lerp(110, 0, full), width: lerp(1330, 1920, full), height: lerp(860, 1080, full), borderRadius: 44 * (1 - full), overflow: "hidden", boxShadow: LIFT, zIndex: 5, transform: `translateY(${(1 - k) * 80}px)` }}><Foot n="build" t={t} x={42} /><Example text="Claude’s map, my light" y={lerp(790, 1004, full)} /></div>
      {L.map(([s, a], i) => { const h = settle(t, a, 0.6); return <div key={s} style={{ position: "absolute", left: 1450, top: 110 + i * 220, width: 400, height: 200, borderRadius: 40, background: `rgba(255,255,255,${lerp(0.42, 1, h)})`, boxShadow: h > 0 ? `0 ${26 * h}px ${50 * h}px -16px rgba(20,60,40,${0.28 * h})` : undefined, transform: `scale(${1 + 0.05 * bump(t, a, 0.4)})` }}><div style={{ position: "absolute", left: 44, top: 0, bottom: 0, display: "flex", alignItems: "center", fontFamily: SANS, fontSize: 66, fontWeight: 740, letterSpacing: "-0.045em", color: INK, opacity: h }}>{s}</div><div style={{ position: "absolute", right: 40, top: 66 }}><Tick s={68} k={h} /></div></div>; })}
    </B>
    <Full t={t} n="breathe" a={T.breathe} b={T.rules}><Pill t={t} a={say("even breathes") - 0.05} x={960} y={970} size={48}>It breathes while it sleeps</Pill></Full>
  </>);
}

/* ------------------------------------------------------------ the rules */
export function Rules({ t }: P) {
  const run = say("when you run you") - 0.1, bar = say("fills up this bar", 2), full = say("when the bar is full") - 0.12, wake = say("the cat wakes up", 2) - 0.1, leaf = say("there are also dry leaves") - 0.15, cr = say("and they crunch even", 2), line = say("and once you have the") - 0.12, blue = say("over the blue line", 2) + 0.35;
  const lv = Math.min(0.86, 0.09 + 0.77 * glide(t, run, bar + 0.8)) + 0.14 * glide(t, full, wake - 0.05), w8 = clamp((lv - 0.55) / 0.4), hit = t > wake;
  const Bar = <div style={{ position: "absolute", left: 460, top: 900, width: 1000, opacity: settle(t, run, 0.5), transform: `translateX(${hit && t < wake + 0.5 ? 7 * Math.sin(t * 70) * (1 - (t - wake) / 0.5) : 0}px) translateY(${(1 - settle(t, run, 0.6)) * 90}px)`, fontFamily: SANS }}>
    <div style={{ height: 112, borderRadius: 56, background: "#fff", boxShadow: "0 24px 60px -14px rgba(20,40,20,0.45)", position: "relative" }}><span style={{ position: "absolute", left: 48, top: 32, fontSize: 42, fontWeight: 720, letterSpacing: "-0.04em", color: INK }}>{hit ? "Awake!" : "Noise"}</span>
      <div style={{ position: "absolute", left: 230, right: 40, top: 38, height: 36, borderRadius: 36, background: "#e6e9f0", overflow: "hidden" }}><div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${lv * 100}%`, borderRadius: 36, background: BLUE }} /><div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${lv * 100}%`, borderRadius: 36, background: "#ff9d1c", opacity: w8 }} /></div></div>
  </div>;
  return (<>
    <Full t={t} n="noise" a={T.rules} b={full}><Rule t={t} a={T.rules + 0.2} n={1}>Running makes noise</Rule>{Bar}</Full>
    <Full t={t} n="awake" a={full} b={leaf}>{Bar}</Full>
    <Full t={t} n="leaf" a={leaf} b={line}><Pill t={t} a={say("dry leaves on") - 0.05} b={0} x={1280} y={960} size={48}>Dry leaves</Pill><Rule t={t} a={leaf + 0.2} n={2}>Dry leaves crunch</Rule>{t > cr - 0.02 && <Crunch t={t} a={cr - 0.02} x={1330} y={620} />}</Full>
    <Full t={t} n="line" a={line} b={T.fav + 0.3}><Rule t={t} a={line + 0.2} n={3}>Six seconds to get home</Rule>
      <div style={{ position: "absolute", left: 460, top: 900, width: 1000, height: 112, borderRadius: 56, background: "#fff", boxShadow: "0 24px 60px -14px rgba(20,40,20,0.45)", opacity: settle(t, line + 0.2, 0.5) * (1 - glide(t, blue + 0.5, blue + 0.8)), transform: `translateY(${(1 - settle(t, line + 0.2, 0.6)) * 90}px)`, fontFamily: SANS }}><span style={{ position: "absolute", left: 48, top: 32, fontSize: 42, fontWeight: 720, letterSpacing: "-0.04em", color: INK }}>{t > blue ? "Safe" : "6 seconds"}</span><div style={{ position: "absolute", left: 300, right: 40, top: 38, height: 36, borderRadius: 36, background: "#e6e9f0", overflow: "hidden" }}><div style={{ position: "absolute", inset: 0, transformOrigin: "0 50%", transform: `scaleX(${1 - 0.93 * clamp((t - line - 0.35) / (blue - line - 0.35))})`, background: BLUE, borderRadius: 36 }} /></div></div>
    </Full>
  </>);
}
const Crunch = ({ t, a, x, y, s = 170 }: P & { a: number; x: number; y: number; s?: number }) => { const k = settle(t, a, 0.35), o = 1 - glide(t, a + 0.85, a + 1.15); return o <= 0 ? null : <div style={{ position: "absolute", left: x - 700, width: 1400, top: y - s / 2, textAlign: "center", fontFamily: SERIF, fontStyle: "italic", fontWeight: 560, fontSize: s, lineHeight: 1, letterSpacing: "-0.02em", color: "#fff", textShadow: "0 8px 40px rgba(40,20,0,0.65), 0 2px 8px rgba(40,20,0,0.5)", opacity: o * clamp(k * 2), transform: `rotate(-5deg) scale(${lerp(0.55, 1, k) + 0.05 * bump(t, a + 0.05, 0.3)})` }}>Crunch</div>; };

/* ------------------------------------------------------------ my favourite part */
const CoinIcon = ({ s }: { s: number }) => <span style={{ width: s, height: s, borderRadius: s, background: "#f0b429", boxShadow: `inset 0 0 0 ${s * 0.17}px #d8961a`, display: "block", flexShrink: 0 }} />;
export function Favourite({ t }: P) {
  const nev = say("because i never asked"), row = T.row, mon = say("and in the end youre") + 0.15, coin = say("you also earn coins") - 0.12, sock = say("you can buy soft socks", 2), who = say("i mean who comes") - 0.12;
  return (<>
    <B t={t} a={T.fav} b={row}><Say t={t} show="My *favorite part*" p="my favorite part" y={150} size={170} out={nev - 0.1} /><Say t={t} show="I never *asked for it*" p="i never asked for it" y={150} size={170} />
      {[0, 1, 2].map((i) => <Toy key={i} t={t} n="fish" a={T.fav + 0.3 + i * 0.18} x={[300, 800, 1470][i]} y={[790, 740, 690][i]} w={[260, 460, 720][i]} />)}</B>
    <Full t={t} n="row" a={row} b={mon}><Pill t={t} a={say("makes the next one bigger") - 0.05} b={say("start with a sardine") - 0.2} x={960} y={985} size={48}>Each fish is bigger than the last</Pill><Pill t={t} a={say("start with a sardine")} x={960} y={985} size={48}>It starts with a sardine</Pill></Full>
    <Full t={t} n="monster" a={mon} b={coin}><Pill t={t} a={say("a monster thats as", 1) - 0.1} x={960} y={985} size={48}>The Monster Fish</Pill></Full>
    <Full t={t} n="socks" a={coin} b={who}><Pill t={t} a={say("earn coins and with", 1) - 0.1} b={sock - 0.15} x={1400} y={140} size={48}><CoinIcon s={50} />Coins</Pill><Pill t={t} a={sock - 0.05} x={1400} y={140} size={48}>Soft socks: you sneak faster</Pill></Full>
    <Full t={t} n="me2" a={who} b={T.s5} tag={false} />
  </>);
}

/* ------------------------------------------------------------ step 5: something breaks */
export function Five({ t }: P) {
  const pic = T.photo, mv = T.moved, beam = T.beam, cr = say("crunch crunch crunch"), now = say("so now it goes around") - 0.1, k = settle(t, pic + 0.15, 0.9), flash = bump(t, pic + 0.12, 0.3), crs = [0, 1, 2].map((i) => say("crunch crunch crunch", i));
  return (<>
    <Step t={t} a={T.s5} b={pic} n="5" show="Something / *will break*" p="something will still break" y={130}><Toy t={t} n="hidden" a={say("something will still break", 1)} x={1330} y={790} w={900} /></Step>
    <B t={t} a={pic} b={mv} out={0.001}>
      <div style={{ position: "absolute", left: 960 - 660, top: 540 - 420, width: 1320, height: 830, background: "#fff", borderRadius: 22, boxShadow: "0 60px 110px -20px rgba(0,16,60,0.55)", opacity: clamp(k * 2), transform: `rotate(${lerp(-9, -2, k)}deg) scale(${lerp(0.72, 1, k)})` }}><div style={{ position: "absolute", left: 28, right: 28, top: 28, height: 711, overflow: "hidden", borderRadius: 8 }}><Foot n="photo" t={t} /></div><Txt x={40} y={758} size={36} weight={600}>What Claude saw</Txt></div>
      {flash > 0 && <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: flash * 0.7 }} />}
      <Pill t={t} a={say("right in front of the cat") - 0.1} x={960} y={985} size={46} c={RED} color="#fff">The house hides the cat</Pill>
    </B>
    <Full t={t} n="moved" a={mv} b={beam}><Pill t={t} a={say("moved the house and") + 0.75} x={960} y={985} size={48}><Tick s={52} k={settle(t, say("moved the house and") + 0.95, 0.5)} />Much better</Pill></Full>
    <Full t={t} n="shine" a={beam} b={T.last + 0.001}><Pill t={t} a={say("shows new players the", 1)} b={say("claude followed it like") - 0.15} x={960} y={985} size={48}>The light shows new players the way</Pill><Pill t={t} a={say("claude followed it like")} b={say("straight through the leaves") - 0.2} x={960} y={985} size={48}>Claude tries it like a new player</Pill>
      {crs.map((a, i) => t > a - 0.03 && t < (crs[i + 1] ?? cr + 9) ? <Crunch key={i} t={t} a={a - 0.03} x={[560, 1330, 600][i]} y={[620, 470, 400][i]} s={190} /> : null)}
      <Pill t={t} a={now + 1.0} x={960} y={985} size={48}><Tick s={52} k={settle(t, now + 1.2, 0.5)} />Now it goes around the leaves</Pill></Full>
  </>);
}
export function LastMessage({ t }: P) {
  const i0 = iOf("keep going until everything"), i1 = iOf("then play it once yourself and"), i2 = iOf("if you only take one"), one = WORDS[i2].s, take = say("take that message"), k = settle(t, take, 0.6);
  return (
    <B t={t} a={T.last} b={T.dont}>
      <Say t={t} on="blue" show="It *only found that*" p="it only found that" y={420} size={170} out={say("because of my last message") - 0.12} /><Say t={t} on="blue" show="Because of my / *last message*" p="because of my last message" y={320} size={170} out={WORDS[i0].s - 0.5} />
      <Txt x={210} y={150} size={46} weight={600} color={SKY} o={settle(t, WORDS[i0].s - 0.2, 0.5)}>My last message</Txt>
      <Letter t={t} a={WORDS[i0].s - 0.45} h={620}><div style={{ fontSize: 78 }}><Spoken t={t} from={i0} n={i1 - i0} /></div><div style={{ fontSize: 78 }}><Spoken t={t} from={i1} n={i2 - i1} mark={[[1, 4], [6, 9]]} /></div></Letter>
      {t > one && <div style={{ position: "absolute", left: 210, top: 250, width: 1500, height: 620, borderRadius: 56, boxShadow: `0 0 0 ${10 * k}px ${SKY}`, opacity: k }} />}
      <Pill t={t} a={take} x={960} y={960} size={50}>Copy this one</Pill>
    </B>
  );
}

/* ------------------------------------------------------------ talk like a player */
export function Player({ t }: P) {
  const jst = say("just say what you see"), co = say("the coin is too small"), sm = say("the coin is too small", 4), lo = say("i dont know where to"), pl = say("talk like a player", 3), no = say("not like a programmer"), shut = glide(t, jst - 0.5, jst - 0.05), big = settle(t, sm + 0.5, 0.7);
  const W = [[380, 0], [620, 1], [540, 1], [300, 2], [700, 2], [460, 1], [220, 0]] as const, Code = ({ s = 1 }: { s?: number }) => <>{W.map(([w, i], q) => <div key={q} style={{ position: "absolute", left: (60 + i * 54) * s, top: (56 + q * 62) * s, width: w * s, height: 24 * s, borderRadius: 14 * s, background: ["#83c3ff", "#5a6076", "#8f96ad"][q % 3] }} />)}</>;
  return (<>
    <B t={t} a={T.dont} b={T.coin}>
      <Say t={t} show="Don’t open *the code*" p="dont open the code" y={130} size={160} out={jst - 0.25} /><Say t={t} show="Just say *what you see*" p="just say what you see" y={130} size={160} />
      <div style={{ position: "absolute", left: 960 - 450, top: 420, width: 900, height: 520, borderRadius: 40, background: "#1b1d26", overflow: "hidden", boxShadow: LIFT, opacity: settle(t, T.dont + 0.1, 0.6) * (1 - shut), transform: `translateY(${(1 - settle(t, T.dont + 0.1, 0.9)) * 200 + shut * 160}px) scale(${1 - 0.25 * shut})` }}><Code /></div>
      <Toy t={t} n="boywave" a={jst - 0.15} x={620} y={740} w={420} /><Toy t={t} n="cat" a={jst + 0.05} x={1280} y={790} w={720} />
    </B>
    <B t={t} a={T.coin} b={T.lost}>
      <Toy t={t} n="boywave" a={T.coin + 0.1} x={520} y={740} w={400} /><Bubble t={t} a={co - 0.15} x={600} y={220} w={960}>The coin is too small</Bubble>
      <Toy t={t} n="coin" a={T.coin + 0.3} x={1330} y={740} w={lerp(120, 420, big)} />
    </B>
    <B t={t} a={T.lost} b={T.player}>
      <Toy t={t} n="boywave" a={T.lost + 0.1} x={520} y={740} w={400} /><Bubble t={t} a={lo - 0.15} x={600} y={220} w={1080}>I don’t know where to go</Bubble>
      <Toy t={t} n="stand" a={T.lost + 0.3} x={1400} y={740} w={480} /><svg width={420} height={140} viewBox="0 0 420 140" style={{ position: "absolute", left: 740, top: 700 }}><path d="M10 70H380M320 14L388 70L320 126" fill="none" stroke={BLUE} strokeWidth={26} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 2" strokeDashoffset={1 - glide(t, lo + 0.75, lo + 1.35)} opacity={t > lo + 0.75 ? 1 : 0} /></svg>
    </B>
    <B t={t} a={T.player} b={T.cmp}>
      <Say t={t} on="blue" show="Talk like *a player*" p="talk like a player" y={130} size={170} />
      <Rise t={t} a={pl - 0.35} x={560} y={690} w={620} h={560} r={60} dy={240}><Toy t={t} n="boywave" a={pl - 0.25} x={310} y={290} w={330} /></Rise>
      <Rise t={t} a={no - 0.1} x={1360} y={690} w={620} h={560} r={60} dy={240} c="#1b1d26"><div style={{ opacity: 0.6 }}><Code s={0.78} /></div></Rise>
      {t > pl && <div style={{ position: "absolute", left: 800, top: 380 }}><Tick s={130} k={settle(t, pl + 0.1, 0.5)} /></div>}
      {t > no + 0.2 && <div style={{ position: "absolute", left: 1600, top: 380 }}><Tick s={130} k={settle(t, no + 0.25, 0.5)} no c="#8a90a3" /></div>}
    </B>
  </>);
}

/* ------------------------------------------------------------ with and without the file */
export function Compare({ t }: P) {
  const wo = say("without the file and"), buy = T.buy, sav = say("nothing got saved"), wit = T.wit, keep = say("you keep your coins"), rea = say("a reason to come"), gone = sav + 0.2;
  const n = Math.round(94 * clamp(1 - (t - gone) / 0.6)), m = Math.round(94 * settle(t, keep - 0.1, 0.8));
  const Line = ({ s, a, y }: { s: string; a: number; y: number }) => <Up t={t} a={a - 0.1} d={0.6}><div style={{ position: "absolute", left: 190, top: y, display: "flex", alignItems: "center", gap: 40, fontFamily: SANS, fontSize: 104, fontWeight: 740, letterSpacing: "-0.048em", color: INK }}><Tick s={104} k={settle(t, a + 0.1, 0.5)} no c="#a9aebb" />{s}</div></Up>;
  return (<>
    <B t={t} a={T.cmp} b={T.good}>
      <Say t={t} show="The same *3 messages*" p="the same three messages" y={130} size={150} />
      {[0, 1].map((i) => <Rise key={i} t={t} a={T.cmp + 0.3 + i * 0.12} x={i ? 1390 : 530} y={660} w={780} h={600} r={56} dy={240} c={i ? "#fff" : "#e6f1ff"}><File x={390} y={245} h={330} o={i ? 0.16 : 1} />{i > 0 && <svg width={780} height={480} style={{ position: "absolute", left: 0, top: 0 }}><path d="M250 390 530 110" stroke={INK} strokeWidth={18} strokeLinecap="round" pathLength={1} strokeDasharray="1 2" strokeDashoffset={1 - glide(t, wo, wo + 0.35)} opacity={t > wo ? 1 : 0} /></svg>}<Txt x={0} w={780} y={466} align="center" size={62} weight={720} style={{ letterSpacing: "-0.045em" }}>{i ? "Without the file" : "With the file"}</Txt></Rise>)}
    </B>
    <B t={t} a={T.good} b={T.dark} out={0.001}><Say t={t} show="Also *a good game*" a={T.good + 0.35} gap={0.24} y={420} size={190} /></B>
    <Full t={t} n="dark" a={T.dark} b={buy + 0.3} tag={false}><Example text="The game without the file. Claude’s room, my light and my character" /><Pill t={t} a={say("the cat opens one eye", 2)} x={960} y={985} size={48}>One eye is open</Pill></Full>
    <B t={t} a={buy} b={wit}>
      <Txt x={194} y={210} size={50} weight={600} color={SOFT} o={settle(t, buy + 0.1, 0.5)}>Without the file</Txt>
      <Line s="Nothing to buy" a={say("nothing to buy")} y={340} /><Line s="Nothing saved" a={sav} y={530} />
      <Toy t={t} n="coin" a={sav - 0.3} x={1490} y={420} w={300} o={1 - 0.65 * glide(t, gone, gone + 0.6)} /><Txt x={1290} w={400} y={620} align="center" size={170} weight={800} o={settle(t, sav - 0.2, 0.5)} style={{ letterSpacing: "-0.05em" }}>{n}</Txt>
    </B>
    <B t={t} a={wit} b={T.prom} out={0.001}>
      <Txt x={460} w={1000} align="center" y={110} size={50} weight={600} color={SKY} o={settle(t, wit + 0.15, 0.5)}>With the file</Txt>
      <Rise t={t} a={keep - 0.3} x={960} y={430} w={760} h={420} r={70} dy={200}><Toy t={t} n="coin" a={keep - 0.2} x={210} y={205} w={240} /><Txt x={370} y={80} size={210} weight={800} style={{ letterSpacing: "-0.055em" }}>{m}</Txt></Rise>
      <Pill t={t} a={keep + 0.45} x={960} y={690} size={44}><Tick s={48} k={settle(t, keep + 0.65, 0.5)} />Saved</Pill>
      <Say t={t} on="blue" show="A reason to *come back*" a={rea} gap={0.14} y={800} size={134} />
    </B>
  </>);
}

/* ------------------------------------------------------------ what I cannot promise, and how to publish */
export function Limits({ t }: P) {
  const bef = T.bef, me = say("play it yourself and then play"), fr = say("play it with one friend"), hap = T.hap, fil = say("click file then publish", 1), pub = say("click file then publish", 3), pb = say("make it public and", 2), cs = track(t, [[0, [960, 540, 0.94]], [fil - 0.35, [640, 350, 1.55], 0.8]]), Q = (x: number, y: number) => at(cs, x, y), snd = say("send your friends the link");
  return (<>
    <Full t={t} n="me3" a={T.prom} b={bef} tag={false}>{([["My own test version of Studio", say("my own test version")], ["Not in the real Roblox Studio", say("not in the real one")]] as const).map(([s, a], i) => <Up key={s} t={t} a={a - 0.1} dy={30}><div style={{ position: "absolute", left: 90, top: 720 + i * 124, height: 102, borderRadius: 51, background: "#fff", color: INK, display: "flex", alignItems: "center", gap: 20, padding: "0 46px 0 32px", fontFamily: SANS, fontSize: 48, fontWeight: 660, letterSpacing: "-0.035em", boxShadow: "0 18px 40px -8px rgba(20,40,20,0.4)" }}><span style={{ width: 22, height: 22, borderRadius: 22, background: BLUE }} />{s}</div></Up>)}</Full>
    <B t={t} a={bef} b={hap}>
      <Say t={t} show="Before you *publish*" p="before you publish" y={420} size={180} out={me - 0.2} /><Say t={t} show="First *play it*" a={me} gap={0.2} y={110} size={160} out={fr - 0.1} /><Say t={t} show="Then *with a friend*" a={fr} gap={0.2} y={110} size={160} />
      <Toy t={t} n="boywave" a={me - 0.1} x={lerp(960, 620, glide(t, fr - 0.35, fr + 0.3))} y={690} w={420} /><Toy t={t} n="friend" a={fr - 0.1} x={1300} y={690} w={420} />
    </B>
    <B t={t} a={hap} b={T.own}>
      <Cam c={cs}><Rise t={t} a={hap} x={960} y={540} w={1760} h={1060} r={22} dy={200} c="#191a1f"><div style={{ position: "absolute", left: 24, top: 0, height: 60, display: "flex", alignItems: "center", gap: 8, color: "#fff", fontSize: 29, fontWeight: 520, letterSpacing: "-0.015em" }}>{["File", "Edit", "View", "Window"].map((n, i) => <span key={n} style={{ padding: "5px 18px 7px", borderRadius: 9, background: i === 0 && t > fil + 0.32 ? "#3a6cf0" : "transparent" }}>{n}</span>)}</div><Real n="real/toolbar.png" x={0} y={60} w={1760} h={124.7} /><div style={{ position: "absolute", left: 0, right: 0, top: 185, bottom: 0, overflow: "hidden" }}><Real n="real/street.jpg" x={0} y={-60} w={1760} h={990} /></div></Rise>
        {t > fil + 0.36 && <In t={t} a={fil + 0.36} dy={-10} style={{ position: "absolute", left: 104, top: 72, width: 460, borderRadius: 16, background: "#30323c", boxShadow: "0 40px 80px rgba(0,0,0,0.5)", color: "#fff", fontFamily: SANS, fontSize: 34, fontWeight: 500, letterSpacing: "-0.02em", padding: 10 }}>{["Save to File", "Save to Roblox", "Publish to Roblox"].map((n, i) => <div key={n} style={{ padding: "12px 22px 14px", borderRadius: 11, background: i === 2 && t > pub + 0.3 ? "#3a6cf0" : "transparent" }}>{n}</div>)}</In>}</Cam>
      <Pill t={t} a={pb - 0.1} x={960} y={860} size={56}><Tick s={60} k={settle(t, pb + 0.1, 0.5)} />Make it public</Pill><Pill t={t} a={snd + 0.2} x={960} y={985} size={56}><Tick s={60} k={settle(t, snd + 0.4, 0.5)} />Send your friends the link</Pill>
      <Mouse t={t} a={hap + 0.3} b={pb} keys={[[hap + 0.3, 1300, 960], [fil + 0.25, Q(136, 42)[0], Q(136, 42)[1]], [pub + 0.4, Q(380, 238)[0], Q(380, 238)[1]]]} clicks={[fil + 0.3, pub + 0.55]} s={70} /><Docs t={t} a={hap + 0.3} b={fil - 0.2} />
    </B>
  </>);
}

/* ------------------------------------------------------------ change two things */
const Slot = ({ t, w, list, on }: P & { w: number; list: [string, number][]; on: number }) => { let i = 0; while (i + 1 < list.length && t >= list[i + 1][1]) i++; const k = i ? settle(t, list[i][1], 0.55) : 1, h = settle(t, on, 0.5); return <span style={{ position: "relative", display: "inline-block", width: w, height: 130, verticalAlign: "bottom", margin: "0 10px" }}><span style={{ position: "absolute", inset: "4px 0 2px", borderRadius: 30, background: "#e3f0ff", opacity: h, transform: `scale(${lerp(0.92, 1, h)})` }} /><span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontFamily: SERIF, fontStyle: "italic", fontWeight: 500, fontSize: 112, letterSpacing: "-0.014em", color: h > 0.3 ? BLUE : INK, opacity: clamp(k * 1.6), transform: `translateY(${(1 - k) * 34}px)`, whiteSpace: "nowrap" }}>{list[i][0]}</span></span>; };
export function Yours({ t }: P) {
  const two = say("change two things"), who = say("whos sleeping and what"), steal = say("what youre stealing maybe"), dr = say("a dragon and you"), gold = say("its gold or", 1), te = say("your teacher and you", 1), ph = say("your phone back", 1);
  return (
    <B t={t} a={T.own} b={T.five}>
      <Say t={t} show="Want *your own?*" a={say("if you want your own", 2)} gap={0.2} y={130} size={150} out={two - 0.3} /><Say t={t} show="Change *two things*" p="change two things" y={130} size={150} />
      <Rise t={t} a={say("take my first message") - 0.1} x={960} y={660} w={1560} h={600} r={56} dy={300}><div style={{ position: "absolute", left: 96, top: 104, fontSize: 92, lineHeight: "130px", fontWeight: 700, letterSpacing: "-0.048em", whiteSpace: "nowrap" }}><div>You sneak past</div><div>a sleeping<Slot t={t} w={420} on={who} list={[["cat", 0], ["dragon", dr], ["teacher", te]]} />and</div><div>steal<Slot t={t} w={560} on={steal} list={[["a fish", 0], ["its gold", gold], ["your phone", ph]]} /></div></div></Rise>
    </B>
  );
}

/* ------------------------------------------------------------ five steps become one */
const STEPS = ["Skill", "Connect", "Message", "Build", "Fix"], HUE = ["#ffefc2", "#d9f2dd", "#e8e2ff", "#ffe3d0", "#dbeaff"];
export function Risebrick({ t }: P) {
  const with_ = say("with risebrick it will"), one = say("it will be one", 2), k = glide(t, one - 0.25, one + 0.35), typ = say("you type your sentence"), its = say("its not out yet"), get = say("get the skill and youre"), url = say("risebrickcom slash skill"), list = say("on the list risebrickcom", 2);
  const G = [["Plan", say("it makes the plan", 3)], ["Map", say("builds the map writes", 2)], ["Scripts", say("writes the scripts tests", 2)], ["Test", say("tests the game and")], ["Roblox", say("puts it on roblox", 3)]] as const, cx = (i: number) => 960 + (i - 2) * 350;
  return (<>
    <B t={t} a={T.five} b={T.type}>
      <Txt x={0} w={1920} y={150} align="center" size={56} weight={640} color="#fff" o={settle(t, T.five + 0.2, 0.5) * (1 - glide(t, with_ - 0.3, with_))}>That was five steps</Txt>
      {STEPS.map((s, i) => { const u = settle(t, T.five + 0.25 + i * 0.12, 0.8); return u <= 0 ? null : <div key={s} style={{ position: "absolute", left: lerp(cx(i), 960, k) - 155, top: 400, width: 310, height: 400, borderRadius: 48, background: HUE[i], opacity: clamp(u * 2) * (1 - glide(t, one + 0.1, one + 0.3)), transform: `translateY(${(1 - u) * 260}px) rotate(${k * (i - 2) * 5}deg)`, fontFamily: SANS, color: INK, textAlign: "center" }}><div style={{ fontSize: 230, lineHeight: "270px", fontWeight: 820, letterSpacing: "-0.05em", opacity: 1 - k }}>{i + 1}</div><div style={{ fontSize: 50, fontWeight: 680, letterSpacing: "-0.04em", opacity: 1 - k }}>{s}</div></div>; })}
      <div style={{ position: "absolute", left: 0, right: 0, top: 130, display: "flex", justifyContent: "center", alignItems: "center", gap: 34, opacity: clamp((t - with_) / 0.3), transform: `translateY(${(1 - settle(t, with_, 0.8)) * 60}px)` }}><Mark w={150} /><Word size={136} /></div>
      {t > one + 0.05 && <div style={{ position: "absolute", left: 960 - 260, top: 380, width: 520, height: 520, borderRadius: 70, background: "#fff", boxShadow: "0 60px 120px rgba(0,0,0,0.6)", display: "grid", placeItems: "center", fontFamily: SANS, fontWeight: 820, fontSize: 430, letterSpacing: "-0.05em", color: BLUE, opacity: settle(t, one + 0.05, 0.4), transform: `scale(${lerp(0.6, 1, settle(t, one + 0.05, 0.7))})` }}>1</div>}
      <Pill t={t} a={one + 0.6} x={960} y={985} size={42}>Planned. Not out yet</Pill>
    </B>
    <B t={t} a={T.type} b={T.early}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 86, display: "flex", justifyContent: "center", alignItems: "center", gap: 24 }}><Mark w={96} /><Word size={86} /></div>
      <Rise t={t} a={T.type + 0.1} x={960} y={350} w={1500} h={200} r={56} dy={200}>
        <div style={{ position: "absolute", left: 60, top: 0, bottom: 0, display: "flex", alignItems: "center", fontSize: 54, fontWeight: 600, letterSpacing: "-0.04em", whiteSpace: "nowrap" }}><span>{typed("Steal a fish from a giant sleeping cat", t, typ + 0.1, G[0][1] - 0.75)}<Caret t={t} size={54} on={t < G[0][1] - 0.5} /></span></div>
        <div style={{ position: "absolute", right: 46, top: 48, width: 104, height: 104, borderRadius: 32, background: BLUE, display: "grid", placeItems: "center", transform: `scale(${1 - 0.1 * bump(t, G[0][1] - 0.6, 0.25)})` }}><svg width={54} height={54} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M6 11l6-6 6 6" /></svg></div>
      </Rise>
      {G.map(([s, a], i) => { const h = settle(t, a - 0.1, 0.7), x = cx(i); return <div key={s} style={{ position: "absolute", left: x - 160, top: 520, width: 320, height: 360, borderRadius: 48, overflow: "hidden", background: h > 0 ? HUE[i] : "rgba(255,255,255,0.12)", transform: `translateY(${-16 * bump(t, a - 0.1, 0.5)}px)`, boxShadow: h > 0 ? "0 40px 70px -24px rgba(0,20,60,0.5)" : undefined }}>
        {h > 0 && <div style={{ opacity: h }}>
          {i === 0 && [200, 150, 176].map((w, q) => <div key={q} style={{ position: "absolute", left: 60, top: 66 + q * 60, display: "flex", gap: 16, alignItems: "center" }}><Tick s={36} k={settle(t, a + q * 0.12, 0.4)} /><div style={{ width: w - 40, height: 20, borderRadius: 12, background: "rgba(60,50,20,0.2)" }} /></div>)}
          {i === 1 && <Toy t={t} n="house" a={a - 0.05} x={160} y={150} w={230} dy={90} />}
          {i === 2 && [170, 200, 130, 180].map((w, q) => <div key={q} style={{ position: "absolute", left: 60, top: 64 + q * 46, width: w * settle(t, a + q * 0.08, 0.5), height: 22, borderRadius: 12, background: q % 2 ? "#8f83d8" : "#b8aef0" }} />)}
          {i === 3 && <Toy t={t} n="boysneak" a={a - 0.05} x={160} y={150} w={150} dy={90} />}
          {i === 4 && <Toy t={t} n="catup" a={a - 0.05} x={160} y={156} w={250} dy={90} />}
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 26, textAlign: "center", fontFamily: SANS, fontSize: 48, fontWeight: 740, letterSpacing: "-0.045em", color: INK }}>{s}</div></div>}
      </div>; })}
      <Pill t={t} a={T.type + 0.3} b={its - 0.2} x={960} y={985} size={40}>Planned. Not out yet</Pill><Pill t={t} a={its - 0.1} x={960} y={985} size={52}>It’s not out yet</Pill>
    </B>
    <B t={t} a={T.early} b={T.tell}>
      <Say t={t} show="Get in *early*" p="get in early" y={120} size={180} out={get - 0.15} /><Say t={t} show="Get the *free skill*" a={get} gap={0.18} y={120} size={180} />
      <File x={640} y={640 + (1 - settle(t, T.early + 0.2, 0.9)) * 240} h={520} rot={-5} o={clamp((t - T.early - 0.2) * 5)} /><Toy t={t} n="boywave" a={T.early + 0.35} x={1230} y={640} w={370} />
      <Pill t={t} a={list - 0.1} b={url - 0.1} x={960} y={980} size={54}><Tick s={58} k={settle(t, list + 0.1, 0.5)} />You’re on the list</Pill>
      <Pill t={t} a={url - 0.05} x={960} y={980} size={62}><span>risebrick.com<span style={{ color: BLUE }}>/skill</span></span></Pill>
    </B>
  </>);
}

/* ------------------------------------------------------------ the ending */
export function Ending({ t }: P) {
  const what = say("what should i steal next"), room = T.end, hold = LAST + 1.7, k = settle(t, hold, 1.1);
  return (<>
    <B t={t} a={T.tell} b={room} out={0.001}>
      <Say t={t} show="Tell me / *in the comments*" p="tell me in the comments" y={210} size={160} out={what - 0.12} /><Say t={t} show="What should I / *steal next?*" p="what should i steal next" y={210} size={160} />
      <Rise t={t} a={T.tell + 0.2} x={960} y={760} w={1240} h={170} r={85} dy={160}><div style={{ position: "absolute", left: 36, top: 35, width: 100, height: 100, borderRadius: 100, background: "linear-gradient(#5aa9ff, #0a6fe0)" }} /><div style={{ position: "absolute", left: 176, top: 0, bottom: 0, display: "flex", alignItems: "center", fontSize: 50, fontWeight: 520, letterSpacing: "-0.03em", color: t > what + 0.4 ? INK : "#a3a8b6" }}><span>{t > what + 0.4 ? typed("A whole pizza from a bear", t, what + 0.4, room - 0.25) : "Add a comment"}{t > what + 0.3 && <Caret t={t} size={50} c={BLUE} />}</span></div></Rise>
    </B>
    {t < hold + 1.2 && <Full t={t} n="last" a={room} b={1e9} tag={false} />}
    {t > hold && <div style={{ position: "absolute", inset: 0, opacity: k, background: "radial-gradient(1050px 620px at 50% 24%, rgba(74,142,212,0.42), rgba(74,142,212,0) 100%), linear-gradient(#004a94 0%, #0a56a4 45%, #2673c0 100%)" }}>
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${(1 - k) * 40}px)` }}><div style={{ position: "absolute", left: 0, right: 0, top: 380, display: "flex", justifyContent: "center", alignItems: "center", gap: 40 }}><Mark w={190} /><Word size={172} /></div><Txt x={460} w={1000} y={590} align="center" size={56} color={SKY} weight={600}>Coming soon</Txt></div>
      <Pill t={t} a={hold + 0.9} x={960} y={790} size={40}>Free skill: first link in the description</Pill>
    </div>}
  </>);
}
/** everything, in the order of depth */
export const Scenes = ({ t }: P) => <><Need t={t} /><One t={t} /><Skill t={t} /><Two t={t} /><Three t={t} /><Four t={t} /><Rules t={t} /><Favourite t={t} /><Five t={t} /><LastMessage t={t} /><Player t={t} /><Compare t={t} /><Limits t={t} /><Yours t={t} /><Risebrick t={t} /><Ending t={t} /><Honest t={t} /><Hook t={t} /></>;
