/** Step 3, step 4, the bug, step 5 and the ending */
import { Img, staticFile } from "remotion";
import { OPEN, RiseBox } from "./partA";
import { B, BG, Badge, Block, Caret, Corner, EDGE, Example, Friend, GREY, INK, LAST, LIME, Mark, Mid, OFF, Obj, Plate, Pointer, Pup, RED, Reveal, Ring, S, Say, Scene, SkillFile, StudioIcon, Tick, Txt, bump, clamp, end, glide, inout, lerp, mixc, say, settle, spring, track, typed } from "./kit";

type P = { t: number };
export const S3 = say("step three"), S4 = say("step four"), S5 = say("step five"), BUG = say("and then this happens"), DOGQ = say("and the dog", 0, 1);
export const R_BUS = say("hes a bus") - 0.05, R_HOUSE = say("hes a house") - 0.05;
export const DURATION = Math.round((LAST + 10.4) * 60);

/* ------------------------------------------------------------ step 3 */
const Hand = ({ x, y, s, rot, flip, k = 1 }: { x: number; y: number; s: number; rot: number; flip?: boolean; k?: number }) => k <= 0.001 ? null : (
  <svg width={s} height={s} viewBox="0 0 100 100" style={{ position: "absolute", left: x - s / 2, top: y - s / 2, overflow: "visible", transform: `rotate(${rot}deg) scale(${flip ? -k : k}, ${k})`, transformOrigin: "50% 90%" }}>
    <g fill={EDGE} transform="translate(0 6)"><rect x={22} y={40} width={56} height={46} rx={16} /><rect x={22} y={12} width={12.500} height={48} rx={6} /><rect x={36.500} y={5} width={12.500} height={50} rx={6} /><rect x={51} y={5} width={12.500} height={50} rx={6} /><rect x={65.500} y={12} width={12.500} height={48} rx={6} /></g>
    <g fill={LIME}><rect x={0} y={42} width={40} height={16} rx={8} transform="rotate(32 20 50)" /><rect x={22} y={40} width={56} height={46} rx={16} /><rect x={22} y={12} width={12.500} height={48} rx={6} /><rect x={36.500} y={5} width={12.500} height={50} rx={6} /><rect x={51} y={5} width={12.500} height={50} rx={6} /><rect x={65.500} y={12} width={12.500} height={48} rx={6} /></g>
  </svg>
);
export function StepThree({ t }: P) {
  const hands = say("claude needs hands"), open = say("open roblox studio"), stu = say("open roblox studio", 1), cl = say("click assistant"), as = say("click assistant", 1), dots = say("the three dots", 1), man = say("then manage mcp", 1), on = say("turn it on"), pk = say("pick claude and"), rs = say("and restart claude", 1), skip = say("dont skip the restart"), can = say("now it can build"), wat = say("while you watch"), iff = say("and if it wont connect"), giv = say("claude gives you the scripts"), pas = say("and you paste them");
  // the menu entries stand on one long line; the camera travels along it
  const ST = [[stu - 0.1, 0], [as - 0.12, 1], [dots - 0.12, 2], [man - 0.12, 3], [on - 0.12, 4], [pk - 0.1, 5]] as const, GAP = 1500;
  const cam = track(t, ST.map(([a, i]) => [a, [i * GAP]] as [number, number[]]), 0.75)[0], menu = t > open - 0.35 && t < rs + 0.3, ln = cam / GAP;
  const br = t > can - 0.2 && t < R_BUS + 0.4, cut = glide(t, iff + 0.35, iff + 0.6), pst = glide(t, pas + 0.1, pas + 0.7), hx = Math.sin(t * 9);
  const item = (i: number, node: React.ReactNode, w: number, h = 250, c = OFF) => <Block key={i} x={960 + i * GAP} y={560} w={w} h={h} r={60} c={c} edge={26} k={lerp(0.72, 1, clamp(1 - Math.abs(ln - i) * 1.3)) * (i === 0 ? spring(t, open - 0.3) : 1)}><Mid style={{ fontSize: B, gap: 40 }}>{node}</Mid></Block>;
  return (
    <Scene t={t} a={S3 - 0.42} b={S4 + 0.5} c={BG.three} from={OPEN}>
      <Badge t={t} a={S3 - 0.02} n={3} name="Connect" dark />
      {t < open + 0.2 && t > hands - 0.3 && (() => { const o = glide(t, open - 0.25, open + 0.1), k = spring(t, hands - 0.2); return (
        <div style={{ position: "absolute", inset: 0, transform: `scale(${1 - 0.5 * o})`, opacity: 1 - o }}>
          <Say t={t} show="Claude needs hands." y={130} color={OFF} />
          <Block x={960} y={640} w={620} h={330} r={80} c={OFF} edge={28} k={k}><Mid style={{ fontSize: B * 0.9 }}>Claude</Mid></Block>
          <Hand x={510} y={600} s={330} rot={-14 + 13 * hx} k={spring(t, say("claude needs hands", 2) - 0.04, 12, 8)} flip /><Hand x={1410} y={600} s={330} rot={14 - 13 * Math.sin(t * 9 + 0.8)} k={spring(t, say("claude needs hands", 2) + 0.06, 12, 8)} />
        </div>); })()}
      {menu && (
        <div style={{ position: "absolute", inset: 0, opacity: 1 - glide(t, rs - 0.15, rs + 0.15), transform: `scale(${1 - 0.25 * glide(t, rs - 0.15, rs + 0.15)})` }}>
          <div style={{ position: "absolute", left: 0, top: 0, transform: `translateX(${-cam}px)` }}>
            <div style={{ position: "absolute", left: 960, top: 549, width: cam + 0.5 * GAP * 0, height: 24, borderRadius: 12, background: LIME }} />
            {item(0, <><StudioIcon s={170} />Roblox Studio</>, 1380, 300)}
            {item(1, "Assistant", 940)}
            {item(2, <>{[0, 1, 2].map((i) => <span key={i} style={{ width: 58, height: 58, borderRadius: 29, background: INK, transform: `translateY(${-26 * bump(t, dots + i * 0.13, 0.3)}px)` }} />)}</>, 560)}
            {item(3, "Manage MCP Servers", 1560)}
            {(() => { const k = settle(t, on + 0.22, 0.35); return <Block x={960 + 4 * GAP} y={560} w={560} h={280} r={140} c={mixc("#4a5a50", LIME, k)} e={mixc("#2b3a31", EDGE, k)} edge={26}><div style={{ position: "absolute", left: lerp(28, 308, k), top: 28, width: 224, height: 224, borderRadius: 112, background: OFF }} /></Block>; })()}
            {item(5, <>Claude<Tick size={150} k={spring(t, pk + 0.42)} /></>, 960)}
          </div>
          <Say t={t} show="On your computer" p="on your computer" y={196} size={92} color={OFF} out={cl - 0.1} />
          <Say t={t} show="Turn it on" p="turn it on" y={196} size={92} color={OFF} out={pk - 0.15} /><Say t={t} show="Pick Claude" p="pick claude" y={196} size={92} color={OFF} out={rs - 0.2} />
          <Pointer x={1010} y={630} k={clamp((t - cl) * 5)} press={[as, dots, man, on, pk].reduce((q, a) => q + bump(t, a + 0.18, 0.24), 0)} />
        </div>
      )}
      {t > rs - 0.35 && t < can + 0.4 && <div style={{ position: "absolute", inset: 0, opacity: clamp((t - rs + 0.3) * 6), transform: `translateY(${glide(t, can - 0.05, can + 0.35) * 1100}px)` }}><Plate t={t} a={rs - 1.05} b={can + 0.45} /></div>}
      <Say t={t} show="Don’t skip the restart." p="dont skip the restart" x={1290} y={84} color={OFF} size={104} out={can - 0.1} />
      {br && (() => { const k = settle(t, can - 0.12, 0.7), w = 1180, sc = 1 - 0.16 * cut, N = 6; return (
        <div style={{ position: "absolute", inset: 0, transform: `translateY(${(1 - k) * 1000}px)` }}>
          <Say t={t} show="Claude builds. You watch." a={can + 0.1} gap={0.42} y={112} size={B * 0.8} x={1000} color={OFF} out={iff - 0.15} />
          <Say t={t} show="Won’t connect?" p="wont connect" y={112} color={OFF} out={giv - 0.12} />
          <Say t={t} show="Copy. Paste. Done." a={giv + 0.1} gap={0.98} y={112} color={OFF} />
          <div style={{ position: "absolute", inset: 0, transform: `translateX(${lerp(0, 250, cut)}px) scale(${sc})` }}>
            <Block x={1110} y={585} w={w} h={620} r={48} c={OFF} edge={26}>
              <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 96, background: "#dedcd2", display: "flex", alignItems: "center", gap: 20, paddingLeft: 30, fontWeight: 900, fontSize: S, letterSpacing: "-0.03em", color: INK }}><StudioIcon s={62} />Your game</div>
              <div style={{ position: "absolute", left: w / 2 - 440, top: 516, width: 880, height: 62, borderRadius: 24, background: "#b9e485", boxShadow: "0 22px 0 #6f665a", transform: `scaleX(${spring(t, can + 0.35)})` }} />
              {([["tree", 270, 366, 330, 0.8], ["tower", 470, 330, 440, 1.15], ["house", 690, 380, 350, 1.5], ["tree", 910, 380, 300, 1.85]] as const).map(([n, x, y, s, d], i) => { const a = can + d + (cut > 0.9 ? 0 : 0); return <Obj key={i} n={n} x={x} y={y - 380 * (1 - clamp((t - a) / 0.3)) ** 2} s={s} k={clamp((t - a) * 14) * (i === 3 && t > iff ? 1 : 1)} sq={0.2 * bump(t, a + 0.3, 0.22)} />; })}
              {pst >= 1 && <Pup t={t} x={820} y={540} h={150} k={spring(t, pas + 0.72)} />}
            </Block>
          </div>
          {/* the lime line between the two breaks, then a page crosses by hand */}
          <div style={{ position: "absolute", left: 330, top: 606, width: 220 - 120 * cut, height: 24, borderRadius: 12, background: LIME, transform: `rotate(${26 * cut}deg)`, transformOrigin: "0 50%" }} />
          {cut > 0 && <div style={{ position: "absolute", left: 640, top: 606, width: 90, height: 24, borderRadius: 12, background: LIME, transform: `rotate(${-30 * cut}deg)`, transformOrigin: "100% 50%", opacity: cut }} />}
          <Block x={210} y={620} w={330} h={220} r={56} c={LIME} edge={24}><Mid style={{ fontSize: 84 }}>Claude</Mid></Block>
          <Hand x={lerp(410, 450, cut)} y={620 - 90 * Math.abs(Math.sin((t - can) * 4.5)) * (1 - cut)} s={150} rot={70 + 12 * hx * (1 - cut)} k={1 - cut} />
          {t > giv - 0.05 && pst < 1 && (() => { const g = spring(t, giv, 11, 8), x = lerp(210, lerp(560, 1340, pst), clamp(g)), y = lerp(620, lerp(650, 560, pst), clamp(g)) - 260 * Math.sin(Math.PI * pst); return <Block x={x} y={y} w={300} h={360} r={36} c="#ffffff" edge={18} k={clamp(g) * (1 - 0.7 * glide(pst, 0.8, 1))} rot={-6 + 14 * pst} z={9}>{Array.from({ length: N }, (_, i) => <div key={i} style={{ position: "absolute", left: 36 + (i % 3) * 26, top: 44 + i * 47, width: [180, 150, 120, 190, 130, 110][i], height: 22, borderRadius: 11, background: i % 3 === 1 ? EDGE : INK, opacity: 0.88 }} />)}</Block>; })()}
        </div>); })()}
      <Corner t={t} step={2} dark o={Math.min(clamp((t - hands) * 4), 1 - glide(t, rs - 0.3, rs - 0.1) + glide(t, can, can + 0.3))} />
      <Reveal t={t} a={R_BUS} step={3} c={BG.three} dark />
    </Scene>
  );
}

