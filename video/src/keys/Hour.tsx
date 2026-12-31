/** The hour of "Keyboard Empire": running clock, chapter titles, coins, coin rain, publish and the real waitlist. */
import type React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { DEEP, H, INK, SANS, b2, clamp, glide, lerp, settle } from "./kit";
import { Line } from "./Line";
import W from "./waitlist.json";

const pill: React.CSSProperties = { position: "absolute", height: 92, borderRadius: 46, background: "#fffdf8", display: "flex", alignItems: "center", color: INK, fontSize: 52, fontWeight: 650, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums", boxShadow: "0 18px 40px -12px rgba(10,50,90,0.45)" };

/** minutes that are left when a chapter starts */
const LEFT: [number, number][] = [[b2("minute", 1), 59], [b2("minute", 2), 50], [b2("minute", 3), 35], [b2("minute", 4), 20], [b2("minute", 5), 10], [b2("minute", 6), 1], [H.sixty, 0]];
function left(t: number) {
  let v = 3600 - (t - H.clear);
  for (const [a, m] of LEFT) {
    const from = v, k = glide(t, a - 0.35, a + 0.95);
    if (k <= 0) break;
    v = lerp(from, Math.max(0, m * 60 - Math.max(0, t - a - 0.95)), k);
  }
  return Math.max(0, Math.ceil(v - 0.001));
}
function SmallClock({ t }: { t: number }) {
  const k = settle(t, H.clear + 0.55, 1.1), o = glide(t, H.not - 0.7, H.not - 0.1);
  if (k <= 0 || o >= 1) return null;
  const s = left(t), end = 1 + 0.07 * (glide(t, H.sixty + 0.5, H.sixty + 0.75) - glide(t, H.sixty + 0.75, H.sixty + 1.15));
  return (
    <div style={{ ...pill, right: 84, top: 72, width: 236, gap: 16, paddingLeft: 24, transform: `translateY(${(1 - k) * -190 - o * 190}px) scale(${end})` }}>
      <svg width={50} height={50} viewBox="0 0 50 50"><circle cx="25" cy="25" r="22" fill="none" stroke={INK} strokeWidth="5" /><path d="M25 12v13l8 6" transform={`rotate(${-s / 10} 25 25)`} fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg>
      {`${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`}
    </div>
  );
}

/** title of a chapter: time on top, name below */
function Chapter({ t, n, min, name, a, out }: { t: number; n: number; min: string; name: string[]; a: number[]; out: number }) {
  const m = b2("minute", n);
  if (t < m - 0.3 || t > out + 1) return null;
  return (
    <AbsoluteFill style={{ left: 110, top: 84 }}>
      <Line t={t} size={92} out={out} style={{ color: DEEP }} words={[["Minute", m], [min, m + 0.28]]} />
      <Line t={t} size={92} out={out + 0.05} words={name.map((w, i) => [w, a[i]])} />
    </AbsoluteFill>
  );
}
function Two({ t, one, two, out, size = 92 }: { t: number; one: [string, number][]; two: [string, number][]; out: number; size?: number }) {
  if (t < one[0][1] - 0.3 || t > out + 1.2) return null;
  return (
    <AbsoluteFill style={{ left: 110, top: 84 }}>
      <Line t={t} size={size} out={out} words={one} />
      <Line t={t} size={size} out={out + 0.05} style={{ color: DEEP }} words={two} />
    </AbsoluteFill>
  );
}

const say = (s: string, a: number, d = 0.09): [string, number][] => s.split(" ").map((w, i) => [w, a + i * d]);

/** coins of the player */
function coins(t: number) {
  const first = clamp((t - H.coin - 0.72) * 60);
  const all = 2479 * glide(t, H.all + 0.5, H.save + 3.2), rain = 8700 * glide(t, H.rain + 0.5, H.rain + 3.4);
  return Math.round(first + all - 500 * glide(t, H.fast + 0.35, H.fast + 0.8) - 1000 * glide(t, H.gold + 0.35, H.gold + 0.8) + rain);
}
function Coins({ t }: { t: number }) {
  const spans: [number, number][] = [[H.mach - 0.4, H.save + 3.3], [H.fast - 0.9, b2("island", 2) + 0.5], [H.rain - 0.1, H.pub - 0.2]];
  const s = spans.find(([a, b]) => t > a && t < b + 0.6);
  if (!s) return null;
  const k = settle(t, s[0], 1), o = glide(t, s[1], s[1] + 0.5);
  const buy = [[H.fast + 0.35, 500], [H.gold + 0.35, 1000]].find(([a]) => t > a && t < a + 1.3);
  const u = buy ? clamp((t - buy[0]) / 1.3) : 0;
  return (
    <div style={{ ...pill, left: 84, top: 72, padding: "0 38px 0 20px", gap: 20, opacity: 1 - o, transform: `translateY(${(1 - k) * -190 - o * 60}px)` }}>
      <svg width={56} height={56} viewBox="0 0 56 56"><circle cx="28" cy="28" r="27" fill="#f3a51e" /><circle cx="28" cy="26" r="25" fill="#ffc53d" /><circle cx="28" cy="26" r="15.5" fill="#f3a51e" /></svg>
      <span style={{ minWidth: 92 }}>{coins(t).toLocaleString("en-US")}</span>
      {buy && <span style={{ position: "absolute", left: "100%", marginLeft: 22, color: DEEP, whiteSpace: "nowrap", opacity: glide(u, 0, 0.12) * (1 - glide(u, 0.7, 1)), transform: `translateY(${lerp(18, -16, glide(u, 0, 1))}px)`, textShadow: "0 3px 14px rgba(10,40,80,0.55)" }}>{`−${buy[1].toLocaleString("en-US")}`}</span>}
    </div>
  );
}

/** "make it rain coins", typed while it is spoken */
const ASK = "Make it rain coins";
const ASKED = (() => {
  const a = [b2("make"), b2("it", 7), b2("rain"), b2("coins", 3), b2("coins", 3) + 0.3], out: number[] = [];
  ASK.split(" ").forEach((w, i) => { const n = w.length + (i < 3 ? 1 : 0); for (let j = 0; j < n; j++) out.push(a[i] + ((a[i + 1] - a[i]) * j) / n); });
  return out;
})();
function Ask({ t }: { t: number }) {
  const a = b2("missing"), k = settle(t, a, 1.1), o = glide(t, H.rain + 0.25, H.rain + 0.85);
  if (k <= 0 || o >= 1) return null;
  const n = ASKED.filter((x) => x <= t).length, send = H.rain - 0.02, press = glide(t, send - 0.12, send) - glide(t, send + 0.04, send + 0.3);
  return (
    <div style={{ position: "absolute", left: 480, top: 800, width: 960, height: 140, borderRadius: 70, background: "#fffdf8", boxShadow: "0 34px 70px -20px rgba(10,50,90,0.55)", display: "flex", alignItems: "center", paddingLeft: 56, color: INK, fontSize: 62, fontWeight: 550, letterSpacing: "-0.03em", transform: `translateY(${(1 - k) * 330 + o * 330}px)` }}>
      <span style={{ whiteSpace: "pre" }}>{ASK.slice(0, n)}</span>
      <span style={{ width: 4, height: 66, marginLeft: 5, background: INK, opacity: n > 0 && n < ASK.length ? 1 : clamp(0.5 + 3 * Math.cos(t * 6)) }} />
      <div style={{ position: "absolute", right: 20, top: 20, width: 100, height: 100, borderRadius: 50, background: "#9be84a", display: "grid", placeItems: "center", transform: `scale(${1 - 0.14 * press})` }}>
        <svg width={48} height={48} viewBox="0 0 48 48"><path d="M24 40V9M10 22 24 8l14 14" fill="none" stroke={INK} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
    </div>
  );
}

function Publish({ t }: { t: number }) {
  const k = settle(t, H.left - 0.1, 1.1), o = glide(t, H.pub + 0.55, H.pub + 1.1);
  if (k <= 0 || o >= 1) return null;
  const press = glide(t, H.pub - 0.1, H.pub + 0.02) - glide(t, H.pub + 0.08, H.pub + 0.35);
  return (
    <div style={{ position: "absolute", left: 710, top: 806, width: 500, height: 142, borderRadius: 34, background: "#5fae1f", transform: `translateY(${(1 - k) * 330 + o * 330}px)`, boxShadow: "0 34px 70px -20px rgba(10,50,90,0.6)" }}>
      <div style={{ position: "absolute", inset: "0 0 14px 0", borderRadius: 34, background: "#9be84a", display: "grid", placeItems: "center", color: INK, fontSize: 68, fontWeight: 700, letterSpacing: "-0.035em", transform: `translateY(${press * 12}px)` }}>Publish</div>
    </div>
  );
}
function Players({ t }: { t: number }) {
  const k = settle(t, H.run - 0.1, 1), o = glide(t, H.sixty - 0.5, H.sixty);
  if (k <= 0 || o >= 1) return null;
  const n = Math.min(22, Math.max(0, Math.floor((t - H.run + 0.3) / 0.15)));
  return (
    <div style={{ ...pill, left: 84, top: 72, padding: "0 38px 0 26px", gap: 18, opacity: 1 - o, transform: `translateY(${(1 - k) * -190 - o * 60}px)` }}>
      <svg width={44} height={52} viewBox="0 0 44 52"><rect x="12" y="0" width="20" height="18" rx="5" fill="#ffd9b0" /><rect x="0" y="20" width="9" height="19" rx="3" fill="#ffd9b0" /><rect x="35" y="20" width="9" height="19" rx="3" fill="#ffd9b0" /><rect x="10" y="20" width="24" height="18" rx="3" fill="#4b9dff" /><rect x="10" y="39" width="11" height="13" rx="2" fill="#2a3350" /><rect x="23" y="39" width="11" height="13" rx="2" fill="#2a3350" /></svg>
      <span>{n} playing</span>
    </div>
  );
}

/** the real start page: the email is typed into the waitlist field */
const CW = 1320, CH = 640, TYPE = b2("join") - 0.9, CHECK = H.url - 1.3, PRESS = H.url - 0.82;
function Waitlist({ t }: { t: number }) {
  const inn = settle(t, H.site, 1.5), off = glide(t, H.url - 0.78, H.url + 0.02);
  if (t < H.site || off >= 1) return null;
  const n = Math.round(W.email.length * clamp((t - TYPE) / 1.0)), z = glide(t, H.site + 0.55, H.site + 1.9);
  const s = lerp(CW / 1440, 2.3, z), fx = lerp(720, 449, z), fy = lerp(CH / 2 / (CW / 1440) + 40, 662, z);
  const press = glide(t, PRESS - 0.1, PRESS) - glide(t, PRESS + 0.05, PRESS + 0.3), cur = glide(t, TYPE + 0.9, CHECK) , cur2 = glide(t, CHECK + 0.05, PRESS - 0.02);
  const cx = lerp(lerp(720, W.check[0] + 12, cur), W.button[0] + 92, cur2), cy = lerp(lerp(800, W.check[1] + 12, cur), W.button[1] + 30, cur2) - 14 * Math.sin(Math.PI * cur2);
  const [px, py] = W.carets[n], typing = n > 0 && n < W.email.length;
  const click = glide(t, CHECK - 0.08, CHECK) - glide(t, CHECK + 0.03, CHECK + 0.14) + press;
  const b = W.button;
  return (
    <AbsoluteFill style={{ perspective: 2200, perspectiveOrigin: "50% 30%" }}>
      <div style={{ position: "absolute", left: (1920 - CW) / 2, top: 150, width: CW, height: CH, borderRadius: 26, overflow: "hidden", background: "#0a0b0d", transformOrigin: "50% 100%", transform: `translateY(${(1 - inn) * -960 - off * 960 + Math.sin(t * 0.9) * 4}px) rotateX(${(1 - inn) * -28 - off * 14 + 3}deg) rotateY(${Math.sin(t * 0.55) * 2.2}deg)`, boxShadow: "0 60px 90px -30px rgba(10,50,90,0.5), 0 14px 30px rgba(10,50,90,0.2)" }}>
        <div style={{ position: "absolute", width: 1440, height: 900, transformOrigin: "0 0", transform: `translate(${CW / 2 - fx * s}px, ${CH / 2 - fy * s}px) scale(${s})` }}>
          <Img src={staticFile("keysui/home.jpg")} style={{ position: "absolute", width: 1440, height: 900 }} />
          <Img src={staticFile(t < CHECK ? `keysui/w${String(n).padStart(2, "0")}.jpg` : "keysui/w-ok.jpg")} style={{ position: "absolute", left: W.clip.x, top: W.clip.y, width: W.clip.width, height: W.clip.height }} />
          {t < CHECK && <div style={{ position: "absolute", left: px + 1, top: py - 10, width: 1.6, height: 20, background: "#fff", opacity: typing ? 1 : clamp(0.5 + 3 * Math.cos(t * 6)) }} />}
          <div style={{ position: "absolute", left: b[0], top: b[1], width: b[2], height: b[3], borderRadius: 14, background: "#fff", opacity: 0.35 * press }} />
          <svg width={26} height={30} viewBox="0 0 26 30" style={{ position: "absolute", left: cx, top: cy, transformOrigin: "4px 3px", transform: `scale(${1 - 0.16 * click})`, opacity: glide(t, TYPE + 0.8, TYPE + 0.95), filter: "drop-shadow(0 3px 4px rgba(0,0,0,0.5))" }}><path d="M3 2l19 12.5-8.6 1.4L18 25.6l-4.4 2-4.5-9.8L3 23.8z" fill="#fff" stroke="#111" strokeWidth="1.8" strokeLinejoin="round" /></svg>
        </div>
      </div>
    </AbsoluteFill>
  );
}

function Mid({ t, words, size, top, out, color = INK }: { t: number; words: [string, number][]; size: number; top: number; out: number; color?: string }) {
  if (t < words[0][1] - 0.3 || t > out + 1.2) return null;
  return <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", color }}><Line t={t} size={size} out={out} words={words} /></div>;
}

export function Hour({ t }: { t: number }) {
  if (t < H.clear) return null;
  const q2 = b2("what", 2), q3 = b2("why");
  return (
    <AbsoluteFill style={{ fontFamily: SANS, color: INK }}>
      <AbsoluteFill style={{ left: 110, top: 84 }}>
        <Line t={t} size={92} out={b2("minute", 1) - 0.65} words={[["One", b2("one") + 0.2], ["empty", b2("empty") + 0.1], ["island.", b2("island")]]} />
      </AbsoluteFill>
      <Chapter t={t} n={1} min="1" name={["The", "plan."]} a={[b2("the", 2), b2("plan")]} out={b2("what") - 0.6} />
      <Two t={t} one={say("What do you do?", b2("what"), 0.12)} two={say("Run on giant keys.", b2("what") + 0.62)} out={q2 - 0.32} />
      <Two t={t} one={say("What do you earn?", q2, 0.13)} two={say("Lots of coins.", q2 + 0.72)} out={b2("and", 2) - 0.35} />
      <Two t={t} one={say("Why come back?", q3, 0.17)} two={say("To win the crown.", q3 + 0.85)} out={b2("read") - 0.5} />
      <Two t={t} one={[["Read", b2("read")], ["it.", b2("read") + 0.2], ["Change", b2("change")], ["it.", b2("change") + 0.2]]} two={[["Go!", H.go]]} out={b2("minute", 2) - 0.6} />
      <Chapter t={t} n={2} min="10" name={["The", "map."]} a={[b2("the", 3), b2("map")]} out={b2("first") - 0.1} />
      <Chapter t={t} n={3} min="25" name={["The", "scripts."]} a={[b2("the", 6), b2("scripts")]} out={b2("right", 2) - 0.35} />
      <Chapter t={t} n={4} min="40" name={["The", "shop."]} a={[b2("the", 8), b2("shop")]} out={b2("because") - 0.05} />
      <Chapter t={t} n={5} min="50" name={["The", "test."]} a={[b2("the", 11), b2("test")]} out={b2("before") + 0.05} />
      <SmallClock t={t} />
      <Coins t={t} />
      <Ask t={t} />
      <Publish t={t} />
      <Players t={t} />
      <Two t={t} one={[["60", H.sixty], ["minutes.", b2("minutes", 2)], ["One", b2("one", 5)], ["sentence.", b2("sentence")]]} two={[["One", b2("one", 6)], ["full", b2("full")], ["game.", b2("game", 2)]]} out={H.not - 0.75} />
      <Two t={t} one={[["Not", H.not], ["out", b2("out", 2)], ["yet.", b2("yet")]]} two={[["This", b2("this", 3)], ["was", b2("was")], ["a", b2("a", 8)], ["preview.", b2("preview")]]} out={H.site - 0.25} />
      <Waitlist t={t} />
      <Mid t={t} size={200} top={52} out={H.you - 0.55} words={[["risebrick.com", H.url]]} />
      <Mid t={t} size={76} top={280} out={H.you - 0.5} color={DEEP} words={say("Join the waitlist. It’s free.", H.url + 0.45, 0.07)} />
      <Two t={t} one={[["One", b2("one", 8)], ["hour.", b2("hour")]]} two={[["One", b2("one", 9)], ["sentence.", b2("sentence", 2)]]} out={H.what - 0.5} />
      <Mid t={t} size={132} top={72} out={1e9} words={[["What", H.what], ["game", b2("game", 3)], ["would", b2("would")], ["you", b2("you", 17)], ["build?", b2("build")]]} />
      <Mid t={t} size={76} top={232} out={1e9} color={DEEP} words={[["Write", b2("write")], ["it", b2("it", 9)], ["in", b2("in", 3)], ["the", b2("the", 18)], ["comments", b2("comments")]]} />
    </AbsoluteFill>
  );
}

type S = { a: number; file: string; volume: number };
export function hourSound(x: (a: number, file: string, volume: number) => S): S[] {
  const row = (n: number, a: number, d: number, file: string, v: number) => Array.from({ length: n }, (_, i) => x(a + i * d, file === "key" ? `key-${(i % 4) + 1}` : file, v));
  const swish = (...a: number[]) => a.map((q) => x(q, "whoosh-long", 0.13));
  const m = (n: number) => b2("minute", n);
  return [
    x(H.clear - 0.1, "whoosh-long", 0.24), ...row(7, H.clear + 0.05, 0.08, "tick", 0.16),
    ...[1, 2, 3, 4, 5].flatMap((n) => row(9, m(n) - 0.25, 0.12, "tick", 0.16)), ...swish(m(1) + 0.9, b2("ten") - 0.2, m(3) - 0.5, b2("right", 2) - 0.2, H.all + 0.1, m(4) - 0.4, b2("because"), m(5) - 0.7, b2("before") + 0.2, H.rain - 0.5, H.run - 0.3, H.sixty - 0.4),
    x(b2("do") - 0.2, "impact", 0.2), x(b2("earn") - 0.4, "impact", 0.2), ...row(8, b2("earn") + 0.2, 0.09, "coin", 0.1), x(b2("why") - 0.25, "impact", 0.2), ...row(3, b2("read") - 0.05, 0.28, "key", 0.5), x(H.go, "key-2", 0.8), x(H.go + 0.02, "impact", 0.36),
    x(b2("mountain") - 0.3, "impact", 0.3), ...row(3, b2("houses") - 0.15, 0.14, "impact", 0.16), x(b2("castle") - 0.15, "impact", 0.28), ...row(8, b2("paths") - 0.3, 0.11, "tick", 0.24), ...row(12, b2("middle") + 0.5, 0.055, "key", 0.4),
    ...row(7, b2("right", 2) + 0.1, 0.24, "key", 0.3), x(H.mach + 0.05, "impact", 0.2), x(H.step + 0.4, "key-3", 0.7), x(H.coin, "coin", 0.3), x(H.coin + 0.75, "tick", 0.3), ...row(14, H.all, 0.06, "key", 0.26), ...row(12, H.all + 0.7, 0.25, "coin", 0.08),
    x(b2("shop") - 0.1, "impact", 0.24), ...[H.fast, H.gold, H.crown].map((a) => x(a, "impact", 0.18)), ...row(8, H.fast + 0.45, 0.19, "coin", 0.09), x(H.gold + 0.35, "coin", 0.24), x(H.crown + 0.8, "whoosh", 0.12), x(H.crown + 1.4, "coin", 0.3),
    ...row(6, b2("itself"), 0.24, "key", 0.26), ...[b2("itself") + 1.45, b2("itself") + 2.45, b2("stuck") + 0.05].map((a) => x(a, "impact", 0.32)), x(b2("this") - 0.1, "tick", 0.3), x(b2("fixes") + 0.35, "key-1", 0.8), x(b2("fixes") + 0.4, "coin", 0.2), ...row(9, b2("runs") + 0.35, 0.25, "key", 0.28), x(b2("makes") + 0.1, "coin", 0.28),
    ...row(7, b2("turn") - 0.3, 0.26, "key", 0.24), x(b2("missing"), "whoosh", 0.12), ...ASKED.map((a, i) => x(a, `key-${((i * 7) % 4) + 1}`, 0.27)), x(H.rain - 0.02, "click", 0.4), ...row(22, H.rain + 0.9, 0.13, "coin", 0.1),
    x(H.left - 0.1, "whoosh", 0.12), x(H.pub, "click", 0.5), x(H.pub + 0.02, "impact", 0.36), ...row(14, H.pub + 0.12, 0.055, "key", 0.2), ...row(16, H.run - 0.1, 0.15, "tick", 0.14),
    x(H.sixty + 0.55, "impact", 0.3), x(H.site - 0.05, "whoosh-long", 0.16), ...W.email.split("").map((_, i) => x(TYPE + (i + 0.5) / W.email.length, `key-${((i * 7) % 4) + 1}`, 0.25)), x(CHECK, "click", 0.35), x(PRESS, "click", 0.5), x(PRESS + 0.02, "impact", 0.25), x(H.url - 0.1, "whoosh-long", 0.13),
    x(H.what - 0.2, "whoosh-long", 0.1),
  ];
}
