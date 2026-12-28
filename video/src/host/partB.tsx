import type React from "react";
import { staticFile, Img } from "remotion";
import { Ai, at, Beat, Bg, BLUE, bump, Cam, Card, Caret, Chapter, clamp, Composer, Example, Foot, Glow, glide, In, INK, lerp, LAST, Mark, Me, Mouse, File, Pill, Real, RED, Rise, SANS, say, Say, settle, SKY, SOFT, Strip, Tick, Tile, track, Txt, typed, Win, Word } from "./kit";
import { D3, DOCS } from "./partA";

type P = { t: number };
/** Roblox Studio as in the Roblox documentation: toolbar and place are real pictures */
export const Studio = ({ place = "base.jpg", children }: { place?: string; children?: React.ReactNode }) => <Card x={960} y={540} w={1760} h={1000} r={22} c="#191a1f"><Real n="real/toolbar.png" x={0} y={0} w={1760} h={124.7} /><div style={{ position: "absolute", left: 0, right: 0, top: 125, bottom: 0, overflow: "hidden" }}><Real n={`real/${place}`} x={0} y={-60} w={1760} h={990} />{children}</div></Card>;
export const Docs = ({ t, a, b }: P & { a: number; b: number }) => <Txt x={0} w={1880} y={1030} align="right" size={24} color="#cfe4ff" o={0.75 * Math.min(settle(t, a, 0.5), 1 - glide(t, b, b + 0.3))}>{DOCS}</Txt>;
const Icon = ({ n }: { n: string }) => <Tile n={n} x={960} y={370} s={330} />;
/** tile that rises */
export const Pop = ({ t, a, ...r }: P & { a: number } & React.ComponentProps<typeof Tile>) => { const k = settle(t, a, 0.75); return t < a ? null : <div style={{ position: "absolute", inset: 0, transform: `translateY(${((1 - k) * 70).toFixed(1)}px)`, opacity: clamp(k * 1.6) }}><Tile {...r} /></div>; };

