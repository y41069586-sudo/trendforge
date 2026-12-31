/** Three real games, the cat, what is made by whom, three things, step 1 and what is inside the file */
import type React from "react";
import { Img, staticFile } from "remotion";
import { Bg, bump, C, Card, ClaudeIcon, clamp, Cursor, DEEP, glide, GREEN, Halo, HOT, INK, lerp, Lift, LIME, Mark, NIGHT, SANS, SERIF, settle, type Shot, spring, Sprinkles, StudioIcon, Tick, Toggle, Txt } from "../cake/kit";
import { Shots } from "../cake/partOne";
import { Foot, Full, MINE, No, Num, OFF, type P, Say, say, SkillFile, Step, Tag, Toy } from "./kit";

/* ---------------------------------------------------------------- real games */
const H = { drive: say("in this one you"), ai: say("and here you build"), none: say("none of these ideas"), one: say("and this one was"), built: say("was built by an"), end: say("was built by an", 4) };
const GAMES = [
  { n: "tree", a: 0, show: "Chop a tree, / grow / *an egg*", v: 26913370, va: say("almost 27 million"), s: 98, y: 250 },
  { n: "drive", a: H.drive, show: "Fix a / *driveway*", v: 3044818, va: say("3 million"), s: 128, y: 290 },
  { n: "ai", a: H.ai, show: "Build / *an AI*", v: 18858795, va: say("almost 19 million"), s: 150, y: 270 },
] as const;
/** the sleeping cat, breathing back and forth */
const Sleep = ({ t }: P) => { const q = ((t - H.one) * 30) % 142, f = 3822 + Math.floor(q < 71 ? q : 142 - q); return <Foot n="breathe" t={t} f={f} />; };
function Opening({ t }: P) {
  const go = glide(t, H.drive - 0.6, H.drive + 0.3) + glide(t, H.ai - 0.6, H.ai + 0.3), z = glide(t, H.none - 0.75, H.none + 0.2), up = glide(t, H.one - 0.35, H.one + 0.55), big = glide(t, H.end - 0.1, OFF), w = lerp(1060, 1920, big), h = lerp(596, 1080, big);
  return (
    <Bg c={DEEP}>
      {GAMES.map((g, i) => {
        const u = clamp((t - g.va + 0.12) / 1.05), v = Math.round(g.v * (1 - (1 - u) ** 4)), y0 = (i - go) * 1080, side = i - 1;
        return (
          <div key={g.n}>
            <div style={{ position: "absolute", left: lerp(720, 88 + i * 596, z) + side * up * 260, top: lerp(222 + y0, 520 + Math.abs(side) * 34, z) + up * (i === 1 ? 700 : 90), width: 1130, height: 636, borderRadius: 48, overflow: "hidden", transformOrigin: "0 0", transform: `scale(${lerp(1, 0.488, z)}) rotate(${side * 5 * z}deg)`, boxShadow: "0 60px 110px rgba(0,20,8,0.5)" }}><Shots n={g.n} t={t} a={g.a} count={3} each={i ? 1.45 : 2.1} /></div>
            <div style={{ position: "absolute", inset: 0, transform: `translateY(${y0}px)`, opacity: 1 - glide(t, H.none - 0.75, H.none - 0.45) }}>
              <Say t={t} show={g.show} a={i ? g.a + 0.3 : -3} x={96} y={g.y} size={g.s} align="left" color="#fff" accent={LIME} />
              <Txt x={94} y={600} size={110} weight={700} color="#fff" style={{ fontVariantNumeric: "tabular-nums", letterSpacing: "-0.055em", opacity: clamp((t - g.va + 0.15) * 6) }}>{v.toLocaleString("en-US")}</Txt>
              <Txt x={100} y={738} size={38} color="#a5cdb2" o={clamp((t - g.va + 0.1) * 5)}>visits, 15 Dec 2026</Txt>
            </div>
          </div>
        );
      })}
      <Say t={t} show="None of these ideas / is *complicated.*" y={110} size={138} color="#fff" accent={LIME} out={H.one - 0.42} />
      <Say t={t} show="And this one" y={96} size={138} color="#fff" out={H.built - 0.42} />
      <Say t={t} show="was built by *an* *AI.*" y={96} size={138} color="#fff" accent={LIME} />
      {up > 0 && <div style={{ position: "absolute", left: 960 - w / 2, top: lerp(lerp(1180, 330, up), 0, big), width: w, height: h, borderRadius: lerp(54, 0, big), overflow: "hidden", boxShadow: "0 60px 120px rgba(0,20,8,0.6)" }}><Sleep t={t} /></div>}
    </Bg>
  );
}

