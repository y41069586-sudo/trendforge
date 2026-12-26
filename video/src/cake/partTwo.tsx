/** Step 1 get the skill, what is inside, step 2 connect, step 3 the idea and the plan */
import type React from "react";
import { Img, staticFile } from "remotion";
import { Pill, Shots } from "./partOne";
import { AssistantIcon, Bg, C, Card, Chat, ClaudeIcon, Cursor, DEEP, GREEN, HOT, Halo, INK, LIME, Lift, Mark, Mine, NIGHT, SANS, SERIF, Say, type Shot, SkillFile, Sprinkles, StudioIcon, Tick, Toggle, Toy, Txt, bump, clamp, glide, lerp, say, settle, spring } from "./kit";

type P = { t: number };
/** full-screen step marker: a huge number that rolls in, the title is spoken next to it */
export function Step({ t, n, a, title, p, ta, c, accent = HOT, toy, ts = 560 }: P & { n: number; a: number; title: string; p?: string; ta?: number; c: string; accent?: string; toy: React.ReactNode; ts?: number }) {
  const k = settle(t, a - 0.35, 1.1);
  return (
    <Bg c={c}>
      <div style={{ position: "absolute", left: 120, top: 90, width: 640, height: 900, overflow: "hidden" }}>
        <div style={{ fontSize: 1000, lineHeight: "900px", fontWeight: 700, letterSpacing: "-0.08em", transform: `translateY(${(1 - k) * 105}%)`, color: INK }}>{n}</div>
      </div>
      <Say t={t} show={title} p={p} a={ta} x={740} y={210} size={150} align="left" accent={accent} />
      <div style={{ position: "absolute", left: 1290 - ts / 2, top: 740 - ts / 2, width: ts, height: ts }}>{toy}</div>
    </Bg>
  );
}

