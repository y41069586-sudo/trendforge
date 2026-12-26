/** Hook, three things, recipe and test (0:00 to Step 1) */
import type React from "react";
import { Img, staticFile } from "remotion";
import { Bg, C, Card, ClaudeIcon, Cross, DEEP, GREEN, HOT, Halo, INK, LIME, Lift, NIGHT, Plate, Preview, SANS, SERIF, Say, type Shot, SkillFile, Sprinkles, StudioIcon, Tick, Toy, Txt, bump, clamp, glide, lerp, say, settle, spring } from "./kit";

type P = { t: number };
export const Pill = ({ x, y, k, bg = "#fff", c = INK, size = 46, children, rot = 0 }: { x: number; y: number; k: number; bg?: string; c?: string; size?: number; children: React.ReactNode; rot?: number }) => k <= 0.001 ? null : (
  <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${k})`, display: "flex", alignItems: "center", gap: size * 0.34, whiteSpace: "nowrap", padding: `${size * 0.32}px ${size * 0.6}px ${size * 0.38}px`, borderRadius: size * 0.62, background: bg, color: c, fontFamily: SANS, fontWeight: 650, fontSize: size, letterSpacing: "-0.035em", boxShadow: "0 18px 36px -12px rgba(50,15,45,0.3)" }}>{children}</div>
);
export const Shots = ({ n, t, a, count = 3, each = 1.7, zoom = 0.02 }: { n: string; t: number; a: number; count?: number; each?: number; zoom?: number }) => (
  <>{Array.from({ length: count }, (_, i) => {
    const o = i === 0 ? 1 : glide(t, a + each * i - 0.3, a + each * i + 0.3);
    return o <= 0 ? null : <Img key={i} src={staticFile(`props/games/${n}${i}.jpg`)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: o, transform: `scale(${1.03 + zoom * Math.max(0, t - a - each * i + 0.3)})` }} />;
  })}</>
);

/* ---------------------------------------------------------------- real games */
export const H = { egg: say("in this one you throw"), wing: say("and here you just"), none: say("none of these ideas") };
const GAMES = [
  { n: "pool", a: 0, count: 3, show: "Clean / *a pool*", v: 18312682, va: say("18 million visits") },
  { n: "egg", a: H.egg, count: 3, show: "Throw an egg / *into space*", v: 71805956, va: say("71 million") },
  { n: "wings", a: H.wing, count: 2, show: "Grow / *wings*", v: 27309438, va: say("27 million") },
] as const;
function Hook({ t }: P) {
  const go = glide(t, H.egg - 0.55, H.egg + 0.35) + glide(t, H.wing - 0.55, H.wing + 0.35), z = glide(t, H.none - 0.5, H.none + 0.6);
  const s = lerp(1, 0.345, z), x = lerp(-go * 1920, -1920, z);
  return (
    <Bg c={NIGHT}>
      <div style={{ position: "absolute", left: 960, top: lerp(540, 660, z), transform: `scale(${s})`, transformOrigin: "0 0" }}>
        {GAMES.map((g, i) => {
          const u = clamp((t - g.va + 0.12) / 1.15), v = Math.round(g.v * (1 - (1 - u) ** 4));
          return (
            <div key={g.n} style={{ position: "absolute", left: -960 + i * 1920 + x, top: -540, width: 1920, height: 1080 }}>
              <div style={{ position: "absolute", left: lerp(90, 80, z), top: lerp(190, 40, z), width: 1130, height: 636, borderRadius: 44, overflow: "hidden", transform: `scale(${1 + z * 0.55})`, transformOrigin: "0 0", boxShadow: "0 60px 120px rgba(0,0,0,0.5)" }}><Shots n={g.n} t={t} a={g.a} count={g.count} /></div>
              <div style={{ opacity: 1 - glide(t, H.none - 0.5, H.none - 0.1) }}>
                <Say t={t} show={g.show} a={i === 0 ? -3 : g.a + 0.55} x={1290} y={i === 1 ? 262 : 262} size={i === 1 ? 88 : 116} align="left" color="#fff" accent={LIME} />
                <Txt x={1294} y={560} size={104} weight={700} color="#fff" style={{ fontVariantNumeric: "tabular-nums", letterSpacing: "-0.05em", opacity: clamp((t - g.va + 0.15) * 6) }}>{v.toLocaleString("en-US")}</Txt>
                <Txt x={1298} y={690} size={36} color="#9a9cab" o={clamp((t - g.va + 0.1) * 5)}>visits, 15 Dec 2026</Txt>
              </div>
            </div>
          );
        })}
      </div>
      <Say t={t} show="None of these ideas / is *complicated.*" y={118} size={122} color="#fff" accent={LIME} />
    </Bg>
  );
}

/* ---------------------------------------------------------------- your own */
export const O = { a: say("so today youll make"), cl: say("with claude from", 1), map: say("from an empty map", 1), game: say("to a game your friends", 2), fr: say("your friends can play", 1), code: say("and you wont write"), one: say("one line of code") };
function Own({ t }: P) {
  const go = glide(t, O.map - 0.35, O.map + 0.4), line = glide(t, O.map + 0.5, O.game + 0.1);
  return (
    <Bg c={C.cream}>
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${lerp(20, 0, go)}px)` }}>
        <Say t={t} show="Make your own" p="youll make your own" size={128} y={96} x={860} a={O.a + 0.25} />
        <div style={{ position: "absolute", left: 1350, top: 74, transform: `scale(${spring(t, O.cl - 0.15)}) rotate(${lerp(-40, 0, spring(t, O.cl - 0.15))}deg)` }}><ClaudeIcon size={164} spin={t * 26} /></div>
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute" }}><path d="M660 700 C 800 600 940 600 1080 700" fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" strokeDasharray="1 27" pathLength={undefined} style={{ clipPath: `inset(0 ${(1 - line) * 45 + 42}% 0 0)` }} /></svg>
      <Toy t={t} n="land" x={lerp(960, 400, go)} y={lerp(700, 660, go)} s={lerp(860, 560, go)} still />
      <Toy t={t} n="chef" x={lerp(960, 400, go)} y={lerp(560, 575, go)} s={lerp(330, 215, go)} a={O.a + 0.2} />
      <Txt x={150} y={900} w={500} align="center" size={48} o={clamp((t - O.map) * 4)}>Empty map</Txt>
      <Toy t={t} n="land" x={1450} y={690} s={760} a={O.game - 0.5} />
      <Toy t={t} n="castle" x={1590} y={510} s={390} a={O.game - 0.05} from={0.2} />
      <Toy t={t} n="tower" x={1330} y={500} s={400} a={O.game - 0.22} from={0.2} />
      <Toy t={t} n="house" x={1452} y={650} s={300} a={O.game + 0.1} from={0.2} />
      <Sprinkles t={t} a={O.game + 0.1} x={1450} y={560} r={480} />
      <Toy t={t} n="kid2" x={1190} y={810} s={230} a={O.fr - 0.1} /><Toy t={t} n="kid3" x={1660} y={830} s={230} a={O.fr + 0.05} /><Toy t={t} n="kid4" x={1330} y={880} s={230} a={O.fr + 0.2} />
      <Txt x={1090} y={980} w={720} align="center" size={48} o={clamp((t - O.fr) * 4)}>A game your friends can play</Txt>
    </Bg>
  );
}
const CODE = ["local Players = game:GetService(\"Players\")", "local function onTouched(part)", "  local hum = part.Parent:FindFirstChild(\"Humanoid\")", "  if not hum then return end", "  coins[player] = (coins[player] or 0) + 1", "  remote:FireClient(player, coins[player])", "end", "for _, cake in ipairs(folder:GetChildren()) do", "  local grow = TweenService:Create(cake, info, goal)", "  grow:Play()", "  grow.Completed:Wait()", "end", "workspace.ChildAdded:Connect(onTouched)"];
function NoCode({ t }: P) {
  const k = glide(t, O.code + 0.1, O.one + 0.35), n = Math.round(1284 * (1 - k));
  return (
    <Bg c={NIGHT}>
      <div style={{ position: "absolute", left: 180, top: 70, fontFamily: "Geist Mono", fontSize: 40, lineHeight: "74px", color: "#4a5066", whiteSpace: "pre" }}>
        {CODE.map((l, i) => { const f = Math.max(0, t - O.code - 0.25 - ((i * 5) % 13) * 0.075); return <div key={i} style={{ transform: `translateY(${1500 * f * f}px) rotate(${(i % 2 ? 1 : -1) * 26 * f * f}deg)`, transformOrigin: "20% 50%" }}>{l}</div>; })}
      </div>
      <Txt x={0} y={268} w={1920} align="center" size={400} weight={700} color="#fff" style={{ fontVariantNumeric: "tabular-nums", lineHeight: 1, letterSpacing: "-0.07em", transform: `scale(${1 + 0.07 * bump(t, O.one + 0.33, 0.3)})` }}>{n.toLocaleString("en-US")}</Txt>
      <Say t={t} show="lines *of* *code*" a={O.code + 0.2} y={700} size={118} color="#fff" accent={LIME} />
    </Bg>
  );
}
const Film = ({ t }: P) => <Bg c={C.pink}><Plate t={t} span="hook" /><Preview o={clamp((t - 25) * 3)} /></Bg>;

