/** Hook, Risebrick shot, step 1 and step 2 */
import { B, BG, Badge, Block, Caret, Corner, EDGE, Example, GREY, INK, LIME, Mark, Mid, OFF, Obj, Plate, Pointer, Pup, Reveal, Ring, S, Say, Scene, SkillFile, Tick, Txt, bump, clamp, end, glide, inout, lerp, mixc, say, settle, spring, track, typed } from "./kit";

type P = { t: number };
export const T1 = say("right now that takes"), T_FREE = say("so today ill"), S1 = say("step one"), S2 = say("step two"), S3 = say("step three");
export const R_CHAIR = say("and hes a chair now") - 0.05, R_CAR = say("and hes a car") - 0.05;
/** where the ??? block of a reveal stands: the next background opens out of it */
export const OPEN = [1716, 732, 250, 236];

/* ------------------------------------------------------------ hook */
export function Hook({ t }: P) {
  const whole = say("thats a whole roblox game"), can = say("and claude can build it"), code = say("without you writing"), watch = say("watch the dog"), grow = say("he grows with every step");
  if (t > T1 + 0.6) return null;
  const l1 = "You walk a dog.", l2 = "And every walk makes him bigger.";
  const a2 = say("and every walk"), n1 = typed(l1, t, 0.02, say("walk a dog", 2) + 0.18), n2 = typed(l2, t, a2, end("makes him bigger"));
  const mark = settle(t, whole - 0.05, 0.9), pill = glide(t, can - 0.5, can - 0.02), drop = glide(t, can - 0.02, can + 0.28), sh = glide(t, T1 - 0.35, T1 + 0.25);
  const HS = 104, low = settle(t, watch - 0.05, 0.5);
  // at the end the whole picture shrinks into the third of the five cards
  const w = lerp(1920, 320, sh), h = lerp(1080, 470, sh);
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 5 }}>
      <div style={{ position: "absolute", left: 960 - w / 2, top: 540 + 60 * sh - h / 2, width: w, height: h, borderRadius: 40 * sh, overflow: "hidden", background: "#e9f0e2", opacity: 1 - glide(t, T1 + 0.25, T1 + 0.4) }}>
        <div style={{ position: "absolute", left: (w - 1920) / 2, top: (h - 1080) / 2, width: 1920, height: 1080, transform: `scale(${lerp(1, 0.42, sh)})` }}>
          <Plate t={t} a={0} b={T1 + 0.45} style={{ transform: `translateY(${-118 * low}px)` }} />
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 190 * low, background: "#33383e" }} />
          {t < can && (
            <div style={{ position: "absolute", left: 0, right: 0, top: lerp(58, 250, drop), textAlign: "center", fontWeight: 900, fontSize: HS, lineHeight: `${HS * 1.18}px`, letterSpacing: "-0.035em", color: INK, whiteSpace: "nowrap", transform: `scale(${lerp(1, 0.5, pill)})`, transformOrigin: "50% 40%" }}>
              {[n1, n2].map((s, i) => (
                <div key={i} style={{ height: HS * 1.22 }}>
                  <span style={{ position: "relative", padding: "0 26px" }}>
                    <span style={{ position: "absolute", left: 0, right: 0, top: "8%", bottom: "-2%", borderRadius: 26, background: LIME, transform: `scaleX(${clamp(mark * 2 - i)})`, transformOrigin: "0 50%" }} />
                    <span style={{ position: "relative" }}>{s}{((i === 0 && t < a2 - 0.05) || (i === 1 && t >= a2 - 0.05 && t < whole)) && <Caret t={t} size={HS} />}</span>
                  </span>
                </div>
              ))}
            </div>
          )}
          {t >= can - 0.02 && t < can + 0.3 && <div style={{ position: "absolute", left: 960 - 330, top: lerp(116, 690, drop * drop), width: 660, height: 128, borderRadius: 40, background: LIME, transform: `scale(${1 - 0.75 * drop})` }} />}
          <Say t={t} show="Claude builds it." a={can + 0.12} gap={0.24} y={66} size={B} out={code - 0.12} />
          <Say t={t} show="No code." a={code + 0.02} gap={0.62} y={66} size={B} out={watch - 0.2} />
          {t > code && t < watch && <div style={{ position: "absolute", left: 1010, top: 152, width: 330 * settle(t, say("without you writing any code", 4) + 0.12, 0.35), height: 18, borderRadius: 9, background: INK, transform: "translateX(-32px)", opacity: 0 }} />}
          <Say t={t} show="Watch the dog." y={916} size={HS} color={OFF} out={grow - 0.12} />
          <Say t={t} show="He grows with every step." y={916} size={HS} color={OFF} />
          <Example t={t} a={0.02} b={T1 - 0.1} x={48} y={low > 0.5 ? 40 : 966} />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ risebrick */