/* ---------------------------------------------------------------- step 1 */
export const A = { a: say("step 1 get"), link: say("its the first link"), first: say("its the first link", 2), bio: say("or click the link in"), bl: say("or click the link in", 3), type: say("type in your email", 0), file: say("and the file is yours", 2), wait: say("that also puts you"), rb: say("on the waitlist for risebrick", 4), end: say("and at the end ill", 3), open: say("now open claude"), cu: say("go to customize then", 2), sk: say("then skills and", 1), up: say("and upload the file", 1) };
function Description({ t }: P) {
  const z = glide(t, A.first - 0.5, A.first + 0.4), m = settle(t, A.first, 0.6);
  return (
    <Bg c={C.cream}>
      <div style={{ position: "absolute", inset: 0, transformOrigin: "300px 770px", transform: `translate(${z * 90}px, ${z * -170}px) scale(${lerp(1, 1.42, z)})` }}>
        <Card x={210} y={70} w={1500} h={1100} r={44}>
          <div style={{ position: "absolute", left: 40, top: 40, width: 1420, height: 420, borderRadius: 30, overflow: "hidden", background: C.pink }}>
            <Toy t={t} n="castle" x={1080} y={230} s={380} still /><Toy t={t} n="house" x={730} y={260} s={300} still /><Toy t={t} n="tower" x={400} y={220} s={390} still />
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 12, background: "rgba(28,20,32,0.16)" }}><div style={{ width: "26%", height: 12, background: "#ff3355" }} /></div>
          </div>
          <Txt x={48} y={488} size={52} weight={700}>How to Make Roblox Games With Claude</Txt>
          <div style={{ position: "absolute", left: 40, top: 584, width: 1420, height: 480, borderRadius: 30, background: "#f4f0f2" }}>
            <Txt x={40} y={30} size={36} weight={650} color="#81757c">Description</Txt>
            <div style={{ position: "absolute", left: 32, top: 88, width: 800, height: 84, borderRadius: 18, background: LIME, transformOrigin: "0 50%", transform: `scaleX(${m})` }} />
            <Txt x={46} y={100} size={50} weight={650}>Free skill: <span style={{ color: "#0b57d0", fontWeight: 700 }}>risebrick.com/skill</span></Txt>
            {[1080, 1240, 900].map((w, i) => <div key={w} style={{ position: "absolute", left: 46, top: 212 + i * 58, width: w, height: 24, borderRadius: 12, background: "#e0d8dc" }} />)}
          </div>
        </Card>
      </div>
      <Cursor t={t} size={86} path={[[A.link, 1500, 1000], [A.first + 0.75, 1090, 670]]} />
    </Bg>
  );
}
/** the same link sits on the channel page */
function Bio({ t }: P) {
  const k = settle(t, A.bio - 0.3, 1.1), m = settle(t, A.bl, 0.6);
  return (
    <Bg c={C.lilac}>
      <Say t={t} show="Click the link / in my *bio.*" p="click the link in my bio" x={130} y={400} size={140} align="left" accent={HOT} />
      <Card x={1010} y={120} w={780} h={1100} r={56} style={{ transform: `translateY(${(1 - k) * 500}px) rotate(${(1 - k) * 8}deg)` }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 270, borderRadius: "56px 56px 0 0", overflow: "hidden", background: C.pink }}><div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 44, background: "#7fd873" }} />{["bakery", "house", "castle"].map((n, i) => <Toy key={n} t={t} n={n} x={390 + i * 150} y={146} s={210} still shadow={0} />)}</div>
        <div style={{ position: "absolute", left: 54, top: 160, width: 210, height: 210, borderRadius: "50%", background: NIGHT, border: "12px solid #fff", display: "grid", placeItems: "center" }}><Mark w={124} /></div>
        <Txt x={60} y={404} size={84} weight={700} style={{ letterSpacing: "-0.045em" }}>Risebrick</Txt>
        <Txt x={62} y={510} size={40} color="#81757c">@risebrick_official</Txt>
        <Txt x={62} y={596} size={44} weight={550}>Make Roblox games with AI</Txt>
        <div style={{ position: "absolute", left: 44, top: 690, width: 640, height: 98, borderRadius: 24, background: LIME, transformOrigin: "0 50%", transform: `scaleX(${m})` }} />
        <svg viewBox="0 0 24 24" width={52} height={52} style={{ position: "absolute", left: 64, top: 714 }} fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round"><path d="M10 14a4.500 4.500 0 0 0 6.400 0l3.200-3.200a4.500 4.500 0 0 0-6.400-6.400L12 5.600M14 10a4.500 4.500 0 0 0-6.400 0l-3.200 3.200a4.500 4.500 0 0 0 6.400 6.400L12 18.400" /></svg>
        <Txt x={132} y={706} size={54} weight={700} color="#0b57d0">risebrick.com/skill</Txt>
      </Card>
      <Cursor t={t} size={86} path={[[A.bio, 1880, 1060], [A.type - 0.38, 1560, 890, true]]} />
    </Bg>
  );
}
function Site({ t }: P) {
  const mail = "you@example.com", n = Math.round(clamp((t - A.type - 0.15) / 0.95) * mail.length), chk = A.file - 0.42, clk = A.file + 0.02, z = glide(t, A.type - 0.35, A.type + 0.6), out = spring(t, clk + 0.25);
  const s = lerp(1.14, 2, z), fx = lerp(720, 430, z), fy = lerp(400, 500, z), img = t > clk + 0.12 ? 3 : t > chk ? 2 : 0;
  return (
    <Bg c={C.cream}>
      <Card x={140} y={70} w={1640} h={940} r={44} style={{ background: C.pink }}>
        <div style={{ position: "absolute", width: 1440, height: 810, transformOrigin: "0 0", transform: `translate(${820 - fx * s}px, ${470 - fy * s}px) scale(${s})` }}>
          <Img src={staticFile(`props/site/p${img}.jpg`)} style={{ width: 1440, height: 810, display: "block" }} />
          {img < 3 && n > 0 && <div style={{ position: "absolute", left: 150, top: 512, width: 403, height: 56, borderRadius: 14, background: "#fff", display: "flex", alignItems: "center", paddingLeft: 18, boxSizing: "border-box", fontFamily: SANS, fontSize: 18, color: INK }}>{mail.slice(0, n)}<span style={{ width: 1.6, height: 22, background: HOT, marginLeft: 2, opacity: n < mail.length ? 1 : 0 }} /></div>}
        </div>
      </Card>
      <Cursor t={t} size={80} path={[[A.type - 0.1, 1500, 980], [chk, 424, 738, true], [clk, 1372, 622, true]]} />
      <Lift style={{ left: 1410, top: lerp(700, 330, clamp(out)), transform: `scale(${out * 1.08}) rotate(${lerp(-24, 6, clamp(out))}deg)` }}><SkillFile /></Lift>
      <Sprinkles t={t} a={clk + 0.35} x={1590} y={560} r={420} />
    </Bg>
  );
}
function Tool({ t }: P) {
  const k = spring(t, A.rb - 0.25), e = glide(t, A.end - 0.5, A.end + 0.3), q = glide(t, A.wait + 0.35, A.wait + 1);
  return (
    <Bg c={NIGHT}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 190, display: "flex", justifyContent: "center", alignItems: "center", gap: 50, transform: `scale(${k})` }}><Mark w={270} /><div style={{ fontFamily: "Montserrat", fontWeight: 900, fontSize: 190, letterSpacing: "-0.055em", color: "#fff", lineHeight: 1, paddingBottom: 24 }}>risebrick</div></div>
      {["kid1", "kid2", "kid3", "kid4"].map((n, i) => <Toy key={n} t={t} n={n} x={430 + i * 260} y={760} s={330} a={A.wait - 0.3 + i * 0.07} b={A.end - 0.5} shadow={0} />)}
      <div style={{ position: "absolute", inset: 0, transform: `translate(${(1 - q) * 520}px, ${-260 * Math.sin(Math.PI * q)}px)` }}><Toy t={t} n="chef" x={1480} y={750} s={350} a={A.wait - 0.2} b={A.end - 0.5} shadow={0} still /></div>
      <Txt x={0} y={960} w={1920} align="center" size={52} color="#9a9cab" o={clamp((t - A.wait) * 4) * (1 - e)}>The waitlist</Txt>
      <div style={{ position: "absolute", inset: 0 }}><Pill x={960} y={560} k={spring(t, A.end - 0.35)} bg={LIME} size={64}><Tick size={64} c="#2f7d12" k={settle(t, A.end - 0.1, 0.6)} />You&apos;re on the waitlist</Pill></div>
      <Say t={t} show="I'll show you *why* at the end." a={A.end - 0.1} y={740} size={118} color="#fff" accent={LIME} />
    </Bg>
  );
}
function Upload({ t }: P) {
  const drop = A.up + 0.55, on = settle(t, drop + 0.25, 0.7), row = (y: number, name: string, hit: boolean) => <div style={{ position: "absolute", left: 26, top: y, width: 368, height: 80, borderRadius: 22, background: hit ? "#efe6d6" : "transparent", display: "flex", alignItems: "center", paddingLeft: 30, boxSizing: "border-box", fontSize: 42, fontWeight: hit ? 700 : 550, letterSpacing: "-0.03em" }}>{name}</div>;
  const pane = settle(t, A.sk, 0.8), g = glide(t, A.up - 0.45, drop);
  return (
    <Bg c={C.lilac}>
      <Card x={170} y={100} w={1580} h={880} r={44} style={{ background: "#fbfaf6", transform: `translateY(${(1 - settle(t, A.open - 0.4, 1.1)) * 700}px)` }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 420, background: "#f4f0e6", borderRight: "2px solid #e8e2d4", fontFamily: SANS }}>
          <div style={{ position: "absolute", left: 44, top: 40, display: "flex", alignItems: "center", gap: 20, fontSize: 48, fontWeight: 700, letterSpacing: "-0.04em" }}><ClaudeIcon size={72} />Claude</div>
          {row(160, "New chat", false)}{row(250, "Projects", false)}{row(340, "Customize", t > A.cu)}
        </div>
        <div style={{ position: "absolute", left: 480, top: 60, right: 50, bottom: 50, opacity: clamp((t - A.cu) * 5), fontFamily: SANS }}>
          <div style={{ fontSize: 74, fontWeight: 700, letterSpacing: "-0.045em" }}>Customize</div>
          <div style={{ display: "flex", gap: 20, marginTop: 34, fontSize: 40, fontWeight: 650, letterSpacing: "-0.03em" }}><div style={{ padding: "14px 34px 18px", borderRadius: 22, background: t > A.sk ? INK : "#ece5d6", color: t > A.sk ? "#fff" : INK }}>Skills</div><div style={{ padding: "14px 34px 18px", borderRadius: 22, background: "#ece5d6", color: "#8b8172" }}>Connectors</div></div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 270, height: 490, borderRadius: 34, border: on > 0.02 ? "4px solid #e8e2d4" : `5px dashed ${t > A.up - 0.2 ? GREEN : "#cfc5b2"}`, boxSizing: "border-box", opacity: pane, transform: `translateY(${(1 - pane) * 60}px)` }}>
            {on < 0.02 ? <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: 50, fontWeight: 600, color: "#9b907f", letterSpacing: "-0.03em" }}>Upload a skill</div>
              : <div style={{ position: "absolute", left: 44, right: 44, top: 150, height: 190, borderRadius: 34, background: "#fff", boxShadow: "0 16px 34px -14px rgba(60,40,20,0.3)", display: "flex", alignItems: "center", gap: 34, padding: "0 44px", transform: `scale(${lerp(0.9, 1, on)})` }}><Img src={staticFile("props/toys/cake.webp")} style={{ width: 130 }} /><div style={{ flex: 1 }}><div style={{ fontSize: 54, fontWeight: 700, letterSpacing: "-0.04em" }}>roblox-game</div><div style={{ fontSize: 32, color: "#8b8172", fontWeight: 550 }}>Plans and builds a small Roblox game</div></div><Toggle on={settle(t, drop + 0.32, 0.3)} s={1.4} /></div>}
          </div>
        </div>
      </Card>
      {t < drop + 0.25 && t > A.sk && <Lift style={{ left: lerp(1700, 1040, g), top: lerp(1120, 500, g), transform: `rotate(${lerp(16, 0, g)}deg) scale(${lerp(1, 0.55, glide(t, drop - 0.1, drop + 0.25))})`, opacity: 1 - glide(t, drop + 0.05, drop + 0.25) }}><SkillFile /></Lift>}
      <Cursor t={t} size={84} path={[[A.open + 0.4, 1100, 1010], [A.cu + 0.12, 420, 496, true], [A.sk + 0.1, 730, 320, true], [A.up - 0.35, 1790, 1230], [drop, 1290, 780]]} />
    </Bg>
  );
}