/* ------------------------------------------------------------ step 4 */
const BRK = [17, 34, 52, 68, 85];
export function StepFour({ t }: P) {
  const trap = say("and heres the trap"), me = say("build me the whole game"), now = say("now youve got a hundred"), hun = say("a hundred things"), five = say("and five are broken"), brk = say("and five are broken", 3), which = say("which five"), ex = say("exactly so we go"), so = say("so we go in three"), three = say("in three rounds", 1), r1 = say("round one"), om = say("only the map"), pl = say("press play"), can = say("can you walk around"), good = say("good"), r2 = say("round two the dog"), td = say("round two the dog", 2), coin = say("you get a coin"), pl2 = say("press play again"), hon = say("and be honest"), fun = say("is that fun for"), nn = say("if not fix that"), more = say("more stuff wont"), sv = say("more stuff wont", 2), r3 = say("round three a reason"), rea = say("round three a reason", 3), nd = say("new dogs"), lw = say("longer walks"), bc = say("a bigger city");
  const map = t > r1 - 0.35, col = clamp((t - which + 0.05) / 1.1), back = glide(t, so - 0.4, so + 0.3);
  const hole = Math.min(glide(t, hon - 0.2, hon + 0.4), 1 - glide(t, r3 - 0.45, r3 + 0.1)), oneMin = clamp((t - fun + 0.1) / (nn - fun + 0.05)), pile = t > more - 0.1 ? 1 : 0, sweep = glide(t, sv + 0.1, sv + 0.55);
  const play = (a: number) => <Block x={1660} y={160} w={300} h={136} r={46} c={LIME} k={spring(t, a - 0.12) * (1 - glide(t, a + 1.0, a + 1.25))} press={bump(t, a + 0.22, 0.3)} z={20}><Mid style={{ gap: 22, fontSize: 76 }}><svg width={54} height={60} viewBox="0 0 54 60"><path d="M8 8v44l38-22z" fill={INK} stroke={INK} strokeWidth={12} strokeLinejoin="round" /></svg>Play</Mid></Block>;
  return (
    <Scene t={t} a={S4 - 0.42} b={BUG + 0.02} c={BG.four} from={OPEN}>
      <Badge t={t} a={S4 - 0.02} n={4} name="Build" hold={trap - S4 - 0.2} />
      {!map && (
        <>
          <Say t={t} show="Here’s the trap." p="heres the trap" y={130} out={me - 0.12} />
          {t > trap + 0.5 && t < now + 0.6 && (() => { const s = "Build me the whole game.", o = glide(t, now - 0.05, now + 0.4); return <Block x={960} y={lerp(560, 380, o)} w={1620 - 900 * o} h={270 - 130 * o} r={64} c="#ffffff" edge={24} k={spring(t, me - 0.35) * (1 - 0.6 * o)} style={{ opacity: 1 - o }}><Mid style={{ fontSize: 124 }}><span>{typed(s, t, me - 0.02, end("me the whole game") + 0.05)}<Caret t={t} size={110} /></span></Mid></Block>; })()}
          <Say t={t} show="100 things." a={hun - 0.05} gap={0.3} y={104} x={960} out={brk - 0.3} />
          <Say t={t} show="5 are broken." a={brk - 0.2} gap={0.16} y={104} color={INK} out={which - 0.1} />
          <Say t={t} show="Which five?" y={104} out={ex - 0.1} />
          <Say t={t} show="Exactly." a={ex} y={104} out={so - 0.05} />
          <Say t={t} show="Three rounds." p="three rounds" y={104} out={r1 - 0.3} />
          {/* a tower of 100 blocks, falls apart, becomes three stacks */}
          {t > now - 0.1 && Array.from({ length: 100 }, (_, i) => {
            const c = i % 10, r = Math.floor(i / 10), h1 = ((i * 73) % 97) / 97, h2 = ((i * 41) % 89) / 89, a = now + (r * 10 + c) * 0.0125, k = spring(t, a, 15, 10), bad = BRK.includes(i), W = 100, H = 74;
            const x0 = 960 + (c - 4.5) * (W + 4) + Math.sin(t * 5 + r * 0.3) * r * 1.6 * glide(t, brk, which), y0 = 1000 - r * (H + 3);
            const land = 1010 - Math.floor(h2 * 4) * 66 * (1 - Math.abs(h1 - 0.5) * 1.2), T = clamp(col * 1.25 - 0.18 * (1 - r / 9)), x1 = x0 + (h1 - 0.5) * 1500 * T, y1 = Math.min(land, y0 - 260 * h2 * T * 1.4 + 1500 * T * T);
            const s3 = i % 3, x2 = [420, 960, 1500][s3], y2 = 940 - Math.floor(i / 3) * 4.2, x = lerp(x1, x2, back), y = lerp(y1, y2, back) - 200 * Math.sin(Math.PI * back) * h1, blink = bad && t > brk - 0.15 && t < which + 0.55 ? 0.72 + 0.28 * Math.cos((t - brk) * 16) : 0;
            const base = [OFF, "#ffffff", LIME, "#2f363c", "#cfd6d4"][(i * 7 + r) % 5];
            return <Block key={i} x={x} y={lerp(y - 600, y, clamp(k))} w={W} h={H} r={14} edge={9} c={blink > 0 ? mixc(base, RED, blink) : base} e={blink > 0.5 ? "#a51d1d" : undefined} rot={(1 - back) * (h2 - 0.5) * 420 * T * (y1 >= land ? 1 : 1)} k={clamp(k) * (1 - glide(back, 0.75, 1))} z={bad ? 3 : 1} />;
          })}
          {[["Map", 1], ["Dog", 2], ["Reason", 3]].map(([n, q], i) => <Block key={n} x={[420, 960, 1500][i]} y={620} w={460} h={430} r={56} c={i === 0 ? LIME : "#ffffff"} edge={26} k={spring(t, so + 0.12 + i * 0.16)} z={8} studs={1}><div style={{ position: "absolute", left: 0, right: 0, top: 52, textAlign: "center", fontWeight: 900, fontSize: 210, lineHeight: 1, color: INK }}>{q}</div><div style={{ position: "absolute", left: 0, right: 0, bottom: 46, textAlign: "center", fontWeight: 900, fontSize: 84, letterSpacing: "-0.03em", color: INK }}>{n}</div></Block>)}
        </>
      )}
      {map && (
        <>
<Plate t={t} a={r1 - 0.32} b={BUG - 0.06} style={{ opacity: clamp((t - r1 + 0.35) * 6) }} />
          <Say t={t} show="Round 1: the map" p="round one only the" y={64} x={960} size={B * 0.8} out={pl - 0.15} />
          <Say t={t} show="Can you walk around?" y={64} size={B * 0.8} out={r2 - 0.2} />
          {play(pl)}
          {t > good - 0.1 && t < r2 && <div style={{ position: "absolute", left: 1585, top: 60 }}><Tick size={150} k={spring(t, good) * (1 - glide(t, r2 - 0.25, r2))} /></div>}
          <Say t={t} show="Round 2: the dog" p="round two the dog" y={64} size={B * 0.8} out={say("you walk he grows") - 0.1} />
          <Say t={t} show="You walk." p="you walk" nth={3} y={64} size={B * 0.8} out={say("he grows you get") - 0.1} />
          <Say t={t} show="He grows." p="he grows" nth={2} y={64} size={B * 0.8} out={coin - 0.1} />
          <Say t={t} show="You get a coin." y={64} size={B * 0.8} out={pl2 - 0.1} />
          {play(pl2)}
          {hole > 0 && <div style={{ position: "absolute", inset: 0, background: BG.four, clipPath: `circle(${hole * 1250}px at 960px 640px)` }}>
            {/* one minute of the same small game, seen through a stopwatch */}
            <div style={{ position: "absolute", left: 960 - 345, top: 625 - 345, width: 690, height: 690, borderRadius: 345, overflow: "hidden", background: "#ffffff" }}>
              {[0, 1, 2, 3].map((i) => <Obj key={i} n={i === 1 ? "house" : "tree"} x={1000 - ((t * 190 + i * 330) % 1320)} y={[262, 270, 250, 275][i]} s={[330, 380, 290, 350][i]} />)}
              <div style={{ position: "absolute", left: 0, right: 0, top: 396, bottom: 0, background: "#cdeb9e" }} /><div style={{ position: "absolute", left: 0, right: 0, top: 440, height: 170, background: "#3a3f45" }} />
              {Array.from({ length: 6 }, (_, i) => <div key={i} style={{ position: "absolute", left: 760 - ((t * 330 + i * 170) % 1020), top: 562, width: 92, height: 14, borderRadius: 7, background: OFF }} />)}
              {(() => { const u = ((t - hon) * 330) % 520, x = 760 - u; return x > 400 ? <Obj n="coin" x={x} y={420} s={130} /> : <div style={{ position: "absolute", left: 300, width: 220, textAlign: "center", top: 230 - (400 - x) * 0.7, fontWeight: 900, fontSize: 84, color: INK, opacity: clamp((x - 270) / 60) }}>+1</div>; })()}
              <Pup t={t} x={330} y={540} h={250} />
            </div>
            <Ring x={960} y={625} r={372} k={oneMin} c={INK} bg="rgba(16,19,22,0.14)" w={28} />
            <Say t={t} show="Fun for one minute?" a={fun + 0.05} gap={0.27} y={64} size={B * 0.8} out={nn - 0.1} />
            <Say t={t} show="Fix that first." p="fix that first" y={64} size={B * 0.8} out={more - 0.1} />
            <Say t={t} show="More stuff won’t save it." p="more stuff wont save it" y={64} size={B * 0.8} x={1000} out={r3 - 0.25} z={20} />
            {pile > 0 && Array.from({ length: 16 }, (_, i) => { const a = more + 0.045 * i, q = clamp((t - a) / 0.3); return <Block key={i} x={lerp(640 + ((i * 37) % 16) * 42, 2300 + i * 40, sweep)} y={lerp(-80, 860 - Math.floor(i / 5) * 86, q * q)} w={150} h={84} r={20} edge={12} c={["#ffffff", LIME, "#2f363c"][i % 3]} rot={((i * 53) % 24) - 12 + 200 * sweep} k={q > 0 ? 1 : 0} />; })}
          </div>}
          <Say t={t} show="Round 3: come back" p="round three a reason" y={64} size={B * 0.8} out={nd - 0.12} />
          <Say t={t} show="New dogs." y={64} size={B * 0.8} out={lw - 0.1} />
          <Say t={t} show="Longer walks." y={64} size={B * 0.8} out={bc - 0.1} />
          <Say t={t} show="A bigger city." p="a bigger city" y={64} size={B * 0.8} />
          <Example t={t} a={r1} b={BUG} />
        </>
      )}
      <Corner t={t} step={3} o={Math.min(clamp((t - trap) * 4), 1 - glide(t, now - 0.2, now), 1) + (map ? 0 : 0)} />
    </Scene>
  );
}