/* ------------------------------------------------------------ step 3 */
export function StepThree({ t }: P) {
  const con = say("we connect claude to"), act = say("so it can actually"), need = say("you need a computer"), stu = say("with roblox studio and", 1), app = say("and the claude app", 1), ins = say("in studio you open"), nb = say("a new baseplate and"), as = say("click on assistant"), dots = say("then you click on"), man = say("you go to manage"), sw = say("turn on this switch"), know = say("i know mcp sounds"), just = say("but it just means"), talk = say("is allowed to talk"), pk = say("then you pick claude"), cl = say("and now you close"), op = say("and open it again"), skip = say("please dont skip that"), bec = say("because otherwise claude wont"), iff = say("and if it still"), ask = say("just ask claude for"), pas = say("and paste them into"), slow = say("its a bit slower");
  const c1 = track(t, [[0, [960, 540, 0.94]], [as - 0.5, [1420, 330, 1.75], 0.95], [as + 0.75, [1300, 600, 1.2], 0.9], [dots + 0.1, [1420, 720, 1.65], 0.9]]), P1 = (x: number, y: number) => at(c1, x, y), ico = P1(80 + 1781 * 0.9167, 40 + 27 * 0.9167), pn = settle(t, as + 0.62, 0.7), dot = P1(1759, 933), mn = settle(t, dots + 0.95, 0.45), row = P1(1500, 838);
  const st = man + 1.35, c2 = track(t, [[0, [960, 540, 0.98]], [sw - 0.75, [1180, 300, 1.75], 0.9], [sw + 0.95, [960, 540, 0.98], 0.9]]), P2 = (x: number, y: number) => at(c2, x, y), flip = t > sw + 0.3, off = P2(330 + 1087 * 1.05, 89 + 117 * 1.05);
  const c3 = track(t, [[0, [960, 540, 0.98]], [pk + 0.1, [1000, 620, 1.35], 0.9]]), qc = settle(t, pk - 0.05, 0.6), Q = (x: number, y: number) => at(c3, x, y);
  const shut = cl + 0.95, back = op + 0.35, gone = glide(t, shut, shut + 0.35), again = settle(t, back, 0.8);
  const cp = ask + 1.25, ps = pas + 0.75;
  const line = (k: number) => <div style={{ position: "absolute", left: 640, width: 640, top: 477, height: 6, borderRadius: 6, background: "rgba(255,255,255,0.9)", transform: `scaleX(${k})`, transformOrigin: "0 50%" }} />;
  const code = ["local map = workspace.Map", "local road = Instance.new(\"Part\")", "road.Size = Vector3.new(60, 1, 14)", "road.Anchored = true", "road.Parent = map"];
  const Code = ({ n, s }: { n: number; s: number }) => <div style={{ fontFamily: '"Geist Mono"', fontSize: s, lineHeight: 1.65, letterSpacing: "-0.02em", color: "#e6e8f0", whiteSpace: "pre" }}>{code.slice(0, n).map((l) => <div key={l}>{l}</div>)}</div>;
  return (<>
    <Chapter t={t} a={D3[1]} b={act - 0.1} n={3} icon={<Icon n="connect" />} show="Connect Claude *to Studio*" at={con} gap={0.2} />
    <Beat t={t} a={act - 0.05} b={need - 0.2}>
      {line(settle(t, act + 0.45, 0.9))}
      <Pop t={t} a={act - 0.05} n="chat" look="ink" x={520} y={480} s={270} label="Claude" on="blue" /><Pop t={t} a={act + 0.2} n="studio" x={1400} y={480} s={270} label="Roblox Studio" on="blue" />
      {[0, 1, 2].map((i) => { const u = ((t - act) * 0.62 + i / 3) % 1; return t > act + 1.1 ? <div key={i} style={{ position: "absolute", left: lerp(675, 1230, u) - 17, top: 463, width: 34, height: 34, borderRadius: 9, background: SKY, opacity: Math.sin(Math.PI * u) }} /> : null; })}
      <Say t={t} on="blue" show="It builds *inside your game*" a={say("actually build inside your", 1)} gap={0.2} y={800} size={92} />
    </Beat>
    <Beat t={t} a={need - 0.1} b={ins - 0.25}>
      <Say t={t} show="What *you need*" a={need} gap={0.14} y={190} size={140} />
      {([["computer", "A computer", say("a computer for this", 1)], ["studio", "Roblox Studio", stu], ["chat", "The Claude app", app]] as const).map(([n, l, a], i) => <Pop key={n} t={t} a={a - 0.15} n={n} look={n === "chat" ? "ink" : "white"} x={960 + (i - 1) * 470} y={610} s={240} label={l} tick={settle(t, a + 0.5, 0.5)} />)}
    </Beat>
    <Beat t={t} a={ins - 0.2} b={st} cut>
      <Cam c={c1}>
        <Rise t={t} a={ins - 0.2} x={960} y={540} w={1760} h={1000} r={22} dy={700} c="transparent"><div style={{ position: "absolute", left: -80, top: -40, width: 1920, height: 1080 }}><Studio place={t < nb + 0.05 ? "splash.jpg" : "base.jpg"}>{pn > 0 && t > as + 0.6 && <Real n="real/assistant.png" x={1760 - 706 * pn} y={40} w={690} h={810.8} r={16} style={{ boxShadow: "0 40px 80px rgba(0,0,0,0.5)" }} />}</Studio></div></Rise>
        {t > dots + 0.95 && <div style={{ position: "absolute", left: 1210, top: 796, width: 480, height: 84, borderRadius: 14, background: t > man + 0.9 ? "#5a5c66" : "#44464e", boxShadow: "0 26px 60px rgba(0,0,0,0.55)", opacity: mn, transform: `translateY(${(1 - mn) * 20}px)`, display: "flex", alignItems: "center", paddingLeft: 30, boxSizing: "border-box", color: "#fff", fontFamily: SANS, fontSize: 37, fontWeight: 540, letterSpacing: "-0.02em" }}>Manage MCP Servers</div>}
      </Cam>
      <Mouse t={t} a={nb} keys={[[nb, 1300, 1000], [as + 0.42, ico[0], ico[1]], [as + 1.05, ico[0] - 60, ico[1] + 160], [dots + 0.78, dot[0], dot[1]], [man + 0.85, row[0], row[1]]]} clicks={[as + 0.5, dots + 0.86, man + 1.0]} />
      <Docs t={t} a={ins + 0.6} b={as - 0.4} />
    </Beat>
    <Beat t={t} a={st} b={know - 0.15}>
      <Cam c={c2}><Card x={960.5} y={540} w={1261} h={902} r={24} c="#191a1f" k={lerp(0.94, 1, settle(t, st, 0.7))}>{!flip ? <Real n="real/mcp-off.png" x={0} y={0} w={1261} h={902} /> : <Real n="real/mcp-wait.png" x={0} y={0} w={1261} h={891} />}</Card></Cam>
      <Mouse t={t} a={st - 0.01} keys={[[st, row[0], row[1]], [sw + 0.12, off[0], off[1]], [know, 1500, 900]]} clicks={[sw + 0.24]} />
    </Beat>
    <Beat t={t} a={know - 0.1} b={pk - 0.2}>
      <Say t={t} show="MCP" a={say("mcp sounds complicated")} y={400} size={250} out={just - 0.15} /><Say t={t} show="sounds complicated" p="sounds complicated" y={670} size={70} color={SOFT} weight={560} out={just - 0.15} />
      <Say t={t} show="Claude *can talk to Studio*" a={say("claude is allowed to")} gap={0.17} y={200} size={120} />
      <Pop t={t} a={just + 0.35} n="chat" look="ink" x={470} y={640} s={230} label="Claude" /><Pop t={t} a={just + 0.5} n="studio" x={1450} y={640} s={230} label="Studio" />
      <Rise t={t} a={talk + 0.1} x={960} y={575} w={560} h={96} r={30} dy={30} c={BLUE}><div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "#fff", fontSize: 40, fontWeight: 620, letterSpacing: "-0.03em" }}>Put a house here</div></Rise>
      <Rise t={t} a={talk + 0.85} x={960} y={705} w={270} h={96} r={30} dy={30} c="#fff"><div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: 40, fontWeight: 620, letterSpacing: "-0.03em" }}>Done</div></Rise>
    </Beat>
    <Beat t={t} a={pk - 0.15} b={cl - 0.05}>
      <Cam c={c3}><Card x={960.5} y={540} w={1261} h={902} r={24} c="#191a1f"><Real n="real/mcp-wait.png" x={0} y={0} w={1261} h={891} /></Card>
        {qc > 0 && <Card x={1110} y={690} w={760} h={250} r={22} c="#262934" k={lerp(0.95, 1, qc)} o={qc} style={{ color: "#fff" }}><Txt x={36} y={26} size={30} color="#a9aebe">Quick connect</Txt><div style={{ position: "absolute", left: 22, right: 22, top: 92, height: 132, borderRadius: 16, background: "#363a48", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 36px", fontSize: 50, fontWeight: 640, letterSpacing: "-0.035em" }}>Claude<div style={{ width: 92, height: 52, borderRadius: 52, background: "#5b5f6e", position: "relative", overflow: "hidden" }}><div style={{ position: "absolute", inset: 0, background: "#4a66ff", opacity: settle(t, pk + 1.05, 0.35) }} /><div style={{ position: "absolute", top: 5, left: 5 + 40 * settle(t, pk + 1.05, 0.35), width: 42, height: 42, borderRadius: 42, background: "#fff" }} /></div></div></Card>}</Cam>
      <Mouse t={t} a={pk} keys={[[pk, 1500, 980], [pk + 0.95, Q(1390, 723)[0], Q(1390, 723)[1]]]} clicks={[pk + 1.05]} />
    </Beat>
    <Beat t={t} a={cl - 0.05} b={bec - 0.25}>
      {t < shut + 0.36 && <div style={{ position: "absolute", inset: 0, transform: `scale(${1 - 0.12 * gone})`, opacity: 1 - gone }}><Win t={t} a={cl - 0.05} w={1300} h={800} title="Claude" dy={500}><div style={{ position: "absolute", left: 0, right: 0, top: 250, textAlign: "center", fontSize: 46, fontWeight: 560, letterSpacing: "-0.035em" }}>What are we making?</div><Composer t={t} x={220} y={360} w={860} hint="Write a message…" /></Win></div>}
      {t > shut && t < back + 0.5 && <div style={{ position: "absolute", inset: 0, opacity: settle(t, shut + 0.15, 0.5) * (1 - glide(t, back, back + 0.3)) }}><Tile n="chat" look="ink" x={960} y={500} s={230} label="Claude" on="blue" k={1 - 0.08 * bump(t, back - 0.14, 0.26)} /></div>}
      {t > back && <div style={{ position: "absolute", inset: 0, transform: `scale(${lerp(0.5, 1, again)})`, opacity: clamp(again * 1.6) }}><Win t={t} a={0} still w={1300} h={800} title="Claude"><div style={{ position: "absolute", left: 0, right: 0, top: 250, textAlign: "center", fontSize: 46, fontWeight: 560, letterSpacing: "-0.035em" }}>What are we making?</div><Composer t={t} x={220} y={360} w={860} hint="Write a message…" /></Win></div>}
      <Mouse t={t} a={cl + 0.1} b={back + 0.4} keys={[[cl + 0.1, 900, 900], [shut - 0.1, 341, 167], [back - 0.1, 985, 530]]} clicks={[shut, back - 0.02]} s={74} />
      <Pill t={t} a={skip} x={960} y={1010} size={42}>Don’t skip this</Pill>
    </Beat>
    <Beat t={t} a={bec - 0.2} b={iff - 0.2}>
      {([["Without the restart", "Claude won’t find Studio", true, bec], ["After the restart", "Connected", false, bec + 1.35]] as const).map(([h, s, no, a], i) => <Rise key={h} t={t} a={a - 0.1} x={960} y={400 + i * 290} w={1180} h={240} r={44} dy={120}><div style={{ position: "absolute", left: 60, top: 0, bottom: 0, display: "flex", alignItems: "center", gap: 48 }}><Tick s={112} k={settle(t, a + 0.15, 0.5)} no={no} c={no ? "#a9aebb" : BLUE} /><div><div style={{ fontSize: 36, color: SOFT, fontWeight: 540, letterSpacing: "-0.025em" }}>{h}</div><div style={{ fontSize: 66, fontWeight: 740, letterSpacing: "-0.045em", marginTop: 4 }}>{s}</div></div></div></Rise>)}
    </Beat>
    <Beat t={t} a={iff - 0.15} b={ask - 0.2}><Say t={t} show="Still *not working?*" a={iff + 0.1} gap={0.26} y={430} size={160} out={say("dont worry just ask") - 0.1} /><Say t={t} show="Don’t *worry*" p="dont worry" y={430} size={170} /></Beat>
    <Beat t={t} a={ask - 0.15} b={say("alright step four now") - 0.15}>
      <Win t={t} a={ask - 0.15} x={500} y={480} w={820} h={680} title="Claude"><div style={{ position: "absolute", left: 44, right: 44, top: 40 }}><Me s={27}>Give me the scripts</Me></div><In t={t} a={ask + 0.7} style={{ position: "absolute", left: 44, right: 44, top: 160, height: 380, borderRadius: 20, background: "#1d1f27", padding: "34px 34px", boxSizing: "border-box" }}><Code n={Math.floor(1 + (t - ask - 0.7) * 9)} s={26} /><div style={{ position: "absolute", right: 22, bottom: 22, padding: "10px 26px", borderRadius: 13, background: t > cp ? BLUE : "#3b3f4d", color: "#fff", fontSize: 26, fontWeight: 620, letterSpacing: "-0.02em", transform: `scale(${1 - 0.1 * bump(t, cp - 0.08, 0.25)})` }}>{t > cp ? "Copied" : "Copy"}</div></In></Win>
      <Rise t={t} a={pas - 0.4} x={1420} y={480} w={820} h={680} r={24} c="#1c1e26" dy={600}><Real n="real/toolbar.png" x={0} y={0} w={1500} h={106} /><Txt x={36} y={128} size={24} color="#8d93a5">Script</Txt><div style={{ position: "absolute", left: 36, top: 190 }}>{t > ps ? <Code n={9} s={28} /> : <Caret t={t} size={30} c="#fff" />}</div><div style={{ position: "absolute", left: 0, right: 0, top: 186, height: 240, background: "#3f7bff", opacity: 0.4 * (1 - settle(t, ps + 0.2, 0.7)) * (t > ps ? 1 : 0) }} /></Rise>
      <Mouse t={t} a={ask + 0.4} keys={[[ask + 0.4, 900, 1000], [cp - 0.1, 830, 706], [ps - 0.1, 1220, 470]]} clicks={[cp, ps]} s={70} />
      <Pill t={t} a={slow} x={960} y={930} size={44}>A bit slower, but it works</Pill>
    </Beat>
  </>);
}
export const D4 = [say("now we actually build") - 0.75, say("now we actually build") + 0.05] as const;
export const Four = ({ t }: P) => <Strip t={t} a={say("alright step four now") - 0.1} z0={D4[0]} z1={D4[1]} done={3}><Say t={t} show="Step *four*" p="step four" y={190} size={140} /></Strip>;

/* ------------------------------------------------------------ step 4 */
const COLS = 14, ROWS = 7, BAD = [[4, 2], [9, 5], [11, 1], [2, 5], [7, 3]];
export function StepFour({ t }: P) {
  const bld = say("now we actually build"), kn = say("and i know you"), wr = say("build me the whole"), get = say("but then you get"), brk = say("and when something is"), noi = say("you have no idea"), so = say("so we do it"), rnd = say("in small rounds"), first = say("first i only ask"), map = say("for the map so", 2), str = say("just one street"), park = say("a little park"), play = say("i press play and"), see = say("to see if everything"), dog = say("then i ask for"), wn = say("when i walk he"), coin = say("and i get a coin"), ag = say("and i press play"), hon = say("now be honest with"), part = say("if this part isnt"), dont = say("dont add more stuff"), mk = say("make this part better"), fun = say("and when it is"), rea = say("a reason to come"), nd = say("new dogs"), bc = say("or a bigger city"), some = say("and at some point"), ever = say("that happens to everybody");
  const full = glide(t, play - 0.15, play + 0.7) * (1 - glide(t, dog - 0.6, dog + 0.15)), send = get - 0.35;
  const wall = track(t, [[0, [960, 540, 1]], [brk + 0.1, [600, 420, 1.9], 1.5], [noi - 0.1, [1370, 720, 1.9], 1.5]]);
  const coins = t > coin + 0.35 ? 1 : 0;
  const Round = ({ n, a, b, children }: { n: number; a: number; b: number; children: React.ReactNode }) => <Beat t={t} a={a} b={b}><Txt x={120} y={250} size={46} color={SKY} weight={600} o={settle(t, a + 0.1, 0.5)}>Round {n}</Txt>{children}</Beat>;
  return (<>
    <Chapter t={t} a={D4[1]} b={kn - 0.12} n={4} icon={<Icon n="build" />} show="Build *the game*" at={bld - 0.05} gap={0.22} />
    <Beat t={t} a={kn - 0.1} b={get + 0.1} out={0.3}>
      <Cam c={track(t, [[0, [960, 540, 1.25]], [kn + 0.2, [960, 620, 1.9], 1.2]])}><Win t={t} a={kn - 0.1} w={1300} h={820} title="New chat"><div style={{ position: "absolute", left: 0, right: 0, top: 250, textAlign: "center", fontSize: 46, fontWeight: 560, letterSpacing: "-0.035em" }}>What are we making?</div><Composer t={t} x={220} y={430} w={860} text={typed("Build me the whole game", t, wr - 0.05, wr + 1.05)} ca press={bump(t, send - 0.1, 0.25)} /></Win></Cam>
      <Mouse t={t} a={kn + 0.6} keys={[[kn + 0.6, 1500, 1000], [send, at(track(t, [[0, [960, 620, 1.9]]]), 1346, 652)[0], at([960, 620, 1.9], 1346, 652)[1]]]} clicks={[send]} s={76} />
    </Beat>
    <Beat t={t} a={get} b={so - 0.15}>
      <Cam c={wall}>{Array.from({ length: COLS * ROWS }, (_, i) => { const cx = i % COLS, cy = Math.floor(i / COLS), a = get + 0.15 + (cx + cy) * 0.045 + ((i * 7) % 5) * 0.03, k = settle(t, a, 0.6), bad = BAD.some(([x, y]) => x === cx && y === cy), r = bad ? settle(t, brk + 0.35 + (cx % 3) * 0.12, 0.5) : 0; return t < a ? null : <div key={i} style={{ position: "absolute", left: 36 + cx * 132.6, top: 72 + cy * 135, width: 122, height: 124, borderRadius: 14, overflow: "hidden", opacity: k, transform: `scale(${lerp(0.8, 1, k)})`, boxShadow: r ? `0 0 0 ${5 * r}px ${RED}` : "0 10px 22px rgba(0,20,60,0.25)" }}><Img src={staticFile(`props/host/thumb/${String((i * 17) % 60).padStart(2, "0")}.webp`)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /></div>; })}</Cam>
      <Pill t={t} a={say("a hundred things at") + 0.1} b={brk - 0.1} x={960} y={540} size={64}>100 things at once</Pill>
      <Pill t={t} a={noi} x={960} y={540} size={64}>Where is the problem?</Pill>
    </Beat>
    <Beat t={t} a={so - 0.1} b={first - 0.25}><Say t={t} show="So we do it" p="so we do it" y={360} size={150} /><Say t={t} show="*in small rounds*" p="in small rounds" y={530} size={160} /></Beat>
    {t > first - 0.25 && t < ag - 0.2 && <>
      <Round n={1} a={first - 0.2} b={play - 0.25}>
        <Say t={t} on="blue" show="Only *the map*" a={first + 0.1} gap={0.3} x={120} align="left" y={320} size={116} />
        {([["One street", str], ["A little park", park]] as const).map(([s, a], i) => { const k = settle(t, a, 0.6); return <div key={s} style={{ position: "absolute", left: 122, top: 520 + i * 92, display: "flex", alignItems: "center", gap: 26, opacity: k, transform: `translateY(${(1 - k) * 24}px)`, fontFamily: SANS, color: "#fff", fontSize: 54, fontWeight: 620, letterSpacing: "-0.035em" }}><Tick s={56} k={settle(t, a + 0.25, 0.5)} c="#2b8cf5" />{s}</div>; })}
      </Round>
      <Round n={2} a={dog - 0.05} b={ag - 0.25}>
        <Say t={t} on="blue" show="Now *the dog*" p="for the dog" a={dog + 0.3} gap={0.26} x={120} align="left" y={320} size={116} />
        <Rise t={t} a={wn - 0.2} x={450} y={620} w={660} h={210} r={40} dy={60}><div style={{ position: "absolute", left: 44, top: 36, fontSize: 47, lineHeight: 1.4, fontWeight: 560, letterSpacing: "-0.035em", whiteSpace: "pre" }}>{typed("When I walk, he grows,\nand I get a coin.", t, wn - 0.05, coin + 0.9)}<Caret t={t} size={47} c={BLUE} /></div></Rise>
      </Round>
      {/* one card for the whole time: it opens to the full picture when he presses play */}
      {(() => { const k = settle(t, first - 0.05, 1), o = glide(t, ag - 0.25, ag + 0.05), l = lerp(880, 0, full), w = lerp(940, 1920, full), h = lerp(780, 1080, full); return <div style={{ position: "absolute", left: l, top: lerp(150, 0, full) + (1 - k) * 160, width: w, height: h, borderRadius: lerp(38, 0, full), overflow: "hidden", opacity: k * (1 - o), boxShadow: "0 60px 110px -20px rgba(0,16,60,0.55)", background: "#9fb27a" }}>
        {t < dog - 0.05 ? <Foot n="build" t={t} x={50} /> : <Foot n="grows" t={t} x={55} s={1 + 0.05 * (1 - settle(t, dog - 0.05, 0.6))} />}
        <Example o={1} x={34} y={h - 62} />
      </div>; })()}
      <Pill t={t} a={play + 0.25} b={see - 0.1} x={960} y={970} size={42} z={30}>Press Play and walk around</Pill><Pill t={t} a={see} b={dog - 0.5} x={960} y={970} size={42} z={30}><Tick s={48} k={settle(t, see + 0.4, 0.5)} />Everything works</Pill>
      {t > wn && <Pill t={t} a={coin + 0.35} b={ag - 0.3} x={1660} y={218} size={36} z={30}><span style={{ width: 34, height: 34, borderRadius: 40, background: "#f0b429", boxShadow: "inset 0 0 0 6px #d8961a", display: "block" }} />{coins} coin</Pill>}
    </>}
    <Beat t={t} a={ag - 0.2} b={hon - 0.2}><Foot n="grows" t={t} s={1.04} /><Example /></Beat>
    <Beat t={t} a={hon - 0.15} b={fun - 0.2}>
      <Say t={t} show="Be honest:" a={hon + 0.15} gap={0.8} y={270} size={140} out={dont - 0.15} /><Say t={t} show="Is it *fun?*" a={part - 0.35} gap={0.2} y={420} size={170} out={dont - 0.15} />
      {(["Not yet", "Yes"] as const).map((s, i) => { const k = settle(t, part + 0.15 + i * 0.1, 0.6) * (1 - glide(t, dont - 0.15, dont + 0.15)), on = i === 0 && t > part + 1.0; return k <= 0.002 ? null : <div key={s} style={{ position: "absolute", left: 960 + (i ? 30 : -370), top: 720, width: 340, height: 118, borderRadius: 40, background: on ? INK : "#fff", color: on ? "#fff" : INK, boxShadow: "0 24px 50px -16px rgba(20,30,70,0.28), 0 0 0 1px rgba(20,30,70,0.05)", display: "grid", placeItems: "center", fontFamily: SANS, fontSize: 48, fontWeight: 660, letterSpacing: "-0.035em", opacity: k, transform: `translateY(${(1 - k) * 40}px)` }}>{s}</div>; })}
      <Mouse t={t} a={part} b={dont - 0.1} keys={[[part, 1400, 1040], [part + 0.95, 830, 800]]} clicks={[part + 1.02]} s={74} />
      <Say t={t} show="Don’t add / *more stuff*" p="dont add more stuff" x={150} align="left" y={390} size={140} out={mk - 0.15} />
      {["Shop", "Trading", "Second map", "Pets"].map((s, i) => { const a = dont + 0.25 + i * 0.13, k = settle(t, a, 0.6) * (1 - glide(t, mk - 0.15, mk + 0.15)), x = glide(t, dont + 0.75 + i * 0.1, dont + 1.1 + i * 0.1); return t < a || k <= 0.002 ? null : <div key={s} style={{ position: "absolute", left: 1190, top: 266 + i * 144, width: 560, height: 118, borderRadius: 34, background: "#fff", boxShadow: "0 24px 50px -18px rgba(20,30,70,0.25), 0 0 0 1px rgba(20,30,70,0.04)", opacity: k * lerp(1, 0.55, x), transform: `translateY(${(1 - k) * 40}px)`, display: "flex", alignItems: "center", paddingLeft: 44, boxSizing: "border-box", fontFamily: SANS, fontSize: 48, fontWeight: 620, letterSpacing: "-0.035em", color: INK }}><span style={{ position: "relative" }}>{s}<span style={{ position: "absolute", left: -8, right: -8, top: "54%", height: 6, borderRadius: 6, background: INK, transform: `scaleX(${x})`, transformOrigin: "0 50%" }} /></span></div>; })}
      <Say t={t} show="Make *this part* better" p="make this part better" y={440} size={150} />
    </Beat>
    <Beat t={t} a={fun - 0.15} b={some - 0.2}>
      <Say t={t} show="A reason to / *come back*" p="a reason to come back" x={110} align="left" y={420} size={122} />
      <Txt x={112} y={330} size={46} color={SOFT} weight={600} o={settle(t, fun + 0.1, 0.5)}>When it is fun</Txt><Rise t={t} a={fun - 0.05} x={1345} y={540} w={1050} h={700} r={40} dy={200}>{t < nd - 0.12 ? <Foot n="grows" t={199.4 + (t - fun) * 1.1} x={56} /> : t < bc ? <Foot n="pals" t={t} x={52} s={1.05 - 0.05 * settle(t, nd - 0.12, 0.7)} /> : <Foot n="hookC" t={9 + t - bc} x={52} s={1.06 - 0.06 * settle(t, bc, 0.9)} />}</Rise>
      <Pill t={t} a={nd - 0.05} b={bc - 0.15} x={1345} y={815} size={40}>New dogs</Pill><Pill t={t} a={bc + 0.15} x={1345} y={815} size={40}>A bigger city</Pill>
    </Beat>
    <Beat t={t} a={some - 0.15} b={say("here for example the") - 0.12}><Say t={t} show="Something *will break*" a={say("something is going to")} gap={0.3} y={430} size={160} out={ever - 0.1} /><Say t={t} show="Happens to *everybody*" p="happens to everybody" y={430} size={150} /></Beat>
  </>);
}

/* ------------------------------------------------------------ the bug */
export function Bug({ t }: P) {
  const here = say("here for example the"), stuck = say("suddenly stuck in the"), code = say("you dont have to look"), two = say("you just tell claude"), s1 = say("what you see and"), s2 = say("what should happen instead"), wr = say("so i write the"), w1 = say("the dog sinks into"), w2 = say("he should stand on"), look = say("claude looks for the"), fix = say("fixes it and i"), hon = say("and honestly thats most"), play = say("you play you tell"), tell = say("you tell claude whats"), ag = say("and then you play");
  const k = glide(t, code - 0.35, code + 0.5), sg = settle(t, stuck, 0.7), send = look - 0.3;
  const cc = track(t, [[0, [960, 540, 1]], [w1 - 0.6, [960, 700, 1.62], 0.9], [send + 0.1, [960, 520, 1.45], 0.9]]);
  const m1 = typed("The dog sinks into the road.", t, w1 - 0.1, w1 + 1.5), m2 = typed(" He should stand on top of it.", t, w2 - 0.1, w2 + 1.6);
  const ph = t < tell - 0.1 ? 0 : t < ag - 0.05 ? glide(t, tell - 0.1, tell + 0.45) : 1 + glide(t, ag - 0.05, ag + 0.5) * 2, R = 300, act = t < play - 0.1 ? -1 : t < tell + 0.2 ? 0 : t < ag + 0.35 ? 1 : 0;
  return (<>
    {t > here - 0.1 && t < wr + 0.2 && <Beat t={t} a={here - 0.1} b={wr - 0.2}>
      <div style={{ position: "absolute", left: lerp(0, 900, k), top: lerp(0, 150, k), width: lerp(1920, 920, k), height: lerp(1080, 780, k), borderRadius: 38 * k, overflow: "hidden", boxShadow: "0 60px 110px -20px rgba(0,16,60,0.55)" }}>
        <Foot n="bug" t={t} x={lerp(60, 80, k)} s={1.05 - 0.05 * settle(t, here - 0.1, 1)} /><Example x={34} y={lerp(1004, 716, k)} />
      </div>
      {sg > 0 && k < 1 && <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: 1 - clamp(k * 3) }}><ellipse cx={1310} cy={745} rx={430} ry={205} fill="none" stroke={RED} strokeWidth={13} strokeLinecap="round" pathLength={1} strokeDasharray="1 2" strokeDashoffset={1 - glide(t, stuck, stuck + 0.6)} transform="rotate(-3 1310 745)" /></svg>}
      <Pill t={t} a={stuck + 0.5} b={code - 0.5} x={1310} y={480} size={44} c={RED} color="#fff">Stuck in the road</Pill>
      <Say t={t} on="blue" show="Ignore / *the code*" a={code + 0.3} gap={0.25} x={120} align="left" y={410} size={140} out={two - 0.15} />
      <Say t={t} on="blue" show="Tell Claude *two things*" p="tell claude two things" x={120} align="left" y={230} size={68} />
      {([["1", "What you see", s1], ["2", "What should / happen", s2]] as const).map(([n, s, a], i) => <div key={n}><Txt x={120} y={392 + i * 190} size={104} color={SKY} weight={780} o={settle(t, a - 0.1, 0.4)} style={{ letterSpacing: "-0.05em" }}>{n}</Txt><Say t={t} on="blue" show={s} a={a} gap={0.14} x={214} align="left" y={i ? 588 : 414} size={84} /></div>)}
    </Beat>}
    <Beat t={t} a={wr - 0.15} b={fix + 0.75}>
      <Cam c={cc}><Win t={t} a={wr - 0.15} w={1500} h={900} title="Dog game">
        <div style={{ position: "absolute", left: 300, width: 900, top: 150 }}>
          <Ai>The dog is in. Press Play and take him for a walk.</Ai>
          {t > send && <><In t={t} a={send} style={{ marginTop: 34 }}><Me><span style={{ display: "block", width: 470 }}>The dog sinks into the road. He should stand on top of it.</span></Me></In>
            <In t={t} a={look} style={{ marginTop: 34 }}><Ai>Looking for the problem…</Ai></In>
            <In t={t} a={fix - 0.05} style={{ marginTop: 22, display: "flex", gap: 14, alignItems: "center", fontSize: 27, fontWeight: 640, letterSpacing: "-0.02em", paddingLeft: 33 }}><Tick s={36} k={settle(t, fix, 0.5)} />Fixed. Play it again.</In></>}
        </div>
        <Composer t={t} x={300} y={732} w={900} text={t < send ? m1 + m2 : ""} ca={t < send} press={bump(t, send - 0.12, 0.24)} />
      </Win></Cam>
      <Pill t={t} a={w1 + 0.5} b={w2 - 0.1} x={960} y={230} size={42}><b style={{ color: BLUE }}>1</b>What you see</Pill><Pill t={t} a={w2 + 0.4} b={send - 0.1} x={960} y={230} size={42}><b style={{ color: BLUE }}>2</b>What should happen</Pill>
      <Mouse t={t} a={wr + 0.2} keys={[[wr + 0.2, 1650, 1000], [send, at([960, 700, 1.62], 1365, 914)[0], at([960, 700, 1.62], 1365, 914)[1]]]} clicks={[send]} b={send + 1} s={72} />
    </Beat>
    <Beat t={t} a={fix + 0.7} b={hon - 0.15}><Foot n="fixed" t={t + 0.05} s={1.05 - 0.05 * settle(t, fix + 0.7, 1)} /><Example /></Beat>
    <Beat t={t} a={hon - 0.1} b={say("okay last step and") - 0.15}>
      <Say t={t} show="That’s most of *the work*" p="thats most of the work" y={440} size={140} out={play - 0.2} />
      {t > play - 0.2 && <>
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}><circle cx={960} cy={540} r={R} fill="none" stroke="#e1e6f0" strokeWidth={16} opacity={settle(t, play - 0.15, 0.6)} /><circle cx={960} cy={540} r={R} fill="none" stroke={BLUE} strokeWidth={16} strokeLinecap="round" pathLength={360} strokeDasharray={`${Math.max(0.01, ph * 120)} 720`} transform="rotate(-90 960 540)" opacity={ph > 0 ? 1 : 0} /></svg>
        {([["play", "You play"], ["speak", "You tell Claude"], ["build", "Claude fixes it"]] as const).map(([n, l], i) => { const q = settle(t, play - 0.12 + i * 0.1, 0.6), x = 960 + R * Math.cos(((-90 + i * 120) * Math.PI) / 180), y = 540 + R * Math.sin(((-90 + i * 120) * Math.PI) / 180), on = i === act; return <div key={n} style={{ position: "absolute", inset: 0, opacity: q, transform: `translateY(${(1 - q) * 40}px)` }}><Tile n={n} x={x} y={y} s={170} look={on ? "blue" : "white"} /><Txt x={i === 1 ? x + 125 : i === 2 ? x - 725 : x + 125} w={600} align={i === 2 ? "right" : "left"} y={y - 34} size={54} weight={700} style={{ letterSpacing: "-0.04em" }}>{l}</Txt></div>; })}
      </>}
    </Beat>
  </>);
}