/* ---------------------------------------------------------------- inside the file */
export const I = { a: say("so whats inside that file"), in: say("whats inside that file", 1), r1: say("rule one the idea"), id: say("the idea comes first"), code: say("not the code"), r2: say("rule two build"), b: say("build one small piece"), r3: say("rule three play"), pl: say("play it before you"), more: say("before you build more"), w: say("without rules like these"), map: say("you often get a big", 3), no: say("with nothing to do") };
function Inside({ t }: P) {
  const o = settle(t, I.in - 0.1, 1.2);
  return (
    <Bg c={C.mint}>
      <Say t={t} show="What's *inside* that file?" y={130} size={138} />
      <Halo x={960} y={600} r={320} k={spring(t, I.a - 0.3)} />
      {["house", "bakery", "coin"].map((n, i) => { const k = settle(t, I.in + 0.05 + i * 0.12, 1); return <Toy key={n} t={t} n={n} x={960 + (i - 1) * 560 * k} y={lerp(720, [600, 470, 600][i], k)} s={[330, 0, 230][i] || 10} a={I.in + i * 0.12} shadow={0} />; })}
      <Lift style={{ left: 960 - 204, top: 330, transform: `translateY(${(1 - settle(t, I.a - 0.4, 1)) * 700}px) scale(${1 + 0.05 * o})` }}><SkillFile s={1.2} /></Lift>
      <Pill x={960} y={968} k={spring(t, say("three rules") - 0.08)} bg={INK} c="#fff" size={66}>Three rules</Pill>
    </Bg>
  );
}
const No = ({ t, n, a }: P & { n: number; a: number }) => <div style={{ position: "absolute", left: 130, top: 130, width: 170, height: 170, borderRadius: 52, background: INK, color: "#fff", display: "grid", placeItems: "center", fontFamily: SANS, fontSize: 116, fontWeight: 700, transform: `scale(${spring(t, a - 0.1)}) rotate(${(1 - spring(t, a - 0.1)) * -50}deg)` }}>{n}</div>;
function RuleOne({ t }: P) {
  const back = settle(t, I.code - 0.1, 0.9);
  return (
    <Bg c={C.lemon}>
      <No t={t} n={1} a={I.r1} />
      <Say t={t} show="The *idea* / comes first," y={380} x={130} size={150} align="left" accent={HOT} />
      <Say t={t} show="not the code." y={730} x={130} size={104} align="left" />
      <Card x={1010 + back * 190} y={300 + back * 150} w={680} h={520} r={40} style={{ background: NIGHT, transform: `rotate(${back * 9}deg) scale(${1 - 0.14 * back})`, opacity: 1 - 0.35 * back }}>{[430, 520, 300, 470, 360, 240].map((w, i) => <div key={i} style={{ position: "absolute", left: 60 + (i % 3) * 44, top: 74 + i * 66, width: w * 0.9, height: 26, borderRadius: 13, background: ["#5b6590", "#8d6ad6", "#4c9f7d"][i % 3] }} />)}</Card>
      <div style={{ position: "absolute", left: 1000, top: 190, transformOrigin: "30% 100%", transform: `scale(${spring(t, I.id - 0.05)})`, width: 700, height: 500, borderRadius: "80px 80px 80px 18px", background: "#fff", boxShadow: "0 40px 70px -20px rgba(60,30,20,0.35)" }}><Toy t={t} n="cake" x={190} y={250} s={240} still shadow={0} /><div style={{ position: "absolute", left: 300, top: 188, fontSize: 110, fontWeight: 600, lineHeight: 1 }}>→</div><Toy t={t} n="house" x={540} y={240} s={300} still shadow={0} /></div>
    </Bg>
  );
}
function RuleTwo({ t }: P) {
  const L = [0, 0.42, 0.84, 1.26].map((d) => I.b + 0.1 + d);
  return (
    <Bg c={C.sky}>
      <No t={t} n={2} a={I.r2} />
      <Say t={t} show="Build one / *small* *piece* / at a time." y={350} x={130} size={150} align="left" />
      <Toy t={t} n="land" x={1390} y={720} s={820} a={I.r2 - 0.2} />
      <Toy t={t} n="bakery" x={1240} y={590} s={350} a={L[1]} from={0.2} /><Toy t={t} n="cake" x={1590} y={690} s={190} a={L[2]} b={L[3] + 0.1} /><Toy t={t} n="house" x={1590} y={620} s={310} a={L[3] + 0.18} from={0.4} />
      {L.map((a, i) => <div key={i} style={{ position: "absolute", left: 1190 + i * 112, top: 968, width: 92, height: 26, borderRadius: 13, background: "#fff" }}><div style={{ width: 92, height: 26, borderRadius: 13, background: GREEN, transformOrigin: "0 50%", transform: `scaleX(${settle(t, a, 0.5)})` }} /></div>)}
    </Bg>
  );
}
export const PlayKey = ({ t, a, x, y, s = 360 }: P & { a: number; x: number; y: number; s?: number }) => { const d = bump(t, a - 0.14, 0.36); return <div style={{ position: "absolute", left: x - s / 2, top: y - s / 2, width: s, height: s, borderRadius: s * 0.28, background: "#0f7a37" }}><div style={{ position: "absolute", inset: 0, borderRadius: s * 0.28, background: "linear-gradient(#35c469,#1f9d4d)", transform: `translateY(${lerp(-s * 0.1, -s * 0.015, d)}px)`, display: "grid", placeItems: "center" }}><svg width={s * 0.5} height={s * 0.5} viewBox="0 0 24 24"><path d="M7 4.500v15l13-7.500z" fill="#fff" stroke="#fff" strokeWidth={2.6} strokeLinejoin="round" /></svg></div></div>; };
function RuleThree({ t }: P) {
  const j = Math.abs(Math.sin((t - I.pl) * 6.5)) * (t > I.pl ? 1 : 0) * 70;
  return (
    <Bg c={C.pink}>
      <No t={t} n={3} a={I.r3} />
      <Say t={t} show="*Play* it, / before you / build more." y={350} x={130} size={150} align="left" accent={HOT} />
      <Halo x={1400} y={560} r={380} />
      <PlayKey t={t} a={I.pl + 0.05} x={1400} y={760} s={330} />
      <Toy t={t} n="chef" x={1400} y={430 - j} s={440} a={I.r3} shadow={0} still />
    </Bg>
  );
}
function BigMap({ t }: P) {
  const z = glide(t, I.w - 0.2, I.no + 0.9), s = lerp(1.7, 0.42, z);
  return (
    <Bg c="#8fd9a0">
      <div style={{ position: "absolute", left: 960, top: 640, transform: `scale(${s}) rotate(-8deg)` }}>
        {Array.from({ length: 13 * 11 }, (_, i) => { const x = (i % 13) - 6, y = Math.floor(i / 13) - 5; return <div key={i} style={{ position: "absolute", left: x * 400 - 200, top: y * 300 - 150, width: 401, height: 301, background: (x + y) % 2 ? "#84d096" : "#93dda4" }} />; })}
      </div>
      <Toy t={t} n="chef" x={960} y={620} s={lerp(520, 150, z)} still />
      {t > I.no && <Txt x={1010} y={500} size={64} weight={700} color="#2d6b3d" o={clamp((t - I.no) * 4)}>?</Txt>}
      <Say t={t} show="A big map," p="a big map" y={90} size={150} />
      <Say t={t} show="*nothing* to do" y={800} size={150} accent="#0a5a28" />
    </Bg>
  );
}