/* ---------------------------------------------------------------- three things */
export const N3 = { a: say("you need three things"), c: say("claude roblox studio and"), s: say("roblox studio and this skill"), k: say("and this skill the skill", 2), free: say("the skill is free", 3), one: say("you get it in step", 4) };
function Three({ t }: P) {
  const z = glide(t, N3.free - 0.95, N3.free - 0.05), off = (d: number) => `translateX(${d * z * 1300}px) scale(${1 - 0.2 * z})`;
  const item = (a: number, x: number, d: number, name: string, el: React.ReactNode) => (
    <div style={{ position: "absolute", left: x - 260, top: 380, width: 520, transform: off(d) }}>
      <div style={{ display: "grid", placeItems: "center", height: 380, transform: `translateY(${Math.sin(t * 1.6 + x) * 7}px) scale(${spring(t, a - 0.12)})` }}>{el}</div>
      <Txt x={0} y={420} w={520} align="center" size={58} weight={650} o={clamp((t - a) * 5)}>{name}</Txt>
    </div>
  );
  return (
    <Bg c={C.lilac}>
      <Halo x={lerp(1480, 960, z)} y={lerp(570, 560, z)} r={lerp(250, 430, z)} k={spring(t, N3.k - 0.15)} />
      <Say t={t} show="You need *three* things" y={140} size={132} accent={HOT} out={N3.free - 0.9} />
      {item(N3.c, 440, -1, "Claude", <ClaudeIcon size={290} spin={t * 14} />)}
      {item(N3.s, 960, -1, "Roblox Studio", <StudioIcon size={290} />)}
      <div style={{ position: "absolute", left: lerp(1480, 960, z), top: 570, transform: `translate(-50%, -50%) scale(${spring(t, N3.k - 0.12) * lerp(0.9, 1.5, z)}) rotate(${lerp(4, -3, z) + Math.sin(t * 1.3) * 1.2}deg)` }}><div style={{ filter: "drop-shadow(0 34px 38px rgba(50,15,45,0.28))" }}><SkillFile /></div></div>
      <Txt x={1220} y={800} w={520} align="center" size={58} weight={650} o={clamp((t - N3.k) * 5) * (1 - z)}>This skill</Txt>
      <Txt x={1220} y={878} w={520} align="center" size={38} color="#75696f" o={clamp((t - N3.k - 0.25) * 5) * (1 - z)}>a file that teaches Claude</Txt>
      <Pill x={1290} y={300} k={spring(t, N3.free - 0.05)} bg={LIME} size={92} rot={8}>Free</Pill>
      <Pill x={610} y={820} k={spring(t, N3.one - 0.05)} size={62} rot={-6}>You get it in Step 1</Pill>
    </Bg>
  );
}