/* ------------------------------------------------------------ step 5 */
const LS = say("okay last step and");
export const D5 = [LS + 0.95, LS + 1.75] as const;
export const FiveStrip = ({ t }: P) => <Strip t={t} a={LS - 0.12} z0={D5[0]} z1={D5[1]} done={4}><Say t={t} show="Last *step*" p="last step" y={190} size={140} /></Strip>;
export function StepFive({ t }: P) {
  const bef = say("before you publish ask"), snd = say("a little sound and"), pop = say("and a pop when", 2), get = say("when you get a"), sou = say("it sounds like nothing"), feel = say("makes the game feel"), mk = say("and make sure that"), cool = say("something cool happens in"), ten = say("first ten seconds"), bor = say("if its boring at"), lv = say("people just leave"), hap = say("when youre happy with"), fil = say("click on file then"), pub = say("then publish to roblox"), rob = say("roblox asks you a"), send = say("you can send it"), fr = say("to a friend"), th = say("and when they play"), dh = say("dont help them just"), jw = say("just watch"), stk = say("wherever they get stuck"), nx = say("the next thing you"), end = say("so thats it");
  const cs = track(t, [[0, [960, 540, 0.94]], [fil - 0.5, [640, 350, 1.55], 0.95]]), S = (x: number, y: number) => at(cs, x, y);
  const ps = 0.9, L = 960 - 630 * ps, T = 540 - 546 * ps, pc = track(t, [[0, [960, 540, 0.98]], [rob - 0.2, [1060, 480, 1.3], 1.0], [send - 0.3, [1060, 430, 1.4], 0.9]]), Q = (x: number, y: number) => at(pc, L + x * ps, T + y * ps), cont = Q(1117, 579), inv = Q(1139, 457);
  const pl = clamp((t - ten + 0.4) / 2.3), dull = glide(t, bor - 0.1, bor + 0.4);
  return (<>
    <Chapter t={t} a={D5[1]} b={snd - 0.45} n={5} icon={<Icon n="publish" />} show="Polish *and publish*" at={bef - 0.35} gap={0.16} />
    <Beat t={t} a={snd - 0.4} b={mk - 0.2}>
      <Say t={t} on="blue" show="A sound" p="little sound" x={120} align="left" y={400} size={136} out={sou - 0.15} /><Say t={t} on="blue" show="*and a pop*" p="and a pop" x={120} align="left" y={550} size={136} out={sou - 0.15} />
      <Say t={t} on="blue" show="Feels *so / much better*" a={feel + 0.1} gap={0.24} x={120} align="left" y={410} size={136} />
      <Rise t={t} a={snd - 0.4} x={1400} y={540} w={880} h={780} r={40} dy={200}><Foot n="coin" t={t} x={56} />{t > pop && (() => { const u = (t - pop + 0.05) % 1.55, f = settle(u, 0.1, 0.7); return <div style={{ position: "absolute", left: 640, top: 170 - 60 * f, fontSize: 84, fontWeight: 800, letterSpacing: "-0.05em", color: "#fff", textShadow: "0 6px 24px rgba(0,0,0,0.45)", opacity: u > 0.1 ? 1 - glide(u, 0.75, 1.15) : 0, transform: `scale(${lerp(0.6, 1, f)})` }}>+1</div>; })()}<Example x={34} y={716} /></Rise>
    </Beat>
    <Beat t={t} a={mk - 0.15} b={hap - 0.2}>
      <Say t={t} show="The first *10 seconds*" p="first ten seconds" a={cool + 0.1} gap={0.28} y={140} size={140} out={bor - 0.15} /><Say t={t} show="Boring start? *They leave*" a={bor + 0.15} gap={0.38} y={140} size={136} />
      {[0, 1, 2, 3, 4].map((i) => { const a = mk - 0.05 + i * 0.09, k = settle(t, a, 0.8), go = glide(t, lv - 0.15 + i * 0.07, lv + 0.5 + i * 0.07); const f: [string, number][] = [["hookA", 1.2], ["hookA", 4.0], ["hookB", 4.7], ["hookB", 5.6], ["hookC", 9]]; return t < a ? null : <div key={i} style={{ position: "absolute", left: 110 + i * 344, top: 430 + (1 - k) * 160 + go * 40, width: 324, height: 300, borderRadius: 26, overflow: "hidden", opacity: clamp(k * 2) * (1 - 0.75 * go), boxShadow: "0 30px 60px -20px rgba(20,30,70,0.35)", background: "#c9cdd6" }}><Foot n={f[i][0]} t={f[i][1]} x={i < 2 ? 40 : 52} />{dull > 0 && <div style={{ position: "absolute", inset: 0, background: "#d4d7df", opacity: dull, display: "grid", placeItems: "center", color: "#a0a5b3" }}><svg width={90} height={90} viewBox="0 0 24 24" fill="none" stroke="#a0a5b3" strokeWidth={1.6} strokeLinecap="round"><circle cx={12} cy={12} r={9} /><path d="M8.500 15.500h7M9 9.500v.6M15 9.500v.6" /></svg></div>}</div>; })}
      <div style={{ position: "absolute", left: 110, top: 800, width: 1700, height: 12, borderRadius: 12, background: "#e1e5ee", opacity: settle(t, mk + 0.3, 0.5) }}><div style={{ position: "absolute", inset: 0, borderRadius: 12, background: BLUE, transform: `scaleX(${pl})`, transformOrigin: "0 50%" }} /><div style={{ position: "absolute", left: 1700 * pl - 21, top: -15, width: 42, height: 42, borderRadius: 42, background: "#fff", boxShadow: `inset 0 0 0 10px ${BLUE}, 0 6px 16px rgba(10,60,160,0.3)` }} /></div>
      <Txt x={110} y={846} size={40} color={SOFT} o={settle(t, mk + 0.3, 0.5)}>0 s</Txt><Txt x={1510} w={300} align="right" y={846} size={40} color={SOFT} o={settle(t, mk + 0.3, 0.5)}>10 s</Txt>
    </Beat>
    <Beat t={t} a={hap - 0.15} b={rob - 0.35}>
      <Cam c={cs}><Rise t={t} a={hap - 0.15} x={960} y={540} w={1760} h={1060} r={22} dy={700} c="#191a1f"><div style={{ position: "absolute", left: 24, top: 0, height: 60, display: "flex", alignItems: "center", gap: 8, color: "#fff", fontSize: 29, fontWeight: 520, letterSpacing: "-0.015em" }}>{["File", "Edit", "View", "Window"].map((n, i) => <span key={n} style={{ padding: "5px 18px 7px", borderRadius: 9, background: i === 0 && t > fil + 0.62 ? "#3a6cf0" : "transparent" }}>{n}</span>)}</div><Real n="real/toolbar.png" x={0} y={60} w={1760} h={124.7} /><div style={{ position: "absolute", left: 0, right: 0, top: 185, bottom: 0, overflow: "hidden" }}><Real n="real/street.jpg" x={0} y={-60} w={1760} h={990} /></div></Rise>
        {t > fil + 0.66 && <In t={t} a={fil + 0.66} dy={-10} style={{ position: "absolute", left: 104, top: 72, width: 460, borderRadius: 16, background: "#30323c", boxShadow: "0 40px 80px rgba(0,0,0,0.5)", color: "#fff", fontFamily: SANS, fontSize: 34, fontWeight: 500, letterSpacing: "-0.02em", padding: 10 }}>{["Save to File", "Save to Roblox", "Publish to Roblox"].map((n, i) => <div key={n} style={{ padding: "12px 22px 14px", borderRadius: 11, background: i === 2 && t > pub + 0.3 ? "#3a6cf0" : "transparent" }}>{n}</div>)}</In>}</Cam>
      <Mouse t={t} a={hap + 0.4} keys={[[hap + 0.4, 1300, 960], [fil + 0.5, S(136, 42)[0], S(136, 42)[1]], [pub + 0.4, S(380, 238)[0], S(380, 238)[1]]]} clicks={[fil + 0.6, pub + 0.75]} s={70} /><Docs t={t} a={hap + 0.6} b={fil - 0.4} />
    </Beat>
    <Beat t={t} a={rob - 0.3} b={th - 0.15}>
      <Cam c={pc}><Card x={960} y={540} w={1260 * ps} h={1092 * ps} r={26} c="#191a1f" k={lerp(0.94, 1, settle(t, rob - 0.3, 0.7))}><Real n="real/publish.png" x={0} y={0} w={1260 * ps} h={1092 * ps} /></Card></Cam>
      <Mouse t={t} a={rob - 0.3} keys={[[rob - 0.3, 700, 900], [rob + 0.65, cont[0], cont[1]], [fr - 0.15, inv[0], inv[1]]]} clicks={[rob + 0.75, fr - 0.05]} s={70} />
      <Pill t={t} a={rob + 0.8} b={send - 0.25} x={960} y={960} size={42}>A few questions about your game</Pill><Pill t={t} a={fr - 0.1} x={960} y={960} size={42}>Invite one friend</Pill>
    </Beat>
    <Beat t={t} a={th - 0.1} b={end - 0.2}>
      <Say t={t} on="blue" show="Don’t help." p="dont help" x={120} align="left" y={400} size={126} out={stk - 0.2} /><Say t={t} on="blue" show="*Just watch*" p="just watch" x={120} align="left" y={545} size={126} out={stk - 0.2} />
      <Say t={t} on="blue" show="Stuck here?" a={stk + 0.3} gap={0.35} x={120} align="left" y={400} size={126} /><Say t={t} on="blue" show="*Fix that next*" a={nx - 0.1} gap={0.26} x={120} align="left" y={545} size={126} />
      <Rise t={t} a={th - 0.1} x={1400} y={540} w={880} h={780} r={40} dy={200}><Foot n="friend" t={t} x={52} /><Example x={34} y={716} /></Rise>
      <Txt x={122} y={300} size={46} color={SKY} weight={600} o={settle(t, th, 0.5) * (1 - glide(t, dh - 0.2, dh))}>Your friend plays</Txt>
    </Beat>
  </>);
}
/* ------------------------------------------------------------ the ending */
export const DURATION = LAST + 8.6;
export function Ending({ t }: P) {
  const it = say("so thats it"), how = say("thats how you make"), sk = say("the skill is the"), fl = say("first link in the", 0, 2), al = say("and it also puts"), tell = say("and tell me in"), game = say("what game you want"), may = say("because maybe well use"), rm = say("okay i think i"), hold = LAST + 0.25, k = settle(t, hold, 1.1);
  return (<>
    {t > it - 0.15 && <Beat t={t} a={it - 0.15} b={sk - 0.15}><Strip t={t} a={it - 0.15} done={5}><Say t={t} show="That’s *it*" p="thats it" y={190} size={150} out={how - 0.1} /><Say t={t} show="A Roblox game *with Claude*" a={say("a roblox game with")} gap={0.2} y={200} size={124} /></Strip></Beat>}
    <Beat t={t} a={sk - 0.1} b={tell - 0.2}>
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${(1 - settle(t, sk - 0.1, 0.9)) * 120}px)`, opacity: settle(t, sk - 0.1, 0.4) }}><File x={500} y={540} h={560} rot={-4} /></div>
      <Say t={t} on="blue" show="The free skill" a={sk} gap={0.16} x={860} align="left" y={330} size={130} /><Say t={t} on="blue" show="*first link below*" a={fl} gap={0.22} x={860} align="left" y={480} size={130} />
      {t > al - 0.1 && (() => { const q = settle(t, al, 0.7); return <div style={{ position: "absolute", left: 862, top: 690, display: "flex", alignItems: "center", gap: 28, opacity: q, transform: `translateY(${(1 - q) * 40}px)`, fontFamily: SANS, color: "#fff", fontSize: 56, fontWeight: 620, letterSpacing: "-0.035em" }}><span>+</span><Mark w={86} /><span>Risebrick waitlist</span></div>; })()}
    </Beat>
    <Beat t={t} a={tell - 0.15} b={rm - 0.55}>
      <Say t={t} show="What game do / *you want to make?*" a={game - 0.2} gap={0.2} y={230} size={140} />
      <Rise t={t} a={tell + 0.3} x={960} y={720} w={1240} h={170} r={85} dy={160}><div style={{ position: "absolute", left: 36, top: 35, width: 100, height: 100, borderRadius: 100, background: "linear-gradient(#5aa9ff, #0a6fe0)" }} /><div style={{ position: "absolute", left: 176, top: 0, bottom: 0, display: "flex", alignItems: "center", fontSize: 50, fontWeight: 520, letterSpacing: "-0.03em", color: t > game + 0.6 ? INK : "#a3a8b6" }}><span>{t > game + 0.6 ? typed("I want a game where you…", t, game + 0.6, may - 0.1) : "Add a comment"}{t > game + 0.5 && <Caret t={t} size={50} c={BLUE} />}</span></div></Rise>
      <Pill t={t} a={may + 0.2} x={960} y={900} size={42}>Maybe it’s in the next video</Pill>
    </Beat>
    {t > rm - 0.6 && t < hold + 1.2 && <div style={{ position: "absolute", inset: 0, isolation: "isolate" }}><Foot n="room3" t={t} s={1.05 - 0.05 * settle(t, rm - 0.6, 1.4)} /><Example /></div>}
    {/* calm last seconds: middle and corners stay free for YouTube's own end screen */}
    {t > hold && <div style={{ position: "absolute", inset: 0, opacity: k }}><Bg s="blue" />
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${(1 - k) * 40}px)` }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 380, display: "flex", justifyContent: "center", alignItems: "center", gap: 40 }}><Mark w={190} /><Word size={172} /></div>
        <Txt x={460} w={1000} y={590} align="center" size={56} color={SKY} weight={600}>Coming soon</Txt>
      </div>
      <Pill t={t} a={hold + 0.9} x={960} y={790} size={40}>Free skill: first link in the description</Pill>
    </div>}
  </>);
}
