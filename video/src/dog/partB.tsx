/** Step 3 to the ending. Real screens (Studio pictures from the open Roblox Creator Docs) stand still and the camera goes to the spot. */
import type React from "react";
import { B, BG, BLUE, Badge, Bubble, Cam, Card, Caret, Composer, Corner, Example, Halo, INK, LAST, LIME, Leash, Mid, Mark, NIGHT, Page, Plate, Pointer, Pup, RED, Real, Reveal, Ring, S, SHADE, SOFT, Say, Scene, Sky, Tick, Toggle, Toy, Txt, Win, Word, bump, clamp, end, glide, lerp, say, settle, spring, track, typed } from "./kit";
import { OPEN, RiseBox, S3 } from "./partA";

type P = { t: number };
export const S4 = say("step four"), S5 = say("step five"), BUG = say("and then this happens"), DOGQ = say("and the dog", 0, 1);
export const R_BUS = say("hes a bus") - 0.05, R_HOUSE = say("hes a house") - 0.05;
export const DURATION = Math.round((LAST + 10.4) * 60);
const DOCS = "Screen: Roblox docs", DX = 1500;
/** what to click right now, big enough for a phone */
const Now = ({ t, a, b, children }: { t: number; a: number; b: number; children: React.ReactNode }) => { const k = Math.min(settle(t, a, 0.35), 1 - glide(t, b - 0.12, b + 0.08)); return k <= 0 ? null : <div style={{ position: "absolute", left: 60, bottom: 56, zIndex: 40, padding: "20px 54px 30px", borderRadius: 40, background: "#fff", color: INK, boxShadow: SHADE, fontSize: 88, fontWeight: 700, letterSpacing: "-0.05em", lineHeight: 1.1, whiteSpace: "nowrap", opacity: k, transform: `translateY(${(1 - k) * 50}px)` }}>{children}</div>; };
/** heading next to the step number: same place in every step */
const Head = (p: { t: number; show: string; p?: string; nth?: number; out?: number; a?: number; gap?: number; line?: string }) => <Say {...p} x={196} y={46} size={104} align="left" z={20} />;
/** a mouse that goes from spot to spot; keys = [time, x, y] */
const Mouse = ({ t, keys, clicks = [], k = 1, d = 0.45 }: { t: number; keys: number[][]; clicks?: number[]; k?: number; d?: number }) => { const [x, y] = track(t, keys.map(([a, u, v]) => [a, [u, v]]), d); return <Pointer x={x} y={y} k={k} press={Math.min(1, clicks.reduce((s, c) => s + bump(t, c - 0.08, 0.26), 0))} />; };