/* ------------------------------------------------------------ the bug */
const Bubble = ({ x, y, w, h = 190, c, k = 1, tail, children, rot = 0, z, o = 1 }: { x: number; y: number; w: number; h?: number; c: string; k?: number; tail: "l" | "r"; children: React.ReactNode; rot?: number; z?: number; o?: number }) => k <= 0.001 ? null : (
  <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, transform: `rotate(${rot}deg) scale(${k})`, transformOrigin: tail === "l" ? "10% 100%" : "90% 100%", zIndex: z, opacity: o }}>
    <div style={{ position: "absolute", inset: 0, top: 30, bottom: -16, borderRadius: 56, background: c === LIME ? EDGE : c === INK ? "#000" : "#c9c8bd" }} />
    <svg width={80} height={70} style={{ position: "absolute", bottom: -46, [tail === "l" ? "left" : "right"]: 60, transform: tail === "r" ? "scaleX(-1)" : undefined }}><path d="M0 0H76L8 62Z" fill={c === LIME ? EDGE : c === INK ? "#000" : "#c9c8bd"} /></svg>
    <div style={{ position: "absolute", inset: 0, borderRadius: 56, background: c }}><Mid style={{ color: c === INK ? OFF : INK }}>{children}</Mid></div>
  </div>
);
export function Bug({ t }: P) {
  const spot = say("can you spot it"), sink = say("hes sinking into"), touch = say("dont touch the code"), just = say("and dont just write"), fixit = say("write fix it", 1), two = say("say two things"), see = say("what you see and"), should = say("and what should happen", 1), d1 = say("the dog sinks into"), d2 = say("he should stand on"), thats = say("thats it"), fixes = say("claude fixes it"), again = say("and you play again"), works = say("this works for almost"), coin = say("the coin is too"), big = say("make it twice as"), idk = say("i dont know where"), arrow = say("add an arrow"), talk = say("talk like a player"), prog = say("not like a programmer"), yes = say("and yes this back"), back = say("this back and forth"), want = say("exactly what we want");
  const fr = sink - 0.05, frozen = t > fr && t < touch + 0.1, flash = 1 - clamp((t - fr) / 0.3), circ = settle(t, sink + 0.1, 0.8), CX = 1270, CY = 745;
  const shr = t >= touch - 0.12 && t < two + 0.3, split = t > two - 0.2 && t < fixes, write = glide(t, d1 - 0.35, d1 + 0.05), send = glide(t, thats, thats + 0.5), game = t < two + 0.3 || (t > fixes - 0.3 && t < works + 0.35), out = glide(t, works - 0.2, works + 0.3);
  const s1 = "The dog sinks into the road.", s2 = "He should stand on top of it.", ping = clamp((t - back) / 0.5);
  return (
    <Scene t={t} a={BUG} b={S5 + 0.5} c={BG.four} d={0.001}>
      {game && (
        <div style={{ position: "absolute", inset: 0, transform: t > fixes - 0.3 ? `translateY(${(1 - settle(t, fixes - 0.3, 0.6)) * 1100 - 1200 * out}px)` : `translateX(${-1950 * glide(t, two - 0.2, two + 0.25)}px)`, background: BG.four }}>
          <div style={{ position: "absolute", inset: 0, filter: frozen ? "saturate(0.35) brightness(1.02)" : undefined }}><Plate t={t} a={t > fixes - 0.3 ? fixes - 0.25 : BUG - 0.03} b={t > fixes - 0.3 ? works + 0.35 : touch + 3.2} /></div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 222, background: BG.four, borderBottom: "16px solid #b9c5ca", boxSizing: "border-box", transform: `translateY(${-230 * (1 - settle(t, t > fixes - 0.3 ? fixes + 1.35 : spot - 0.25, 0.4))}px)` }} />
          <Say t={t} show="Can you spot it?" y={24} out={sink - 0.1} />
          <Ring x={1690} y={103} r={80} k={1 - clamp((t - end("can you spot it")) / (sink - end("can you spot it") - 0.1))} s={spring(t, spot + 0.1) * (1 - glide(t, sink - 0.05, sink + 0.1))} w={22} />
          {frozen && <svg width={1920} height={1080} style={{ position: "absolute" }}><ellipse cx={CX} cy={CY} rx={430} ry={235} fill="none" stroke={RED} strokeWidth={24} strokeLinecap="round" strokeDasharray={2140} strokeDashoffset={2140 * (1 - circ)} transform={`rotate(-96 ${CX} ${CY}) rotate(92 ${CX} ${CY})`} /></svg>}
          <Say t={t} show="He’s *sinking* into the road." p="hes sinking into the road" accent={RED} y={36} size={B * 0.8} out={touch - 0.12} />
          <Say t={t} show="Don’t touch the code." p="dont touch the code" y={36} size={B * 0.8} out={just - 0.1} />
          {t > just && t < two + 0.3 && <Bubble x={1330} y={400} w={620} h={210} c="#ffffff" tail="l" k={spring(t, fixit - 0.25)}><span style={{ fontSize: B, position: "relative" }}>fix it<span style={{ position: "absolute", left: -30, top: "54%", height: 20, borderRadius: 10, background: INK, width: `${settle(t, fixit + 0.4, 0.35) * 118}%` }} /></span></Bubble>}
          <Say t={t} show="Don’t just write:" a={just + 0.02} gap={0.16} y={36} size={B * 0.8} out={two - 0.2} />
          <Say t={t} show="Fixed. Play again." a={fixes + 1.4} gap={0.09} y={36} size={B * 0.8} out={works - 0.1} />
          <Example t={t} a={BUG} b={t > fixes - 0.3 ? works + 0.1 : two} />
          {flash > 0 && t > fr && <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: flash * 0.85 }} />}
        </div>
      )}
      {split && (
        <div style={{ position: "absolute", inset: 0, transform: `scale(${1 - 0.1 * send}) translateY(${-1200 * send}px)` }}>
          <Say t={t} show="Say two things." y={120} out={see - 0.1} />
          {[0, 1].map((i) => { const a = i ? should - 0.12 : see - 0.12, k = spring(t, two + 0.12 + i * 0.22) * (1 + 0.06 * bump(t, a, 0.3)), named = clamp((t - a) * 9), x = lerp(i ? 1420 : 500, 960, write), y = lerp(600, i ? 740 : 400, write), w = lerp(820, 1640, write), h = lerp(420, 250, write), s = i ? s2 : s1, n = typed(s, t, (i ? d2 : d1) - 0.05, end(i ? "stand on top of it" : "sinks into the road") + 0.05); return (
            <Block key={i} x={x} y={y} w={w} h={h} r={60} c={i ? LIME : "#ffffff"} edge={26} k={k}>
              <Mid style={{ fontSize: 250, opacity: 1 - named }}>{i + 1}</Mid>
              <Mid style={{ fontSize: 104, lineHeight: 1.04, textAlign: "center", opacity: named * (1 - clamp(write * 2.4)) }}>{i ? <>What should<br />happen</> : <>What<br />you see</>}</Mid>
              <Mid style={{ fontSize: 104, justifyContent: "flex-start", paddingLeft: 70, opacity: clamp(write * 2.4 - 1.4) }}><span>{n}{((i === 0 && t < d2 - 0.1) || (i === 1 && t >= d2 - 0.1)) && <Caret t={t} size={100} />}</span></Mid>
            </Block>); })}
        </div>
      )}
      {t > works - 0.25 && t < talk + 0.3 && (() => { const k = settle(t, works - 0.2, 0.6), o = glide(t, talk - 0.42, talk - 0.06), second = glide(t, idk - 0.3, idk + 0.2), cs = lerp(150, 620, spring(t, big + 0.1, 10, 7)), nod = Math.sin(t * 4.2); return (
        <div style={{ position: "absolute", inset: 0, transform: `translateY(${(1 - k) * 1080 - 1080 * o}px)` }}>
          <Say t={t} show="Works for almost anything." p="works for almost anything" y={110} size={B * 0.8} out={coin - 0.1} />
          {(["Too slow.", "Too dark.", "Too hard."] as const).map((n, i) => <Bubble key={n} x={[480, 960, 1440][i]} y={560 + [0, 90, -20][i]} w={430} h={170} c={i === 1 ? LIME : "#ffffff"} tail={i === 1 ? "r" : "l"} k={spring(t, works + 0.15 + i * 0.28) * (1 - glide(t, coin - 0.3, coin - 0.02))}><span style={{ fontSize: 76 }}>{n}</span></Bubble>)}
          <div style={{ position: "absolute", inset: 0, transform: `translateX(${-1920 * second}px)` }}>
            <Say t={t} show="“The coin is too small." p="the coin is too small" y={100} size={104} /><Say t={t} show="Make it twice as big.”" p="make it twice as big" y={222} size={104} />
            <Obj n="coin" x={960} y={690 + 10 * nod} s={cs} k={spring(t, coin - 0.1)} style={{ transform: `scale(${spring(t, coin - 0.1) * Math.max(0.2, Math.abs(Math.cos(clamp((t - big) / 0.8) * Math.PI)))}, ${spring(t, coin - 0.1)})`, transformOrigin: "50% 50%" }} />
          </div>
          <div style={{ position: "absolute", inset: 0, transform: `translateX(${1920 * (1 - second)}px)` }}>
            <Say t={t} show="“I don’t know where to go." p="i dont know where to go" y={100} size={104} /><Say t={t} show="Add an arrow.”" p="add an arrow" y={222} size={104} />
            <Friend x={lerp(960, 560, settle(t, arrow + 0.1, 0.6))} y={690} s={330} lx={t < arrow ? (Math.sin(t * 5.5) > 0 ? 1 : -1) : 1} happy={t > arrow + 0.2 ? 1 : 0} />
            <svg width={760} height={300} viewBox="0 0 760 300" style={{ position: "absolute", left: 800 + 24 * Math.sin(t * 8), top: 540, transform: `scale(${spring(t, arrow + 0.08)})`, transformOrigin: "0 50%" }}><path d="M40 178H520V268L720 158 520 48V138H40Z" fill={EDGE} stroke={EDGE} strokeWidth={36} strokeLinejoin="round" transform="translate(0 14)" /><path d="M40 168H520V258L720 148 520 38V128H40Z" fill={LIME} stroke={LIME} strokeWidth={36} strokeLinejoin="round" transform="translate(0 -4)" /></svg>
          </div>
        </div>); })()}
      {t > talk - 0.2 && t < yes + 0.4 && (() => { const k = settle(t, talk - 0.1, 0.55), o = glide(t, yes - 0.1, yes + 0.3), g = glide(t, prog, prog + 0.35); return (
        <div style={{ position: "absolute", inset: 0, transform: `translateY(${(1 - k) * 1080}px) scale(${1 - 0.3 * o})`, opacity: 1 - o }}>
          <Say t={t} show="Talk like a player." p="talk like a player" y={110} />
          <Friend x={470} y={680} s={380} happy={1} /><Bubble x={1050} y={480} w={840} h={210} c={LIME} tail="l" k={spring(t, talk + 0.35)}><span style={{ fontSize: 104 }}>“Too small.”</span></Bubble>
          <Bubble x={1090} y={770 + 700 * g * g} w={800} h={190} c={INK} tail="r" k={spring(t, talk + 0.75)} rot={18 * g}><span style={{ fontSize: 92, fontFamily: '"Geist Mono"', letterSpacing: "-0.05em", color: GREY }}>if size {"<"} 2 …</span></Bubble>
        </div>); })()}
      {t > yes - 0.15 && t < R_HOUSE + 0.4 && (() => { const pack = glide(t, want - 0.15, want + 0.32), box = want + 0.22; return (
        <div style={{ position: "absolute", inset: 0 }}>
          <Say t={t} show="Back and forth." p="back and forth" y={110} out={want - 0.1} />
          {["Too big.", "Fixed.", "Too fast.", "Fixed.", "One more."].map((n, i) => { const me = i % 2 === 0, k = spring(t, back - 0.35 + i * 0.27, 14, 10); return <Bubble key={i} x={lerp(me ? 560 : 1360, 960, pack)} y={lerp(370 + i * 142, 560, pack)} w={me ? 600 : 460} h={118} c={me ? "#ffffff" : LIME} tail={me ? "l" : "r"} k={k * (1 - 0.6 * pack)} o={1 - glide(pack, 0.7, 1)}><span style={{ fontSize: 76 }}>{n}</span></Bubble>; })}
          {t > box - 0.05 && <div style={{ position: "absolute", inset: 0, background: INK, clipPath: `circle(${settle(t, box - 0.05, 0.9) * 1200}px at 960px 540px)` }}><RiseBox t={t} x={960} y={490} k={0.86 + 0.14 * spring(t, box, 13, 7)} soon={box + 0.45} sweep={box + 0.5} studs={box + 0.06} from={box + 0.3} rx={5 * Math.sin((t - box) * 0.9 + 0.5)} ry={-6 + 4 * (t - box)} /></div>}
        </div>); })()}
      <Corner t={t} step={3} o={Math.min(clamp((t - works + 0.2) * 3), 1 - glide(t, want - 0.1, want + 0.2))} />
      <Reveal t={t} a={R_HOUSE} step={4} c={BG.four} />
    </Scene>
  );
}