/* ---------------------------------------------------------------- step 2 */
export const B = { a: say("step 2 connect"), c: say("connect claude to roblox"), base: say("open an empty baseplate", 2), as: say("and click assistant", 2), dots: say("click the three dots", 2), man: say("then manage mcp servers", 1), on: say("and turn this on", 2), pick: say("now pick claude", 1), gr: say("when it turns green", 1), b: say("claude can build in"), w: say("while you watch") };
function Studio({ t }: P) {
  const dot = (x: number) => <circle cx={x} cy={12} r={3.4} fill="#fff" />;
  const panel = settle(t, B.as + 0.22, 0.8), menu = settle(t, B.dots + 0.2, 0.5) * (1 - glide(t, B.man + 0.75, B.man + 0.95)), dlg = settle(t, B.man + 0.85, 0.8), on = settle(t, B.on + 0.42, 0.35), gr = settle(t, B.gr, 0.5), pk = t > B.pick + 0.2;
  const z1 = glide(t, B.as - 0.75, B.as + 0.1), z2 = glide(t, B.man + 0.6, B.man + 1.6), s = lerp(lerp(1, 1.5, z1), 1.22, z2), fx = lerp(lerp(810, 1080, z1), 810, z2), fy = lerp(lerp(440, 294, z1), 430, z2);
  const ui: React.CSSProperties = { fontFamily: SANS, color: "#fff", letterSpacing: "-0.02em" };
  return (
    <Bg c={C.sky}>
      <Card x={150} y={100} w={1620} h={880} r={44} style={{ background: "#23252c", transform: `translateY(${(1 - settle(t, B.base - 0.9, 1.1)) * 900}px)` }}>
        <div style={{ position: "absolute", width: 1620, height: 880, transformOrigin: "0 0", transform: `translate(${810 - fx * s}px, ${440 - fy * s}px) scale(${s})` }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: 1620, height: 880, background: "linear-gradient(#a9d8ff,#e8f5ff 55%)" }} />
          <div style={{ position: "absolute", left: 0, top: 490, width: 1620, height: 390, background: "#9aa3b4", perspective: 700, overflow: "hidden" }}><div style={{ position: "absolute", left: -900, top: 0, width: 3420, height: 1400, transformOrigin: "50% 0", transform: "rotateX(58deg)", backgroundImage: "linear-gradient(#848da0 4px, transparent 4px), linear-gradient(90deg, #848da0 4px, transparent 4px)", backgroundSize: "120px 120px" }} /></div>
          <div style={{ ...ui, position: "absolute", left: 0, top: 0, right: 0, height: 104, background: "#23252c", display: "flex", alignItems: "center", gap: 46, padding: "0 40px", fontSize: 32, fontWeight: 600 }}>
            <StudioIcon size={58} /><span>Baseplate</span><span style={{ color: "#8f94a3" }}>Home</span><span style={{ color: "#8f94a3" }}>Model</span><span style={{ color: "#8f94a3" }}>Test</span>
          </div>
          <div style={{ position: "absolute", left: 1500, top: 16, width: 72, height: 72, borderRadius: 20, background: panel > 0.1 ? "#4a7dff" : "#363a45", display: "grid", placeItems: "center", transform: `scale(${1 + 0.16 * bump(t, B.as - 0.35, 0.5)})` }}><AssistantIcon size={48} /></div>
          <div style={{ ...ui, position: "absolute", left: 1120, top: 104, width: 500, height: 776, background: "#2c2f38", transform: `translateX(${(1 - panel) * 510}px)` }}>
            <div style={{ position: "absolute", left: 34, top: 30, fontSize: 40, fontWeight: 700 }}>Assistant</div>
            <div style={{ position: "absolute", left: 400, top: 22, width: 70, height: 70, borderRadius: 18, background: menu > 0.1 ? "#4a7dff" : "#3b3f4b", display: "grid", placeItems: "center" }}><svg width={44} height={44} viewBox="0 0 24 24">{dot(4)}{dot(12)}{dot(20)}</svg></div>
            {[330, 390, 250].map((w, i) => <div key={i} style={{ position: "absolute", left: 34, top: 150 + i * 50, width: w, height: 22, borderRadius: 11, background: "#424755" }} />)}
            <div style={{ position: "absolute", left: 30, right: 30, bottom: 34, height: 92, borderRadius: 24, border: "3px solid #4a4f5e", fontSize: 30, color: "#8f94a3", display: "flex", alignItems: "center", paddingLeft: 28, boxSizing: "border-box" }}>Ask Assistant</div>
            <div style={{ position: "absolute", left: 24, top: 104, width: 452, borderRadius: 24, background: "#fff", color: INK, padding: "14px 0", fontSize: 32, fontWeight: 600, opacity: clamp(menu * 2), transformOrigin: "100% 0", transform: `scale(${lerp(0.7, 1, menu)})`, boxShadow: "0 24px 50px rgba(0,0,0,0.4)" }}>{["New chat", "Settings", "Manage MCP Servers"].map((m, i) => <div key={m} style={{ padding: "14px 28px 17px", background: i === 2 && t > B.man ? "#dbe7ff" : undefined }}>{m}</div>)}</div>
          </div>
          <div style={{ position: "absolute", inset: 0, background: "rgba(20,20,30,0.42)", opacity: dlg }} />
          <div style={{ ...ui, position: "absolute", left: 310, top: 160, width: 1000, height: 560, borderRadius: 38, background: "#fff", color: INK, opacity: clamp(dlg * 2), transform: `translateY(${(1 - dlg) * 90}px) scale(${lerp(0.9, 1, dlg)})`, boxShadow: "0 50px 100px rgba(0,0,0,0.35)" }}>
            <div style={{ position: "absolute", left: 54, top: 42, fontSize: 52, fontWeight: 700, letterSpacing: "-0.04em" }}>MCP Servers</div>
            <div style={{ position: "absolute", left: 40, right: 40, top: 142, height: 130, borderRadius: 28, background: "#f1f2f6", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 40px", fontSize: 38, fontWeight: 600 }}>Enable Studio as MCP server<Toggle on={on} s={1.45} /></div>
            <div style={{ position: "absolute", left: 40, right: 40, top: 300, height: 210, opacity: lerp(0.3, 1, on) }}>
              <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 150, borderRadius: 28, border: `5px solid ${pk ? GREEN : "#e4e6ee"}`, boxSizing: "border-box", display: "flex", alignItems: "center", gap: 30, padding: "0 34px", fontSize: 46, fontWeight: 700, letterSpacing: "-0.03em" }}><ClaudeIcon size={92} />Claude<div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 20, fontSize: 36, fontWeight: 600, color: gr > 0.3 ? GREEN : "#9599a6" }}>{gr > 0.3 ? "Connected" : "Waiting"}<div style={{ width: 40, height: 40, borderRadius: 20, background: gr > 0.3 ? "#2fd16b" : "#d3d6df", boxShadow: `0 0 0 ${gr * 14}px rgba(47,209,107,0.22)`, transform: `scale(${1 + 0.4 * bump(t, B.gr, 0.5)})` }} /></div></div>
            </div>
          </div>
          <Cursor t={t} size={68} path={[[B.base + 0.3, 800, 700], [B.as + 0.2, 1540, 62, true], [B.dots + 0.12, 1558, 166, true], [B.man + 0.62, 1360, 385, true], [B.on + 0.38, 1180, 372, true], [B.pick + 0.2, 560, 550, true], [B.gr + 0.5, 800, 760]]} />
        </div>
      </Card>
    </Bg>
  );
}
function Cable({ t }: P) {
  const p = ((t - B.b) * 0.9) % 1;
  return (
    <Bg c={DEEP}>
      <svg width={1920} height={1080} style={{ position: "absolute" }}><path d="M470 430 C 700 720 980 200 1210 470" fill="none" stroke="#0a4522" strokeWidth={40} strokeLinecap="round" /><path d="M470 430 C 700 720 980 200 1210 470" fill="none" stroke={LIME} strokeWidth={26} strokeLinecap="round" /><path d="M470 430 C 700 720 980 200 1210 470" fill="none" stroke="#fff" strokeWidth={26} strokeLinecap="round" strokeDasharray="60 1200" strokeDashoffset={-p * 1000 + 60} opacity={0.9} /></svg>
      <div style={{ position: "absolute", left: 190, top: 260 }}><ClaudeIcon size={310} spin={t * 40} /></div>
      <Halo x={1450} y={490} r={350} c="rgba(255,255,255,0.12)" />
      <Toy t={t} n="land" x={1450} y={590} s={700} still /><Toy t={t} n="bakery" x={1330} y={450} s={300} a={B.b + 0.25} from={0.2} /><Toy t={t} n="castle" x={1590} y={420} s={330} a={B.b + 0.75} from={0.2} /><Toy t={t} n="house" x={1450} y={570} s={230} a={B.b + 1.2} from={0.2} />
      <Say t={t} show="Claude builds. You *watch.*" a={B.b} y={850} size={130} color="#fff" accent={LIME} />
    </Bg>
  );
}