/* ---------------------------------------------------------------- why they work */
export const Y = { a: say("why do these games work"), look: say("look closely"), sc: say("scoop scrub clean"), th: say("throw land hatch"), one: say("you do one small thing") };
function Why({ t }: P) {
  const z = glide(t, Y.look - 0.1, Y.look + 0.9);
  return (
    <Bg c={DEEP}>
      {GAMES.map((g, i) => (
        <div key={g.n} style={{ position: "absolute", left: 960 - 330, top: 520, width: 660, height: 372, borderRadius: 34, overflow: "hidden", transform: `translate(${(i - 1) * lerp(500, 720, z)}px, ${Math.abs(i - 1) * 34 + (1 - settle(t, Y.a - 0.2 + i * 0.1)) * 700}px) rotate(${(i - 1) * 7}deg) scale(${1 + 0.32 * z})`, zIndex: i === 1 ? 2 : 1, boxShadow: "0 40px 80px rgba(0,25,10,0.45)" }}><Shots n={g.n} t={0} a={0} count={1} /></div>
      ))}
      <Say t={t} show="Why do these / games *work?*" y={120} size={150} color="#fff" accent={LIME} out={Y.look - 0.5} />
      <Say t={t} show="Look *closely.*" y={190} size={150} color="#fff" accent={LIME} />
    </Bg>
  );
}
function Verbs({ t, n, words, a, c }: P & { n: string; words: string[]; a: number; c: string }) {
  const times = words.map((_, i) => say(words.join(" "), i));
  return (
    <Bg c={c}>
      <Card x={820} y={180} w={1010} h={720} r={56} style={{ transform: `translateX(${(1 - settle(t, a, 1.1)) * 260}px) rotate(2deg)` }}><Shots n={n} t={t} a={a} each={0.86} zoom={0.05} /></Card>
      {words.map((w, i) => {
        const k = spring(t, times[i] - 0.08);
        return <div key={w} style={{ position: "absolute", left: 110, top: 196 + i * 232, fontFamily: SANS, fontWeight: 700, fontSize: 190, lineHeight: 1, letterSpacing: "-0.06em", color: INK, opacity: clamp(k * 2), transform: `translateX(${(1 - k) * -160}px)` }}>{w}</div>;
      })}
    </Bg>
  );
}