/* ------------------------------------------------------------ step 5 */
export function StepFive({ t }: P) {
  const feel = say("make it feel good"), ship = say("then ship it"), tell = say("tell claude"), when = say("when i get a"), pop = say("make it pop and"), sound = say("and play a sound", 1), same = say("same game but"), nice = say("feels nice", 1), st = say("then make the start"), grow = say("the dog should grow"), ten = say("in the first ten", 2), not = say("not after two minutes"), ph = say("now test it on"), phone = say("on your phone", 2), lot = say("because a lot of"), cl = say("then click file"), file = say("then click file", 2), pub = say("and publish to roblox", 1), mk = say("make it public"), sd = say("and send it to"), fr = say("one friend", 1), ex = say("dont explain anything"), wt = say("just watch where"), stuck = say("where he gets stuck", 3), nx = say("thats your next prompt"), pr = say("your next prompt", 2);
  const POPS = [0, 0.42, 0.84, 1.26, 1.68].map((d) => same + 0.1 + d);
  const c = t < tell - 0.05 ? 0 : 1, phX = glide(t, cl - 0.2, cl + 0.3);
  return (
    <Scene t={t} a={S5 - 0.42} b={DOGQ + 0.4} c={BG.five} from={OPEN}>
      <Badge t={t} a={S5 - 0.02} n={5} name="Publish" />
      {!c && <><Say t={t} show="Make it feel good." p="make it feel good" y={250} /><Say t={t} show="Then ship it." p="then ship it" y={420} /><Obj n="coin" x={960} y={810 - 130 * Math.abs(Math.sin((t - feel) * 4.4))} s={300} k={spring(t, feel)} sq={0.16 * Math.max(0, 1 - Math.abs(Math.sin((t - feel) * 4.4)) * 5)} /></>}
      {t > tell - 0.3 && t < st + 0.3 && (() => { const o = glide(t, st - 0.2, st + 0.15), s = "Make the coin pop. Play a sound.", sm = settle(t, same - 0.15, 0.6), dull = t < same - 0.1; return (
        <div style={{ position: "absolute", inset: 0, transform: `translateY(${-1080 * o}px)` }}>
          <Say t={t} show="Tell Claude:" y={112} out={when - 0.3} />
          <Block x={1010} y={lerp(560, 215, settle(t, when - 0.28, 0.5))} w={1600} h={190} r={60} c="#ffffff" edge={22} k={spring(t, tell + 0.12) * (1 - sm)}><Mid style={{ fontSize: 94 }}><span>{typed(s, t, when, sound + 0.9)}<Caret t={t} size={92} /></span></Mid></Block>
          <Say t={t} show="Same game. Feels nice." a={same + 0.02} gap={0.42} y={110} size={B * 0.88} />
          {/* before: a grey coin that just disappears. after: it jumps, rings and leaves a number */}
          {[0, 1].map((i) => { const x = i ? 1180 : 500, a = i ? pop : when + 0.35, k = spring(t, when - 0.1 + i * 0.1) * (1 - sm); if (k < 0.01) return null; const q = t - pop - 0.05, live = i && q > 0; return (
            <div key={i}><Block x={x} y={655} w={640} h={530} r={64} c={i ? "#ffffff" : "#d8dcd2"} e={i ? undefined : "#b4baae"} edge={24} k={k} />
              {live ? <>{Array.from({ length: 10 }, (_, j) => { const u = settle(t, pop + 0.08, 0.7), an = j * 0.628; return u < 0.99 ? <div key={j} style={{ position: "absolute", left: x + Math.cos(an) * (130 + 130 * u) - 30, top: 610 + Math.sin(an) * (130 + 110 * u) - 9, width: 60 * (1 - u), height: 18, borderRadius: 9, background: "#ffb31f", transform: `rotate(${an * 57.3}deg)` }} /> : null; })}
                <Obj n="coin" x={x} y={610 - 90 * Math.abs(Math.sin(q * 4.4)) * Math.exp(-1.4 * q)} s={380} sq={0.2 * bump(t, pop, 0.16)} />
                {t > sound - 0.1 && [0, 1, 2].map((j) => <svg key={j} width={140} height={260} viewBox="0 0 70 130" style={{ position: "absolute", left: x + 130 + j * 34, top: 480, opacity: clamp(Math.sin((t - sound) * 9 - j * 0.9)) }}><path d="M12 22Q46 65 12 108" fill="none" stroke={INK} strokeWidth={11} strokeLinecap="round" transform={`scale(${0.7 + j * 0.16})`} /></svg>)}</>
                : <Obj n="coin" x={x} y={610} s={i ? 330 : 300} style={{ filter: "grayscale(1)", opacity: i ? 0.55 : 1 - 0.75 * glide(t, a, a + 0.9) }} k={k} />}
              <Txt x={x - 350} w={700} align="center" y={820} size={S * 1.15}>{i ? "After" : "Before"}</Txt></div>); })}
          {sm > 0 && POPS.map((a, i) => { const x = 300 + i * 330, q = t - a, h = q > 0 ? 250 * Math.abs(Math.sin(Math.min(q, 1.42) * 4.4)) * Math.exp(-1.5 * q) : 0; return <div key={i}>
            <Obj n="coin" x={x} y={680 - h} s={330} k={clamp(sm * 1.4 - i * 0.08)} sq={q > 0 ? 0.22 * bump(t, a, 0.14) : 0} style={{ filter: q > 0 ? undefined : "grayscale(1)" }} />
            {q > 0 && q < 0.8 && <div style={{ position: "absolute", left: x - 140, width: 280, textAlign: "center", top: 420 - 170 * settle(t, a, 0.7), fontWeight: 900, fontSize: 104, color: INK, opacity: 1 - clamp((q - 0.45) / 0.35) }}>+1</div>}</div>; })}
          {dull ? null : <div style={{ position: "absolute", left: 130, width: 1260 * sm, top: 860, height: 14, borderRadius: 7, background: INK, opacity: 0.14 }} />}
        </div>); })()}
      {t > st - 0.3 && t < ph + 0.3 && (() => { const k = settle(t, st - 0.2, 0.6), o = glide(t, ph - 0.2, ph + 0.15), X = (s: number) => 210 + (s / 120) * 1500, pos = lerp(120 * clamp((t - st + 0.1) / (ten - 0.35 - st)), 10, settle(t, ten - 0.12, 0.8)), g = spring(t, ten + 0.5, 12, 9), sl = clamp((t - not) * 4); return (
        <div style={{ position: "absolute", inset: 0, transform: `translateX(${(1 - k) * 1920 - 1920 * o}px)` }}>
          <Say t={t} show="Make the start fast." y={112} out={ten - 0.12} />
          <Say t={t} show="First 10 seconds." a={ten} gap={0.26} y={112} />
          <div style={{ position: "absolute", left: 210, top: 850, width: 1500, height: 44, borderRadius: 22, background: "#a5d06c" }} /><div style={{ position: "absolute", left: 210, top: 850, width: X(pos) - 210, height: 44, borderRadius: 22, background: INK }} />
          <Txt x={150} y={920} size={S * 1.15}>0:00</Txt><Txt x={1610} y={920} size={S * 1.15} o={1}>2:00</Txt>
          {t > ten && <Txt x={X(10) + 40} y={920} size={S * 1.15} o={clamp((t - ten - 0.3) * 4)}>0:10</Txt>}
          <div style={{ position: "absolute", left: X(pos) - 40, top: 832, width: 80, height: 80, borderRadius: 40, background: LIME, border: `14px solid ${INK}`, boxSizing: "border-box" }} />
          <Pup t={t} x={Math.max(X(pos), lerp(X(pos), 560, g))} y={826} h={lerp(130, 460, g)} sq={-0.12 * bump(t, ten + 0.6, 0.35)} />
          {t > ten + 0.5 && <div style={{ opacity: 0.35 + 0.65 * (1 - sl) }}><Pup t={0} go={0} x={X(118)} y={826} h={130} k={clamp((t - ten - 0.5) * 3)} style={{ filter: "grayscale(1)" }} /></div>}
        </div>); })()}
      {t > ph - 0.3 && t < ex + 0.3 && (() => { const k = settle(t, ph - 0.2, 0.7), a4 = say("round two the dog"), loop = a4 + 1.6 + ((t - ph) % 6.2), card = glide(t, cl - 0.15, cl + 0.5), pw = lerp(1120, 620, card), phh = lerp(560, 360, card), py = lerp(590, 640, card), px = lerp(880, 480, card), fly = clamp((t - fr + 0.45) / 0.75), fe = fly * fly * (3 - 2 * fly), x = lerp(px, 1010, fe), y = lerp(py, 660, fe) - 150 * Math.sin(Math.PI * fe), r = 70 * (1 - 0.3 * card), sc = lerp(1, 0.62, fe), menu = settle(t, cl - 0.02, 0.5) * (1 - glide(t, sd - 0.1, sd + 0.25)); return (
        <div style={{ position: "absolute", inset: 0, transform: `translateX(${-1920 * settle(t, ex - 0.22, 0.6)}px)` }}>
          <Say t={t} show="Test it on your phone." p="test it on your phone" y={104} size={B * 0.9} x={1000} out={cl - 0.12} />
          <Say t={t} show="Then publish." a={cl + 0.05} gap={0.3} y={104} out={mk - 0.1} />
          <Say t={t} show="Make it public." y={104} out={sd - 0.1} />
          <Say t={t} show="Send it to one friend." p="send it to one friend" y={104} size={B * 0.9} x={1000} out={ex - 0.1} />
          <div style={{ position: "absolute", left: x - pw / 2 - 34, top: y - phh / 2 - 34 + (1 - k) * 1000, width: pw + 68, height: phh + 68, borderRadius: r + 30, background: INK, boxShadow: "0 26px 0 #000", transform: `rotate(${lerp(-3, 0, card) + 12 * Math.sin(Math.PI * fe)}deg) scale(${sc})`, zIndex: 12 }}>
            <div style={{ position: "absolute", left: 34, top: 34, width: pw, height: phh, borderRadius: r, overflow: "hidden", background: BG.four }}><Img src={staticFile(`props/dog3d/d_${String(Math.floor(loop * 60) - (Math.floor(loop * 60) % 2)).padStart(5, "0")}.webp`)} style={{ position: "absolute", width: pw * 1.12, left: -pw * 0.06, top: (phh - pw * 0.63) / 2 - 0.06 * phh }} />
              {t > lot && card < 0.5 && [0, 1].map((i) => <div key={i} style={{ position: "absolute", [i ? "right" : "left"]: 46, bottom: 40, width: 150, height: 150, borderRadius: 75, background: "rgba(16,19,22,0.28)", transform: `scale(${spring(t, lot + i * 0.12) * (1 - 0.14 * bump((t - lot) % 0.8, 0.1 + i * 0.3, 0.3))})` }}><div style={{ position: "absolute", inset: 38, borderRadius: 40, background: OFF }} /></div>)}
            </div>
          </div>
          {card < 1 && t < cl + 0.4 && <Example t={t} a={ph} b={cl} />}
          {menu > 0 && ([["File", file - 0.05], ["Publish", pub - 0.02], ["Public", mk + 0.3]] as const).map(([n, a], i) => { const h = clamp((t - a) * 9); return <Block key={n} x={1390 + (1 - menu) * 900} y={420 + i * 210} w={760} h={168} r={52} c={mixc("#ffffff", LIME, h)} e={mixc("#c9c8bd", EDGE, h)} edge={20} press={bump(t, a, 0.28)} k={spring(t, cl - 0.05 + i * 0.09)}><Mid style={{ fontSize: 104, justifyContent: "space-between", padding: "0 56px" }}><span>{n}</span><Tick size={96} k={spring(t, a + 0.05)} c={INK} m={LIME} /></Mid></Block>; })}
          <Pointer x={1560} y={track(t, [[0, [470]], [pub - 0.4, [680]], [mk - 0.05, [890]]], 0.4)[0]} k={menu > 0.9 ? clamp((t - cl) * 4) : 0} press={bump(t, file - 0.05, 0.28) + bump(t, pub - 0.02, 0.28) + bump(t, mk + 0.3, 0.28)} />
          <Friend x={1500} y={640} s={430} k={spring(t, sd + 0.05)} happy={fly > 0.9 ? 1 : 0.4} lx={-1 + fly} />
        </div>); })()}
      {t > ex - 0.3 && t < DOGQ + 0.4 && (() => { const k = settle(t, ex - 0.22, 0.6), go = clamp((t - wt) / (stuck - wt)), PT = [[210, 790], [500, 790], [640, 570], [920, 570], [1060, 730], [1270, 730]], u = go * 5, i = Math.min(4, Math.floor(u)), f = u - i, bx = lerp(PT[i][0], PT[i + 1][0], f), by = lerp(PT[i][1], PT[i + 1][1], f), sh = t > stuck ? Math.sin(t * 34) * 9 * (1 - glide(t, nx - 0.1, nx)) : 0, m = glide(t, nx + 0.05, pr + 0.1), zipm = glide(t, ex + 0.6, ex + 0.9); return (
        <div style={{ position: "absolute", inset: 0, background: BG.five, transform: `translateX(${(1 - k) * 1920}px)` }}>
          <Say t={t} show="Don’t explain anything." p="dont explain anything" y={104} size={B * 0.9} x={1010} out={wt - 0.1} />
          <Say t={t} show="Watch where he gets stuck." p="watch where he gets stuck" y={104} size={B * 0.8} x={1010} out={nx - 0.1} />
          <Say t={t} show="That’s your next prompt." p="thats your next prompt" y={104} size={B * 0.84} x={1010} />
          {t < wt + 0.2 && <div style={{ opacity: 1 - glide(t, wt - 0.15, wt + 0.15) }}><Bubble x={960} y={600} w={1000} h={330} c="#ffffff" tail="l" k={spring(t, ex - 0.05)}><span style={{ display: "flex", gap: 46 }}>{[0, 1, 2].map((j) => <span key={j} style={{ width: 92, height: 92, borderRadius: 46, background: INK, transform: `translateY(${-24 * Math.max(0, Math.sin(t * 9 - j * 0.8)) * (1 - zipm)}px)` }} />)}</span><div style={{ position: "absolute", left: 130, top: 148, height: 34, borderRadius: 17, width: 740 * zipm, background: EDGE }} /></Bubble></div>}
          {t > wt - 0.2 && <>
            <svg width={1920} height={1080} style={{ position: "absolute", opacity: spring(t, wt - 0.15) * (1 - m) }}><path d={`M${PT.map((p) => p.join(" ")).join("L")}H1460`} fill="none" stroke="#a5d06c" strokeWidth={110} strokeLinecap="round" strokeLinejoin="round" /><path d={`M${PT.map((p) => p.join(" ")).join("L")}H1460`} fill="none" stroke="#fff" strokeWidth={12} strokeDasharray="4 42" strokeLinecap="round" /></svg>
            {m < 1 && <Block x={1420} y={670} w={150} h={280} r={34} c="#2f363c" e="#000000" edge={22} k={spring(t, wt) * (1 - m)} />}
            <Friend x={lerp(bx + sh, 330, m * 0)} y={by - 60 - 26 * Math.abs(Math.sin(t * 11)) * (go < 1 ? 1 : 0)} s={190} happy={go < 1 ? 1 : 0} k={1 - m} lx={1} />
            <Block x={lerp(1290, 960, m)} y={lerp(410, 600, m)} w={lerp(150, 1560, m)} h={lerp(150, 290, m)} r={64} c={LIME} edge={24} k={spring(t, stuck + 0.12)}><Mid style={{ fontSize: lerp(120, 116, m) }}>{m < 0.4 ? "?" : <span style={{ opacity: clamp(m * 3 - 1.6) }}>{typed("He gets stuck here.", t, pr - 0.05, pr + 0.55)}<Caret t={t} size={104} /></span>}</Mid></Block></>}
        </div>); })()}
      <Corner t={t} step={4} o={Math.min(clamp((t - feel) * 3), 1 - glide(t, st - 0.2, st) + glide(t, ph, ph + 0.2), 1 - glide(t, cl - 0.1, cl) + glide(t, ex + 0.2, ex + 0.4))} />
    </Scene>
  );
}