/* ------------------------------------------------------------ step 3 */
const CODE = [["local", " STEP = 10"], ["local", " walked = 0"], ["", ""], ["function", " onWalk(dog, studs)"], ["", "  walked += studs"], ["", "  if walked >= STEP then"], ["", "    walked -= STEP"], ["", "    dog:ScaleTo(dog:GetScale() * 1.1)"], ["", "  end"], ["end", ""]];
const Script = ({ size, n = 99 }: { size: number; n?: number }) => <div style={{ fontFamily: '"Geist Mono"', fontSize: size, lineHeight: 1.5, letterSpacing: "-0.03em", color: "#e7eaf6", whiteSpace: "pre" }}>{CODE.slice(0, n).map(([a, b], i) => <div key={i} style={{ height: size * 1.5 }}><span style={{ color: "#8fb0ff" }}>{a}</span>{b}</div>)}</div>;
/** Roblox Studio: real toolbar, real picture of the open place */
const Studio = ({ children, place = "street.jpg" }: { children?: React.ReactNode; place?: string }) => (
  <Card x={960} y={560} w={1760} h={1000} r={26} c="#191a1f"><Real n="toolbar.png" x={0} y={0} w={1760} h={124.7} /><div style={{ position: "absolute", left: 0, right: 0, top: 125, bottom: 0, overflow: "hidden" }}><Real n={place} x={0} y={-60} w={1760} h={990} />{children}</div></Card>
);
export function StepThree({ t }: P) {
  const hands = say("claude needs hands"), open = say("open roblox studio"), comp = say("open roblox studio", 5), cl = say("click assistant"), as = say("click assistant", 1), dots = say("the three dots", 1), man = say("then manage mcp", 1), on = say("turn it on"), pk = say("pick claude and"), rs = say("and restart claude", 1), can = say("now it can build"), wat = say("while you watch"), iff = say("and if it wont connect"), giv = say("claude gives you the scripts"), pas = say("and you paste them");
  const c1 = track(t, [[0, [960, 540, 1]], [cl - 0.2, [1490, 300, 2.05]], [as + 0.45, [1395, 640, 1.32]], [dots - 0.1, [1450, 770, 1.75]]], 0.8), P1 = (x: number, y: number) => [960 + (x - c1[0]) * c1[2], 540 + (y - c1[1]) * c1[2]];
  const ico = P1(80 + 1781 * 0.9167, 60 + 27 * 0.9167), pn = settle(t, as + 0.32, 0.55), dot = P1(1759, 953), mn = settle(t, dots + 0.28, 0.35), row = P1(1500, 858), st = on - 0.5;
  const c2 = track(t, [[0, [960, 540, 1]], [on - 0.35, [1180, 300, 1.7]], [pk - 0.25, [960, 560, 1.12]]], 0.7), P2 = (x: number, y: number) => [960 + (x - c2[0]) * c2[2], 540 + (y - c2[1]) * c2[2]], flip = t > on + 0.2, tg = P2(330 + 1084 * 1.05, 96 + 222 * 1.05), off = P2(330 + 1087 * 1.05, 96 + 117 * 1.05), pick = settle(t, pk + 0.32, 0.3), qc = spring(t, pk - 0.25, 12, 9), qx = P2(1290, 680);
  const plate = t > rs - 1.0 && t < can + 0.4, pin = glide(t, rs - 1.0, rs - 0.55), pout = glide(t, can - 0.35, can + 0.15);
  return (
    <Scene t={t} a={S3 - 0.42} b={S4 + 0.5} c={BG.three} from={OPEN}>
      <Page t={t} a={hands - 0.2} b={open - 0.2}>
        <Say t={t} show="Claude / needs / *hands.*" p="claude needs hands" x={150} align="left" y={230} size={210} />
        <Win x={1400} y={500} w={760} h={560} title="Claude" bar={84}><Mid style={{ fontSize: 84 }}>Ready to build.</Mid></Win>
        <Toy t={t} n="hand" x={1130} y={950} h={360} a={hands + 0.75} rot={-10 + 9 * Math.sin(t * 6)} flip /><Toy t={t} n="hand" x={1680} y={950} h={360} a={hands + 0.95} rot={10 - 9 * Math.sin(t * 6)} />
      </Page>
      <Page t={t} a={open - 0.2} b={st}>
        <Cam c={c1}>
          <Studio place={t < comp + 0.1 ? "splash.jpg" : "street.jpg"}>
            {pn > 0 && <Real n="assistant.png" x={1760 - 706 * pn} y={40} w={690} h={810.8} r={18} style={{ boxShadow: "0 40px 80px rgba(0,0,0,0.5)" }} />}
          </Studio>
          {[[ico, as - 0.25, as + 0.55, 1713, 85, 46], [dot, dots - 0.1, man, 1759, 953, 44]].map((q, i) => { const [, a, b, x, y, r] = q as [number[], number, number, number, number, number]; return <Ring key={i} x={x} y={y} r={r} w={7} k={1} s={spring(t, a) * (1 - glide(t, b, b + 0.2))} />; })}
          {mn > 0 && <div style={{ position: "absolute", left: 1190, top: 806, width: 510, height: 104, borderRadius: 20, background: "#4a4b52", boxShadow: "0 26px 60px rgba(0,0,0,0.55)", opacity: mn, transform: `translateY(${(1 - mn) * 24}px)`, display: "flex", alignItems: "center", paddingLeft: 34, boxSizing: "border-box", color: "#fff", fontSize: 44, fontWeight: 600, letterSpacing: "-0.03em" }}>Manage MCP Servers</div>}
        </Cam>
        <Mouse t={t} keys={[[0, 1300, 1000], [cl + 0.02, ico[0] - 12, ico[1] - 6], [as + 0.7, ico[0], ico[1] + 40], [dots - 0.15, dot[0] - 12, dot[1] - 4], [man - 0.1, row[0], row[1]]]} clicks={[as + 0.18, dots + 0.2, man + 0.45]} k={clamp((t - comp) * 4)} />
        <Example t={t} a={open + 0.2} b={st} text={DOCS} x={DX} /><Now t={t} a={open} b={cl - 0.1}>Open Roblox Studio</Now><Now t={t} a={as - 0.1} b={dots - 0.1}>Assistant</Now><Now t={t} a={dots} b={man - 0.05}>Three dots</Now><Now t={t} a={man + 0.05} b={9e9}>Manage MCP Servers</Now>
      </Page>
      <Page t={t} a={st} b={rs - 0.6}>
        <Cam c={c2}>
          <div style={{ position: "absolute", left: 330, top: 96, width: 1261, height: 902, borderRadius: 24, boxShadow: SHADE, background: "#191a1f" }} />
          {!flip ? <Real n="mcp-off.png" x={330} y={96} w={1261} h={902} r={24} /> : <Real n="mcp-wait.png" x={330} y={96} w={1254} h={886} r={24} />}
          {qc > 0 && <div style={{ position: "absolute", left: 560, top: 470, width: 900, height: 330, borderRadius: 30, background: "#2a2c36", boxShadow: "0 40px 90px rgba(0,0,0,0.6)", transform: `scale(${qc})`, color: "#fff", letterSpacing: "-0.03em" }}><div style={{ position: "absolute", left: 48, top: 34, fontSize: 46, fontWeight: 600, color: "#aab0c8" }}>Quick connect</div><div style={{ position: "absolute", left: 30, right: 30, top: 124, height: 170, borderRadius: 24, background: "#3a3d4b", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 44px", fontSize: 72, fontWeight: 680 }}>Claude<Toggle on={pick} s={1.5} /></div></div>}
        </Cam>
        <Mouse t={t} keys={[[0, 1500, 980], [on - 0.35, off[0] - 14, off[1] - 6], [on + 0.35, tg[0] + 60, tg[1] + 120], [pk - 0.15, qx[0] + 50, qx[1]]]} clicks={[on + 0.18, pk + 0.3]} />
        <Example t={t} a={st + 0.1} b={rs - 0.6} text={DOCS} x={DX} /><Now t={t} a={on - 0.05} b={pk - 0.1}>Turn it on</Now><Now t={t} a={pk} b={9e9}>Pick Claude</Now>
      </Page>
      {plate && <div style={{ position: "absolute", inset: 0, zIndex: 32, transform: `translateX(${(1 - pin) * 100 - 100 * pout}%)`, overflow: "hidden" }}><Sky t={t} /><Plate t={t} a={rs - 1.05} b={can + 0.45} /><Say t={t} show="*Restart* Claude." p="restart claude" y={44} size={150} out={say("dont skip the restart") - 0.12} /><Say t={t} show="Don’t skip it." a={say("dont skip the restart")} gap={0.2} y={44} size={150} /></div>}
      <Page t={t} a={can - 0.1} b={iff - 0.2}>
        <Head t={t} show="Claude builds. You watch." a={can + 0.1} gap={0.42} />
        <Win x={440} y={620} w={720} h={780} title="Claude" bar={80}>{["Road", "Houses", "Park", "Trees"].map((n, i) => <div key={n} style={{ position: "absolute", left: 50, top: 60 + i * 150, display: "flex", alignItems: "center", gap: 30, fontSize: 78, fontWeight: 650, letterSpacing: "-0.045em", opacity: settle(t, can + 0.25 + i * 0.42, 0.3) }}><Tick size={72} k={spring(t, can + 0.55 + i * 0.42)} />{n}</div>)}</Win>
        <Win x={1350} y={620} w={1000} h={780} title="Your game" bar={80}><Sky t={t} n={3} /><Plate t={say("round one") + 0.35 + (t - can) * 1.05} a={0} b={BUG} style={{ width: 1300, height: 731, left: -150, top: -14 }} /></Win>
        <Example t={t} a={can + 0.2} b={iff - 0.1} x={874} y={920} />
      </Page>
      <Page t={t} a={iff - 0.2} b={R_BUS + 0.4}>
        {(() => { const cp = giv + 0.62, ps = pas + 0.42, mv = glide(t, cp + 0.05, ps - 0.1); return (<>
          <Head t={t} show="Won’t connect?" p="wont connect" out={giv - 0.1} /><Head t={t} show="Copy the script, *paste* it." a={giv + 0.1} gap={0.36} />
          <Win x={490} y={620} w={820} h={800} title="Claude" bar={80}><div style={{ position: "absolute", left: 34, right: 34, top: 34, bottom: 34, borderRadius: 26, background: "#1c1f2b", padding: "34px 34px", opacity: settle(t, iff - 0.1, 0.3) }}><Script size={32} n={Math.floor(1 + (t - iff + 0.1) * 9)} /></div><div style={{ position: "absolute", right: 62, bottom: 62, padding: "14px 40px 20px", borderRadius: 22, background: BLUE, color: "#fff", fontSize: 56, fontWeight: 680, letterSpacing: "-0.04em", transform: `scale(${spring(t, giv + 0.1) * (1 - 0.1 * bump(t, cp - 0.08, 0.25))})` }}>{t > cp ? "Copied" : "Copy"}</div></Win>
          <Card x={1410} y={620} w={900} h={800} r={26} c="#1c1f2b"><Real n="toolbar.png" x={0} y={0} w={1760} h={124.7} /><div style={{ position: "absolute", left: 40, top: 160, opacity: t > ps ? 1 : 0 }}><Script size={36} /></div><div style={{ position: "absolute", left: 0, right: 0, top: 150, height: 540, background: "#4f7bff", opacity: 0.45 * (1 - settle(t, ps + 0.25, 0.5)) * (t > ps ? 1 : 0) }} />{t <= ps && <div style={{ position: "absolute", left: 40, top: 160 }}><Caret t={t} size={44} c="#fff" /></div>}</Card>
          <Leash d="M770 930C850 1080 1000 1010 1110 760" k={mv} j={glide(t, ps + 0.1, ps + 0.6)} />
          <Mouse t={t} keys={[[0, 1200, 1020], [giv + 0.1, 780, 940], [cp + 0.2, 1120, 720]]} clicks={[cp, ps]} d={0.6} /></>); })()}
      </Page>
      <Badge t={t} a={S3 - 0.02} n={3} name="Connect" hold={hands - S3 - 0.3} />
      <Corner t={t} step={2} o={Math.min(settle(t, hands, 0.5), 1 - glide(t, open - 0.3, open))} />
      <Reveal t={t} a={R_BUS} step={3} />
    </Scene>
  );
}

/* ------------------------------------------------------------ step 4 */
const PILE = ["house", "tree", "coin", "car", "bus", "chair", "plant", "tower"], BRK = [17, 34, 52, 68, 85];
const Ask = ({ t, a, lines, y = 330, h }: { t: number; a: number; lines: string[]; y?: number; h: number }) => <Card x={1580} y={y} w={560} h={h} r={44} c={BLUE} k={spring(t, a, 12, 10)}><div style={{ position: "absolute", left: 40, top: 26, color: "#fff", fontSize: 66, fontWeight: 660, letterSpacing: "-0.045em", lineHeight: 1.14, whiteSpace: "nowrap" }}>{lines.map((l) => <div key={l}>{l}</div>)}</div></Card>;
export function StepFour({ t }: P) {
  const trap = say("and heres the trap"), me = say("build me the whole game"), now = say("now youve got a hundred"), brk = say("and five are broken", 3), which = say("which five"), so = say("exactly so we go"), go = say("so we go in three"), r1 = say("round one"), om = say("only the map"), pl = say("press play"), can = say("can you walk around"), good = say("good"), r2 = say("round two the dog"), td = say("round two the dog", 2), pl2 = say("press play again"), hon = say("and be honest"), fun = say("is that fun for"), nn = say("if not fix that"), more = say("more stuff wont"), r3 = say("round three a reason"), rea = say("round three a reason", 3), nd = say("new dogs"), lw = say("longer walks"), bc = say("a bigger city");
  const rounds = r1 - 0.25, w = 1200, play = (a: number, b: number) => { const k = Math.min(spring(t, a - 0.35, 12, 9), 1 - glide(t, b, b + 0.25)); return k <= 0.002 ? null : <><Card x={1580} y={800} w={560} h={150} r={36} k={k}><Real n="play.png" x={-20} y={10} w={1155} h={130} /></Card><Mouse t={t} keys={[[0, 1760, 1000], [a - 0.3, 1650, 792]]} clicks={[a + 0.1]} k={k} /></>; };
  return (
    <Scene t={t} a={S4 - 0.42} b={BUG + 0.05} c={BG.four} from={OPEN}>
      <Page t={t} a={trap - 0.25} b={now - 0.15}>
        <Say t={t} show="Here’s the *trap.*" p="heres the trap" y={230} size={190} />
        <Composer t={t} x={960} y={640} w={1460} h={210} s={typed("Build me the whole game.", t, me - 0.05, end("me the whole game"))} size={104} hint="" press={bump(t, end("me the whole game") + 0.02, 0.24)} />
      </Page>
      <Page t={t} a={now - 0.15} b={so - 0.05}>
        <Head t={t} show="100 things." a={now + 0.15} gap={0.3} out={brk - 0.55} /><Head t={t} show="5 are *broken.*" a={brk - 0.45} gap={0.2} line={RED} out={which - 0.1} /><Head t={t} show="Which five?" />
        {Array.from({ length: 100 }, (_, i) => { const x = 128 + (i % 20) * 87.5, y = 372 + Math.floor(i / 20) * 158, bad = BRK.includes(i), a = now + 0.02 + (i % 20) * 0.045 + Math.floor(i / 20) * 0.05, on = bad ? bump((t - brk) % 0.9, 0, 0.9) * (t > brk ? 1 : 0) * (1 - glide(t, which - 0.1, which + 0.2)) : 0; return <div key={i}>{on > 0.02 && <Halo x={x} y={y - 48} r={74} c={RED} k={on} />}<Toy t={t} n={PILE[(i * 5 + Math.floor(i / 20) * 3) % 8]} x={x} y={y} h={[82, 100, 66, 40, 38, 80, 84, 104][(i * 5 + Math.floor(i / 20) * 3) % 8]} a={a} still rot={bad ? 22 : 0} /></div>; })}
      </Page>
      <Page t={t} a={so - 0.05} b={rounds}>
        <Say t={t} show="Exactly." a={so} y={400} size={230} out={go - 0.25} /><Say t={t} show="So: *three* rounds." a={go} gap={0.36} y={90} size={170} />
        {([["land", "1. Map"], ["dog", "2. Dog"], ["gift", "3. Reason"]] as const).map(([n, l], i) => <Card key={n} x={400 + i * 560} y={650} w={500} h={560} c="#fff" k={spring(t, go + 0.2 + i * 0.16, 11, 9)}>{n === "dog" ? <Pup t={t} x={240} y={390} h={290} /> : <Toy t={t} n={n} x={250} y={395} h={n === "land" ? 280 : 260} />}<Txt x={0} w={500} y={430} align="center" size={88}>{l}</Txt></Card>)}
      </Page>
      {/* one fixed layout for the three rounds: the game on the left, what you ask for on the right */}
      <Page t={t} a={rounds} b={999}>
        <Win x={660} y={620} w={w} h={840} title="Your game" bar={80}><Sky t={t} n={3} /><Plate t={t} a={r1 - 0.35} b={BUG - 0.05} style={{ width: 1352, height: 760, left: -76, top: 0 }} /></Win>
        <Example t={t} a={r1} b={999} x={84} y={960} />
        <Head t={t} show="Round 1: only the map." a={r1} gap={0.3} out={r2 - 0.12} /><Head t={t} show="Round 2: the dog." a={r2} gap={0.26} out={r3 - 0.12} /><Head t={t} show="Round 3: a reason to come back." a={r3} gap={0.22} />
        <Page t={t} a={r1 + 0.1} b={r2 - 0.1} back><Ask t={t} a={om - 0.1} lines={["Only the map.", "One street.", "One park."]} h={284} y={356} />{play(pl, can + 0.9)}
          <Card x={1580} y={610} w={560} h={170} k={spring(t, can - 0.1)}><Mid style={{ fontSize: 62, gap: 20 }}><Tick size={76} k={spring(t, good - 0.05)} />Can you walk?</Mid></Card></Page>
        <Page t={t} a={r2 - 0.1} b={r3 - 0.1} back><Ask t={t} a={td - 0.1} lines={["I walk.", "He grows.", "I get a coin."]} h={284} y={356} />{play(pl2, hon + 0.1)}
          {t > hon && <Card x={1580} y={710} w={560} h={360} k={spring(t, hon + 0.1) } c="#fff"><Ring x={280} y={122} r={90} w={18} k={clamp((t - fun) / (nn - fun - 0.1))}><span style={{ fontSize: 66 }}>1:00</span></Ring><Txt x={0} w={560} y={244} align="center" size={64}>{t < nn - 0.05 ? "Still fun?" : t < more - 0.05 ? "No? Fix that first." : "Don’t add more."}</Txt></Card>}</Page>
        <Page t={t} a={r3 - 0.1} b={999}><Ask t={t} a={rea - 0.3} lines={["Give players", "a reason to", "come back."]} h={284} y={356} />
          {([["New dogs", nd], ["Longer walks", lw], ["A bigger city", bc]] as const).map(([n, a], i) => <Card key={n} x={1580} y={590 + i * 150} w={560} h={130} r={36} k={spring(t, a - 0.1, 12, 10)}><div style={{ position: "absolute", left: 34, top: 0, bottom: 0, display: "flex", alignItems: "center", gap: 26, fontSize: 64, fontWeight: 660, letterSpacing: "-0.045em", whiteSpace: "nowrap" }}><Tick size={62} k={spring(t, a + 0.15)} />{n}</div></Card>)}</Page>
      </Page>
      <Badge t={t} a={S4 - 0.02} n={4} name="Build" hold={trap - S4 - 0.35} />
      <Corner t={t} step={3} o={Math.min(settle(t, trap, 0.5), 1 - glide(t, now - 0.3, now))} />
    </Scene>
  );
}

/* ------------------------------------------------------------ the bug */
export function Bug({ t }: P) {
  const spot = say("can you spot it"), sink = say("hes sinking into"), touch = say("dont touch the code"), just = say("and dont just write"), fixit = say("write fix it", 1), two = say("say two things"), see = say("what you see and"), should = say("and what should happen", 1), d1 = say("the dog sinks into"), d2 = say("he should stand on"), thats = say("thats it"), fixes = say("claude fixes it"), works = say("this works for almost"), coin = say("the coin is too"), big = say("make it twice as"), idk = say("i dont know where"), arrow = say("add an arrow"), talk = say("talk like a player"), prog = say("not like a programmer"), yes = say("and yes this back"), back = say("this back and forth"), want = say("exactly what we want");
  const fr = sink - 0.05, frozen = t > fr && t < touch - 0.12, circ = settle(t, sink + 0.1, 0.8), CX = 1270, CY = 745, first = t < two + 0.4, fix = t > fixes - 0.4 && t < works + 0.4;
  const s1 = "The dog sinks into the road.", s2 = "He should stand on top of it.", sent = thats + 0.1;
  const tag = (a: number, out: number, w: number, c: React.ReactNode) => { const k = Math.min(spring(t, a, 12, 10), 1 - glide(t, out, out + 0.25)); return k <= 0.002 ? null : <Card x={960} y={120} w={w} h={168} r={56} k={k} z={8}><Mid style={{ fontSize: 100, gap: 34 }}>{c}</Mid></Card>; };
  const msg = (i: number, a: number, me: boolean, s: string, y: number) => { const k = settle(t, a, 0.4), w = s.length * 43 + 110; return k <= 0 ? null : <div key={i} style={{ position: "absolute", [me ? "right" : "left"]: 60, top: y, height: 132, width: w, borderRadius: 48, background: me ? BLUE : "#e9edf8", color: me ? "#fff" : INK, opacity: k, transform: `translateY(${(1 - k) * 50}px)` }}><Mid style={{ fontSize: 82, color: "inherit" }}>{s}</Mid></div>; };
  return (
    <Scene t={t} a={BUG} b={S5 + 0.5} c={BG.four} d={0.001}>
      {first && <Page t={t} a={-9} b={two - 0.15}>
        <div style={{ position: "absolute", inset: 0, filter: frozen ? "saturate(0.5)" : undefined }}><Sky t={frozen ? fr : t} /><Plate t={t} a={BUG - 0.03} b={touch + 3.2} /></div>
        {frozen && <svg width={1920} height={1080} style={{ position: "absolute" }}><ellipse cx={CX} cy={CY} rx={430} ry={235} fill="none" stroke={RED} strokeWidth={22} strokeLinecap="round" strokeDasharray={2140} strokeDashoffset={2140 * (1 - circ)} /></svg>}
        {tag(spot - 0.2, sink - 0.25, 1080, <>Can you spot it?<div style={{ width: 110, height: 110, position: "relative" }}><Ring x={55} y={55} r={55} w={16} k={1 - clamp((t - end("can you spot it")) / (sink - end("can you spot it") - 0.1))} /></div></>)}
        {tag(sink - 0.05, touch - 0.2, 1330, "He’s sinking into the road.")}{tag(touch - 0.05, just - 0.2, 1100, "Don’t touch the code.")}
        {tag(just - 0.05, two + 9, 1060, <>Don’t just write<span style={{ position: "relative", opacity: settle(t, fixit - 0.1, 0.2) }}>fix it<span style={{ position: "absolute", left: -10, top: "56%", height: 13, borderRadius: 9, background: RED, width: `${settle(t, fixit + 0.4, 0.35) * 110}%` }} /></span></>)}
        <Example t={t} a={BUG} b={two + 1} />
      </Page>}
      <Page t={t} a={two - 0.15} b={fixes - 0.35}>
        <Say t={t} show="Say *two* things." y={70} size={150} />
        <Win x={960} y={650} w={1640} h={740} title="Claude" bar={84}>
          <div style={{ position: "absolute", inset: 0, transform: `translateY(${-60 * settle(t, sent, 0.4)}px)`, opacity: 1 - 0.0 }}>
            {[0, 1].map((i) => { const a = i ? should : see, s = i ? s2 : s1, d = i ? d2 : d1, k = settle(t, two + 0.2 + i * 0.22, 0.4), n = settle(t, a - 0.1, 0.3); return <div key={i} style={{ position: "absolute", left: 60, right: 60, top: 40 + i * 290, height: 256, borderRadius: 44, background: i ? "#dff3e4" : "#ffe2e0", opacity: k, transform: `translateY(${(1 - k) * 60}px)` }}><Txt x={48} y={24} size={60} o={n} color={i ? "#1d7a45" : "#c02f2a"}>{i ? "What should happen" : "What you see"}</Txt><Txt x={48} y={112} size={98} weight={680}>{typed(s, t, d - 0.05, end(i ? "stand on top of it" : "sinks into the road") + 0.05)}{t > d - 0.4 && (i ? t < sent : t < d2 - 0.4) && <Caret t={t} size={96} />}</Txt></div>; })}
          </div>
        </Win>
      </Page>
      {fix && <Page t={t} a={fixes - 0.35} b={works - 0.1}><Sky t={t} /><Plate t={t} a={fixes - 0.25} b={works + 0.35} />{tag(fixes + 1.3, works + 9, 940, <><Tick size={100} k={spring(t, fixes + 1.45)} />Fixed. Play again.</>)}<Example t={t} a={fixes} b={works + 1} /></Page>}
      <Page t={t} a={works - 0.1} b={talk - 0.15}>
        {t < coin && <Say t={t} show="Works for / almost *anything.*" p="works for almost anything" y={340} size={210} out={coin - 0.35} />}
        <Page t={t} a={coin - 0.15} b={idk - 0.2}><Composer t={t} x={960} y={150} w={1700} h={180} s={typed("The coin is too small. Make it twice as big.", t, coin, end("make it twice as big"))} size={76} />
          <Halo x={960} y={660} r={370} /><Toy t={t} n="coin" x={960} y={lerp(740, 940, spring(t, big + 0.5, 10, 7))} h={lerp(180, 540, spring(t, big + 0.5, 10, 7))} a={coin - 0.05} /></Page>
        <Page t={t} a={idk - 0.2} b={9999}><Composer t={t} x={960} y={150} w={1700} h={180} s={typed("I don’t know where to go. Add an arrow.", t, idk, end("add an arrow"))} size={76} />
          <Halo x={620} y={660} r={350} />{t < arrow + 0.4 ? <Toy t={t} n="friendsad" x={620} y={960} h={560} /> : <Toy t={t} n="friendyay" x={620} y={960} h={580} sq={0.1 * bump(t, arrow + 0.4, 0.3)} />}<Toy t={t} n="arrow" x={1300 + 26 * Math.sin(t * 7)} y={800} h={300} a={arrow + 0.25} /></Page>
      </Page>
      <Page t={t} a={talk - 0.15} b={yes - 0.05}>
        <Say t={t} show="Talk like a *player.*" p="talk like a player" y={70} size={160} />
        <Halo x={480} y={670} r={350} /><Toy t={t} n="friendyay" x={480} y={970} h={560} /><Bubble x={1220} y={470} w={860} h={230} tail="l" k={spring(t, talk + 0.4)} size={120}>“Too small.”</Bubble>
        <Bubble x={1240} y={800} w={860} h={200} c="#dfe5f2" tail="r" k={spring(t, talk + 0.8) * (1 - 0.06 * settle(t, prog, 0.3))} size={86} color={SOFT} o={1 - 0.45 * settle(t, prog, 0.3)}><span style={{ fontFamily: '"Geist Mono"', letterSpacing: "-0.06em", position: "relative" }}>if size {"<"} 2 then<span style={{ position: "absolute", left: -20, top: "56%", height: 12, borderRadius: 9, background: RED, width: `${settle(t, prog + 0.1, 0.4) * 106}%` }} /></span></Bubble>
      </Page>
      <Page t={t} a={yes - 0.05} b={want - 0.05}>
        <Win x={960} y={560} w={1500} h={960} title="Claude" bar={84}>{["Too big.", "Fixed.", "Too fast.", "Fixed.", "One more thing."].map((s, i) => msg(i, back - 0.45 + i * 0.27, i % 2 === 0, s, 36 + i * 162))}</Win>
      </Page>
      {t > want - 0.4 && <Page t={t} a={want - 0.05} b={9999} c={NIGHT}><Halo x={960} y={560} r={620} c="#17204a" /><RiseBox t={t} x={960} y={560} soon={want + 0.6} from={want + 0.35} /></Page>}
      <Reveal t={t} a={R_HOUSE} step={4} />
    </Scene>
  );
}

/* ------------------------------------------------------------ step 5 */
export function StepFive({ t }: P) {
  const feel = say("make it feel good"), tell = say("tell claude"), when = say("when i get a"), sound = say("and play a sound", 1), same = say("same game but"), nice = say("feels nice", 1), st = say("then make the start"), ten = say("in the first ten", 2), not = say("not after two minutes"), ph = say("now test it on"), lot = say("because a lot of"), cl = say("then click file"), file = say("then click file", 2), pub = say("and publish to roblox", 1), mk = say("make it public"), sd = say("and send it to"), fr = say("one friend", 1), ex = say("dont explain anything"), wt = say("just watch where"), stuck = say("where he gets stuck", 3), nx = say("thats your next prompt");
  const beat = (a: number) => Math.max(0, ((t - a) % 1.15)), loop = say("round two the dog") + 1.6 + ((t - ph) % 6);
  const pc = track(t, [[0, [960, 540, 1]], [mk - 0.15, [1000, 590, 1.28]]], 0.7), PP = (x: number, y: number) => [960 + (x - pc[0]) * pc[2], 540 + (y - pc[1]) * pc[2]], ps = 0.87, L = 960 - 630 * ps, T = 66, cont = PP(L + 1120 * ps, T + 580 * ps), inv = PP(L + 1138 * ps, T + 458 * ps), live = spring(t, mk + 0.42, 12, 9) * (1 - glide(t, fr - 0.45, fr - 0.2));
  return (
    <Scene t={t} a={S5 - 0.42} b={DOGQ + 0.5} c={BG.five} from={OPEN}>
      <Page t={t} a={feel - 0.2} b={tell - 0.2}><Say t={t} show="Make it / feel *good.*" p="make it feel good" x={150} align="left" y={310} size={196} /><Halo x={1440} y={500} r={350} c="#ffe7a6" /><Toy t={t} n="coin" x={1440} y={740 - 110 * Math.abs(Math.sin((t - feel) * 3.6))} h={400} a={feel} /></Page>
      <Page t={t} a={tell - 0.2} b={same - 0.2}><Composer t={t} x={1040} y={150} w={1620} h={170} s={typed("When I get a coin: make it pop, play a sound.", t, when - 0.05, end("and play a sound"))} size={71} />
        <Halo x={960} y={690} r={350} c="#ffe7a6" /><Toy t={t} n="coin" x={960} y={910} h={440 * (1 + 0.22 * bump(t, say("make it pop and", 2), 0.35))} a={tell - 0.1} />
        {[0, 1, 2].map((i) => { const k = settle(t, sound + 0.35 + i * 0.12, 0.35) * (1 - glide(t, sound + 1.0, sound + 1.3)); return <div key={i} style={{ position: "absolute", left: 960 - 300 - i * 80, top: 690 - 300 - i * 80, width: 600 + i * 160, height: 600 + i * 160, borderRadius: "50%", border: `16px solid ${BLUE}`, boxSizing: "border-box", opacity: k * (0.9 - i * 0.25), clipPath: "polygon(50% 50%, 100% 18%, 100% 82%)" }} />; })}</Page>
      <Page t={t} a={same - 0.2} b={st - 0.2}><Head t={t} show="Same game. *Nicer* coins." a={same} gap={0.42} />
        {[0, 1].map((i) => { const b = beat(same + 0.1), up = i ? bump(b, 0.35, 0.5) : 0; return <Card key={i} x={510 + i * 900} y={610} w={840} h={800} c={i ? "#c3e4ff" : "#dfe2ea"}><div style={{ position: "absolute", left: 0, right: 0, top: 560, bottom: 0, background: i ? "#a6e07f" : "#c9cdd6" }} /><Pup t={t} x={270} y={620} h={320} style={i ? undefined : { filter: "grayscale(0.8)" }} /><Toy t={t} n="coin" x={600} y={600 - 200 * up} h={170 * (1 + 0.4 * up)} k={b > 0.85 ? 0 : 1} shadow={0.15} style={i ? undefined : { filter: "grayscale(0.8)" }} />{i === 1 && b > 0.4 && <Txt x={650} y={180 - 80 * (b - 0.4)} size={110} color={BLUE} o={1 - clamp((b - 0.85) * 4)}>+1</Txt>}<Txt x={0} w={840} y={674} align="center" size={86}>{i ? "After" : "Before"}</Txt></Card>; })}</Page>
      <Page t={t} a={st - 0.2} b={ph - 0.2}><Head t={t} show="Make the start *fast.*" p="make the start fast" />
        {([["First growth at 0:10", 460, 0.12, "#cdeed0", ten, ten], ["First growth at 2:00", 830, 0.92, "#fff", not, not]] as const).map(([l, y, m, c, , a2], i) => { const k = settle(t, a2 - 0.1, i ? 0.9 : 0.7), x = 150 + 1620 * m; return <Card key={l} x={960} y={y} w={1760} h={330} c={c} k={spring(t, st - 0.2 + i * 0.25, 12, 10)}><Txt x={i ? 60 : 420} y={42} size={84}>{l}</Txt><div style={{ position: "absolute", left: 60, right: 60, top: 240, height: 24, borderRadius: 12, background: "rgba(23,31,69,0.14)" }}><div style={{ width: `${m * 100 * k}%`, height: 24, borderRadius: 12, background: i ? "#a4abc4" : BLUE }} /></div><Pup t={t} x={60 + 1640 * m * k} y={262} h={i ? 90 : lerp(90, 190, spring(t, a2 + 0.5, 9, 7))} /></Card>; })}</Page>
      <Page t={t} a={ph - 0.2} b={cl - 0.15}><Say t={t} show="Test it on your *phone.*" p="test it on your phone" y={56} size={140} />
        <Card x={960} y={630} w={1500} h={740} r={96} c="#10131f"><div style={{ position: "absolute", left: 26, right: 26, top: 26, bottom: 26, borderRadius: 72, overflow: "hidden" }}><Sky t={t} n={3} /><Plate t={loop} a={0} b={BUG - 0.05} style={{ width: 1500, height: 844, left: -26, top: -90 }} /><div style={{ position: "absolute", left: 80, bottom: 60, width: 190, height: 190, borderRadius: 99, background: "rgba(255,255,255,0.35)" }}><div style={{ position: "absolute", left: 50 + 20 * Math.cos(t * 2), top: 50 + 12 * Math.sin(t * 3), width: 90, height: 90, borderRadius: 99, background: "rgba(255,255,255,0.85)" }} /></div></div></Card><Example t={t} a={ph} b={cl} x={1330} y={905} /></Page>
      <Page t={t} a={cl - 0.15} b={mk - 0.3}>
        <Cam c={track(t, [[0, [960, 540, 1]], [cl + 0.05, [620, 330, 1.5]]], 0.8)}><Studio /><Card x={960} y={36} w={1760} h={64} r={16} c="#2a2c36"><div style={{ position: "absolute", left: 24, top: 0, bottom: 0, display: "flex", alignItems: "center", gap: 14, color: "#fff", fontSize: 34, fontWeight: 600, letterSpacing: "-0.02em" }}>{["File", "Edit", "View", "Window"].map((n, i) => <span key={n} style={{ padding: "4px 20px 8px", borderRadius: 12, background: i === 0 && t > file ? BLUE : "transparent" }}>{n}</span>)}</div></Card>
          {t > file + 0.12 && <div style={{ position: "absolute", left: 96, top: 74, width: 560, borderRadius: 20, background: "#33353f", boxShadow: "0 40px 80px rgba(0,0,0,0.5)", color: "#fff", fontSize: 44, fontWeight: 600, letterSpacing: "-0.03em", padding: 14, zIndex: 5 }}>{["Save to File", "Save to Roblox", "Publish to Roblox"].map((n, i) => <div key={n} style={{ padding: "14px 26px 20px", borderRadius: 14, background: i === 2 && t > pub + 0.1 ? BLUE : "transparent" }}>{n}</div>)}</div>}</Cam>
        <Mouse t={t} keys={[[0, 1200, 900], [cl + 0.05, 230, 105], [pub - 0.15, 640, 460]]} clicks={[file + 0.08, pub + 0.45]} /><Now t={t} a={cl + 0.1} b={pub - 0.1}>File</Now><Now t={t} a={pub} b={9e9}>Publish to Roblox</Now><Example t={t} a={cl} b={mk - 0.2} text={DOCS} x={DX} /></Page>
      <Page t={t} a={mk - 0.3} b={ex - 0.15}>
        <Cam c={pc}><div style={{ position: "absolute", left: L, top: T, width: 1260 * ps, height: 1092 * ps, borderRadius: 30, boxShadow: SHADE, background: "#191a1f" }} /><Real n="publish.png" x={L} y={T} w={1260 * ps} h={1092 * ps} r={30} /></Cam>
        <Card x={960} y={850} w={560} h={300} r={50} k={live}><div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10 }}><Tick size={110} k={spring(t, mk + 0.55)} /><div style={{ fontSize: 92, fontWeight: 700, letterSpacing: "-0.05em" }}>Public</div></div></Card>
        {t > sd && <><Toy t={t} n="friend" x={1060} y={1050} h={430} a={fr - 0.25} /><Leash d={`M${inv[0] - 70} ${inv[1] + 50}C${inv[0] - 60} 800 1330 900 1170 860`} k={settle(t, fr, 0.6)} /></>}
        <Mouse t={t} keys={[[0, 1500, 980], [mk - 0.1, cont[0] - 10, cont[1]], [sd + 0.1, inv[0] - 10, inv[1]]]} clicks={[mk + 0.3, fr - 0.1]} /><Example t={t} a={mk - 0.1} b={ex - 0.2} text={DOCS} x={DX} /><Now t={t} a={mk + 0.1} b={sd}>Make it public</Now><Now t={t} a={sd + 0.1} b={9e9}>One friend</Now></Page>
      <Page t={t} a={ex - 0.15} b={nx - 0.15}>
        <Say t={t} show="Don’t explain." a={ex} gap={0.25} y={60} size={160} out={wt - 0.1} /><Say t={t} show="Where does he get *stuck?*" a={wt + 0.05} gap={0.24} x={1010} y={66} size={128} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 800, bottom: 0, background: "#a6e07f" }} /><div style={{ position: "absolute", left: 0, right: 0, top: 850, height: 130, background: "#8b94ba" }} />
        <Toy t={t} n="house" x={1450} y={890} h={460} still />
        {t < stuck ? <Toy t={t} n="friend" x={lerp(-100, 1000, glide(t, ex, stuck))} y={950 - 14 * Math.abs(Math.sin(t * 9))} h={430} /> : <Toy t={t} n="friendsad" x={1000} y={950} h={420} sq={0.12 * bump(t, stuck, 0.3)} />}
        <Bubble x={1080} y={400} w={230} h={190} tail="l" k={spring(t, stuck + 0.1)} size={150}>?</Bubble></Page>
      <Page t={t} a={nx - 0.15} b={999}><Say t={t} show="Your *next* prompt." p="your next prompt" y={230} size={190} /><Composer t={t} x={960} y={650} w={1500} h={210} s={typed("He gets stuck at the house.", t, nx - 0.05, nx + 0.9)} size={104} /></Page>
      <Badge t={t} a={S5 - 0.02} n={5} name="Publish" hold={feel - S5 - 0.35} />
      <Corner t={t} step={4} o={Math.min(settle(t, feel, 0.5), 1 - glide(t, tell - 0.3, tell))} />
    </Scene>
  );
}