/* ---------------------------------------------------------------- the recipe */
export const R = { ag: say("again and again"), p1: say("thats part one", 1), p2: say("part two is the surprise"), sur: say("part two is the surprise", 4), egg: say("an egg is normal"), sp: say("an egg in space"), eq: say("one small thing plus one"), plus: say("plus one surprise"), sur2: say("plus one surprise", 2), rec: say("thats the whole recipe"), know: say("and the skill already") };
export const Loop = ({ t, a, x, y, r, c = GREEN }: { t: number; a: number[]; x: number; y: number; r: number; c?: string }) => {
  const turn = a.reduce((q, s) => q + glide(t, s - 0.15, s + 0.75), 0), k = settle(t, a[0] - 0.7, 1.1), len = 2 * Math.PI * r;
  return <svg width={r * 2 + 120} height={r * 2 + 120} viewBox={`${-r - 60} ${-r - 60} ${r * 2 + 120} ${r * 2 + 120}`} style={{ position: "absolute", left: x - r - 60, top: y - r - 60, transform: `rotate(${turn * 360 - 60}deg)` }}><circle r={r} fill="none" stroke={c} strokeWidth={30} strokeLinecap="round" strokeDasharray={`${len * 0.84 * k} ${len}`} opacity={k > 0.015 ? 1 : 0} /><path d="M-46 -34 L6 6 L-46 46" fill="none" stroke={c} strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" transform={`rotate(${302 * k}) translate(${r} 0) rotate(90)`} opacity={clamp(k * 3)} /></svg>;
};
function PartOne({ t }: P) {
  const swap = glide(t, R.p2 - 0.35, R.p2 + 0.35), b = Math.max(0, Math.sin((t - R.p2) * 9)) * (t > R.p2 && t < R.sur ? 1 : 0);
  return (
    <Bg c={C.lemon}>
      <div style={{ position: "absolute", inset: 0, transform: `translateX(${-swap * 1920}px)` }}>
        <Loop t={t} a={[say("again and again"), say("again and again", 2)]} x={1390} y={540} r={330} />
        <Toy t={t} n="cake" x={1390} y={540} s={360} a={Y.one + 0.2} sq={0.16 * (bump(t, R.ag, 0.35) + bump(t, say("again and again", 2), 0.35))} />
        <Say t={t} show="You do one / *small* *thing,*" y={300} x={130} size={150} align="left" />
        <Say t={t} show="again and again." y={650} x={130} size={104} align="left" />
        <Pill x={250} y={880} k={spring(t, R.p1 - 0.1)} bg={INK} c="#fff" size={58}>Part one</Pill>
      </div>
      <div style={{ position: "absolute", inset: 0, transform: `translateX(${(1 - swap) * 1920}px)` }}>
        <Say t={t} show="Part two / is the *surprise.*" y={330} x={130} size={150} align="left" accent={HOT} />
        {t > R.sur - 0.1 && Array.from({ length: 16 }, (_, i) => { const k = settle(t, R.sur - 0.05, 0.8); return <div key={i} style={{ position: "absolute", left: 1450, top: 560, width: 70, height: 20, borderRadius: 10, background: i % 2 ? HOT : "#fff", transform: `rotate(${i * 22.5}deg) translateX(${lerp(180, 400 + (i % 2) * 40, k)}px) scaleX(${1 - 0.5 * k})`, transformOrigin: "0 50%" }} />; })}
        <Toy t={t} n="cake" x={1450} y={560} s={430} a={R.p2 - 0.4} b={R.sur - 0.2} sq={0.12 * b} rot={5 * Math.sin((t - R.p2) * 26) * (t > R.p2 ? 1 : 0)} />
        <Toy t={t} n="house" x={1450} y={540} s={600} a={R.sur - 0.04} from={0.4} />
      </div>
    </Bg>
  );
}
const Stars = ({ t }: P) => <>{Array.from({ length: 90 }, (_, i) => { const x = (i * 733.7) % 1920, y = (i * 397.3) % 1080, s = 2 + (i % 4); return <div key={i} style={{ position: "absolute", left: (x - t * (3 + (i % 5) * 2) + 4000) % 1920, top: y, width: s, height: s, borderRadius: 9, background: "#fff", opacity: 0.35 + 0.5 * Math.abs(Math.sin(t * 1.3 + i)) }} />; })}</>;
function Egg({ t }: P) {
  const k = glide(t, R.sp - 0.1, R.sp + 0.95), y = 610 + Math.sin(t * 1.5) * 16 * k;
  const egg = <Toy t={t} n="egg" x={960} y={y} s={520} a={R.egg - 0.35} rot={k * (14 * Math.sin(t * 0.9) - 6)} shadow={k > 0.4 ? 0 : 0.2} still />;
  return (
    <Bg c={C.cream}>
      <Say t={t} show="An egg is normal." y={120} size={142} out={R.sp - 0.25} />
      {egg}
      <div style={{ position: "absolute", inset: 0, clipPath: `circle(${k * 1200}px at 960px 610px)`, background: "radial-gradient(circle at 70% 20%, #3a2a78, #14102e 60%)" }}>
        <Stars t={t} />
        <div style={{ position: "absolute", left: 1420, top: 620, width: 620, height: 620, borderRadius: "50%", background: "radial-gradient(circle at 32% 28%, #ff9fc0, #c13a78 70%)" }} />
        <div style={{ position: "absolute", left: 1300, top: 850, width: 860, height: 150, borderRadius: "50%", border: "26px solid rgba(255,214,140,0.75)", transform: "rotate(-14deg)", clipPath: "inset(48% 0 0 0)" }} />
        {egg}
        <div style={{ position: "absolute", left: 960 - 285, top: y - 300, width: 570, height: 600, borderRadius: "50%", border: "7px solid rgba(255,255,255,0.75)", background: "radial-gradient(circle at 30% 24%, rgba(255,255,255,0.5), rgba(160,200,255,0.08) 42%, rgba(160,200,255,0.18))", transform: `scale(${spring(t, R.sp + 0.35)})` }} />
        <Say t={t} show="An egg in *space* is not." y={110} size={142} color="#fff" accent={LIME} />
      </div>
    </Bg>
  );
}
function Recipe({ t }: P) {
  const f = glide(t, R.know - 0.15, R.know + 0.85), box = (a: number, x: number, bg: string, el: React.ReactNode, word: string) => {
    const k = spring(t, a - 0.1);
    return <div style={{ position: "absolute", left: x - 340, top: 250, width: 680, height: 560, borderRadius: 64, background: bg, transform: `translate(${(960 - x) * f}px, ${f * 60}px) scale(${k * lerp(1, 0.12, f)})`, opacity: 1 - glide(f, 0.8, 1) }}>{el}<div style={{ position: "absolute", left: 0, right: 0, bottom: 52, textAlign: "center", fontSize: 74, fontWeight: 650, letterSpacing: "-0.045em" }}>{word}</div></div>;
  };
  return (
    <Bg c={C.mint}>
      {box(R.eq, 480, "#fff", <><Loop t={t} a={[R.eq, R.rec]} x={340} y={225} r={135} /><Toy t={t} n="cake" x={340} y={225} s={170} still shadow={0} /></>, "One small thing")}
      {box(R.plus + 0.3, 1440, INK, <div style={{ color: "#fff" }}><Toy t={t} n="house" x={340} y={225} s={330} a={R.sur2 - 0.1} from={0.3} shadow={0} /></div>, "")}
      <div style={{ position: "absolute", left: 1100, top: 676, width: 680, textAlign: "center", fontSize: 88, fontFamily: SERIF, fontStyle: "italic", color: LIME, opacity: clamp((t - R.sur2) * 5) * (1 - glide(f, 0, 0.3)) }}>one surprise</div>
      <div style={{ position: "absolute", left: 860, top: 440, width: 200, textAlign: "center", fontSize: 200, lineHeight: 0.9, fontWeight: 600, transform: `scale(${spring(t, R.plus - 0.08) * (1 - f)}) rotate(${(1 - spring(t, R.plus - 0.08)) * 90}deg)` }}>+</div>
      <Say t={t} show="That's the whole *recipe.*" p="thats the whole recipe" y={78} size={112} out={R.know - 0.1} />
      <Lift style={{ left: 960 - 238, top: 300, transform: `scale(${spring(t, R.know + 0.1) * (1 + 0.06 * bump(t, R.know + 0.75, 0.35))}) rotate(-3deg)` }}><SkillFile s={1.4} /></Lift>
      <Say t={t} show="The skill already *knows* it." p="the skill already knows it" y={86} size={112} />
    </Bg>
  );
}

