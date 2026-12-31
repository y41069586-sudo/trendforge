/** Hook, Risebrick shot, step 1 and step 2 */
import { Img, staticFile } from "remotion";
import { B, BG, BLUE, Badge, Bubble, Card, Caret, Composer, Corner, Example, Halo, INK, LIME, Leash, Mark, Mid, NIGHT, Page, Plate, Pointer, Pup, Reveal, Ring, S, SHADE, SOFT, Say, Scene, SkillFile, Sky, Tick, Toggle, Toy, Txt, Win, Word, bump, clamp, end, glide, lerp, say, settle, shot, spring, track, typed } from "./kit";

type P = { t: number };
export const T1 = say("right now that takes"), T_FREE = say("so today ill"), S1 = say("step one"), S2 = say("step two"), S3 = say("step three");
export const R_CHAIR = say("and hes a chair now") - 0.05, R_CAR = say("and hes a car") - 0.05;
/** the next step opens out of the ??? tag */
export const OPEN = [1760, 1000, 200, 80];

/* ------------------------------------------------------------ hook */
export function Hook({ t }: P) {
  const whole = say("thats a whole roblox game"), can = say("and claude can build it"), code = say("without you writing"), watch = say("watch the dog"), grow = say("he grows with every step");
  if (t > T1 + 0.6) return null;
  const l1 = "You walk a dog.", l2 = "And every walk makes him bigger.", a2 = say("and every walk"), n1 = typed(l1, t, 0.02, say("walk a dog", 2) + 0.18), n2 = typed(l2, t, a2, end("makes him bigger"));
  // the typed sentence folds into the text field of a chat, gets sent, and the street grows
  const f = glide(t, whole + 0.1, whole + 0.75), sent = can + 0.02, up = glide(t, sent + 0.1, sent + 0.5), sh = glide(t, T1 - 0.35, T1 + 0.25), H = 122, w = lerp(1920, 330, sh), h = lerp(1080, 470, sh);
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 5 }}>
      <div style={{ position: "absolute", left: 960 - w / 2, top: 540 + 40 * sh - h / 2, width: w, height: h, borderRadius: 44 * sh, overflow: "hidden", opacity: 1 - glide(t, T1 + 0.25, T1 + 0.4) }}>
        <div style={{ position: "absolute", left: (w - 1920) / 2, top: (h - 1080) / 2, width: 1920, height: 1080, transform: `scale(${lerp(1, 0.44, sh)})` }}>
          <Sky t={t} n={6} v={22} /><Plate t={t} a={0} b={T1 + 0.45} />
          {t < sent + 0.6 && <>
            <div style={{ position: "absolute", left: 0, right: 0, top: 50, textAlign: "center", fontWeight: 700, fontSize: H, lineHeight: `${H * 1.1}px`, letterSpacing: "-0.055em", color: INK, whiteSpace: "nowrap", opacity: 1 - clamp(f * 2.6), transform: `scale(${lerp(1, 0.6, f)})`, transformOrigin: "50% 60%" }}>
              {[n1, n2].map((s, i) => <div key={i} style={{ height: H * 1.1 }}>{s}{((i === 0 && t < a2 - 0.05) || (i === 1 && t >= a2 - 0.05)) && <Caret t={t} size={H} />}</div>)}
            </div>
            {f > 0.02 && <div style={{ transform: `translateY(${-420 * up}px)`, opacity: 1 - up }}><Composer t={t} x={960} y={170} w={lerp(1500, 1720, f)} h={170} s={`${l1} ${l2}`} size={66} o={clamp(f * 2 - 0.5)} k={lerp(0.9, 1, f)} press={bump(t, sent - 0.08, 0.26)} /></div>}
            <Pointer x={lerp(1760, 1650, glide(t, can - 0.8, sent - 0.08))} y={lerp(620, 178, glide(t, can - 0.8, sent - 0.08)) - 420 * up} k={t > can - 0.8 ? 1 - up : 0} press={bump(t, sent - 0.08, 0.26)} />
          </>}
          <Say t={t} show="Claude builds it." a={can + 0.52} gap={0.17} y={52} size={180} out={code - 0.12} />
          <Say t={t} show="*No* code." a={code + 0.02} gap={0.62} y={52} size={180} out={watch - 0.2} />
          {[[watch, grow - 0.12, 780, "Watch the dog."], [grow, 1e9, 1290, "He grows with every step."]].map((q, i) => { const [a, b, w, s] = q as [number, number, number, string], k = Math.min(spring(t, a - 0.06, 12, 10), 1 - glide(t, b, b + 0.2)); return <Card key={i} x={960} y={968} w={w} h={156} r={54} k={k}><Mid style={{ fontSize: 100 }}>{s}</Mid></Card>; })}
          <Example t={t} a={0.02} b={T1 - 0.1} y={t > watch - 0.2 ? 44 : 978} />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ risebrick */