/* ---------------------------------------------------------------- step 3 */
export const D = { a: say("step 3 the"), id: say("the idea write"), wr: say("write make me"), mk: say("make me a roblox"), end: say("make me a roblox game", 4), ten: say("claude gives you ten"), sm: say("has the small thing", 2), su: say("and the surprise like", 2), like: say("like this"), dog: say("you walk a dog"), bus: say("and it gets as big"), seed: say("you plant a seed"), roc: say("it grows into a rocket", 1), hole: say("you dig a hole"), fall: say("and you fall into", 2), read: say("read them slowly"), pick: say("and pick the one", 1), four: say("im taking number 4", 2), every: say("every cake grows") };
const IDEAS: [string, string][] = [["You walk a dog,", "it gets as big as a bus"], ["You plant a seed,", "it grows into a rocket"], ["You dig a hole,", "you fall into a candy world"], ["You bake a cake,", "it grows into a house"], ["You pour tea,", "the cup becomes a lake"], ["You stack pillows,", "they reach the moon"], ["You feed a fish,", "it learns to fly"], ["You brush a cat,", "it splits into two"], ["You mow a lawn,", "a dinosaur wakes up"], ["You wash a car,", "it turns into a robot"]];
const TICONS = ["dog", "seed", "hole", "cake", "", "", "", "", "lawn", "car"];
function Ask({ t }: P) {
  const sent = D.end + 0.55;
  return (
    <Bg c={C.lilac}>
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${(1 - settle(t, D.wr - 0.55, 1.1)) * 900}px)` }}>
        <Chat t={t} x={310} y={150} w={1300} h={780} typed="make me a Roblox game" from={D.mk - 0.1} to={D.end + 0.3} sent={sent}>
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", padding: "50px 46px", fontFamily: SANS }}><Mine t={t} a={sent}>make me a Roblox game</Mine></div>
          {t < sent + 0.1 && <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", opacity: 1 - glide(t, sent - 0.15, sent + 0.1) }}><ClaudeIcon size={210} spin={t * 18} /></div>}
        </Chat>
      </div>
    </Bg>
  );
}
const Row = ({ i, t, a, hot, s, u, dim = 1 }: P & { i: number; a: number; hot?: number; s: number; u: number; dim?: number }) => {
  const k = spring(t, a);
  return (
    <div style={{ height: 104, marginBottom: 16, borderRadius: 30, background: hot ? LIME : "#fff", display: "flex", alignItems: "center", gap: 26, padding: "0 32px", boxSizing: "border-box", fontFamily: SANS, fontSize: 46, fontWeight: 600, letterSpacing: "-0.035em", whiteSpace: "nowrap", opacity: clamp(k * 2) * dim, transform: `translateY(${(1 - k) * 60}px) scale(${1 + 0.05 * (hot ?? 0)})`, boxShadow: "0 12px 26px -12px rgba(50,15,45,0.22)" }}>
      <span style={{ width: 58, color: hot ? "#2f5c12" : "#b3a6ae", fontWeight: 700 }}>{i + 1}</span>
      <span style={{ position: "relative" }}><span style={{ position: "absolute", left: -8, right: -8, top: 2, bottom: -4, borderRadius: 14, background: "#bdf0cf", transformOrigin: "0 50%", transform: `scaleX(${hot ? 0 : s})` }} /><span style={{ position: "relative" }}>{IDEAS[i][0]}</span></span>
      <span style={{ position: "relative", fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, fontSize: 55, letterSpacing: "-0.015em" }}><span style={{ position: "absolute", left: -8, right: -8, top: 6, bottom: -4, borderRadius: 14, background: "#ffc6d6", transformOrigin: "0 50%", transform: `scaleX(${hot ? 0 : u})` }} /><span style={{ position: "relative" }}>{IDEAS[i][1]}</span></span>
      {TICONS[i] && <Img src={staticFile(`props/toys/${TICONS[i]}.webp`)} style={{ height: 92, marginLeft: "auto" }} />}
    </div>
  );
};
function Ten({ t }: P) {
  const sc = glide(t, D.ten + 1.1, D.su + 0.9) * 430;
  return (
    <Bg c={C.lilac}>
      <div style={{ position: "absolute", left: 640, top: 130 - sc, width: 1180 }}>{IDEAS.map((_, i) => <Row key={i} i={i} t={t} a={D.ten - 0.1 + i * 0.09} s={settle(t, D.sm - 0.1 + i * 0.03, 0.6)} u={settle(t, D.su - 0.1 + i * 0.03, 0.6)} />)}</div>
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 590, background: C.lilac }}>
        <Txt x={110} y={250} size={440} weight={700} style={{ letterSpacing: "-0.03em", lineHeight: 1, transform: `scale(${spring(t, D.ten + 0.45)})`, transformOrigin: "0 100%" }}>10</Txt>
        <Txt x={124} y={690} size={92} weight={650} o={clamp((t - D.ten - 0.7) * 5)}>ideas</Txt>
      </div>
    </Bg>
  );
}
const Mini = ({ t, a, b, big, small, c, accent, children, out }: P & { out?: number; a: number; b: number; big: string; small: string; c: string; accent: string; children: React.ReactNode }) => <Bg c={c}>{children}<Say t={t} show={small} a={a} y={78} size={124} out={out} /><Say t={t} show={big} a={b} y={900} size={112} accent={accent} /></Bg>;
function Dog({ t }: P) {
  const g = glide(t, D.bus + 0.1, D.bus + 1.25), w = Math.sin(t * 9), x = lerp(560, 780, g);
  return (
    <Mini t={t} a={D.dog} b={D.bus + 0.35} small="You walk a dog," big="as big as a *bus*" c={C.sky} accent={HOT}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 800, height: 280, background: "#b9d6f7" }} />
      <Toy t={t} n="bus" x={lerp(2300, 1400, settle(t, D.bus - 0.2, 1.2))} y={600} s={760} still />
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${-Math.abs(w) * 16 * (1 - g)}px)` }}><Toy t={t} n="dog" x={x} y={lerp(730, 500, g)} s={lerp(210, 800, g)} rot={w * 2.4 * (1 - g)} sq={0.12 * bump(t, D.bus + 1.15, 0.4)} still flip /></div>
    </Mini>
  );
}
function Seed({ t }: P) {
  const u = clamp((t - D.roc - 0.62) / 1.25), y = 1500 * u * u, sh = t > D.roc && u === 0 ? Math.sin(t * 60) * 5 : 0;
  return (
    <Mini t={t} a={D.seed} b={D.roc} out={D.roc + 0.35} small="You plant a seed," big="it grows into a *rocket*" c={C.lemon} accent={HOT}>
      <Halo x={960} y={540} r={330} />
      {t > D.roc + 0.5 && Array.from({ length: 14 }, (_, i) => { const q = clamp((t - D.roc - 0.55 - i * 0.03) / 1.1), an = (i / 14) * Math.PI * 2; return <div key={i} style={{ position: "absolute", left: 960 + Math.cos(an) * 420 * settle(q, 0, 1) - 90, top: 760 + Math.sin(an) * 70 - 90, width: 180, height: 180, borderRadius: "50%", background: "#fff", transform: `scale(${Math.sin(Math.PI * Math.min(1, q * 1.1)) * 1.1})` }} />; })}
      <Toy t={t} n="seed" x={960} y={600} s={460} a={D.seed - 0.3} b={D.roc - 0.08} sq={0.14 * bump(t, D.roc - 0.4, 0.4)} />
      <div style={{ position: "absolute", inset: 0, transform: `translate(${sh}px, ${-y}px)` }}><Toy t={t} n="rocket" x={960} y={520} s={680} a={D.roc - 0.02} from={0.3} shadow={0} still /></div>
    </Mini>
  );
}
function Hole({ t }: P) {
  const z = glide(t, D.fall - 0.25, D.fall + 0.75);
  return (
    <Bg c={C.mint}>
      <div style={{ position: "absolute", inset: 0, transformOrigin: "905px 575px", transform: `scale(${1 + z * z * 11})` }}><Toy t={t} n="hole" x={960} y={600} s={820} a={D.hole - 0.35} /></div>
      <Say t={t} show="You dig a hole," a={D.hole} y={78} size={124} out={D.fall - 0.2} />
      <div style={{ position: "absolute", inset: 0, clipPath: `circle(${z * 1250}px at 905px 575px)`, background: "linear-gradient(#ffb7d0,#ffe3ec)" }}>
        <Halo x={960} y={590} r={380} />
        <Toy t={t} n="candy" x={960} y={600} s={880} a={D.fall + 0.2} from={0.4} />
        <Toy t={t} n="chef" x={960} y={lerp(-300, 640, clamp((t - D.fall - 0.2) / 0.9) ** 2)} s={250} rot={lerp(60, 0, clamp((t - D.fall - 0.2) / 0.9))} still shadow={0} />
        <Say t={t} show="a *candy* world" a={D.fall + 0.7} y={90} size={136} accent={HOT} />
      </div>
    </Bg>
  );
}
function Pick({ t }: P) {
  const f = 3, u = clamp((t - D.read) / (D.pick + 0.9 - D.read)), eye = u * 9, chosen = settle(t, D.four - 0.05, 0.6), z = glide(t, D.four - 0.1, D.four + 0.75), sc = lerp(glide(t, D.read + 0.2, D.pick + 1.1) * 430, 0, glide(t, D.pick + 1.1, D.four - 0.1));
  return (
    <Bg c={C.lilac}>
      <div style={{ position: "absolute", inset: 0, transformOrigin: "960px 540px", transform: `translateY(${z * 45}px) scale(${1 + 0.25 * z})`, opacity: 1 - glide(t, D.every - 0.25, D.every + 0.1) }}>
        <div style={{ position: "absolute", left: 370, top: 110 - sc, width: 1180 }}>{IDEAS.map((_, i) => <Row key={i} i={i} t={t} a={-9} s={1} u={1} hot={i === f && t > D.four - 0.1 ? chosen : undefined} dim={i === f && t > D.four - 0.1 ? 1 : lerp(t > D.four - 0.4 ? 1 : lerp(0.5, 1, clamp(1.4 - Math.abs(i - eye))), 0.28, z)} />)}</div>
      </div>
      <Say t={t} show="Every cake / grows into a *house.*" y={150} size={150} accent={HOT} />
      <Toy t={t} n="cake" x={560} y={760} s={300} a={D.every + 0.1} /><Toy t={t} n="house" x={1290} y={720} s={560} a={say("every cake grows into a house", 5) - 0.1} from={0.3} />
      <svg width={1920} height={1080} style={{ position: "absolute" }}><path d="M740 780 h200 m-50 -50 l54 50 l-54 50" fill="none" stroke={INK} strokeWidth={24} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={420} strokeDashoffset={420 * (1 - settle(t, say("every cake grows", 2) - 0.1, 0.8))} /></svg>
    </Bg>
  );
}