/* ---------------------------------------------------------------- the game */
const K = { opus: say("claude opus") - 0.12, three: say("it took three") - 0.1, sneak: say("you sneak past a") - 0.1, grab: say("you grab the fish") - 0.05, run: say("and you run home before") - 0.02, grow: say("and every time you make it") - 0.05, honest: say("and just so nobody") - 0.35 };
function Game({ t }: P) {
  const f = [["3", "messages", say("three messages"), "#fff"], ["< 8", "minutes", say("less than eight"), "#fff"], ["0", "lines of code by me", say("write a single line"), LIME]] as const;
  return (
    <>
      <Full t={t} n="hook1" a={0} b={K.opus} />
      <Full t={t} n="hook2" a={K.opus} b={K.three} note={MINE}><Tag t={t} a={say("claude opus") - 0.05} x={960} y={930} size={72}><ClaudeIcon size={84} spin={t * 30} />Built by Claude Opus 5.6</Tag></Full>
      <Full t={t} n="hook3" a={K.three} b={K.sneak}>
        {f.map(([n, l, a, c], i) => { const k = spring(t, a - 0.1); return <div key={l} style={{ position: "absolute", left: 90 + i * 440, top: 760, width: 410, height: 240, borderRadius: 56, background: c, transform: `scale(${k}) rotate(${(i - 1) * 2}deg)`, boxShadow: "0 30px 60px -18px rgba(20,40,10,0.5)", fontFamily: SANS, color: INK }}><div style={{ position: "absolute", left: 40, top: 22, fontSize: 130, lineHeight: 1, fontWeight: 700, letterSpacing: "-0.07em" }}>{n}</div><div style={{ position: "absolute", left: 44, top: 164, fontSize: 41, fontWeight: 640, letterSpacing: "-0.04em" }}>{l}</div></div>; })}
      </Full>
      <Full t={t} n="sneak" a={K.sneak} b={K.grab} note={MINE}><Tag t={t} a={K.sneak + 0.12} x={960} y={940} size={66}><Num n={1} s={84} />Sneak past the cat</Tag></Full>
      <Full t={t} n="grab" a={K.grab} b={K.run} note={MINE}><Tag t={t} a={K.grab + 0.08} x={960} y={940} size={66}><Num n={2} s={84} />Grab the fish</Tag></Full>
      <Full t={t} n="flee" a={K.run} b={K.grow} note={MINE}><Tag t={t} a={K.run + 0.08} x={960} y={940} size={66}><Num n={3} s={84} />Run home</Tag></Full>
      <Full t={t} n="bigger" a={K.grow} b={1e9} note={MINE}><Tag t={t} a={say("the next fish gets bigger", 2) - 0.1} x={960} y={940} size={66} bg={LIME}>Every round, a bigger fish</Tag></Full>
    </>
  );
}
const W = { map: say("the map the cat and"), cat: say("the map the cat and", 2), rules: say("the map the cat and", 5), made: say("are really what claude made", 1), light: say("i only gave it nicer"), me: say("and i put my own character") - 0.3, you: say("so lets make you") - 0.1, need: say("you need three things") - 0.25 };
const Hello = ({ t }: P) => <Full t={t} n="me1" a={0} b={1e9} />;
/** what Claude made and what I added */
function Whose({ t }: P) {
  const w = glide(t, W.light - 0.15, W.light + 0.95), lit = (n: string) => <Img src={staticFile(`props/cat/lit_${n}.webp`)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />;
  return (
    <Bg c={C.lemon}>
      <Say t={t} show="Claude *made* this" a={W.map - 0.1} y={74} size={128} accent={HOT} out={W.light - 0.42} />
      <Say t={t} show="I added *nicer* *light*" a={W.light} y={74} size={128} accent={HOT} />
      <Card x={240} y={250} w={1440} h={760} r={56}>{lit("01110")}<div style={{ position: "absolute", inset: 0, clipPath: `inset(0 0 0 ${(1 - w) * 100}%)`, filter: "saturate(1.32) contrast(1.1) brightness(1.07)" }}>{lit("01140")}</div>{w > 0.003 && w < 0.997 && <div style={{ position: "absolute", left: `${(1 - w) * 100}%`, top: 0, bottom: 0, width: 12, marginLeft: -6, background: "#fff" }} />}</Card>
      {([["The map", W.map], ["The cat", W.cat], ["The rules", W.rules]] as const).map(([l, a], i) => <Tag key={l} t={t} a={a} b={W.light - 0.1} x={500 + i * 460} y={920} size={62}><Tick size={66} k={settle(t, a + 0.2, 0.5)} />{l}</Tag>)}
    </Bg>
  );
}
const Me = ({ t }: P) => <Full t={t} n="me1b" a={0} b={1e9}><Tag t={t} a={say("my own character in") - 0.1} b={W.you - 0.05} x={620} y={930} size={62}>My own character</Tag><Tag t={t} a={W.you + 0.15} x={620} y={930} size={76} bg={LIME}>Let&apos;s make you one</Tag></Full>;

/* ---------------------------------------------------------------- three things */
const N3 = { c: say("claude roblox studio and this"), s: say("claude roblox studio and this", 1), k: say("and this skill the", 2), free: say("the skill is free", 3), one: say("in step 1 step", 0) };
function Need({ t }: P) {
  const z = glide(t, N3.free - 0.95, N3.free - 0.05);
  const card = (a: number, i: number, name: string, el: React.ReactNode) => { const k = spring(t, a - 0.12), d = i - 1; return <div style={{ position: "absolute", left: 960 - 250 + d * 560, top: 370, width: 500, height: 560, borderRadius: 72, background: "#fff", boxShadow: "0 40px 70px -28px rgba(90,20,50,0.4)", transform: `translateX(${-z * 1500}px) rotate(${[-4, 2][i] + Math.sin(t * 1.4 + i) * 0.8}deg) scale(${k})` }}><div style={{ position: "absolute", left: 0, right: 0, top: 78, display: "grid", placeItems: "center" }}>{el}</div><Txt x={0} y={430} w={500} align="center" size={60} weight={680} style={{ letterSpacing: "-0.045em" }}>{name}</Txt></div>; };
  return (
    <Bg c={C.pink}>
      <Say t={t} show="You need *three* things" y={120} size={146} accent={HOT} out={N3.free - 0.9} />
      <Halo x={lerp(1520, 960, z)} y={600} r={430} k={z} />
      {card(N3.c, 0, "Claude", <ClaudeIcon size={290} spin={t * 14} />)}
      {card(N3.s, 1, "Roblox Studio", <StudioIcon size={290} />)}
      <div style={{ position: "absolute", left: lerp(1520, 960, z), top: lerp(650, 560, z), transform: `translate(-50%, -50%) scale(${spring(t, N3.k - 0.12) * lerp(1.2, 1.5, z)}) rotate(${lerp(5, -3, z) + Math.sin(t * 1.3) * 1.2}deg)` }}><div style={{ filter: "drop-shadow(0 34px 38px rgba(90,20,50,0.3))" }}><SkillFile /></div></div>
      <Tag t={t} a={N3.free - 0.05} x={1300} y={270} bg={LIME} size={96} rot={8}>Free</Tag>
      <Tag t={t} a={N3.one - 0.05} x={960} y={978} bg={INK} c="#fff" size={62}>You get it in step 1</Tag>
    </Bg>
  );
}

/* ---------------------------------------------------------------- step 1 */
const A = { a: say("step 1 get the skill") - 0.25, get: say("get the skill its"), link: say("its the first link in") - 0.2, first: say("its the first link in", 2), mail: say("type in your email"), yours: say("the file is yours", 1), wait: say("that also puts you on") - 0.25, wl: say("the waitlist for risebrick"), rb: say("for risebrick thats", 1), tool: say("thats the tool were building"), end: say("and at the end ill"), open: say("now open claude go"), cu: say("go to customize then", 2), sk: say("customize then skills", 2), up: say("and upload the file", 1) };
const One = ({ t }: P) => <Step t={t} n={1} a={A.a - 0.1} show="Get / *the* *skill*" p="get the skill" c={C.lemon}><Lift style={{ left: 1290, top: 440, transform: `translateY(${(1 - settle(t, A.get - 0.15, 1)) * 760}px) rotate(5deg)` }}><SkillFile s={1.2} /></Lift></Step>;
function Description({ t }: P) {
  const z = glide(t, A.first - 0.45, A.first + 0.45), m = settle(t, A.first, 0.6);
  return (
    <Bg c={C.sky}>
      <div style={{ position: "absolute", inset: 0, transformOrigin: "300px 770px", transform: `translate(${z * 90}px, ${z * -170}px) scale(${lerp(1, 1.42, z)})` }}>
        <Card x={210} y={70} w={1500} h={1100} r={44}>
          <div style={{ position: "absolute", left: 40, top: 40, width: 1420, height: 420, borderRadius: 30, overflow: "hidden" }}><Foot n="hook1" t={t} f={60} y={42} /><div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 12, background: "rgba(255,255,255,0.5)" }}><div style={{ width: "21%", height: 12, background: "#ff3355" }} /></div></div>
          <Txt x={48} y={488} size={50} weight={700}>I Made Claude Opus 5.6 Build Me a Full Roblox Game</Txt>
          <div style={{ position: "absolute", left: 40, top: 584, width: 1420, height: 480, borderRadius: 30, background: "#f1f3f8" }}>
            <Txt x={40} y={30} size={36} weight={650} color="#757a89">Description</Txt>
            <div style={{ position: "absolute", left: 32, top: 88, width: 800, height: 84, borderRadius: 18, background: LIME, transformOrigin: "0 50%", transform: `scaleX(${m})` }} />
            <Txt x={46} y={100} size={50} weight={650}>Free skill: <span style={{ color: "#0b57d0", fontWeight: 700 }}>risebrick.com/skill</span></Txt>
            {[1080, 1240, 900].map((w, i) => <div key={w} style={{ position: "absolute", left: 46, top: 212 + i * 58, width: w, height: 24, borderRadius: 12, background: "#dcdfe9" }} />)}
          </div>
        </Card>
      </div>
      <Cursor t={t} size={86} path={[[A.link + 0.2, 1500, 1000], [A.first + 0.75, 1090, 670, true]]} />
    </Bg>
  );
}
function Site({ t }: P) {
  const mail = "you@example.com", n = Math.round(clamp((t - A.mail - 0.05) / 0.75) * mail.length), clk = A.yours - 0.12, z = glide(t, A.mail - 0.3, A.mail + 0.5), out = spring(t, clk + 0.25), s = lerp(1.05, 1.9, z), fx = lerp(780, 500, z), fy = lerp(438, 560, z);
  return (
    <Bg c={C.mint}>
      <Card x={140} y={70} w={1640} h={940} r={44}>
        <div style={{ position: "absolute", width: 1560, height: 877.5, transformOrigin: "0 0", transform: `translate(${820 - fx * s}px, ${470 - fy * s}px) scale(${s})` }}>
          <Img src={staticFile(`props/dog/page${t > clk + 0.1 ? 1 : 0}.jpg`)} style={{ width: 1560, height: 877.5, display: "block", maxWidth: "none" }} />
          {t > A.mail && t <= clk + 0.1 && <div style={{ position: "absolute", left: 165, top: 557, width: 431, height: 56, borderRadius: 15, background: "#fff", display: "flex", alignItems: "center", paddingLeft: 19, boxSizing: "border-box", fontSize: 23, color: INK, letterSpacing: "-0.01em" }}>{mail.slice(0, n)}<span style={{ width: 2, height: 26, background: HOT, marginLeft: 2, opacity: n < mail.length ? 1 : 0 }} /></div>}
        </div>
      </Card>
      <Cursor t={t} size={80} path={[[A.mail - 0.2, 1500, 980], [clk, 140 + 820 + (650 - fx) * s, 70 + 470 + (586 - fy) * s, true]]} />
      <Lift style={{ left: 1380, top: lerp(760, 300, clamp(out)), transform: `scale(${out * 1.15}) rotate(${lerp(-24, 6, clamp(out))}deg)` }}><SkillFile /></Lift>
      <Sprinkles t={t} a={clk + 0.35} x={1560} y={540} r={440} />
    </Bg>
  );
}
function Waitlist({ t }: P) {
  const e = glide(t, A.end - 0.45, A.end + 0.3);
  return (
    <Bg c={NIGHT}>
      <Say t={t} show="You're on / *the* *waitlist*" a={A.wl - 0.5} y={330} size={190} color="#fff" accent={LIME} out={A.rb - 0.35} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 170, display: "flex", justifyContent: "center", alignItems: "center", gap: 50, transform: `scale(${spring(t, A.rb - 0.1)})` }}><Mark w={270} /><div style={{ fontFamily: "Montserrat", fontWeight: 900, fontSize: 190, letterSpacing: "-0.055em", color: "#fff", lineHeight: 1, paddingBottom: 24 }}>risebrick</div></div>
      <div style={{ position: "absolute", inset: 0, opacity: 1 - e }}>
        <Toy t={t} n="house" x={420} y={740} w={430} a={A.tool} shadow={0} /><Toy t={t} n="boyfish" x={960} y={730} w={370} a={A.tool + 0.12} shadow={0} /><Toy t={t} n="cat" x={1480} y={790} w={560} a={A.tool + 0.24} shadow={0} />
      </div>
      <Tag t={t} a={A.tool + 0.5} b={A.end - 0.4} x={960} y={1000} size={44} bg="#262938" c="#fff">Not out yet</Tag>
      <Say t={t} show="I'll show you *why* / at the end" p="ill show you why you want" a={A.end + 0.2} y={590} size={140} color="#fff" accent={LIME} />
    </Bg>
  );
}
function Upload({ t }: P) {
  const drop = A.up + 0.45, on = settle(t, drop + 0.25, 0.7), pane = settle(t, A.sk, 0.8), g = glide(t, A.up - 0.5, drop), z = glide(t, A.cu + 0.2, A.sk + 0.3), s = lerp(1, 1.12, z);
  const row = (y: number, name: string, hit: boolean) => <div style={{ position: "absolute", left: 26, top: y, width: 368, height: 80, borderRadius: 22, background: hit ? "#efe6d6" : "transparent", display: "flex", alignItems: "center", paddingLeft: 30, boxSizing: "border-box", fontSize: 42, fontWeight: hit ? 700 : 550, letterSpacing: "-0.03em" }}>{name}</div>;
  return (
    <Bg c={C.lilac}>
      <div style={{ position: "absolute", inset: 0, transform: `translateX(${-z * 60}px) scale(${s})` }}>
        <Card x={170} y={100} w={1580} h={880} r={44} style={{ background: "#fbfaf6", transform: `translateY(${(1 - settle(t, A.open - 0.4, 1.1)) * 700}px)` }}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 420, background: "#f4f0e6", borderRight: "2px solid #e8e2d4", fontFamily: SANS }}>
            <div style={{ position: "absolute", left: 44, top: 40, display: "flex", alignItems: "center", gap: 20, fontSize: 48, fontWeight: 700, letterSpacing: "-0.04em" }}><ClaudeIcon size={72} />Claude</div>
            {row(160, "New chat", false)}{row(250, "Projects", false)}{row(340, "Customize", t > A.cu + 0.1)}
          </div>
          <Txt x={420} y={390} w={1160} align="center" size={70} weight={650} o={1 - clamp((t - A.cu - 0.1) * 6)} style={{ letterSpacing: "-0.045em" }}>What are we making?</Txt>
          <div style={{ position: "absolute", left: 480, top: 60, right: 50, bottom: 50, opacity: clamp((t - A.cu - 0.1) * 6), fontFamily: SANS }}>
            <div style={{ fontSize: 74, fontWeight: 700, letterSpacing: "-0.045em" }}>Customize</div>
            <div style={{ display: "flex", gap: 20, marginTop: 34, fontSize: 40, fontWeight: 650, letterSpacing: "-0.03em" }}><div style={{ padding: "14px 34px 18px", borderRadius: 22, background: t > A.sk + 0.1 ? INK : "#ece5d6", color: t > A.sk + 0.1 ? "#fff" : INK }}>Skills</div><div style={{ padding: "14px 34px 18px", borderRadius: 22, background: "#ece5d6", color: "#8b8172" }}>Connectors</div></div>
            <div style={{ position: "absolute", left: 0, right: 0, top: 270, height: 490, borderRadius: 34, border: on > 0.02 ? "4px solid #e8e2d4" : `5px dashed ${t > A.up - 0.2 ? GREEN : "#cfc5b2"}`, boxSizing: "border-box", opacity: pane, transform: `translateY(${(1 - pane) * 60}px)` }}>
              {on < 0.02 ? <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: 50, fontWeight: 600, color: "#9b907f", letterSpacing: "-0.03em" }}>Upload a skill</div>
                : <div style={{ position: "absolute", left: 40, right: 40, top: 150, height: 190, borderRadius: 34, background: "#fff", boxShadow: "0 16px 34px -14px rgba(60,40,20,0.3)", display: "flex", alignItems: "center", gap: 30, padding: "0 40px", transform: `scale(${lerp(0.9, 1, on)})` }}><Img src={staticFile("props/cattoys/catup.webp")} style={{ width: 150 }} /><div style={{ flex: 1 }}><div style={{ fontSize: 54, fontWeight: 700, letterSpacing: "-0.04em" }}>roblox-game</div><div style={{ fontSize: 32, color: "#8b8172", fontWeight: 550, letterSpacing: "-0.02em" }}>Plans and builds a small Roblox game</div></div><Toggle on={settle(t, drop + 0.32, 0.3)} s={1.4} /></div>}
            </div>
          </div>
        </Card>
        {t < drop + 0.25 && t > A.sk && <Lift style={{ left: lerp(1700, 1040, g), top: lerp(1120, 500, g), transform: `rotate(${lerp(16, 0, g)}deg) scale(${lerp(1, 0.55, glide(t, drop - 0.1, drop + 0.25))})`, opacity: 1 - glide(t, drop + 0.05, drop + 0.25) }}><SkillFile /></Lift>}
        <Cursor t={t} size={84} path={[[A.open + 0.4, 1100, 1010], [A.cu + 0.12, 420, 496, true], [A.sk + 0.1, 730, 320, true], [A.up - 0.35, 1790, 1230], [drop, 1290, 780]]} />
      </div>
    </Bg>
  );
}