const CARDS = [["Skill", "#ffe7a6"], ["Idea", "#c3e4ff"], ["Connect", "#ffd5b8"], ["Build", "#cdeed0"], ["Publish", "#fff3dc"]] as const;
const Art = ({ i, t }: { i: number; t: number }) => i === 0 ? <SkillFile x={165} y={222} h={236} /> : i === 1 ? <Toy t={t} n="gift" x={165} y={330} h={196} /> : i === 2 ? <Toy t={t} n="hand" x={165} y={334} h={222} rot={8 * Math.sin(t * 6)} /> : i === 3 ? <Toy t={t} n="land" x={165} y={330} h={196} shadow={0.1} /> : <Toy t={t} n="friendyay" x={165} y={334} h={232} />;
/** the prompt box of Risebrick; the dog walks on it and grows while his sentence is typed */
export function RiseBox({ t, x, y, k = 1, soon, from = 1e9, w = 1420 }: { t: number; x: number; y: number; k?: number; soon: number; from?: number; w?: number }) {
  const ask = "Walk a dog. He gets bigger.", s = spring(t, soon, 8, 5), h = 430, sw = 7 * Math.exp(-1.6 * Math.max(0, t - soon)) * Math.sin(7.5 * (t - soon)), g = [0.45, 0.62, 0.79].reduce((q, d) => q + spring(t, from + d, 12, 9) / 3, 0), dh = lerp(150, 330, g);
  return (
    <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, transform: `scale(${k})` }}>
      <Pup t={t} x={lerp(280, 330, g) + 14 * Math.sin(t)} y={14} h={dh} shadow={0} k={spring(t, from - 0.1, 11, 8)} />
      <Leash d={`M${lerp(292, 380, g)} ${14 - dh * 0.62}C${w * 0.42} ${-20 - dh * 0.1} ${w * 0.5} ${-150} ${w * 0.66} ${-10}`} k={settle(t, from + 0.1, 0.7)} w={13} c={LIME} />
      {s > 0.002 && (
        <div style={{ position: "absolute", left: w / 2 - 250, top: h - 24, width: 500, height: 210, transformOrigin: "50% 0", transform: `translateY(${-150 * (1 - clamp(s))}px) rotate(${sw}deg)` }}>
          {[96, 392].map((l) => <div key={l} style={{ position: "absolute", left: l, top: 0, width: 12, height: 92, borderRadius: 6, background: LIME }} />)}
          <div style={{ position: "absolute", left: 0, right: 0, top: 80, height: 124, borderRadius: 40, background: "#fff" }}><Mid style={{ fontSize: 74 }}>Coming soon</Mid></div>
        </div>
      )}
      <div style={{ position: "absolute", inset: 0, borderRadius: 70, background: "#1d2650", boxShadow: "0 60px 110px -40px rgba(0,0,0,0.7), inset 0 2px 0 rgba(255,255,255,0.14)", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 64, top: 48, display: "flex", alignItems: "center", gap: 28 }}><Mark w={128} id="big" /><Word size={104} /></div>
        <div style={{ position: "absolute", left: 40, right: 40, bottom: 40, height: 172, borderRadius: 52, background: "#fff", display: "flex", alignItems: "center", paddingLeft: 52, fontWeight: 640, fontSize: 84, letterSpacing: "-0.045em", color: INK, whiteSpace: "nowrap" }}><span>{typed(ask, t, from, from + 0.95)}<Caret t={t} size={82} /></span>
          <div style={{ position: "absolute", right: 28, top: 28, width: 116, height: 116, borderRadius: 38, background: LIME, display: "grid", placeItems: "center", transform: `scale(${1 - 0.14 * bump(t, from + 1.05, 0.3)})` }}><svg width={62} height={62} viewBox="0 0 24 24" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="M12 20V5M5 11.500 12 4.500l7 7" /></svg></div></div>
      </div>
    </div>
  );
}
export function Rise({ t }: P) {
  const five = say("that takes five steps", 2), tool = say("were building a tool"), name = say("called risebrick", 1), one = say("turns them into one", 3), soon = say("its not out yet") + 0.12, free = say("the free way");
  if (t < T1 - 0.4 || t > S1 + 0.4) return null;
  const pull = glide(t, name - 0.62, name + 0.02), hit = spring(t, name - 0.04, 9, 7), lv = glide(t, T_FREE + 0.35, free + 0.15), fk = spring(t, free - 0.3, 10, 8);
  return (
    <div style={{ position: "absolute", inset: 0, background: NIGHT, zIndex: 4, overflow: "hidden" }}>
      <Halo x={960} y={560} r={620} c="#17204a" k={0.86 + 0.14 * settle(t, T1, 1.4) + 0.05 * bump(t, name, 0.5)} />
      <Say t={t} show="Five steps." a={five} gap={0.3} y={92} size={170} color="#fff" out={tool + 0.25} />
      {t < name + 0.1 && CARDS.map(([n, c], i) => {
        const k = i === 2 ? spring(t, T1 + 0.2, 11, 9) : spring(t, five + i * 0.09 - 0.05, 11, 8), dx = (i - 2) * 362, wind = 1 + 0.1 * bump(t, name - 1.0, 0.5);
        return (
          <Card key={n} x={960 + dx * wind * (1 - pull)} y={lerp(620 + 700 * (i === 2 ? 0 : 1 - Math.min(1, k)), 540, pull) + 8 * Math.sin(t * 2 + i)} w={330} h={470} c={c} k={clamp(k) * lerp(1, 0.5, pull)} rot={(i - 2) * 2.2 * (1 + 3 * pull)} z={5 - Math.abs(i - 2)}>
            <Art i={i} t={t} /><Txt x={0} y={376} w={330} align="center" size={62}>{n}</Txt>
          </Card>);
      })}
      {t > name - 0.05 && <div style={{ position: "absolute", inset: 0, transform: `translateY(${-1150 * lv}px)` }}><RiseBox t={t} x={960} y={600} k={lerp(0.55, 1, hit)} soon={soon} from={one - 0.75} /></div>}
      {t > free - 0.3 && <><Say t={t} show="The *free* way." p="the free way" y={110} size={180} color="#fff" line={LIME} out={S1 - 0.28} /><SkillFile x={960} y={650} h={600} k={clamp(fk) * (1 - glide(t, S1 - 0.35, S1 - 0.05))} rot={-4 + 3 * Math.sin(t * 2)} /></>}
    </div>
  );
}