/* ---------------------------------------------------------------- the plan */
export const E = { a: say("then you get a plan"), q1: say("what do you do"), r1: say("you bake what", 1), q2: say("what do you earn"), r2: say("rent and why"), q3: say("and why do you come", 1), r3: say("because your street"), bore: say("if one answer sounds"), ch: say("change it now"), now: say("right now it costs"), cost: say("it costs you one sentence", 3) };
function Plan({ t }: P) {
  const col = (i: number, a: number, b: number, q: string, ans: string, c: string, el: React.ReactNode) => (
    <div style={{ position: "absolute", left: 110 + i * 580, top: 250, width: 540, height: 720, borderRadius: 60, background: c, transform: `translateY(${(1 - settle(t, a - 0.35, 1)) * 900}px) rotate(${i === 1 ? 2.5 * Math.sin(t * 34) * bump(t, E.bore + 0.35, 0.7) : 0}deg)`, boxShadow: "0 40px 70px -30px rgba(50,15,45,0.35)" }}>
      <Txt x={48} y={44} w={450} size={62} weight={650} style={{ lineHeight: 1.05, letterSpacing: "-0.045em" }}>{q}</Txt>
      <div style={{ position: "absolute", left: 0, top: 170, width: 540, height: 400 }}>{t > b - 0.2 && el}</div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 40, textAlign: "center", fontFamily: SERIF, fontStyle: "italic", fontSize: 94, lineHeight: 1, letterSpacing: "-0.02em", transform: `scale(${spring(t, b - 0.08)})` }}>{ans}</div>
    </div>
  );
  return (
    <Bg c={C.cream}>
      <Say t={t} show="Then you get a *plan.*" y={78} size={124} accent={HOT} />
      {[0, 1, 2].map((i) => <div key={i} style={{ position: "absolute", left: 110 + i * 580, top: 250, width: 540, height: 720, borderRadius: 60, border: "7px dashed #e3cfae", boxSizing: "border-box", display: "grid", placeItems: "center", fontSize: 260, fontWeight: 700, color: "#ecd9b9", transform: `scale(${spring(t, E.a + 0.1 + i * 0.12)})` }}>?</div>)}
      {col(0, E.q1, E.r1, "What do you do?", "You bake", C.pink, <Toy t={t} n="cake" x={270} y={215} s={340} a={E.r1 - 0.12} />)}
      {col(1, E.q2, E.r2, "What do you earn?", "Rent", C.lemon, <Toy t={t} n="coin" x={270} y={210} s={300} a={E.r2 - 0.12} />)}
      {col(2, E.q3, E.r3, "Why do you come back?", "It keeps growing", C.mint, [0, 1, 2].map((i) => <Toy key={i} t={t} n={["house", "tower", "castle"][i]} x={105 + i * 165} y={[290, 230, 210][i]} s={[180, 290, 300][i]} a={E.r3 + 0.15 + i * 0.42} from={0.2} />))}
    </Bg>
  );
}
function Cheap({ t }: P) {
  const heavy = settle(t, E.bore + 0.6, 1.2);
  const tip = lerp(0, 9, glide(t, E.now - 0.1, E.now + 0.9));
  return (
    <Bg c={C.sky}>
      <Say t={t} show="Change it *now.*" p="change it now" y={110} size={150} accent={HOT} />
      <div style={{ position: "absolute", left: 960, top: 830, transform: `rotate(${tip}deg)`, transformOrigin: "0 0" }}>
        <div style={{ position: "absolute", left: -720, top: -16, width: 1440, height: 32, borderRadius: 16, background: INK }} />
        <div style={{ position: "absolute", left: -690, top: -146, width: 420, height: 130, borderRadius: 26, background: "#fff", display: "grid", placeItems: "center", fontFamily: SANS, fontSize: 56, fontWeight: 650, letterSpacing: "-0.04em", transform: `scale(${spring(t, E.bore + 0.2)})` }}>1 sentence</div>
        <div style={{ position: "absolute", left: 210, top: -420 - (1 - heavy) * 900, width: 560, height: 420 }}><Toy t={t} n="land" x={280} y={260} s={520} still shadow={0} /><Toy t={t} n="castle" x={360} y={120} s={270} still shadow={0} /><Toy t={t} n="tower" x={200} y={110} s={280} still shadow={0} /></div>
      </div>
      <div style={{ position: "absolute", left: 960 - 80, top: 834, width: 0, height: 0, borderLeft: "80px solid transparent", borderRight: "80px solid transparent", borderBottom: `140px solid ${HOT}` }} />
      <Txt x={270} y={960} w={480} align="center" size={54} weight={650} o={clamp((t - E.now) * 4)}>Now</Txt><Txt x={1250} y={985} w={480} align="center" size={54} weight={650} o={clamp((t - E.now) * 4)}>Later</Txt>
    </Bg>
  );
}