/* ---------------------------------------------------------------- test */
export const Z = { a: say("lets test it"), l: say("you mow a lawn thats"), n: say("thats normal"), l2: say("you mow a lawn and"), d: say("you find a dinosaur", 2), g: say("thats a game you"), c: say("you wash a car normal"), n2: say("normal you wash"), r: say("it turns into a robot", 1), g2: say("thats a game too"), s: say("if you can say it"), one: say("in one sentence people", 1), sec: say("get it in one second", 2), sec2: say("in one second", 1) };
const Verdict = ({ t, n, g, d, x = 960, y = 950 }: P & { n: number; g: number; d: number; x?: number; y?: number }) => <><Pill x={x} y={y} k={spring(t, n - 0.08) * (1 - glide(t, d - 0.5, d - 0.15))} bg="#fff" c="#81757c" size={64}>Normal</Pill><Pill x={x} y={y} k={spring(t, g - 0.08)} bg={GREEN} c="#fff" size={72}><Tick size={72} c="#0f7a37" k={settle(t, g, 0.6)} />That&apos;s a game</Pill></>;
function Lawn({ t }: P) {
  const up = settle(t, Z.d + 0.05, 1.1), sh = 5 * Math.sin(t * 40) * clamp((t - Z.d + 0.5) * 3) * (1 - up);
  return (
    <Bg c={C.mint}>
      <Halo x={960} y={560} r={400} />
      <Say t={t} show="Let's *test* it." p="lets test it" y={96} size={132} out={Z.l2 - 0.2} />
      <Toy t={t} n="dino" x={960} y={lerp(760, 430, up)} s={lerp(300, 720, up)} a={Z.d - 0.05} from={0.6} still shadow={0} />
      <div style={{ position: "absolute", inset: 0, transform: `translate(${sh}px, ${up * 120}px) rotate(${up * -5}deg)`, transformOrigin: "960px 640px" }}><Toy t={t} n="lawn" x={960} y={620} s={720} a={Z.l - 0.35} still /></div>
      <Sprinkles t={t} a={Z.d + 0.1} x={960} y={560} r={620} />
      <Verdict t={t} n={Z.n} g={Z.g} d={Z.l2 + 0.6} />
    </Bg>
  );
}
function Wash({ t }: P) {
  const spin = clamp((t - Z.r + 0.25) / 0.5), rob = t > Z.r + 0.02, sq = Math.abs(Math.cos(Math.PI * spin));
  return (
    <Bg c={C.sky}>
      <Halo x={960} y={520} r={400} />
      <div style={{ position: "absolute", inset: 0, transform: `scaleX(${spin > 0 && spin < 1 ? Math.max(0.05, sq) : 1})`, transformOrigin: "960px 0" }}>{!rob ? <Toy t={t} n="car" x={960} y={560} s={720} a={Z.c - 0.35} /> : <Toy t={t} n="robot" x={960} y={500} s={780} a={Z.r} from={0.8} />}</div>
      {!rob && Array.from({ length: 9 }, (_, i) => { const q = ((t * 0.5 + i / 9) % 1); return <div key={i} style={{ position: "absolute", left: 640 + ((i * 271) % 640), top: 620 - q * 420, width: 34 + (i % 4) * 14, height: 34 + (i % 4) * 14, borderRadius: "50%", border: "4px solid #fff", background: "rgba(255,255,255,0.45)", opacity: Math.sin(Math.PI * q) * clamp((t - Z.c) * 3) }} />; })}
      <Sprinkles t={t} a={Z.r + 0.1} x={960} y={500} r={620} />
      <Verdict t={t} n={Z.n2} g={Z.g2} d={Z.r} />
    </Bg>
  );
}
function OneSecond({ t }: P) {
  const txt = "You wash a car, and it turns into a robot.", n = Math.round(clamp((t - Z.s - 0.1) / 1.25) * txt.length), k = clamp((t - Z.sec) / 1), an = k * 360;
  return (
    <Bg c={C.pink}>
      <Card x={210} y={210} w={1500} h={190} r={50} style={{ transform: `translateY(${(1 - settle(t, Z.s - 0.4)) * -420}px)`, display: "flex", alignItems: "center", padding: "0 64px", boxSizing: "border-box", fontSize: 72, fontWeight: 600, letterSpacing: "-0.045em" }}>{txt.slice(0, n)}<span style={{ width: 6, height: 84, background: HOT, marginLeft: 6, opacity: n < txt.length || Math.cos(t * 7) > 0 ? 1 : 0 }} /></Card>
      <Say t={t} show="One *sentence.*" p="one sentence people" nth={1} a={Z.one} y={640} x={170} size={136} align="left" accent={HOT} />
      <Say t={t} show="One *second.*" a={Z.sec2} y={800} x={170} size={136} align="left" accent={HOT} />
      <div style={{ position: "absolute", left: 1230, top: 500, width: 460, height: 460, transform: `scale(${spring(t, Z.sec - 0.35) * (1 + 0.06 * bump(t, Z.sec + 1, 0.3))})` }}>
        <div style={{ position: "absolute", left: 195, top: -46, width: 70, height: 60, borderRadius: 16, background: INK }} />
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: `conic-gradient(${LIME} ${an}deg, #fff ${an}deg)`, border: `24px solid ${INK}`, boxSizing: "border-box" }} />
        <div style={{ position: "absolute", left: 222, top: 70, width: 16, height: 168, borderRadius: 8, background: INK, transformOrigin: "50% 160px", transform: `rotate(${an}deg)` }} />
        <div style={{ position: "absolute", left: 205, top: 205, width: 50, height: 50, borderRadius: 25, background: INK }} />
      </div>
    </Bg>
  );
}

