/** Step 2 connect, step 3 the message, step 4 the build, the rules and the favourite part */
import type React from "react";
import { at, Cam, Real, track, typed } from "../host/kit";
import { Bg, bump, C, Card, ClaudeIcon, clamp, Cursor, DEEP, glide, GREEN, Halo, HOT, INK, lerp, LIME, NIGHT, SANS, settle, type Shot, spring, Sprinkles, StudioIcon, Tick, Toy as CakeToy, Txt } from "../cake/kit";
import { Foot, Full, iOf, Loud, MINE, Note, Num, type P, Say, say, Spoken, Step, Tag, Toy } from "./kit";

/* ---------------------------------------------------------------- step 2 */
const B = { a: say("step 2 connect claude") - 0.3, con: say("connect claude to roblox"), ro: say("to roblox studio open", 1), base: say("open an empty baseplate"), as: say("and click assistant", 1), dots: say("click the three dots"), man: say("then manage mcp servers"), sw: say("and turn this on"), pk: say("now pick claude in"), gr: say("and when it turns green"), b: say("claude can build in your"), w: say("while you watch step") };
const Two = ({ t }: P) => (
  <Step t={t} n={2} a={B.a - 0.1} show="Connect / *Roblox* *Studio*" p="connect claude to roblox" c={C.sky} y={130}>
    <svg width={1920} height={1080} style={{ position: "absolute" }}>{[["#a9c4e6", 40], [GREEN, 24]].map(([c, w], i) => <path key={i} d="M1040 720 C 1170 900 1330 560 1500 720" fill="none" stroke={c as string} strokeWidth={w as number} strokeLinecap="round" pathLength={1} strokeDasharray="1 2" strokeDashoffset={1 - glide(t, B.ro - 0.1, B.ro + 0.7)} opacity={t > B.ro - 0.05 ? 1 : 0} />)}</svg>
    <div style={{ position: "absolute", left: 960 - 120, top: 600, transform: `scale(${spring(t, B.con)})` }}><ClaudeIcon size={250} spin={t * 20} /></div>
    <div style={{ position: "absolute", left: 1460, top: 600, transform: `scale(${spring(t, B.ro + 0.1)})` }}><StudioIcon size={250} /></div>
  </Step>
);
const Docs = ({ o }: { o: number }) => <Note x={1330} y={1024}><span style={{ opacity: o }}>Studio pictures: Roblox Creator Docs, CC BY 4.0</span></Note>;
/** the real Studio window: Assistant, three dots, Manage MCP Servers */
function Studio({ t }: P) {
  const c = track(t, [[0, [960, 540, 0.96]], [B.as - 0.3, [1420, 330, 1.75], 0.8], [B.as + 0.8, [1300, 600, 1.2], 0.8], [B.dots - 0.05, [1420, 720, 1.65], 0.8]]), Q = (x: number, y: number) => at(c, x, y), ico = Q(80 + 1781 * 0.9167, 40 + 27 * 0.9167), pn = settle(t, B.as + 0.55, 0.7), dot = Q(1759, 933), op = B.dots + 0.75, mn = spring(t, op), row = Q(1500, 838);
  return (
    <Bg c={C.cream}>
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${(1 - settle(t, B.base - 0.5, 1.1)) * 900}px)` }}><Cam c={c}>
        <Card x={80} y={40} w={1760} h={1000} r={30} style={{ background: "#191a1f" }}><Real n="real/toolbar.png" x={0} y={0} w={1760} h={124.7} /><div style={{ position: "absolute", left: 0, right: 0, top: 125, bottom: 0, overflow: "hidden" }}><Real n="real/base.jpg" x={0} y={-60} w={1760} h={990} /></div>{pn > 0 && t > B.as + 0.53 && <Real n="real/assistant.png" x={1760 - 706 * pn} y={40} w={690} h={810.8} r={16} style={{ boxShadow: "0 40px 80px rgba(0,0,0,0.5)" }} />}</Card>
        {t > op && <div style={{ position: "absolute", left: 1190, top: 790, width: 500, height: 94, borderRadius: 24, background: t > B.man + 0.7 ? LIME : "#fff", boxShadow: "0 26px 60px rgba(0,0,0,0.5)", transformOrigin: "100% 100%", transform: `scale(${mn})`, display: "flex", alignItems: "center", paddingLeft: 32, boxSizing: "border-box", color: INK, fontFamily: SANS, fontSize: 42, fontWeight: 680, letterSpacing: "-0.035em" }}>Manage MCP Servers</div>}
      </Cam></div>
      <Tag t={t} a={B.base + 0.5} b={B.as - 0.4} x={960} y={930} size={62}>An empty baseplate</Tag>
      <Docs o={0.75} />
      <Cursor t={t} size={76} path={[[B.base + 0.2, 1300, 1000], [B.as + 0.4, ico[0], ico[1], true], [B.as + 1.05, ico[0] - 60, ico[1] + 160], [op - 0.08, dot[0], dot[1], true], [B.man + 0.85, row[0], row[1], true], [B.man + 1.6, row[0], row[1]]]} />
    </Bg>
  );
}
/** the MCP window: switch on, pick Claude, green */
function Servers({ t }: P) {
  const c = track(t, [[0, [960, 540, 0.98]], [B.sw - 0.65, [1180, 300, 1.75], 0.8], [B.sw + 0.85, [960, 540, 0.98], 0.8], [B.pk - 0.05, [1000, 620, 1.35], 0.8], [B.gr - 0.35, [860, 330, 1.7], 0.9]]), off = at(c, 330 + 1087 * 1.05, 89 + 117 * 1.05), flip = t > B.sw + 0.4, hit = B.pk + 0.95, on = B.gr + 0.25, qc = Math.min(settle(t, B.pk - 0.1, 0.6), 1 - glide(t, B.gr - 0.35, B.gr)), Q = at(c, 1390, 723);
  return (
    <Bg c={C.pink}>
      <Cam c={c}><Card x={330} y={89} w={1261} h={902} r={30} style={{ background: "#191a1f" }}><Real n={`real/mcp-${t > on ? "on" : flip ? "wait" : "off"}.png`} x={0} y={0} w={1261} h={flip ? 891 : 902} /></Card>
        {qc > 0.01 && <div style={{ position: "absolute", left: 730, top: 565, width: 760, height: 250, borderRadius: 34, background: "#fff", boxShadow: "0 40px 80px rgba(0,0,0,0.45)", opacity: qc, transform: `scale(${lerp(0.9, 1, qc)})`, color: INK }}><Txt x={38} y={24} size={32} color="#81757c">Quick connect</Txt><div style={{ position: "absolute", left: 22, right: 22, top: 88, height: 138, borderRadius: 26, background: "#f1eef0", display: "flex", alignItems: "center", gap: 24, padding: "0 34px 0 26px", fontSize: 54, fontWeight: 680, letterSpacing: "-0.04em" }}><ClaudeIcon size={90} />Claude<div style={{ marginLeft: "auto", width: 100, height: 58, borderRadius: 58, background: "#cfc7cc", position: "relative", overflow: "hidden" }}><div style={{ position: "absolute", inset: 0, background: GREEN, opacity: settle(t, hit, 0.35) }} /><div style={{ position: "absolute", top: 6, left: 6 + 42 * settle(t, hit, 0.35), width: 46, height: 46, borderRadius: 46, background: "#fff" }} /></div></div></div>}
      </Cam>
      <Tag t={t} a={hit + 0.5} b={B.gr + 0.9} x={960} y={985} size={54} bg={LIME}>Then close Claude and open it again</Tag>
      <Cursor t={t} size={76} path={[[B.man + 1.3, 1300, 800], [B.sw + 0.34, off[0], off[1], true], [B.sw + 1.2, 1500, 900], [hit, Q[0], Q[1], true], [hit + 0.5, Q[0], Q[1] + 60]]} />
    </Bg>
  );
}
function Cable({ t }: P) {
  const p = ((t - B.b) * 0.9) % 1, d = "M430 480 C 640 760 860 260 1100 520";
  return (
    <Bg c={DEEP}>
      <svg width={1920} height={1080} style={{ position: "absolute" }}><path d={d} fill="none" stroke="#0a4522" strokeWidth={40} strokeLinecap="round" /><path d={d} fill="none" stroke={LIME} strokeWidth={26} strokeLinecap="round" /><path d={d} fill="none" stroke="#fff" strokeWidth={26} strokeLinecap="round" strokeDasharray="60 1200" strokeDashoffset={-p * 900 + 60} opacity={0.9} /></svg>
      <div style={{ position: "absolute", left: 150, top: 320 }}><ClaudeIcon size={320} spin={t * 40} /></div>
      <Halo x={1430} y={520} r={390} c="rgba(255,255,255,0.13)" />
      <Toy t={t} n="house" x={1310} y={410} w={410} a={B.b + 0.25} from={0.2} /><Toy t={t} n="cat" x={1550} y={680} w={600} a={B.b + 0.8} from={0.2} /><Toy t={t} n="boywave" x={1130} y={700} w={200} a={B.w - 0.1} from={0.2} />
      <Say t={t} show="Claude builds. You *watch.*" a={B.b + 0.2} y={890} size={128} color="#fff" accent={LIME} />
    </Bg>
  );
}

/* ---------------------------------------------------------------- step 3 */
const D = { a: say("step three send") - 0.3, m: say("send the first message"), msg: say("this is mine word") - 0.2, card: say("word for word make", 2) + 0.05, i0: iOf("make me a roblox game in"), i1: iOf("you sneak past a giant sleeping cat steal"), i2: iOf("decide everything yourself"), i3: iOf("and thats really all"), all: say("and thats really all") - 0.15 };
const Three = ({ t }: P) => (
  <Step t={t} n={3} a={D.a - 0.1} show="Send / *one* *message*" p="send the first" c={C.lemon} y={150}>
    <Card x={760} y={650} w={1050} h={200} r={64} style={{ transform: `translateY(${(1 - settle(t, D.m + 0.05, 1)) * 500}px)`, display: "flex", alignItems: "center", gap: 28, padding: "0 40px 0 34px", boxSizing: "border-box", fontFamily: SANS, color: INK, fontSize: 64, fontWeight: 620, letterSpacing: "-0.045em", whiteSpace: "nowrap" }}><ClaudeIcon size={110} /><span>{typed("Make me a Roblox game", t, D.m + 0.35, D.msg + 0.1)}<span style={{ display: "inline-block", width: 5, height: 70, background: HOT, marginLeft: 6, verticalAlign: "-14px" }} /></span></Card>
  </Step>
);
/** a message as a big bubble next to the character */
export const Letter = ({ t, a, children, size = 66, h = 760, w = 1390 }: P & { a: number; children: React.ReactNode; size?: number; h?: number; w?: number }) => { const k = spring(t, a, 8, 7); return t < a ? null : <div style={{ position: "absolute", left: 420, top: 540 - h / 2, width: w, height: h, borderRadius: 76, background: "#fff", boxShadow: "0 50px 90px -34px rgba(50,15,45,0.42)", transformOrigin: "0% 80%", transform: `scale(${k})` }}><div style={{ position: "absolute", left: -52, bottom: 120, borderTop: "36px solid transparent", borderBottom: "36px solid transparent", borderRight: "60px solid #fff" }} /><div style={{ position: "absolute", left: 84, right: 70, top: 0, bottom: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap: size * 0.5, fontFamily: SANS, color: INK, fontSize: size, lineHeight: 1.22, fontWeight: 620, letterSpacing: "-0.045em" }}>{children}</div></div>; };
function Message({ t }: P) {
  return (
    <Bg c={C.lilac}>
      <Say t={t} show="This is mine, / word *for* *word.*" p="this is mine word for word" y={370} size={170} accent={HOT} out={D.card} />
      <Toy t={t} n="boywave" x={230} y={800} w={290} a={D.card + 0.25} />
      <Letter t={t} a={D.card + 0.3}><div><Spoken t={t} from={D.i0} n={D.i1 - D.i0} /></div><div><Spoken t={t} from={D.i1} n={D.i2 - D.i1} mark={[[4, 6], [8, 9]]} /></div><div><Spoken t={t} from={D.i2} n={D.i3 - D.i2} /></div></Letter>
    </Bg>
  );
}
const E4 = { a: say("step four let") - 0.25, let: say("let it build", 1), map: say("first it built the map") - 0.25, breathe: say("the cat even breathes") - 0.12, rules: say("then came the rules") - 0.12 };
const AllItGot = ({ t }: P) => <Bg c={NIGHT}><Say t={t} show="That's *all* it got." a={say("thats really all it")} y={110} size={190} color="#fff" accent={LIME} /><Halo x={960} y={680} r={330} c="rgba(255,255,255,0.09)" /><Toy t={t} n="boyfish" x={960} y={690} w={530} a={D.all + 0.25} shadow={0} /></Bg>;

/* ---------------------------------------------------------------- step 4 */
const Four = ({ t }: P) => <Step t={t} n={4} a={E4.a - 0.1} show="Let it / *build*" p="let it build" c={C.mint} accent={GREEN}><Toy t={t} n="house" x={1440} y={600} w={520} a={E4.let} from={0.2} /><Toy t={t} n="cat" x={1540} y={850} w={600} a={E4.let + 0.3} from={0.2} /></Step>;
function Map({ t }: P) {
  const L = [["Fence", say("a garden with a", 2)], ["House", say("a little house where", 2)], ["Path", say("and this path that", 2)], ["Cat", say("right past the cat", 3)]] as const;
  return (
    <Bg c={C.pink}>
      <Card x={90} y={110} w={1260} h={860} r={60} style={{ transform: `translateY(${(1 - settle(t, E4.map - 0.2, 1.1)) * 500}px)` }}><Foot n="build" t={t} x={42} /><Note>{MINE.replace(" and character", "")}</Note></Card>
      {L.map(([s, a], i) => { const k = spring(t, a - 0.05); return <div key={s} style={{ position: "absolute", left: 1410, top: 110 + i * 222, width: 420, height: 194, borderRadius: 54, background: "rgba(255,255,255,0.4)" }}><div style={{ position: "absolute", inset: 0, borderRadius: 54, background: "#fff", boxShadow: "0 24px 44px -20px rgba(90,20,50,0.4)", transform: `scale(${k})`, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 42px 8px 48px", boxSizing: "border-box", fontFamily: SANS, color: INK, fontSize: 76, fontWeight: 700, letterSpacing: "-0.055em" }}>{s}<Tick size={76} k={settle(t, a + 0.2, 0.5)} /></div></div>; })}
    </Bg>
  );
}

/* ---------------------------------------------------------------- the rules */
const R = { run: say("when you run you") - 0.1, bar: say("fills up this bar", 2), full: say("when the bar is full") - 0.12, wake: say("the cat wakes up", 2) - 0.1, leaf: say("there are also dry leaves") - 0.15, dry: say("dry leaves on"), cr: say("and they crunch even", 2), line: say("and once you have the") - 0.12, blue: say("over the blue line", 2) + 0.35, fav: say("but this is my favorite") - 0.15 };
const Meter = ({ t, a, b = 1e9, label, v, c, shake = 0 }: P & { a: number; b?: number; label: string; v: number; c: string; shake?: number }) => { const k = spring(t, a) * (1 - glide(t, b, b + 0.3)); return k <= 0.002 ? null : <div style={{ position: "absolute", left: 360, top: 880, width: 1200, height: 136, borderRadius: 60, background: "#fff", boxShadow: "0 28px 60px -18px rgba(20,40,20,0.55)", transform: `translateX(${shake}px) scale(${k})`, fontFamily: SANS, color: INK, display: "flex", alignItems: "center", gap: 36, padding: "0 46px 0 52px", boxSizing: "border-box" }}><span style={{ fontSize: 62, fontWeight: 700, letterSpacing: "-0.05em", width: 280, whiteSpace: "nowrap" }}>{label}</span><div style={{ flex: 1, height: 52, borderRadius: 52, background: "#ece6ea", overflow: "hidden", position: "relative" }}><div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${v * 100}%`, borderRadius: 52, background: c }} /></div></div>; };
function Rules({ t }: P) {
  const lv = Math.min(0.86, 0.09 + 0.77 * glide(t, R.run, R.bar + 0.8)) + 0.14 * glide(t, R.full, R.wake - 0.05), hit = t > R.wake, rule = (n: number, a: number, s: string, b?: number) => <Tag t={t} a={a} b={b} x={960} y={130} size={62}><Num n={n} s={80} />{s}</Tag>;
  const bar = <Meter t={t} a={R.run} label={hit ? "Awake!" : "Noise"} v={lv} c={lv > 0.9 ? HOT : lv > 0.62 ? "#ff9d1c" : GREEN} shake={hit && t < R.wake + 0.5 ? 9 * Math.sin(t * 70) * (1 - (t - R.wake) / 0.5) : 0} />;
  return (
    <>
      <Full t={t} n="breathe" a={0} b={E4.rules} note={MINE}><Tag t={t} a={say("even breathes") - 0.05} x={960} y={930} size={62}>It breathes while it sleeps</Tag></Full>
      <Full t={t} n="noise" a={E4.rules} b={R.full}>{rule(1, E4.rules + 0.2, "Running makes noise")}{bar}</Full>
      <Full t={t} n="awake" a={R.full} b={R.leaf}>{bar}</Full>
      <Full t={t} n="leaf" a={R.leaf} b={R.line}>{rule(2, R.leaf + 0.2, "Dry leaves crunch")}<Loud t={t} a={R.cr - 0.02} x={1330} y={620}>Crunch</Loud></Full>
      <Full t={t} n="line" a={R.line} b={1e9}>{rule(3, R.line + 0.2, "Six seconds to get home", R.line + 2.3)}<Meter t={t} a={R.line + 0.25} b={R.blue + 0.6} label={t > R.blue ? "Safe" : "6 seconds"} v={1 - 0.93 * clamp((t - R.line - 0.35) / (R.blue - R.line - 0.35))} c={GREEN} /></Full>
    </>
  );
}