const CARDS = ["Skill", "Idea", "Connect", "Build", "Publish"];
function CardArt({ i, t }: { i: number; t: number }) {
  if (i === 0) return <SkillFile x={150} y={160} h={190} name={false} />;
  if (i === 1) return <Pup t={t} x={146} y={250} h={176} />;
  if (i === 2) return <svg width={300} height={270} viewBox="0 0 300 270" style={{ position: "absolute" }}><path d="M20 150H102" stroke={INK} strokeWidth={18} strokeLinecap="round" /><path d="M196 150H280" stroke={INK} strokeWidth={18} strokeLinecap="round" /><rect x={84} y={104} width={52} height={92} rx={16} fill={INK} /><rect x={164} y={104} width={52} height={92} rx={16} fill={EDGE} /><path d="M134 130H168M134 170H168" stroke={INK} strokeWidth={13} strokeLinecap="round" /></svg>;
  if (i === 3) return <Obj n="land" x={150} y={150} s={310} />;
  return <svg width={300} height={270} viewBox="0 0 300 270" style={{ position: "absolute" }}><rect x={78} y={78} width={144} height={152} rx={40} fill={EDGE} /><rect x={78} y={66} width={144} height={152} rx={40} fill={LIME} /><path d="M128 104v76l64-38z" fill={INK} stroke={INK} strokeWidth={12} strokeLinejoin="round" /></svg>;
}
/** the prompt box as a brick: rises, gets studs, a light runs over it once */
export function RiseBox({ t, x, y, k = 1, soon, sweep, w = 1240, h = 470, ask = "Walk a dog. He gets bigger.", from = 1e9, studs = 1, rx = 0, ry = 0 }: { t: number; x: number; y: number; k?: number; soon: number; sweep: number; w?: number; h?: number; ask?: string; from?: number; studs?: number; rx?: number; ry?: number }) {
  const s = spring(t, soon, 11, 6);
  return (
    <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, transform: `perspective(2200px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${k})`, transformStyle: "preserve-3d" }}>
      {Array.from({ length: 5 }, (_, i) => { const g = spring(t, studs + i * 0.045, 14, 9); return <div key={i} style={{ position: "absolute", left: (w * (i + 0.5)) / 5 - 72, top: -44 * g, width: 144, height: 80, borderRadius: 20, background: "#8fe038" }}><div style={{ height: 26, borderRadius: 16, background: "#c4ff86" }} /></div>; })}
      <div style={{ position: "absolute", inset: 0, top: 40, bottom: -34, borderRadius: 60, background: EDGE }} />
      <div style={{ position: "absolute", inset: 0, borderRadius: 60, background: LIME, overflow: "hidden" }}>
        <div style={{ position: "absolute", top: -80, bottom: -80, width: 190, left: lerp(-420, w + 260, glide(t, sweep, sweep + 0.9)), background: "rgba(255,255,255,0.55)", transform: "rotate(18deg)" }} />
        <Mid style={{ gap: 34, fontSize: B, letterSpacing: "0.01em", bottom: 178 }}><Mark w={168} id="big" dark />RISEBRICK</Mid>
        <div style={{ position: "absolute", left: 44, right: 44, bottom: 44, height: 150, borderRadius: 42, background: "#ffffff", display: "flex", alignItems: "center", paddingLeft: 44, fontWeight: 900, fontSize: 68, letterSpacing: "-0.03em", color: INK, whiteSpace: "nowrap" }}><span>{typed(ask, t, from, from + 0.95)}<Caret t={t} size={68} /></span>
          <div style={{ position: "absolute", right: 22, top: 22, width: 106, height: 106, borderRadius: 32, background: INK, display: "grid", placeItems: "center" }}><svg width={58} height={58} viewBox="0 0 24 24" fill="none" stroke={LIME} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round"><path d="M12 20V5M5 11.500 12 4.500l7 7" /></svg></div></div>
      </div>
      {s > 0.001 && (
        <div style={{ position: "absolute", left: w / 2 - 230, top: h + 2, width: 460, height: 200, transformOrigin: "50% 0", transform: `rotate(${(1 - clamp(s)) * -40 + 5 * Math.exp(-2.4 * Math.max(0, t - soon)) * Math.sin(9 * (t - soon))}deg)`, opacity: clamp(s * 3) }}>
          <div style={{ position: "absolute", left: 90, top: 10, width: 12, height: 66, borderRadius: 6, background: OFF }} /><div style={{ position: "absolute", right: 90, top: 10, width: 12, height: 66, borderRadius: 6, background: OFF }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 62, height: 104, borderRadius: 30, background: OFF, boxShadow: "0 12px 0 #c9c8bd", display: "grid", placeItems: "center", fontWeight: 900, fontSize: S * 1.12, letterSpacing: "-0.03em", color: INK }}>Coming soon</div>
        </div>
      )}
    </div>
  );
}
export function Rise({ t }: P) {
  const five = say("that takes five steps", 2), tool = say("were building a tool"), name = say("called risebrick", 1), one = say("turns them into one", 3), soon = say("its not out yet") + 0.12, free = say("the free way");
  const hit = name + 0.02, out = S1 - 0.28, cx = (i: number) => 960 + (i - 2) * 356;
  const shake = t > hit ? Math.exp(-9 * (t - hit)) * Math.sin((t - hit) * 70) * 16 : 0, ring = clamp((t - hit) / 0.7);
  const flip = glide(t, free - 0.12, free + 0.5);
  return (
    <Scene t={t} a={T1 - 0.45} b={S1 + 0.5} c={BG.rise}>
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${shake}px)` }}>
        {t < hit + 0.02 && CARDS.map((n, i) => {
          const a = i === 2 ? T1 + 0.12 : T1 + 0.2 + [0.12, 0, 0, 0.06, 0.2][i], k = i === 2 ? 1 : settle(t, a, 0.6), wob = Math.sin(t * 2.2 + i * 1.1);
          const back = glide(t, tool + 0.1, name - 0.22), slam = Math.pow(clamp((t - (name - 0.22)) / 0.24), 3);
          const x = lerp(lerp([-300, -200, 960, 2100, 2240][i], cx(i), k) + (i - 2) * 46 * back, 960, slam), y = 600 + wob * 9 * (1 - slam) + (1 - k) * [-260, 420, 0, -380, 300][i];
          const nb = clamp((t - five - i * 0.09) / 0.1);
          return (
            <Block key={n} x={x} y={y} w={320} h={470} r={48} c={OFF} edge={26} rot={(1 - k) * [-40, 30, 0, -28, 36][i] + (i - 2) * 3 * back * (1 - slam)} k={(1 - 0.12 * slam) * (1 + 0.05 * bump(t, five + i * 0.09, 0.26))} z={i === 2 ? 6 : 5 - Math.abs(i - 2)}>
              <div style={{ position: "absolute", left: 10, top: 40 }}><CardArt i={i} t={t} /></div><div style={{ position: "absolute", left: 0, right: 0, bottom: 34, textAlign: "center", fontWeight: 900, fontSize: S, letterSpacing: "-0.03em", color: INK }}>{n}</div>
              <div style={{ position: "absolute", left: 18, top: 18, width: 64, height: 64, borderRadius: 20, background: INK, color: LIME, display: "grid", placeItems: "center", fontWeight: 900, fontSize: 44, transform: `scale(${spring(t, five + i * 0.09, 15, 10) * nb})` }}>{i + 1}</div>
            </Block>
          );
        })}
        <Say t={t} show="Five steps." p="takes five steps" y={104} color={OFF} out={tool + 0.25} />
        {ring > 0 && ring < 1 && <div style={{ position: "absolute", left: 960 - 620 - 420 * settle(t, hit, 0.7), top: 560 - 235 - 330 * settle(t, hit, 0.7), width: 1240 + 840 * settle(t, hit, 0.7), height: 470 + 660 * settle(t, hit, 0.7), borderRadius: 60 + 200 * ring, border: `${26 * (1 - ring)}px solid ${LIME}`, boxSizing: "border-box" }} />}
        {t >= hit && flip < 0.5 && (
          <div style={{ position: "absolute", inset: 0, transform: `perspective(2400px) rotateY(${flip * 180}deg) scale(${lerp(1, 0.7, flip)})` }}>
            <RiseBox t={t} x={960} y={lerp(560, 500, settle(t, soon - 0.1, 0.6))} k={1 + 0.16 * Math.exp(-7 * (t - hit)) * Math.cos((t - hit) * 16)} soon={soon} sweep={one - 0.1} studs={hit + 0.06} from={one - 0.75} rx={7 * Math.sin((t - hit) * 0.9 + 0.5)} ry={-9 + 5.2 * (t - hit)} />
          </div>
        )}
        <Say t={t} show="5 steps, *1* prompt" a={one - 0.35} gap={0.13} y={96} size={96} color={OFF} out={soon - 0.05} />
        {flip >= 0.5 && t < out + 0.5 && <SkillFile x={960} y={lerp(470, 560, glide(t, free + 0.2, S1 - 0.1))} h={lerp(380, 460, flip)} rot={Math.sin(t * 2) * 2} z={6} k={Math.max(0.02, (flip - 0.5) * 2) ** 0.5} />}
        <Say t={t} show="The free way." p="the free way" y={90} color={OFF} />
      </div>
    </Scene>
  );
}

/* ------------------------------------------------------------ step 1 */
export function StepOne({ t }: P) {
  const a0 = S1 - 0.2, get = say("get the free skill"), teach = say("it teaches claude"), piece = say("piece by piece"), link = say("its the first link"), mail = say("your email gets you"), file = say("gets you the file", 3), spot = say("and a spot on"), unzip = say("dont unzip it"), inn = say("in claude open"), cus = say("customize"), ski = say("then skills", 1), up = say("and upload it", 1), done = say("done");
  // the file travels through the whole step
  const f = track(t, [[0, [960, 560, 460, 0]], [get - 0.1, [960, 600, 620, -4]], [teach - 0.05, [420, 560, 520, -5]], [link - 0.1, [1560, 1500, 300, 12]], [file - 0.1, [1520, 680, 350, 6]], [unzip - 0.25, [960, 610, 620, 0]], [inn - 0.05, [1610, 560, 420, 7]], [up - 0.05, [1040, 610, 250, 0]]], 0.7);
  const menu = settle(t, inn - 0.05, 0.6), sel = track(t, [[0, [0]], [ski - 0.05, [1]], [up - 0.05, [2]]], 0.45)[0], drop = glide(t, up + 0.2, up + 0.55), url = track(t, [[link - 0.12, [0]], [link, [1]], [unzip - 0.2, [0]]], 0.6)[0], shk = t > unzip ? Math.sin((t - unzip) * 46) * 9 * Math.exp(-5 * (t - unzip)) : 0;
  return (
    <Scene t={t} a={a0} b={S2 + 0.5} c={BG.one} from={[960, 560, 360, 460]}>
      <Badge t={t} a={S1 - 0.02} n={1} name="Skill" />
      <Say t={t} show="Get the free skill." y={110} out={teach - 0.1} />
      <Say t={t} show="Piece by piece." y={110} x={1190} out={link - 0.15} size={B * 0.86} />
      {/* piece by piece: a little world is put together */}
      {t > teach && t < link + 0.4 && (() => { const o = 1 - glide(t, link - 0.2, link + 0.15), q = [teach + 0.25, teach + 0.85, teach + 1.4, piece + 0.36]; return (
        <div style={{ position: "absolute", inset: 0, transform: `translateY(${(1 - o) * 700}px)` }}>
          <Block x={1190} y={820} w={1040} h={110} c="#b9e485" e="#6f665a" edge={34} k={spring(t, q[0])} />
          {([["tree", 830, 660, 330, 1], ["house", 1090, 610, 430, 2], ["tree", 1580, 672, 300, 2.5]] as const).map(([n, x, y, s, i], j) => <Obj key={j} n={n} x={x} y={y - (1 - spring(t, q[Math.floor(i)] + (i % 1) * 0.3, 14, 10)) * 260} s={s} k={clamp((t - q[Math.floor(i)] - (i % 1) * 0.3) * 12)} />)}
          <Pup t={t} x={1370} y={786 - (1 - spring(t, q[3], 14, 10)) * 260} h={190} k={clamp((t - q[3]) * 12)} />
        </div>); })()}
      {/* the page, 5 seconds */}
      {url > 0.002 && (() => { const l = "risebrick.com/skill", em = typed("you@email.com", t, mail - 0.15, mail + 0.55), sent = file - 0.02; return (
        <div style={{ position: "absolute", inset: 0, transform: `translateY(${(1 - url) * 1000}px)` }}>
          <Block x={960} y={300} w={1500} h={230} r={70} c={INK} edge={20}><Mid style={{ color: OFF, fontSize: B }}><span>{typed(l, t, link - 0.05, link + 0.75)}<span style={{ color: LIME }}>{t < link + 0.85 ? "|" : ""}</span></span></Mid></Block>
          <Say t={t} show="First link in the description." p="first link in the description" y={92} size={S} out={unzip - 0.4} />
          <Block x={820} y={600} w={880} h={150} r={44} c="#ffffff" edge={14} k={spring(t, link + 0.95)}><Mid style={{ fontSize: S * 1.1, justifyContent: "flex-start", paddingLeft: 48, color: em ? INK : GREY }}><span>{em || "Your email"}{t > mail - 0.2 && t < sent && <Caret t={t} size={S} />}</span></Mid></Block>
          <Block x={820} y={800} w={880} h={150} r={44} c={LIME} k={spring(t, link + 1.08)} press={bump(t, sent - 0.12, 0.3)}><Mid style={{ fontSize: S * 1.1, gap: 24 }}>{t > spot ? <><Tick size={76} k={spring(t, spot)} c={INK} m={LIME} />On the waitlist</> : "Get the free file"}</Mid></Block>
          <Pointer x={lerp(1330, 1090, glide(t, mail + 0.2, sent - 0.1))} y={lerp(960, 800, glide(t, mail + 0.2, sent - 0.1))} k={clamp((t - mail) * 5) * (1 - glide(t, spot, spot + 0.3))} press={bump(t, sent - 0.12, 0.3)} />
          <Block x={820} y={946} w={420} h={92} r={30} c="#e2e1d8" edge={0} k={spring(t, link + 1.3)}><Mid style={{ fontSize: S }}>Free, 18+</Mid></Block>
        </div>); })()}
      <Say t={t} show="Don’t unzip it." p="dont unzip it" y={110} out={inn - 0.12} />
      {/* clean menu, one entry at a time */}
      {menu > 0 && t < done + 0.4 && (
        <div style={{ position: "absolute", inset: 0, transform: `translateX(${(1 - menu) * -1500}px) scale(${1 - 0.5 * glide(t, done - 0.14, done + 0.18)})`, opacity: 1 - glide(t, done - 0.1, done + 0.16) }}>
          <Say t={t} show="In Claude" a={inn - 0.02} gap={0.1} y={110} out={done - 0.1} />
          <Block x={680} y={620} w={1080} h={560} r={56} c="#ffffff" edge={22}>
            <div style={{ position: "absolute", left: 40, top: 40 + sel * 164, width: 1000, height: 150, borderRadius: 40, background: LIME, opacity: clamp((t - cus + 0.1) * 6) }} />
            {["Customize", "Skills", "Upload"].map((n, i) => { const on = clamp(1 - Math.abs(sel - i)) * clamp((t - cus + 0.1) * 6); return <div key={n} style={{ position: "absolute", left: 88, top: 72 + i * 164, fontWeight: 900, fontSize: 84, lineHeight: 1, letterSpacing: "-0.03em", color: INK, opacity: lerp(0.28, 1, on), transform: `scale(${lerp(0.86, 1, on)})`, transformOrigin: "0 50%" }}>{n}</div>; })}
          </Block>
          <Pointer x={820} y={420 + sel * 164} k={clamp((t - cus + 0.4) * 5)} press={bump(t, cus, 0.25) + bump(t, ski + 0.1, 0.25) + bump(t, up + 0.15, 0.25)} />
        </div>
      )}
      {t > a0 && t < done + 0.2 && <div style={{ position: "absolute", inset: 0, zIndex: 12 }}><SkillFile x={f[0] + shk} y={f[1] + Math.sin(t * 2.4) * 7} h={f[2]} rot={f[3]} k={1 - drop * 0.97} zip={glide(t, unzip - 0.1, unzip + 0.25) * (1 - glide(t, inn - 0.1, inn + 0.2))} /></div>}
      {t > done - 0.1 && <div style={{ position: "absolute", left: 960 - 260, top: 540 - 260, zIndex: 20 }}><Tick size={520} k={spring(t, done - 0.06, 11, 8)} /></div>}
      <Corner t={t} step={0} o={clamp((t - get) * 4)} />
      <Reveal t={t} a={R_CHAIR} step={1} c={BG.one} />
    </Scene>
  );
}

/* ------------------------------------------------------------ step 2 */
const Cloud = ({ x, y, s }: { x: number; y: number; s: number }) => <svg width={s} height={s * 0.5} viewBox="0 0 200 100" style={{ position: "absolute", left: x - s / 2, top: y }}><rect x={10} y={46} width={180} height={50} rx={25} fill="#fff" /><rect x={42} y={16} width={82} height={74} rx={34} fill="#fff" /><rect x={96} y={30} width={62} height={60} rx={28} fill="#fff" /></svg>;
const Can = ({ x, y, rot }: { x: number; y: number; rot: number }) => <svg width={420} height={320} viewBox="0 0 210 160" style={{ position: "absolute", left: x, top: y, transform: `rotate(${rot}deg)`, transformOrigin: "60% 60%", overflow: "visible" }}><path d="M84 92 28 50" stroke={INK} strokeWidth={17} strokeLinecap="round" /><rect x={8} y={26} width={26} height={44} rx={8} fill={INK} transform="rotate(-52 20 48)" /><path d="M168 66Q208 60 200 96T160 128" fill="none" stroke={INK} strokeWidth={13} strokeLinecap="round" /><rect x={78} y={60} width={96} height={88} rx={20} fill="#000" /><rect x={78} y={52} width={96} height={88} rx={20} fill="#2a3036" /><rect x={90} y={40} width={62} height={22} rx={9} fill={LIME} /></svg>;
export function StepTwo({ t }: P) {
  const quick = say("quick test"), which = say("which game would"), adv = say("adventure world"), or = say("or walk a dog"), walk = say("or walk a dog", 1), click = say("id click the dog"), know = say("you know exactly"), weird = say("and something weird"), rec = say("thats the recipe"), sm = say("one small thing plus"), plus = say("plus one surprise"), sur = say("plus one surprise", 2), lets = say("lets try it"), w1 = say("you water a plant"), b1 = say("boring"), w2 = say("you water a plant", 0, 2), lift = say("and it lifts your"), g1 = say("thats a game"), c1 = say("you clean a window"), b2 = say("boring", 0, 2), c2 = say("you clean a window", 0, 2), ocean = say("theres an ocean"), g2 = say("also a game"), now = say("now type"), mk = say("make me a roblox"), helps = say("the skill makes claude"), idea = say("with the idea first"), bef = say("before it builds"), pick = say("pick the one");
  const q0 = say("bigger than a bus", 3) + 0.42;
  const fall = clamp((t - click - 0.05) / 0.75), cl = track(t, [[0, [500, 565, 800, 610, 0]], [click - 0.05, [500, 565, 800, 610, 1]]], 0.3), cr = track(t, [[0, [1420, 565, 800, 610]], [click + 0.15, [900, 600, 1440, 690]]], 0.7);
  const cardsOn = t > which - 0.3 && t < rec + 0.3, exp = settle(t, weird + 0.12, 0.8);
  const rise = glide(t, lift, lift + 1.25), plant = t > lets && t < c1 - 0.05, win = t > c1 - 0.35 && t < now, wipe = glide(t, c1 + 0.35, b2 - 0.05), zoom = glide(t, ocean - 0.35, ocean + 0.45);
  const brick = t > rec - 0.25 && t < w1 - 0.1, cb = clamp((t - (sur - 0.12)) / 0.16), cbk = cb * cb;
  return (
    <Scene t={t} a={S2 - 0.42} b={S3 + 0.5} c={BG.two} from={OPEN}>
      <Badge t={t} a={S2 - 0.02} n={2} name="Idea" hold={quick - S2 - 0.35} />
      <Say t={t} show="Quick test." y={440} out={which - 0.25} />
      <Say t={t} show="Which game would you click?" y={118} size={96} out={know - 0.2} />
      {cardsOn && (
        <div style={{ position: "absolute", inset: 0, opacity: 1 - glide(t, rec - 0.15, rec + 0.1) }}>
          <Block x={cl[0]} y={cl[1] + 1300 * fall * fall} w={cl[2]} h={cl[3]} r={60} c={mixc("#ffffff", "#c4c9c4", cl[4])} e={mixc("#c9c8bd", "#9da39d", cl[4])} edge={24} k={spring(t, which + 0.3) * (1 + 0.06 * bump(t, adv - 0.1, 0.3))} rot={-13 * fall}>
            <svg width={800} height={400} viewBox="0 0 800 400" style={{ position: "absolute" }}><circle cx={400} cy={200} r={128} fill={mixc("#a8d4ea", "#a9afa9", cl[4])} /><path d="M296 170Q350 110 420 142T470 214Q420 262 372 236T296 170Z" fill={mixc("#8fce5a", "#969c96", cl[4])} /><ellipse cx={400} cy={200} rx={190} ry={46} fill="none" stroke={mixc("#dcdad0", "#b4bab4", cl[4])} strokeWidth={16} transform="rotate(-14 400 200)" /></svg>
            {t < adv + 0.1 && <Mid style={{ fontSize: 300, opacity: 1 - clamp((t - adv + 0.12) * 8), background: "#ffffff", zIndex: 3 }}>?</Mid>}
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 44, textAlign: "center", fontWeight: 900, fontSize: 82, lineHeight: 1.02, letterSpacing: "-0.035em", color: mixc(INK, "#7c827c", cl[4]) }}>Adventure<br />World Simulator</div>
          </Block>
          <Block x={cr[0]} y={cr[1]} w={cr[2]} h={cr[3]} r={60} c="#ffffff" edge={24} k={spring(t, which + 0.45) * (1 + 0.06 * bump(t, or + 0.2, 0.3) + 0.04 * bump(t, click, 0.3))}>
            {t < or + 0.35 && <Mid style={{ fontSize: 300, opacity: 1 - clamp((t - or - 0.15) * 8), background: "#ffffff", zIndex: 3 }}>?</Mid>}
            {t < click + 0.2 && <div style={{ position: "absolute", left: 0, right: 0, bottom: 40, textAlign: "center", fontWeight: 900, fontSize: 74, whiteSpace: "nowrap", lineHeight: 1.05, letterSpacing: "-0.035em", color: INK, opacity: 1 - glide(t, click, click + 0.2) }}>Walk a dog until he’s<br />bigger than a bus</div>}
            <Obj n="bus" x={cr[2] * 0.5 + 190} y={lerp(218, 420, settle(t, click + 0.15, 0.7))} s={lerp(330, 470, settle(t, click + 0.15, 0.7))} k={1 - 0.0 * exp} />
            <Pup t={t} x={cr[2] * 0.5 - 150 - 40 * exp} y={lerp(330, 592, settle(t, click + 0.15, 0.7))} h={lerp(lerp(120, 300, glide(t, walk + 0.3, q0)), 190, settle(t, click + 0.2, 0.6)) + 330 * exp} sq={-0.1 * bump(t, weird + 0.3, 0.4)} />
          </Block>
          <Ring x={960} y={565} r={118} k={1 - (t - q0) / (click - q0 - 0.08)} s={spring(t, or - 0.02) * (1 - glide(t, click - 0.05, click + 0.15))} bg="#ffffff" w={20}><div style={{ position: "absolute", inset: 18, borderRadius: "50%", background: LIME, display: "grid", placeItems: "center", fontSize: 84 }}>or</div></Ring>
          <Say t={t} show="You know what to do." a={know} gap={0.17} y={118} size={96} out={weird - 0.12} />
          <Say t={t} show="Something weird happens." p="something weird happens" y={118} size={96} out={rec - 0.15} />
        </div>
      )}
      {brick && (() => { const o = glide(t, lets + 0.35, w1 - 0.12), hit = t > sur ? Math.exp(-8 * (t - sur)) * Math.sin((t - sur) * 40) * 14 : 0; return (
        <div style={{ position: "absolute", inset: 0, transform: `translateY(${hit}px) scale(${1 - 0.6 * o})`, opacity: 1 - o }}>
          <Say t={t} show="That’s the recipe." p="thats the recipe" y={120} out={sm - 0.1} />
          <Block x={960} y={740} w={1180} h={230} r={50} c={OFF} edge={30} k={spring(t, sm - 0.1)} studs={1} nst={4} rot={(1 - cb) * -2}><Mid style={{ fontSize: B * 0.93 }}>SMALL THING</Mid></Block>
          <Block x={960} y={lerp(250, 484, cbk)} w={1180} h={230} r={50} c={LIME} edge={30} k={spring(t, plus - 0.1)} studs={1} nst={4} rot={(1 - cbk) * 7}><Mid style={{ fontSize: B * 0.93 }}>+ SURPRISE</Mid></Block>
          {t > sur && t < sur + 0.5 && [-1, 1].map((g) => <div key={g} style={{ position: "absolute", left: 960 + g * (610 + 220 * settle(t, sur, 0.5)) - 40, top: 604, width: 80 * (1 - clamp((t - sur) / 0.5)), height: 16, borderRadius: 8, background: INK }} />)}
        </div>); })()}
      {plant && (() => { const up = rise * 2600, boring = t > b1 - 0.05 && t < w2 - 0.1, y0 = 900 + up * 0.93, hy = 520, st = Math.max(60, up); return (
        <div style={{ position: "absolute", inset: 0, transform: `scale(${spring(t, w1 - 0.2, 12, 9)})` }}>
          <div style={{ position: "absolute", inset: 0, background: "#a8dcf5", opacity: rise }} />
          {[[300, 200, 420], [1620, 500, 520], [420, 900, 480], [1500, 1300, 400], [260, 1700, 520], [1660, 2050, 460]].map(([x, y, s], i) => <Cloud key={i} x={x} y={y - 2250 + up * 0.93 + Math.sin(t + i) * 10} s={s * clamp(rise * 6)} />)}
          <svg width={1920} height={1080} style={{ position: "absolute", overflow: "visible" }}><path d={`M960 ${y0 - 250}Q${960 + 60 * Math.sin(t * 3) * rise + 40} ${y0 - 250 - st / 2} 960 ${Math.max(y0 - 250 - st, hy + 190)}`} fill="none" stroke="#5fae2c" strokeWidth={lerp(20, 58, rise)} strokeLinecap="round" />
            {Array.from({ length: rise > 0.02 ? 9 : 1 }, (_, i) => { const y = y0 - 285 - i * 280; return y < hy + 180 && rise > 0.02 ? null : <g key={i}>{[-1, 1].map((g) => <ellipse key={g} cx={960 + g * lerp(46, 110, rise)} cy={y - 20 - (g > 0 ? 30 : 0)} rx={lerp(44, 104, rise)} ry={lerp(20, 42, rise)} fill={LIME} transform={`rotate(${g * -24} ${960 + g * 60} ${y - 20})`} />)}</g>; })}
          </svg>
          {y0 < 1500 && <Obj n="pot" x={960} y={y0 - 90} s={470} />}
          <Obj n="house" x={960} y={hy - (rise > 0.99 ? 14 * Math.sin((t - lift) * 5) : 0)} s={560} k={spring(t, lift + 0.05)} rot={5 * Math.sin(t * 3.4)} />
          {rise < 0.5 && <><div style={{ opacity: 1 - rise * 3 }}><Can x={1090} y={240} rot={-22 * (inout(t, w1 + 0.15, b1 - 0.2) + inout(t, w2 + 0.05, lift))} /></div>
            {[0, 1, 2, 3, 4, 5].map((i) => { const on = inout(t, w1 + 0.4, b1 - 0.2) + inout(t, w2 + 0.2, lift - 0.05), u = (t * 1.9 + i / 6) % 1; return <div key={i} style={{ position: "absolute", left: 1066 - u * 40 + (i % 3) * 18, top: 470 + u * 190, width: 16, height: 30, borderRadius: 10, background: "#5bb6e6", opacity: clamp(on) * (1 - u * 0.4) }} />; })}</>}
          <Say t={t} show="You water a plant."  y={104} out={boring || t > b1 - 0.2 ? b1 - 0.12 : 1e9} />
          <Say t={t} show="Boring." y={104} color="#7f907a" out={w2 - 0.15} />
          <Say t={t} show="That’s a game." p="thats a game" y={104} />
          {t > g1 - 0.05 && <div style={{ position: "absolute", left: 1470, top: 96 }}><Tick size={150} k={spring(t, g1 + 0.1)} /></div>}
        </div>); })()}
      {win && (() => { const k = settle(t, c1 - 0.3, 0.6), ww = lerp(860, 1920, zoom), hh = lerp(620, 1080, zoom), x = 960 - ww / 2, y = lerp(330, 0, zoom), sx = lerp(-140, 960, wipe); return (
        <div style={{ position: "absolute", inset: 0, transform: `translateY(${(1 - k) * 1100}px)` }}>
          <div style={{ position: "absolute", inset: 0, background: BG.two }} />
          <Block x={960} y={y + hh / 2} w={ww + 70 * (1 - zoom)} h={hh + 70 * (1 - zoom)} r={40 * (1 - zoom)} c="#ffffff" edge={26 * (1 - zoom)} />
          <div style={{ position: "absolute", left: x, top: y, width: ww, height: hh, borderRadius: 24 * (1 - zoom), overflow: "hidden", background: "#cfeaf6" }}>
            {/* behind the clean glass: first a wall, then the ocean */}
            <div style={{ position: "absolute", inset: 0, background: "#e9e6da" }} />
            <svg width={ww} height={hh} viewBox={`${960 - ww / 2} ${540 - hh / 2} ${ww} ${hh}`} style={{ position: "absolute", opacity: glide(t, ocean - 0.45, ocean - 0.2) }}><rect width={1920} height={1080} fill="#a8dcf5" /><circle cx={330} cy={330} r={96} fill="#fff4c4" />
              {[0, 1, 2].map((i) => <path key={i} d={`M-400 1200V${520 + i * 150}${Array.from({ length: 14 }, (_, j) => `q90 ${j % 2 ? 46 : -46} 180 0`).join("")}V1200Z`} fill={["#5bb6e6", "#2f94cf", "#1c75ad"][i]} transform={`translate(${Math.sin(t * 1.4 + i * 2) * 90 - 90} ${Math.sin(t * 2 + i) * 10})`} />)}
              <g transform={`translate(${lerp(500, 1280, clamp((t - ocean) / 2.6))} ${760 - 420 * Math.sin(Math.PI * clamp((t - ocean - 0.05) / 1.9))}) rotate(${lerp(-46, 52, clamp((t - ocean - 0.05) / 1.9))})`}><path d="M-190 6Q-150-86 10-82T188 10Q150 74 0 74T-190 6Z" fill="#33383e" /><path d="M-160 22Q-20 88 150 34 110 74 0 74T-160 22Z" fill={OFF} /><path d="M-176 4-262-58Q-206-66-184-30-170-74-128-86-140-30-150-10Z" fill="#33383e" /><circle cx={110} cy={-6} r={11} fill={OFF} /><path d="M20 60Q10 124-50 120-46 78-20 56Z" fill="#23272c" /></g>
              <path d={`M-400 1200V900${Array.from({ length: 14 }, (_, j) => `q90 ${j % 2 ? 46 : -46} 180 0`).join("")}V1200Z`} fill="#14608f" transform={`translate(${Math.sin(t * 1.4 + 5) * 90 - 90} ${Math.sin(t * 2 + 3) * 10})`} /></svg>
            {zoom < 0.98 && <><div style={{ position: "absolute", left: sx, right: 0, top: 0, bottom: 0, background: "#b7ab8f", opacity: 0.92, overflow: "hidden" }}>{[[80, 90], [320, 320], [560, 140], [700, 440], [180, 480]].map(([a, b], i) => <div key={i} style={{ position: "absolute", left: a - sx, top: b, width: 170, height: 90, borderRadius: 60, background: "#8f836a" }} />)}</div>
              <div style={{ position: "absolute", left: ww / 2 - 13, top: 0, bottom: 0, width: 26, background: "#fff", opacity: 1 - zoom }} /></>}
          </div>
          {wipe > 0 && wipe < 1 && <div style={{ position: "absolute", left: x + sx - 40, top: 306, width: 44, height: 670, borderRadius: 18, background: INK }}><div style={{ position: "absolute", left: 30, top: 300, width: 230, height: 44, borderRadius: 22, background: LIME }} /></div>}
          <Say t={t} show="You clean a window."  y={104} out={b2 - 0.12} />
          <Say t={t} show="Boring." nth={2} y={104} color="#7f907a" out={c2 - 0.1} />
          <Say t={t} show="Also a game." y={104} />
          {t > g2 - 0.05 && <div style={{ position: "absolute", left: 1420, top: 96 }}><Tick size={150} k={spring(t, g2 + 0.1)} /></div>}
        </div>); })()}
      {t > now - 0.35 && (() => { const s = "Make me a Roblox game.", b = track(t, [[0, [540, 1500, 260]], [helps - 0.1, [170, 1180, 170]]], 0.7), k = spring(t, now - 0.3, 12, 9), out = [["Walk a dog", "dog"], ["Water a plant", "pot"], ["Clean a window", "win"]] as const, ch = pick + 0.35; return (
        <div style={{ position: "absolute", inset: 0, background: BG.two, opacity: clamp((t - now + 0.35) * 5) }}>
          <Say t={t} show="Now type:" y={150} out={helps - 0.2} />
          <Block x={960} y={b[0] + 60} w={b[1]} h={b[2]} r={64} c="#ffffff" edge={22} k={k}><Mid style={{ fontSize: lerp(118, 84, clamp((540 - b[0]) / 370)), justifyContent: "flex-start", paddingLeft: 64 }}><span>{typed(s, t, mk - 0.05, end("me a roblox game") + 0.05)}{t < helps && <Caret t={t} size={110} />}</span></Mid><div style={{ position: "absolute", right: 34, top: "50%", width: 110, height: 110, marginTop: -55, borderRadius: 34, background: LIME, display: "grid", placeItems: "center", transform: `scale(${1 - 0.18 * bump(t, helps - 0.22, 0.24)})` }}><svg width={62} height={62} viewBox="0 0 24 24" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round"><path d="M12 20V5M5 11.500 12 4.500l7 7" /></svg></div></Block>
          {out.map(([n, o], i) => { const c = settle(t, ch, 0.5), me = i === 0, kk = spring(t, idea - 0.2 + i * 0.17); return (
            <Block key={n} x={lerp([400, 960, 1520][i], me ? 960 : [400, 1200, 1700][i], me ? c : 0)} y={680 + (me ? 0 : 900 * glide(t, ch, ch + 0.5)) - 20 * bump(t, bef + i * 0.12, 0.35)} w={500 + (me ? 180 * c : 0)} h={560 + (me ? 40 * c : 0)} r={54} c={me && c > 0.05 ? LIME : "#ffffff"} edge={22} k={kk}>
              {o === "dog" ? <Pup t={t} x={250 + 90 * c} y={390 + 20 * c} h={270 + 40 * c} /> : o === "pot" ? <><svg width={500} height={420} style={{ position: "absolute" }}><path d="M250 190V96" stroke="#5fae2c" strokeWidth={14} strokeLinecap="round" /><ellipse cx={212} cy={92} rx={42} ry={19} fill={EDGE} transform="rotate(24 212 92)" /><ellipse cx={288} cy={78} rx={42} ry={19} fill={EDGE} transform="rotate(-24 288 78)" /></svg><Obj n="pot" x={250} y={262} s={330} /></> : <svg width={500} height={420} viewBox="0 0 500 420" style={{ position: "absolute" }}><rect x={110} y={80} width={280} height={290} rx={26} fill="#dcdad0" /><rect x={134} y={104} width={232} height={242} rx={12} fill="#5bb6e6" /><path d="M134 250q29-24 58 0t58 0 58 0 58 0V346H134Z" fill="#1c75ad" /><rect x={242} y={104} width={16} height={242} fill="#dcdad0" /></svg>}
              <div style={{ position: "absolute", left: 0, right: 0, bottom: 40, textAlign: "center", fontWeight: 900, fontSize: S * 1.05, letterSpacing: "-0.03em", color: INK }}>{n}</div>
            </Block>); })}
          <Say t={t} show="First: a good idea." a={helps + 0.35} gap={0.17} y={560} out={idea - 0.3} />
          <Pointer x={lerp(1300, 480, glide(t, pick - 0.3, ch - 0.02))} y={lerp(1000, 640, glide(t, pick - 0.3, ch - 0.02))} k={clamp((t - pick + 0.3) * 5) * (1 - glide(t, ch + 0.15, ch + 0.4))} press={bump(t, ch - 0.1, 0.25)} />
        </div>); })()}
      <Corner t={t} step={1} o={t > quick - 0.5 ? 1 - 0.0 * t : clamp((t - S2) * 3)} />
      <Reveal t={t} a={R_CAR} step={2} c={BG.two} />
    </Scene>
  );
}