/* ------------------------------------------------------------ the ending */
export function Ending({ t }: P) {
  const yeah = say("yeah hes fine"), five = say("five steps today"), one = say("one with risebrick"), free = say("the free skill puts"), list = say("on the list", 2), hold = LAST + 0.35;
  // the picture becomes a card on the left: the right side stays free for YouTube's end screen
  const sh = glide(t, five - 0.5, five + 0.4), up = glide(t, hold - 0.2, hold + 0.6), W = lerp(1920, 1130, sh), H = lerp(1080, 800, sh), sc = lerp(1, 0.7407, sh), q = say("what should grow");
  const tag = (a: number, out: number, w: number, s: string) => { const k = Math.min(spring(t, a, 12, 10), 1 - glide(t, out, out + 0.25)); return k <= 0.002 ? null : <Card x={960} y={120} w={w} h={168} r={56} k={k} z={8}><Mid style={{ fontSize: 100 }}>{s}</Mid></Card>; };
  return (
    <Scene t={t} a={DOGQ - 0.42} b={999} c={BG.two} from={[960, 650, 1500, 210]}>
      <div style={{ position: "absolute", left: 50 * sh, top: 140 * sh, width: W, height: H, borderRadius: 60 * sh, overflow: "hidden", boxShadow: SHADE }}><div style={{ position: "absolute", left: -205 * sh, top: 0, width: 1920, height: 1080, transformOrigin: "0 0", transform: `scale(${sc})` }}><Sky t={t} c={BG.dusk} v={9} n={6} /><Plate t={t} a={DOGQ - 0.55} b={LAST + 10.4} /></div></div>
      {tag(DOGQ - 0.05, yeah - 1.7, 800, "And the dog?")}{tag(say("yeah hes fine", 1) - 0.05, five - 0.5, 640, "He’s fine.")}
      <Say t={t} show="5 steps / today." a={five + 0.2} gap={0.26} x={1250} align="left" y={150} size={140} out={free - 0.15} />
      {t > one - 0.2 && t < free + 0.4 && <Card x={1545} y={690} w={620} h={420} c={NIGHT} r={60} k={spring(t, one - 0.05) * (1 - glide(t, free - 0.15, free + 0.1))}><div style={{ position: "absolute", left: 50, top: 42, color: "#fff", fontSize: 92, fontWeight: 700, letterSpacing: "-0.05em", lineHeight: 1.1, whiteSpace: "nowrap" }}>1 with<div style={{ display: "flex", alignItems: "center", gap: 22, marginTop: 8 }}><Mark w={92} id="one" /><Word size={72} /></div></div><div style={{ position: "absolute", left: 50, top: 288, height: 92, padding: "0 34px", borderRadius: 30, background: LIME, color: INK, display: "flex", alignItems: "center", fontSize: 60, fontWeight: 700, letterSpacing: "-0.04em" }}>Coming soon</div></Card>}
      {t > free - 0.1 && <><Card x={1550} y={lerp(260, 150, up)} w={660} h={140} r={48} c={BLUE} k={spring(t, free, 12, 9)} z={6}><Mid style={{ fontSize: 74, color: "#fff" }}>risebrick.com/skill</Mid></Card>
        <Say t={t} show="Free skill." a={free + 0.1} gap={0.2} x={1550} y={420} size={124} out={q - 0.15} /><Say t={t} show="You’re on / the list." a={list - 0.5} gap={0.17} x={1550} y={610} size={92} out={q - 0.15} />
        <Say t={t} show="What should *grow* / in your game?" p="what should grow in your game" x={1550} y={lerp(430, 260, up)} size={lerp(84, 72, up)} lh={1.14} /></>}
      <Example t={t} a={DOGQ - 0.2} b={999} x={lerp(48, 90, sh)} y={lerp(978, 860, sh)} />
    </Scene>
  );
}