export const TWO: Shot[] = [
  { a: A.a - 0.3, C: ({ t }) => <Step t={t} n={1} a={A.a} title="Get the / *skill*" c={C.lemon} toy={<Lift style={{ left: 95, top: 40, transform: `translateY(${(1 - settle(t, A.a + 0.7, 1)) * 800}px) rotate(5deg)` }}><SkillFile s={1.1} /></Lift>} />, tr: "left" },
  { a: A.link - 0.25, C: Description, tr: "up" },
  { a: A.bio - 0.25, C: Bio, tr: "left" },
  { a: A.type - 0.25, C: Site, tr: "zoom", d: 0.7 },
  { a: A.wait - 0.15, C: Tool, tr: "up" },
  { a: A.open - 0.35, C: Upload, tr: "left" },
  { a: I.a - 0.35, C: Inside, tr: "up" },
  { a: I.r1 - 0.3, C: RuleOne, tr: "left" },
  { a: I.r2 - 0.3, C: RuleTwo, tr: "left" },
  { a: I.r3 - 0.3, C: RuleThree, tr: "left" },
  { a: I.w - 0.2, C: BigMap, tr: "zoom" },
  { a: B.a - 0.3, C: ({ t }) => <Step t={t} n={2} a={B.a} title="Connect / *Claude*" p="connect claude" c={C.pink} toy={<div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 40 }}><div style={{ transform: `scale(${spring(t, B.c + 0.3)})` }}><ClaudeIcon size={250} spin={t * 20} /></div><div style={{ transform: `scale(${spring(t, B.c + 0.8)})` }}><StudioIcon size={250} /></div></div>} />, tr: "left" },
  { a: B.base - 0.7, C: Studio, tr: "up" },
  { a: B.b - 0.25, C: Cable, tr: "zoom" },
  { a: D.a - 0.3, C: ({ t }) => <Step t={t} n={3} a={D.a} title="The / *idea*" c={C.mint} ts={620} toy={<><Toy t={t} n="cake" x={150} y={330} s={330} a={D.id + 0.1} /><Toy t={t} n="house" x={520} y={280} s={430} a={D.id + 0.4} from={0.3} /></>} />, tr: "left" },
  { a: D.wr - 0.3, C: Ask, tr: "up", d: 0.7 },
  { a: D.ten - 0.2, C: Ten, tr: "up", d: 0.7 },
  { a: D.like - 0.2, C: ({ t }) => <Bg c={DEEP}><Say t={t} show="Like *this.*" y={420} size={210} color="#fff" accent={LIME} />{["dog", "seed", "hole"].map((n, i) => <Toy key={n} t={t} n={n} x={[330, 960, 1590][i]} y={[260, 860, 830][i]} s={330} a={D.like + 0.05 + i * 0.1} shadow={0} />)}</Bg>, tr: "left", d: 0.6 },
  { a: D.dog - 0.25, C: Dog, tr: "left", d: 0.7 },
  { a: D.seed - 0.3, C: Seed, tr: "left" },
  { a: D.hole - 0.3, C: Hole, tr: "left" },
  { a: D.read - 0.3, C: Pick, tr: "up" },
  { a: E.a - 0.1, C: Plan, tr: "left", d: 0.7 },
  { a: E.bore + 1.35, C: Cheap, tr: "up" },
];
export { Shots };