/* ---------------------------------------------------------------- what a skill is */
const I = { a: say("a skill is just a") - 0.3, file: say("a skill is just a", 4), read: say("claude reads before it"), mine: say("mine tells it to"), one: say("one small piece at"), play: say("to play the game before"), end: say("step 2 connect claude") - 0.3 };
function Inside({ t }: P) {
  const g = glide(t, I.mine - 0.3, I.mine + 0.55), r = glide(t, I.read - 0.3, I.read + 0.4);
  const rule = (n: number, a: number, y: number, l: React.ReactNode, el: React.ReactNode) => { const k = settle(t, a - 0.1, 0.95); return <div style={{ position: "absolute", left: 760, top: y, width: 1040, height: 310, borderRadius: 64, background: "#fff", boxShadow: "0 30px 60px -28px rgba(10,60,40,0.4)", transform: `translateX(${(1 - k) * 1200}px)` }}><div style={{ position: "absolute", left: 52, top: 100 }}><Num n={n} s={110} /></div><div style={{ position: "absolute", left: 206, top: 70, fontFamily: SANS, fontSize: 80, lineHeight: "86px", fontWeight: 680, letterSpacing: "-0.05em", whiteSpace: "nowrap" }}>{l}</div>{el}</div>; };
  const it = (s: string) => <span style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, fontSize: "1.16em", letterSpacing: "-0.02em", color: HOT }}>{s}</span>;
  return (
    <Bg c={C.mint}>
      <Say t={t} show="Just *a* *file*" a={I.file - 0.3} y={90} size={150} accent={GREEN} out={I.read - 0.42} />
      <Say t={t} show="Claude reads it *first*" a={I.read} y={90} size={150} accent={GREEN} out={I.mine - 0.42} />
      <Say t={t} show="Mine tells it *how*" a={I.mine} y={70} size={130} accent={GREEN} />
      <Halo x={lerp(960, 400, g)} y={620} r={lerp(360, 300, g)} />
      <div style={{ position: "absolute", left: 1300, top: 520, transform: `translateX(${g * 900}px) scale(${spring(t, I.read)}) rotate(${(1 - r) * 60}deg)` }}><ClaudeIcon size={250} spin={t * 20} /></div>
      <Lift style={{ left: lerp(lerp(960, 760, r), 400, g) - 200, top: 370, transform: `translateY(${(1 - settle(t, I.a, 1)) * 760}px) rotate(${-4 + Math.sin(t * 1.3)}deg) scale(${1 + 0.05 * bump(t, I.read, 0.4)})` }}><SkillFile s={1.18} /></Lift>
      {rule(1, I.one, 270, <>One {it("small")}<br />{it("piece")} at a time</>, <Toy t={t} n="house" x={890} y={160} w={210} a={I.one + 0.35} shadow={0} />)}
      {rule(2, I.play, 620, <>{it("Play")} it before<br />it&apos;s done</>, <Toy t={t} n="boysneak" x={890} y={156} w={170} a={I.play + 0.35} shadow={0} />)}
    </Bg>
  );
}

export const ONE: Shot[] = [
  { a: 0, C: Opening }, { a: OFF, C: Game, tr: "zoom", d: 0.0001 }, { a: K.honest, C: Hello, tr: "up", d: 0.7 }, { a: W.map - 0.25, C: Whose, tr: "left" }, { a: W.me, C: Me, tr: "zoom", d: 0.7 },
  { a: W.need, C: Need, tr: "up" }, { a: A.a, C: One, tr: "left" }, { a: A.link, C: Description, tr: "up" }, { a: A.mail - 0.35, C: Site, tr: "left" }, { a: A.wait, C: Waitlist, tr: "up" }, { a: A.open - 0.3, C: Upload, tr: "up" }, { a: I.a, C: Inside, tr: "left" },
];
export { No };