/* ---------------------------------------------------------------- my favourite part */
const F = { nev: say("because i never asked"), row: say("every fish you bring") - 0.15, mon: say("and in the end youre") + 0.15, coin: say("you also earn coins") - 0.12, sock: say("you can buy soft socks", 2), who: say("i mean who comes") - 0.12, five: say("step 5 something will") - 0.1 };
const Favourite = ({ t }: P) => (
  <Bg c={C.sky}>
    <Halo x={1420} y={650} r={420} k={spring(t, R.fav + 0.45)} />
    <Say t={t} show="My *favorite* part" p="my favorite part" y={100} size={180} accent={HOT} out={F.nev - 0.12} /><Say t={t} show="I never *asked* for it" p="i never asked for it" y={100} size={180} accent={HOT} />
    {[0, 1, 2].map((i) => <Toy key={i} t={t} n="fish" a={R.fav + 0.05 + i * 0.2} x={[260, 720, 1410][i]} y={[800, 750, 660][i]} w={[220, 430, 780][i]} />)}
  </Bg>
);
const Fishes = ({ t }: P) => (
  <>
    <Full t={t} n="row" a={0} b={F.mon} note={MINE}><Tag t={t} a={say("makes the next one bigger") - 0.05} b={say("start with a sardine") - 0.35} x={960} y={940} size={62}>Each fish is bigger</Tag><Tag t={t} a={say("start with a sardine")} x={960} y={940} size={62}>It starts with a sardine</Tag></Full>
    <Full t={t} n="monster" a={F.mon} b={F.coin} note={MINE}><Tag t={t} a={say("a monster thats as", 1) - 0.1} x={960} y={930} size={84} bg={LIME}>The Monster Fish</Tag></Full>
    <Full t={t} n="socks" a={F.coin} b={F.who} note={MINE}><Tag t={t} a={say("earn coins and with", 1) - 0.1} b={F.sock - 0.25} x={1400} y={150} size={66}><span style={{ position: "relative", width: 80, height: 80 }}><CakeToy t={t} n="coin" x={40} y={40} s={100} still shadow={0} /></span>Coins</Tag><Tag t={t} a={F.sock - 0.05} x={1370} y={150} size={60}>Soft socks: sneak faster</Tag></Full>
    <Full t={t} n="me2" a={F.who} b={1e9} />
  </>
);

export const TWO: Shot[] = [
  { a: B.a, C: Two, tr: "left" }, { a: B.base - 0.35, C: Studio, tr: "up" }, { a: B.man + 1.35, C: Servers, tr: "left", d: 0.7 }, { a: B.b - 0.2, C: Cable, tr: "iris" }, { a: D.a, C: Three, tr: "left" }, { a: D.msg, C: Message, tr: "up" }, { a: D.all, C: AllItGot, tr: "zoom" },
  { a: E4.a, C: Four, tr: "left" }, { a: E4.map, C: Map, tr: "up" }, { a: E4.breathe, C: Rules, tr: "zoom", d: 0.7 }, { a: R.fav, C: Favourite, tr: "up" }, { a: F.row, C: Fishes, tr: "zoom", d: 0.7 },
];
export { bump, Sprinkles };