export const ONE: Shot[] = [
  { a: 0, C: Hook },
  { a: O.a - 0.3, C: Own, tr: "up" },
  { a: O.code - 0.2, C: NoCode, tr: "left" },
  { a: say("this is the one") - 0.2, C: Film, tr: "zoom", d: 0.9 },
  { a: N3.a - 0.25, C: Three, tr: "up" },
  { a: say("but first why") - 0.1, C: Why, tr: "left" },
  { a: Y.sc - 0.4, C: (p) => <Verbs {...p} n="pool" words={["Scoop", "Scrub", "Clean"]} a={Y.sc - 0.4} c={C.sky} />, tr: "zoom", d: 0.6 },
  { a: Y.th - 0.35, C: (p) => <Verbs {...p} n="egg" words={["Throw", "Land", "Hatch"]} a={Y.th - 0.35} c={C.pink} />, tr: "left", d: 0.6 },
  { a: Y.one - 0.25, C: PartOne, tr: "up" },
  { a: R.egg - 0.4, C: Egg, tr: "left" },
  { a: R.eq - 0.3, C: Recipe, tr: "up" },
  { a: Z.a - 0.3, C: Lawn, tr: "left" },
  { a: Z.c - 0.35, C: Wash, tr: "left" },
  { a: Z.s - 0.35, C: OneSecond, tr: "up" },
];
export { Cross };