/* ------------------------------------------------------------ step 1 */
export function StepOne({ t }: P) {
  const a0 = S1 - 0.2, get = say("get the free skill"), teach = say("it teaches claude"), piece = say("piece by piece"), link = say("its the first link"), mail = say("your email gets you"), file = say("gets you the file", 3), spot = say("and a spot on"), unzip = say("dont unzip it"), inn = say("in claude open"), cus = say("customize"), ski = say("then skills", 1), up = say("and upload it", 1), done = say("done");
  // the real sign-up page, seen closer and closer
  const z = glide(t, mail - 0.45, mail + 0.35), sc = lerp(1.18, 1.95, z), fx = lerp(720, 428, z), fy = lerp(372, 508, z), em = "you@example.com", chk = file - 0.38, clk = file + 0.05, out = spring(t, clk + 0.1, 9, 7);
  const drop = up + 0.5, on = settle(t, drop + 0.1, 0.5), g = glide(t, up - 0.35, drop), nav = (y: number, n: string, hit: boolean) => <div style={{ position: "absolute", left: 28, top: y, width: 384, height: 88, borderRadius: 26, background: hit ? "#e7ecff" : "transparent", display: "flex", alignItems: "center", paddingLeft: 30, boxSizing: "border-box", fontSize: 50, fontWeight: hit ? 700 : 560, letterSpacing: "-0.04em", color: hit ? BLUE : INK }}>{n}</div>;
  return (
    <Scene t={t} a={S1 - 0.42} b={S2 + 0.4} c={BG.one} from={[960, 650, 300, 480]} z={6}>
      <Page t={t} a={a0 + 0.9} b={teach - 0.1}>
        <Say t={t} show="Get the / *free* skill." a={get} gap={0.16} x={150} align="left" y={330} size={210} />
        <Halo x={1360} y={560} r={420} k={spring(t, get - 0.3, 9, 7)} /><SkillFile x={1360} y={560} h={640} rot={5 + 2 * Math.sin(t * 1.8)} k={lerp(0.7, 1, spring(t, get - 0.25, 9, 7))} />
      </Page>
      <Page t={t} a={teach - 0.1} b={link - 0.3}>
        {/* the map of step 4, built piece by piece */}
        <Card x={1200} y={575} w={1200} h={780} r={56} c="#bfe2ff"><Sky t={t} n={3} />
          <Img src={shot(track(t, [[0, [say("round one") + 0.7]]])[0] + 0.0 + (t < piece - 0.35 ? 1.45 * clamp((t - teach) / 1.4) * 1.9 : lerp(2.75, 26.2, clamp((t - piece + 0.35) / 1.5) ** 1.5)))} style={{ position: "absolute", width: 1480, left: -140, top: 20, maxWidth: "none" }} /></Card>
        <Leash d="M330 690C420 860 520 820 640 660" k={settle(t, teach + 0.2, 0.7)} /><SkillFile x={300} y={560} h={440} rot={-5} />
        <Say t={t} show="Piece by piece." y={36} size={130} x={1200} /><Example t={t} a={teach} b={link - 0.2} x={640} y={868} />
      </Page>
      <Page t={t} a={link - 0.3} b={unzip - 0.15}>
        <Win x={1030} y={548} w={1620} h={980} bar={132} k={1} title={<span style={{ display: "flex", alignItems: "center", background: "#fff", borderRadius: 40, padding: "6px 44px 14px", fontSize: 84, fontWeight: 700, letterSpacing: "-0.05em", marginLeft: 12 }}>{typed("risebrick.com/skill", t, link, link + 0.75)}{t < link + 1 && <Caret t={t} size={74} />}</span>}>
          <div style={{ position: "absolute", width: 1440, height: 810, transformOrigin: "0 0", transform: `translate(${810 - fx * sc}px, ${424 - fy * sc}px) scale(${sc})` }}>
            <Img src={staticFile(`props/dog/page${t > chk ? 1 : 0}.jpg`)} style={{ width: 1440, height: 810, display: "block", maxWidth: "none" }} />
            {t > mail - 0.15 && <div style={{ position: "absolute", left: 152, top: 514, width: 398, height: 52, borderRadius: 14, background: "#fff", display: "flex", alignItems: "center", paddingLeft: 18, boxSizing: "border-box", fontSize: 21, color: INK }}>{typed(em, t, mail - 0.15, mail + 0.45)}<Caret t={t} size={21} on={t < chk} /></div>}
          </div>
        </Win>
        <Pointer x={track(t, [[0, [1720]], [mail - 0.1, [1030]], [chk - 0.3, [460]], [clk - 0.3, [1340]]], 0.32)[0]} y={track(t, [[0, [1010]], [mail - 0.1, [650]], [chk - 0.3, [800]], [clk - 0.3, [660]]], 0.32)[0]} k={clamp((t - mail + 0.4) * 4)} press={bump(t, chk - 0.06, 0.24) + bump(t, clk - 0.06, 0.24)} />
        <SkillFile x={1500} y={lerp(720, 520, clamp(out))} h={520} k={out} rot={lerp(-24, 6, clamp(out))} />
        <Card x={400} y={960} w={360} h={112} r={40} c={INK} k={spring(t, link + 0.9, 11, 8)}><Mid style={{ color: "#fff", fontSize: 64 }}>Free, 18+</Mid></Card>
        <Card x={1060} y={960} w={840} h={128} r={48} k={spring(t, spot + 0.12, 11, 8)}><Mid style={{ fontSize: 66, gap: 24 }}><Tick size={68} k={spring(t, spot + 0.3)} />You’re on the waitlist</Mid></Card>
      </Page>
      <Page t={t} a={unzip - 0.15} b={inn - 0.2}>
        <Say t={t} show="*Don’t* / unzip it." a={unzip} gap={0.22} x={150} align="left" y={330} size={210} />
        <Halo x={1360} y={560} r={420} /><SkillFile x={1360} y={560} h={640} rot={4 + 7 * bump(t, unzip + 0.28, 0.16) - 5 * bump(t, unzip + 0.44, 0.16)} tie={settle(t, unzip + 0.05, 0.7)} />
      </Page>
      <Page t={t} a={inn - 0.2} b={99}>
        <Win x={1030} y={540} w={1600} h={900} title="Claude" bar={92}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 440, background: "#f6f3ea", borderRight: "2px solid #ebe6d8" }}>{nav(34, "New chat", false)}{nav(132, "Projects", false)}{nav(230, "Customize", t > cus + 0.08)}</div>
          {t < cus + 0.3 && <div style={{ position: "absolute", left: 440, right: 0, top: 0, bottom: 0, opacity: 1 - clamp((t - cus - 0.08) * 6) }}><Mid style={{ fontSize: 88, paddingBottom: 220, boxSizing: "border-box" }}>What should we build?</Mid><div style={{ position: "absolute", left: 70, right: 70, top: 420, height: 150, borderRadius: 48, background: "#fff", boxShadow: SHADE, display: "flex", alignItems: "center", paddingLeft: 48, fontSize: 56, fontWeight: 560, letterSpacing: "-0.04em", color: "#a7adc6" }}>Write a message</div></div>}
          <div style={{ position: "absolute", left: 500, right: 60, top: 44, bottom: 50, opacity: clamp((t - cus - 0.08) * 6) }}>
            <div style={{ fontSize: 88, fontWeight: 700, letterSpacing: "-0.05em", lineHeight: 1.1 }}>Customize</div>
            <div style={{ display: "flex", gap: 20, marginTop: 28, fontSize: 48, fontWeight: 650, letterSpacing: "-0.04em" }}><div style={{ padding: "12px 38px 18px", borderRadius: 26, background: t > ski + 0.1 ? BLUE : "#ece8dc", color: t > ski + 0.1 ? "#fff" : INK }}>Skills</div><div style={{ padding: "12px 38px 18px", borderRadius: 26, background: "#ece8dc", color: "#8d8877" }}>Connectors</div></div>
            <div style={{ position: "absolute", left: 0, right: 0, top: 268, bottom: 0, borderRadius: 40, border: on > 0.02 ? "4px solid #ebe6d8" : `6px dashed ${t > up - 0.2 ? BLUE : "#cfc9b6"}`, boxSizing: "border-box", opacity: settle(t, ski + 0.1, 0.4) }}>
              {on < 0.02 ? <Mid style={{ fontSize: 62, color: "#a19b89" }}>Upload a skill</Mid> : <div style={{ position: "absolute", left: 40, right: 40, top: 110, height: 200, borderRadius: 40, background: "#fff", boxShadow: SHADE, display: "flex", alignItems: "center", gap: 36, padding: "0 48px", transform: `scale(${lerp(0.92, 1, on)})` }}><Mark w={120} id="row" /><div style={{ flex: 1 }}><div style={{ fontSize: 66, fontWeight: 700, letterSpacing: "-0.045em", lineHeight: 1.1 }}>roblox-game</div><div style={{ fontSize: 40, fontWeight: 560, letterSpacing: "-0.03em", color: SOFT }}>by Risebrick</div></div><Toggle on={settle(t, done, 0.35)} s={1.7} /></div>}
            </div>
          </div>
        </Win>
        {t > ski - 0.1 && t < drop + 0.2 && <SkillFile x={lerp(2100, 1250, g)} y={lerp(1000, 760, g)} h={460} rot={lerp(16, 0, g)} k={(1 - 0.6 * glide(t, drop - 0.1, drop + 0.2)) * (1 - glide(t, drop + 0.1, drop + 0.2))} />}
        <Pointer x={track(t, [[0, [1100]], [cus - 0.25, [480]], [ski - 0.2, [830]], [up - 0.6, [1780]], [up - 0.2, [1290]]], 0.36)[0]} y={track(t, [[0, [1010]], [cus - 0.25, [476]], [ski - 0.2, [404]], [up - 0.6, [1010]], [up - 0.2, [800]]], 0.36)[0]} k={clamp((t - inn) * 4) * (1 - glide(t, done - 0.1, done + 0.1))} press={bump(t, cus + 0.02, 0.24) + bump(t, ski + 0.04, 0.24)} />
        {t > done - 0.1 && <div style={{ position: "absolute", left: 1520, top: 210 }}><Tick size={200} k={spring(t, done, 11, 8)} /></div>}
      </Page>
      <Badge t={t} a={a0} n={1} name="Skill" hold={0.95} />
      <Corner t={t} step={0} o={Math.min(settle(t, get, 0.6), 1 - glide(t, link - 0.4, link - 0.1) + glide(t, unzip - 0.1, unzip + 0.2), 1 - glide(t, inn - 0.3, inn))} />
      <Reveal t={t} a={R_CHAIR} step={1} />
    </Scene>
  );
}