/* ------------------------------------------------------------ the end */
export function Ending({ t }: P) {
  const yeah = say("yeah hes fine"), five = say("five steps today"), one = say("one with risebrick"), free = say("the free skill puts"), list = say("on the list", 2), q = say("what should grow"), hold = LAST + 0.35;
  // the picture moves to the left third: the right side stays free for YouTube's end screen
  const sh = glide(t, five - 0.5, five + 0.5), px = lerp(0, -470, sh), sc = lerp(1, 0.94, sh);
  const up = glide(t, hold - 0.2, hold + 0.6);
  return (
    <Scene t={t} a={DOGQ - 0.42} b={999} c={BG.end} from={[960, 600, 1560, 290]}>
      <Block x={960} y={920} w={940} h={180} r={56} c={LIME} edge={22} z={5} k={spring(t, DOGQ - 0.1) * (1 - glide(t, yeah - 1.5, yeah - 1.15))}><Mid style={{ fontSize: B * 0.92 }}>And the dog?</Mid></Block>
      <div style={{ position: "absolute", inset: 0, transform: `translate(${px}px, ${40 * sh}px) scale(${sc})` }}><Plate t={t} a={DOGQ - 0.55} b={LAST + 10.4} /></div>
      <Say t={t} show="He’s fine." p="hes fine" x={56} align="left" y={52} size={112} color={OFF} out={five - 0.15} z={5} />
      <Say t={t} show="5 steps today." a={five} gap={0.26} x={1010} align="left" y={230} size={110} color={OFF} out={free - 0.15} />
      <Say t={t} show="*1* with Risebrick." a={one} gap={0.18} x={1010} align="left" y={370} size={110} color={OFF} out={free - 0.15} />
      {t > one + 0.2 && t < free + 0.4 && <Block x={1240} y={600} w={460} h={112} r={34} c={OFF} edge={14} k={spring(t, one + 0.45) * (1 - glide(t, free - 0.15, free + 0.1))}><Mid style={{ fontSize: S * 1.12 }}>Coming soon</Mid></Block>}
      {t > free - 0.1 && (() => { const k = spring(t, free, 12, 9), y = lerp(330, 128, up), w = lerp(860, 820, up); return (
        <>
          <Block x={1420} y={y} w={w} h={150} r={50} c={LIME} edge={20} k={k} z={6}><Mid style={{ fontSize: 84 }}>risebrick.com/skill</Mid></Block>
          <Say t={t} show="Free skill." a={free + 0.1} gap={0.2} x={1420} y={470} size={B * 0.84} color={OFF} out={q - 0.15} />
          <Say t={t} show="You’re on the list." a={list - 0.5} gap={0.17} x={1420} y={630} size={S * 1.3} color={OFF} out={q - 0.15} />
          <Say t={t} show="What should grow / in your game?" p="what should grow in your game" x={1420} y={lerp(480, 246, up)} size={lerp(104, 72, up)} lh={1.1} color={OFF} />
        </>); })()}
      <Example t={t} a={DOGQ - 0.2} b={999} dark />
    </Scene>
  );
}