/* ------------------------------------------------------------ step 2 */
const Drops = ({ t, x, y, a, b }: { t: number; x: number; y: number; a: number; b: number }) => <>{Array.from({ length: 9 }, (_, i) => { const u = (t * 1.9 + i / 9) % 1; return t < a || t > b ? null : <div key={i} style={{ position: "absolute", left: x - u * 70 + (i % 3) * 22 - 20, top: y + 210 * u * u, width: 15, height: 26, borderRadius: "50% 50% 50% 50% / 65% 65% 35% 35%", background: "#4aa5f5", opacity: 1 - clamp(u * 5 - 4) }} />; })}</>;
export function StepTwo({ t }: P) {
  const quick = say("quick test"), which = say("which game would"), or = say("or walk a dog"), walk = say("or walk a dog", 1), click = say("id click the dog"), know = say("you know exactly"), weird = say("and something weird"), rec = say("thats the recipe"), sm = say("one small thing plus"), plus = say("plus one surprise"), sur = say("plus one surprise", 2), lets = say("lets try it"), w1 = say("you water a plant"), b1 = say("boring"), w2 = say("you water a plant", 0, 2), lift = say("and it lifts your"), g1 = say("thats a game"), c1 = say("you clean a window"), b2 = say("boring", 0, 2), c2 = say("you clean a window", 0, 2), ocean = say("theres an ocean"), g2 = say("also a game"), now = say("now type"), mk = say("make me a roblox"), helps = say("the skill makes claude"), idea = say("with the idea first"), pick = say("pick the one"), q0 = say("bigger than a bus", 3) + 0.42;
  const full = glide(t, know - 0.35, know + 0.25), fall = glide(t, click - 0.05, click + 0.55), big = spring(t, weird + 0.3, 7, 5), ch = pick + 0.35;
  const cw = lerp(800, 1920, full), chh = lerp(660, 1080, full), cx = lerp(1420, 960, full), cy = lerp(650, 540, full), rise = glide(t, lift, lift + 1.7), wipe = (a: number) => glide(t, a + 0.35, a + 1.0), clean = Math.min(1, wipe(c1)), wide = glide(t, ocean - 0.35, ocean + 0.45), wh = clamp((t - ocean - 0.1) / 1.9);
  const street = (w: number, h: number, s: number) => <><Sky t={t} n={3} /><div style={{ position: "absolute", left: -60, right: -60, top: h * 0.64, bottom: 0, background: "#a6e07f", borderRadius: "50% 50% 0 0 / 10% 10% 0 0" }} />{[0, 1, 2].map((i) => <Toy key={i} t={t} n={i === 1 ? "house" : "tree"} x={((i * w * 0.5 - t * 60) % (w * 1.5) + w * 1.5) % (w * 1.5) - w * 0.2} y={h * 0.69} h={(i === 1 ? 240 : 200) * s} shadow={0} still />)}<div style={{ position: "absolute", left: 0, right: 0, top: h * 0.74, height: h * 0.2, background: "#8b94ba", borderTop: `${14 * s}px solid #ffeccb`, borderBottom: `${14 * s}px solid #ffeccb`, boxSizing: "border-box" }} /></>;
  return (
    <Scene t={t} a={S2 - 0.42} b={S3 + 0.5} c={BG.two} from={OPEN}>
      {/* the test */}
      <Page t={t} a={quick - 0.25} b={which - 0.1}><Say t={t} show="Quick test." y={420} size={250} /></Page>
      <Page t={t} a={which - 0.1} b={rec - 0.12} dir="y">
        <Say t={t} show="Which game would *you* click?" x={1010} y={86} size={118} out={know - 0.4} />
        <Card x={500 - 200 * fall} y={650 + 900 * fall * fall} w={800} h={660} c="#fff" k={t > click + 0.8 ? 0 : spring(t, which + 0.35, 10, 8)} rot={-24 * fall}><Halo x={400} y={250} r={196} c="#e6ecf8" /><Toy t={t} n="globe" x={400} y={410} h={320} shadow={0} /><Txt x={0} w={800} y={462} align="center" size={76} style={{ lineHeight: 1.04 }}>Adventure<br />World Simulator</Txt></Card>
        {t < or + 0.5 && <Card x={1420} y={650} w={800} h={660} k={spring(t, which + 0.5, 10, 8)}><Mid style={{ fontSize: 330, color: "#d3dbf0" }}>?</Mid></Card>}
        {t > or - 0.1 && <Card x={cx} y={cy} w={cw} h={chh} r={lerp(44, 0, full)} k={spring(t, or + 0.1, 10, 8)} c="#bfe2ff">
          <div style={{ position: "absolute", inset: 0, transform: `translateY(${lerp(-128, 0, full)}px)` }}>{street(cw, chh, lerp(0.8, 1.35, full))}
            <Toy t={t} n="bus" x={lerp(560, 1430, full)} y={lerp(588, 948, full)} h={lerp(190, 320, full)} still />
            <Pup t={t} x={lerp(230, lerp(620, 780, big), full)} y={lerp(596, 960, full)} h={lerp(lerp(110, 260, spring(t, walk + 1.1, 9, 7)), lerp(330, 740, big), full)} sq={-0.1 * bump(t, weird + 0.35, 0.4)} /></div>
          {full < 1 && <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 196, background: "#fff", opacity: 1 - full }}><Txt x={0} w={800} y={16} align="center" size={68} style={{ lineHeight: 1.06 }}>Walk a dog until he’s<br />bigger than a bus</Txt></div>}
        </Card>}
        {t > or - 0.1 && t < click + 0.3 && <><Halo x={960} y={650} r={92} c="#fff" k={spring(t, or - 0.05) * (1 - glide(t, click - 0.05, click + 0.15))} /><Ring x={960} y={650} r={92} w={16} k={1 - clamp((t - q0) / (click - q0 - 0.12))} s={spring(t, or - 0.05) * (1 - glide(t, click - 0.05, click + 0.15))}><span style={{ fontSize: 76 }}>or</span></Ring></>}
        <Pointer x={track(t, [[0, [980]], [q0 + 0.1, [640]], [click - 0.35, [1500]]], 0.55)[0]} y={track(t, [[0, [1100]], [q0 + 0.1, [760]], [click - 0.35, [700]]], 0.55)[0]} k={t > q0 ? 1 - full : 0} press={bump(t, click - 0.05, 0.28)} />
        <Say t={t} show="You know what to do." a={know + 0.05} gap={0.24} y={70} size={160} out={weird - 0.1} />
        <Say t={t} show="Something *weird* happens." a={weird + 0.1} gap={0.24} x={1010} y={36} size={128} z={9} />
      </Page>
      {/* the recipe */}
      <Page t={t} a={rec - 0.12} b={w1 - 0.25}>
        <Say t={t} show="That’s the recipe." p="thats the recipe" y={56} size={160} out={lets - 0.1} /><Say t={t} show="Let’s try it." p="lets try it" y={56} size={160} />
        <Halo x={500} y={630} r={290} k={spring(t, rec + 0.1, 9, 7)} /><Halo x={1420} y={630} r={290} k={spring(t, rec + 0.25, 9, 7)} />
        <Toy t={t} n="plant" x={500} y={800} h={360} a={sm - 0.1} /><Toy t={t} n="gift" x={1420} y={810} h={290} a={plus + 0.05} />
        {t > plus && <Toy t={t} n="lid" x={1420 + 60 * settle(t, sur, 0.5)} y={810 - 204 * spring(t, plus + 0.05, 11, 8) - 105 * spring(t, sur, 8, 6)} h={214 * spring(t, plus + 0.05, 11, 8)} rot={16 * settle(t, sur, 0.5)} shadow={0} still z={3} />}
        {t > sur && [["house", -130, 260], ["coin", 0, 200], ["tree", 130, 240]].map(([n, dx, h], i) => { const k = spring(t, sur + 0.02 + i * 0.05, 8, 6); return <Toy key={n} t={t} n={n as string} x={1420 + (dx as number) * k} y={690 - 90 * k} h={(h as number) * 0.72} k={k} shadow={0} z={2} />; })}
        <Leash d="M880 630H1040M960 550V710" k={1} w={34} style={{ transformOrigin: "960px 630px", transform: `scale(${spring(t, plus - 0.05)})` }} />
        <Txt x={100} w={800} y={940} align="center" size={84} o={settle(t, sm, 0.3)}>One small thing</Txt><Txt x={1020} w={800} y={940} align="center" size={84} o={settle(t, sur - 0.1, 0.3)}>One surprise</Txt>
      </Page>
      {/* the plant */}
      <Page t={t} a={w1 - 0.25} b={c1 - 0.2}>
        <div style={{ position: "absolute", inset: 0, opacity: clamp(rise * 4) }}><Sky t={t} n={7} dy={1700 * rise + 60 * Math.max(0, t - lift - 1.6)} /></div>
        <Halo x={820} y={640} r={360} k={1 - clamp(rise * 3)} />
        <div style={{ position: "absolute", inset: 0, transform: `translateY(${lerp(0, 980, rise)}px)` }}>
          <Toy t={t} n="plant" x={820} y={900} h={520} a={w1 - 0.3} sq={0.1 * bump(t, lift - 0.1, 0.3)} />
          {rise > 0 && <svg width={1920} height={1080} style={{ position: "absolute", overflow: "visible" }}><path d={`M832 610C${800 + 26 * Math.sin(t * 2)} 300 ${880 - 20 * Math.sin(t * 2)} 0 ${lerp(832, 960, rise)} ${lerp(560, -220, rise)}`} fill="none" stroke="#4fb45c" strokeWidth={lerp(24, 54, rise)} strokeLinecap="round" />{[0, 1, 2, 3].map((i) => { const k = clamp(rise * 5 - i), y = 380 - i * 170; return <ellipse key={i} cx={840 + (i % 2 ? 90 : -80) * k + i * 14} cy={y} rx={92 * k} ry={34 * k} fill={i % 2 ? "#6cc763" : "#4fb45c"} transform={`rotate(${i % 2 ? -24 : 24} ${840 + (i % 2 ? 90 : -80) * k + i * 14} ${y})`} />; })}</svg>}
        </div>
        {t > lift - 0.05 && <Toy t={t} n="house" x={lerp(832, 960, rise)} y={lerp(420, 850, rise) + 10 * Math.sin(t * 2.2)} h={lerp(150, 500, rise)} a={lift - 0.05} rot={3.5 * Math.sin(t * 1.7)} shadow={0} />}
        {t < lift + 0.3 && <div style={{ opacity: 1 - clamp(rise * 5) }}><Toy t={t} n="can" x={1270} y={lerp(560, 590, settle(t, b1, 0.4))} h={300} flip a={w1 - 0.1} rot={-24 * Math.max(settle(t, w1 + 0.2, 0.4) * (1 - settle(t, b1 - 0.05, 0.3)), settle(t, w2, 0.35))} shadow={0} still /><Drops t={t} x={1000} y={470} a={w1 + 0.4} b={b1 + 0.1} /><Drops t={t} x={1000} y={470} a={w2 + 0.2} b={lift + 0.3} /></div>}
        <Say t={t} show="You water a plant." a={w1} gap={0.24} y={76} size={150} out={b1 - 0.1} /><Say t={t} show="Boring." a={b1} y={76} size={170} color={SOFT} out={w2 - 0.1} />
        <Say t={t} show="That’s a *game.*" a={g1} gap={0.22} y={76} size={180} />
      </Page>
      {/* the window */}
      <Page t={t} a={c1 - 0.2} b={now - 0.2}>
        <div style={{ position: "absolute", left: lerp(560, -60, wide), top: lerp(300, -60, wide), width: lerp(800, 2040, wide), height: lerp(660, 1200, wide), borderRadius: 40, overflow: "hidden", background: "#f3f7ff" }}>
          <div style={{ position: "absolute", inset: 0, opacity: glide(t, c2 + 0.3, ocean), background: "linear-gradient(#8fcbff, #dff1ff 60%)" }}>
            {[0, 1, 2, 3].map((i) => <svg key={i} viewBox="0 0 2400 700" preserveAspectRatio="none" style={{ position: "absolute", left: -200 - 60 * Math.sin(t * 0.9 + i), top: `${54 + i * 11}%`, width: 2500, height: 760, zIndex: i * 2 }}><path d={`M0 60${Array.from({ length: 12 }, (_, j) => `Q${j * 200 + 50} ${j % 2 ? 100 : 14} ${j * 200 + 100} 56T${j * 200 + 200} 60`).join("")}V700H0Z`} fill={["#5bb2ee", "#3f97e0", "#2a7bcb", "#1f63b0"][i]} /></svg>)}
            {t > ocean - 0.1 && <div style={{ position: "absolute", left: lerp(360, 1500, wh), top: 760 - 620 * Math.sin(Math.PI * wh), transform: `rotate(${lerp(-42, 48, wh)}deg)`, zIndex: 3 }}><Toy t={t} n="whale" x={0} y={170} h={340} shadow={0} still /></div>}
          </div>
          <div style={{ position: "absolute", inset: 0, clipPath: `inset(0 0 0 ${clean * 100}%)`, background: "#c9b48e" }}>{Array.from({ length: 16 }, (_, i) => <div key={i} style={{ position: "absolute", left: (i * 197) % 780 - 20, top: (i * 131) % 640 - 10, width: 90 + (i * 53) % 130, height: 60 + (i * 31) % 70, borderRadius: "50%", background: i % 2 ? "#b39c72" : "#a98f63", opacity: 0.8 }} />)}</div>
        </div>
        <div style={{ position: "absolute", left: lerp(530, -300, wide), top: lerp(270, -300, wide), width: lerp(860, 2520, wide), height: lerp(720, 1680, wide), borderRadius: 60, border: "34px solid #fff", boxSizing: "border-box", boxShadow: SHADE }} /><div style={{ position: "absolute", left: 946, top: 290, width: 28, height: 690, background: "#fff", opacity: 1 - clamp(wide * 3) }} />
        {([c1, c2] as const).map((a, i) => t > a - 0.1 && t < a + 1.5 && <Toy key={i} t={t} n="hand" x={lerp(520, 1440, wipe(a))} y={760 + 70 * Math.sin((t - a) * 17) + 500 * glide(t, a + 1.0, a + 1.4) + 500 * (1 - settle(t, a, 0.35))} h={360} rot={14 * Math.sin((t - a) * 9)} shadow={0} still z={8} style={{ opacity: 1 - clamp(wide * 4) }} />)}
        <Say t={t} show="You clean a window." a={c1} gap={0.24} y={76} size={150} out={b2 - 0.1} /><Say t={t} show="Boring." a={b2} y={76} size={170} color={SOFT} out={c2 - 0.1} />
        <Say t={t} show="*Also* a game." a={g2} gap={0.2} y={76} size={180} z={9} />
      </Page>
      {/* the prompt */}
      <Page t={t} a={now - 0.2} b={99}>
        {(() => { const sent = helps - 0.12, ty = typed("Make me a Roblox game", t, mk - 0.05, say("make me a roblox", 4) + 0.3), ps = settle(t, sent + 0.1, 0.55); return (
          <Win x={960} y={590} w={1640} h={860} title="Claude" bar={84}>
            <Mid style={{ fontSize: 100, paddingBottom: 130, boxSizing: "border-box", opacity: 1 - clamp((t - sent) * 6) }}>What should we build?</Mid>
            <div style={{ position: "absolute", right: 50, top: lerp(560, 36, ps), opacity: ps, padding: "20px 42px 28px", borderRadius: "48px 48px 14px 48px", background: "#e7ecff", fontSize: 66, fontWeight: 620, letterSpacing: "-0.045em" }}>Make me a Roblox game</div>
            {[["dog", "Walk a dog"], ["plant", "Water a plant"], ["hand", "Clean a window"]].map(([n, l], i) => { const me = i === 0, sel = settle(t, ch, 0.5), k = spring(t, idea - 0.25 + i * 0.17, 10, 8); return (
              <Card key={n} x={me ? lerp(300, 820, sel) : 300 + i * 520 + 1200 * sel * sel} y={376} w={480} h={400} c={me ? "#c3e4ff" : i === 1 ? "#ffe7a6" : "#ffd5b8"} k={k * (me ? 1 + 0.1 * sel : 1)} style={{ outline: me ? `${14 * sel}px solid ${BLUE}` : undefined, outlineOffset: -2 }}>
                {me ? <Pup t={t} x={236} y={274} h={216} /> : <Toy t={t} n={n} x={240} y={278} h={222} rot={n === "hand" ? 10 * Math.sin(t * 6) : 0} />}<Txt x={0} w={480} y={302} align="center" size={62}>{l}</Txt></Card>); })}
            <Composer t={t} x={820} y={680} w={1540} h={150} s={t < sent ? ty : ""} size={80} hint="" press={bump(t, sent - 0.08, 0.24)} />
          </Win>); })()}
        <Say t={t} show="Now type this." a={now} gap={0.16} y={22} size={110} out={helps - 0.1} /><Say t={t} show="First: a *good* idea." a={helps + 0.35} gap={0.17} y={22} size={110} out={pick - 0.1} /><Say t={t} show="Pick your favorite." a={pick} gap={0.2} y={22} size={110} />
        <Pointer x={lerp(1500, 560, glide(t, pick - 0.3, ch - 0.02))} y={lerp(1000, 700, glide(t, pick - 0.3, ch - 0.02))} k={clamp((t - pick + 0.3) * 5) * (1 - glide(t, ch + 0.2, ch + 0.5))} press={bump(t, ch - 0.1, 0.25)} />
      </Page>
      <Badge t={t} a={S2 - 0.02} n={2} name="Idea" hold={quick - S2 - 0.35} />
      <Corner t={t} step={1} o={Math.min(settle(t, quick, 0.5), 1 - glide(t, which - 0.2, which) + glide(t, w1, w1 + 0.3), 1 - glide(t, now - 0.3, now), t > lift && t < c1 ? 1 - glide(t, lift, lift + 0.3) : 1, t > c1 ? 1 - glide(t, c1 - 0.1, c1 + 0.2) : 1)} />
      <Reveal t={t} a={R_CAR} step={2} />
    </Scene>
  );
}
