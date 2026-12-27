"""Sound of the film Dog: own light music (made here, no licence needed), effects at the spoken words, voice.
python3 scripts/dog-mix.py <out.wav>   (voice: public/voiceover/dog.wav, times: src/dog/words.json)"""
import json, re, sys, wave
import numpy as np

R = 48000; W = json.load(open("src/dog/words.json")); LAST = W[-1]["e"]; DUR = round((LAST + 10.4) * 60) / 60
cl = lambda s: re.sub(r"[^a-z0-9' ]", "", s.lower().replace("’", "")).replace("'", "").split()
T = [cl(w["w"])[0] if cl(w["w"]) else "" for w in W]
def say(p, i=0, nth=1):
    p = cl(p)
    for k in range(len(T)):
        if T[k:k + len(p)] == p:
            nth -= 1
            if not nth: return W[k + i]["s"]
    raise SystemExit("not found: " + " ".join(p))
N = int((DUR + 3) * R); rng = np.random.default_rng(4)
tt = lambda d: np.arange(int(d * R)) / R
def put(bus, t, x, v=1.0, pan=0.0):
    a = int(t * R)
    if a < 0 or a >= N: return
    x = x[: N - a]; bus[a:a + len(x), 0] += x * v * np.sqrt((1 - pan) / 2) * 1.414; bus[a:a + len(x), 1] += x * v * np.sqrt((1 + pan) / 2) * 1.414
# ---------------------------------------------------------------- music: marimba, soft bass, brushes
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def mar(m, d=0.9):
    t = tt(d); f = hz(m); return (np.sin(2 * np.pi * f * t) * np.exp(-5.2 * t) + 0.32 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-17 * t) + 0.1 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-42 * t)) * np.minimum(1, t / 0.003)
def bass(m, d=0.55):
    t = tt(d); f = hz(m); return (np.sin(2 * np.pi * f * t) + 0.22 * np.sin(4 * np.pi * f * t)) * np.exp(-3.4 * t) * np.minimum(1, t / 0.008) * np.minimum(1, (d - t) / 0.05)
def pad(ms, d):
    t = tt(d); x = sum(np.sin(2 * np.pi * hz(m) * (1 + q) * t + q * 900) for m in ms for q in (-0.0016, 0.0017)); return x * np.minimum(1, t / 0.5) * np.minimum(1, (d - t) / 0.6) / len(ms)
def noise(d, k):
    x = rng.standard_normal(int(d * R)); x = np.diff(x, prepend=0); return x * np.exp(-k * tt(d))
def kick():
    t = tt(0.28); return np.sin(2 * np.pi * (46 * t + 26 * (1 - np.exp(-34 * t)) / 34 * 3)) * np.exp(-13 * t)
BPM = 104; beat = 60 / BPM; bar = 4 * beat; mus = np.zeros((N, 2), np.float32)
CH = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67]]; CH2 = [[53, 57, 60, 64], [55, 59, 62, 67], [52, 55, 59, 64], [57, 60, 64, 69]]
PAT = [[0, 1.5, 2, 3, 3.5], [0, 0.5, 1.5, 2.5, 3], [0, 1, 1.5, 2.5, 3.5], [0, 0.75, 1.5, 2.25, 3]]
S = [0, say("right now that takes") - 0.3, say("step one"), say("step two"), say("step three"), say("step four"), say("and then this happens"), say("step five"), say("and the dog"), DUR]
#      hook           rise            1               2               3               4               bug             5               end
LOOK = [(0, 0, 0, 1), (1, -3, 1, 0), (0, 0, 1, 1), (1, 0, 2, 1), (0, -5, 3, 1), (0, 2, 0, 1), (1, 2, 1, 1), (0, 5, 2, 1), (0, 0, 0, 1)]
K = {"mar": mar, "bass": bass}; cache = {}
def note(k, m):
    return cache.setdefault((k, m), K[k](m))
kk, sh, sn = kick(), noise(0.05, 95), noise(0.12, 34)
for b in range(int(DUR / bar) + 1):
    t0 = b * bar; sec = max(i for i, s in enumerate(S[:-1]) if t0 + bar * 0.5 >= s); prog, tr, pat, drums = LOOK[sec]; c = (CH2 if prog else CH)[b % 4]; new = t0 - S[sec] < bar
    put(mus, t0, pad([m + tr for m in c[:3]], bar + 0.5), 0.05)
    for j, p in enumerate(PAT[(pat + (b // 8)) % 4]):
        put(mus, t0 + p * beat, note("mar", c[(j * 2 + b) % 4] + 12 + tr), 0.2 * (1 if j == 0 else 0.72), 0.35 * (-1) ** j)
        if b % 2 and j % 2: put(mus, t0 + p * beat + beat / 2, note("mar", c[(j + 1) % 4] + 24 + tr), 0.075, -0.4 * (-1) ** j)
    for p, m in ((0, -24), (1.5, -24), (2.5, -12)): put(mus, t0 + p * beat, note("bass", c[0] + m + tr + (12 if c[0] + m + tr < 28 else 0)), 0.26)
    if drums and not new and b > 1:
        for p in (0, 2): put(mus, t0 + p * beat, kk, 0.3)
        for p in (1, 3): put(mus, t0 + p * beat, sn, 0.035, 0.1)
        for p in range(8): put(mus, t0 + p * beat / 2, sh, 0.022 if p % 2 else 0.012, -0.25)
tm = np.arange(N) / R; lin = lambda a, b: np.clip((tm - a) / (b - a), 0, 1)
b0, b1, e0, e1 = say("and then this happens", 3) + 0.42, say("claude fixes it") - 0.05, say("and the dog", 2) + 0.12, say("hes fine") - 0.1
gain = lin(0, 0.05) * (1 - lin(b0, b0 + 0.09) * (1 - lin(b1, b1 + 0.05))) * (1 - lin(e0, e0 + 0.09) * (1 - lin(e1, e1 + 0.05))) * (1 - lin(DUR - 3.2, DUR - 0.1))
mus *= gain[:, None].astype(np.float32)
# ---------------------------------------------------------------- effects
fx = np.zeros((N, 2), np.float32)
def rd(p):
    w = wave.open(p); r = w.getframerate(); d = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32).reshape(-1, w.getnchannels()) / 32768; d = d.mean(1)
    return d if r == R else np.interp(np.linspace(0, len(d) - 1, int(len(d) * R / r)), np.arange(len(d)), d)
def pop(f=420, up=1.9, d=0.13):
    t = tt(d); return np.sin(2 * np.pi * f * (t + (up - 1) * t * t / d / 2)) * np.exp(-19 * t) * np.minimum(1, t / 0.002)
def thud(f=74, d=0.35):
    t = tt(d); return (np.sin(2 * np.pi * (f * t + 1.6 * (1 - np.exp(-30 * t)))) * np.exp(-12 * t) + 0.25 * noise(d, 60)) * np.minimum(1, t / 0.001)
def ding(m=84, d=0.8):
    t = tt(d); return (np.sin(2 * np.pi * hz(m) * t) + 0.35 * np.sin(2 * np.pi * hz(m) * 2.76 * t) * np.exp(-9 * t)) * np.exp(-5.5 * t) * np.minimum(1, t / 0.002)
def slide(f0, f1, d):
    t = tt(d); f = f0 * (f1 / f0) ** (t / d) * (1 + 0.012 * np.sin(2 * np.pi * 6 * t)); return np.sin(2 * np.pi * np.cumsum(f) / R) * np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.12)
def bark(d=0.16):
    t = tt(d); f = 330 * np.exp(-5 * t) + 170; p = 2 * np.pi * np.cumsum(f) / R; return np.tanh(2.4 * (np.sin(p) + 0.5 * np.sin(2 * p) + 0.3 * np.sin(3 * p) + 0.12 * rng.standard_normal(len(t)))) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.7
def whoosh(d=0.42):
    x = rng.standard_normal(int(d * R)); X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / R); X *= np.exp(-((np.log(f + 1) - np.log(900)) ** 2) / 0.9); x = np.fft.irfft(X, len(x)); return x / np.abs(x).max() * np.sin(np.pi * tt(d) / d) ** 2
LIB = {n: rd(f"public/sfx/{n}.wav") for n in ("click", "coin", "impact", "riser", "tick", "key-1", "key-2", "key-3", "key-4")}
E = lambda t, x, v=0.2, pan=0.0: put(fx, t, LIB[x] if isinstance(x, str) else x, v, pan)
def typing(a, b, v=0.1):
    t = a
    while t < b: E(t, f"key-{rng.integers(1, 5)}", v * rng.uniform(0.7, 1.1)); t += rng.uniform(0.055, 0.095)
P = say
typing(0.05, 0.9); typing(P("and every walk"), P("makes him bigger", 2) + 0.2)
E(P("thats a whole roblox game") - 0.1, whoosh(), 0.18); E(P("and claude can build it") + 0.26, thud(), 0.5)
for i in range(6): E(P("and claude can build it") + 0.4 + i * 0.16, pop(300 + 45 * i), 0.13)
for i in range(3): E(P("he grows with every step") + 0.35 + i * 0.45, pop(260 + 90 * i, 2.2, 0.2), 0.2)
E(P("watch the dog") + 0.62, bark(), 0.09)
t = P("right now that takes"); E(t - 0.3, whoosh(0.5), 0.22)
for i, d in enumerate((0.2, 0.26, 0.32, 0.4)): E(t + d, whoosh(0.3), 0.12, (-1) ** i * 0.5)
for i in range(5): E(P("that takes five steps", 2) + i * 0.09, pop(420 + 60 * i), 0.14)
h = P("called risebrick", 1); r = LIB["riser"][-int(1.0 * R):] * np.linspace(0, 1, int(1.0 * R)); E(h - 1.0, r, 0.16); E(h, "impact", 0.42); E(h, thud(56, 0.6), 0.7)
for i in range(5): E(h + 0.08 + i * 0.045, pop(520 + 70 * i, 1.4, 0.08), 0.12)
typing(P("turns them into one", 3) - 0.75, P("turns them into one", 3) + 0.2); E(P("its not out yet") + 0.14, thud(120, 0.2), 0.3); E(P("the free way") + 0.05, whoosh(), 0.2)
R4 = [P("and hes a chair now"), P("and hes a car"), P("hes a bus"), P("hes a house")]
for i, a in enumerate(R4):
    E(a - 0.05, slide(190 - 18 * i, 420 - 30 * i, 0.4), 0.09); E(a + 0.32, thud(92 - 13 * i, 0.4), 0.45 + 0.08 * i); E(a + 0.75, bark(0.16 + 0.03 * i), 0.09)
for n in ("one", "two", "three", "four", "five"): E(P(f"step {n}") - 0.2, whoosh(0.5), 0.2); E(P(f"step {n}"), thud(98, 0.25), 0.3)
# step 1
E(P("get the free skill") - 0.05, pop(330), 0.15); a = P("it teaches claude") + 0.25
for x, f in ((a, 260), (a + 0.6, 330), (a + 1.15, 390), (a + 1.3, 440), (P("piece by piece") + 0.36, 520)): E(x + 0.1, thud(f / 3, 0.2), 0.28); E(x + 0.1, pop(f), 0.1)
E(P("its the first link"), whoosh(), 0.18); typing(P("its the first link"), P("its the first link") + 0.75); typing(P("your email gets you") - 0.15, P("your email gets you") + 0.55); a = P("gets you the file", 3); E(a - 0.1, "click", 0.3); E(a + 0.05, whoosh(), 0.16); E(P("and a spot on"), ding(79), 0.1)
a = P("dont unzip it"); E(a, slide(300, 700, 0.22), 0.06); E(a + 0.28, thud(110, 0.18), 0.3)
E(P("in claude open"), whoosh(), 0.14); E(P("customize"), "click", 0.3); E(P("then skills", 1) + 0.1, "click", 0.3); E(P("and upload it", 1) + 0.15, "click", 0.3); E(P("and upload it", 1) + 0.5, thud(130, 0.2), 0.3); E(P("done"), ding(84), 0.14)
# step 2
E(P("quick test"), pop(400), 0.12); E(P("which game would") + 0.35, thud(120, 0.2), 0.25); E(P("which game would") + 0.5, thud(135, 0.2), 0.25); E(P("adventure world") - 0.05, pop(420), 0.13); E(P("or walk a dog") + 0.2, pop(480), 0.13); q0 = P("bigger than a bus", 3) + 0.42; c = P("id click the dog")
for i in range(4): E(q0 + i * (c - q0) / 4, "tick", 0.12 + 0.03 * i)
E(c - 0.05, slide(260, 90, 0.5), 0.09); E(c + 0.18, whoosh(), 0.15); E(P("and something weird") + 0.12, slide(130, 420, 0.6), 0.12); E(P("and something weird") + 0.6, thud(60, 0.5), 0.45)
E(P("one small thing plus") - 0.05, thud(100, 0.2), 0.3); E(P("plus one surprise"), whoosh(), 0.12); a = P("plus one surprise", 2); E(a, "impact", 0.2); E(a, thud(82, 0.4), 0.6)
E(P("you water a plant") - 0.15, pop(380), 0.12); a = P("and it lifts your"); E(a, slide(180, 760, 1.25), 0.12); E(a, whoosh(1.1), 0.22); E(P("thats a game") + 0.1, ding(84), 0.12)
a = P("you clean a window"); E(a - 0.25, whoosh(), 0.14); E(a + 0.45, slide(900, 1250, 0.35), 0.035); E(a + 0.95, slide(1150, 850, 0.3), 0.03)
a = P("theres an ocean"); x = whoosh(2.4); E(a - 0.4, x, 0.3); E(a + 1.75, whoosh(0.7), 0.3); E(P("also a game") + 0.1, ding(88), 0.12)
typing(P("make me a roblox") - 0.05, P("make me a roblox", 4) + 0.3); E(P("the skill makes claude") - 0.1, "click", 0.3)
for i in range(3): E(P("with the idea first") - 0.2 + i * 0.17, pop(330 + 70 * i), 0.14)
a = P("pick the one") + 0.35; E(a, "click", 0.32); E(a + 0.08, ding(81), 0.1)
# step 3
a = P("claude needs hands", 2); E(a - 0.02, pop(300, 2.2, 0.18), 0.2); E(a + 0.09, pop(360, 2.2, 0.18), 0.2); E(P("open roblox studio") - 0.3, whoosh(), 0.12)
for p, i in (("click assistant", 1), ("the three dots", 1), ("then manage mcp", 1), ("turn it on", 0), ("pick claude and", 0)): a = P(p, i); E(a - 0.15, whoosh(0.4), 0.13); E(a + 0.2, "click", 0.32)
E(P("turn it on") + 0.35, ding(79), 0.1); E(P("pick claude and") + 0.45, ding(83), 0.1)
JUMP = P("dont skip the restart", 3) - 0.02; E(JUMP, "impact", 0.32); E(JUMP, thud(66, 0.5), 0.75)
for i, d in enumerate((0.8, 1.15, 1.5, 1.85)): E(P("now it can build") + d + 0.3, thud(150 - 12 * i, 0.18), 0.3)
a = P("and if it wont connect") + 0.4; E(a, slide(420, 150, 0.35), 0.09); E(a, "click", 0.2); E(P("claude gives you the scripts"), pop(420), 0.14); a = P("and you paste them"); E(a + 0.1, whoosh(0.6), 0.2); E(a + 0.7, thud(120, 0.2), 0.35); E(a + 0.75, ding(84), 0.1)
# step 4
typing(P("build me the whole game"), P("build me the whole game", 4) + 0.3); a = P("now youve got a hundred")
for i in range(25): E(a + 0.15 + i * 0.05, pop(240 + 14 * i, 1.3, 0.06), 0.09, rng.uniform(-0.5, 0.5))
a = P("and five are broken", 3)
for i in range(3): E(a - 0.1 + i * 0.39, slide(230, 215, 0.14), 0.1)
a = P("which five"); E(a - 0.05, "impact", 0.26)
for i in range(22): E(a + 0.1 + rng.uniform(0, 0.95), thud(rng.uniform(90, 190), 0.14), 0.2, rng.uniform(-0.7, 0.7))
E(P("so we go in three") - 0.1, whoosh(0.9), 0.22)
for i in range(3): E(P("so we go in three") + 0.2 + i * 0.16, thud(110 + 18 * i, 0.22), 0.36)
for x in (P("round one"), P("round two the dog"), P("round three a reason")): E(x - 0.2, whoosh(0.5), 0.16); E(x + 0.2, thud(90, 0.3), 0.34)
for x in (P("press play"), P("press play again")): E(x + 0.24, "click", 0.36)
E(P("good"), ding(84), 0.11); E(P("he grows you get"), slide(200, 480, 0.4), 0.09); E(P("you get a coin") + 0.35, "coin", 0.2); a = P("is that fun for")
for i in range(4): E(a + i * 0.5, "tick", 0.12)
for i in range(16): E(P("more stuff wont") + 0.045 * i + 0.28, thud(rng.uniform(110, 180), 0.12), 0.14, rng.uniform(-0.4, 0.4))
E(P("more stuff wont", 2) + 0.15, whoosh(0.5), 0.24)
for i in range(3): E(P("new dogs") + 0.1 + i * 0.16, bark(0.13 - 0.015 * i), 0.07, (-1) ** i * 0.4)
for i in range(5): E(P("a bigger city") + i * 0.12, thud(120 - 8 * i, 0.22), 0.26)
# the bug: no music
a = P("hes sinking into") - 0.05; q = P("can you spot it", 3) + 0.4; E(P("can you spot it") - 1.0, slide(300, 95, a - P("can you spot it") + 1.0), 0.07)
for i in range(4): E(q + i * (a - q) / 4, "tick", 0.16)
E(a, rd("public/sfx/shutter.wav"), 0.4); E(a + 0.12, whoosh(0.7), 0.16); a = P("write fix it", 1); E(a - 0.2, pop(380), 0.14); E(a + 0.42, slide(500, 220, 0.25), 0.09)
E(P("say two things") - 0.1, whoosh(), 0.16)
for i in range(2): E(P("say two things") + 0.2 + i * 0.22, thud(120 + 20 * i, 0.2), 0.32)
typing(P("the dog sinks into"), P("the dog sinks into", 5) + 0.25); typing(P("he should stand on"), P("he should stand on", 6) + 0.25); E(P("thats it"), whoosh(), 0.2); a = P("claude fixes it"); E(a + 0.1, slide(140, 460, 0.7), 0.1); E(a + 0.85, thud(80, 0.35), 0.45); E(a + 0.9, ding(84), 0.12)
E(P("this works for almost") - 0.1, whoosh(), 0.14); [E(P("this works for almost") + 0.2 + i * 0.28, pop(360 + 50 * i), 0.14) for i in range(3)]; a = P("make it twice as"); E(a + 0.1, slide(280, 560, 0.35), 0.1); E(a + 0.45, "coin", 0.24); E(P("i dont know where") - 0.2, whoosh(), 0.15); E(P("add an arrow") + 0.1, thud(120, 0.2), 0.35); E(P("add an arrow") + 0.25, ding(81), 0.1)
E(P("talk like a player") + 0.35, pop(420), 0.15); E(P("talk like a player") + 0.75, pop(300), 0.13); E(P("not like a programmer") + 0.05, slide(330, 90, 0.4), 0.09)
for i in range(5): E(P("this back and forth") - 0.35 + i * 0.27, pop(330 if i % 2 else 440), 0.14, 0.4 if i % 2 else -0.4)
a = P("exactly what we want") + 0.22; E(a - 0.35, whoosh(0.4), 0.2); E(a, "impact", 0.3); E(a, thud(58, 0.5), 0.6); typing(a + 0.35, a + 1.25); E(a + 0.5, thud(120, 0.2), 0.28)
# step 5
for i in range(4): E(P("make it feel good") + i * 0.714, thud(150, 0.12), 0.16)
E(P("tell claude") + 0.15, pop(360), 0.13); typing(P("when i get a"), P("and play a sound", 1) + 0.8); a = P("make it pop and"); E(a, "coin", 0.3); E(a, pop(500, 2, 0.15), 0.24)
for i in range(5): E(P("same game but") + 0.1 + 0.42 * i, ding(76 + [0, 2, 4, 7, 12][i], 0.6), 0.13); E(P("same game but") + 0.1 + 0.42 * i, pop(400 + 60 * i), 0.13)
E(P("then make the start") - 0.2, whoosh(), 0.16); a = P("in the first ten", 2); E(a - 0.1, whoosh(0.8), 0.24); E(a + 0.5, slide(170, 470, 0.4), 0.11); E(a + 0.85, thud(70, 0.4), 0.45)
E(P("now test it on") - 0.15, whoosh(0.6), 0.2); E(P("because a lot of"), pop(360), 0.13); E(P("then click file") - 0.1, whoosh(0.5), 0.15)
for x in (P("then click file", 2) - 0.05, P("and publish to roblox", 1), P("make it public") + 0.3): E(x, "click", 0.36); E(x + 0.06, ding(81), 0.07)
a = P("one friend", 1); E(a - 0.45, whoosh(0.75), 0.28); E(a + 0.3, pop(420), 0.16); E(P("dont explain anything") + 0.6, slide(420, 250, 0.3), 0.07); a = P("just watch where"); b = P("where he gets stuck", 3)
for i in range(int((b - a) / 0.2)): E(a + i * 0.2, pop(300 + 40 * (i % 2), 1.2, 0.05), 0.09)
E(b, thud(90, 0.3), 0.5); E(b + 0.15, pop(480), 0.14); a = P("your next prompt", 2); E(P("thats your next prompt"), whoosh(), 0.18); typing(a - 0.05, a + 0.55)
# the end
a = P("and the dog"); E(a - 0.2, thud(98, 0.25), 0.36); z = P("yeah hes fine"); E(z - 1.35, whoosh(1.4), 0.3); E(z - 0.55, "impact", 0.36); E(z - 0.55, thud(40, 1.1), 0.8); E(z - 0.1, bark(0.34), 0.11)
E(P("five steps today"), pop(360), 0.12); E(P("one with risebrick"), ding(81), 0.1); E(P("the free skill puts"), thud(110, 0.22), 0.34); E(P("on the list", 2), ding(84), 0.11); E(P("what should grow"), pop(420), 0.13)
# ---------------------------------------------------------------- mix: music steps back while the voice speaks
vo = rd("public/voiceover/dog.wav"); v = np.zeros(N, np.float32); v[: len(vo)] = vo
hop = 480; rms = np.sqrt(np.convolve(np.mean(v[: N // hop * hop].reshape(-1, hop) ** 2, 1), np.ones(25) / 25, "same")); duck = np.interp(np.arange(N), np.arange(len(rms)) * hop, 1 - 0.5 * np.clip(rms / 0.05, 0, 1))
MUS = float(sys.argv[2]) if len(sys.argv) > 2 else 0.5
mix = v[:, None] * 1.0 + mus * (MUS * duck)[:, None] + fx * 0.62
mix = mix[: int(round(DUR * R))]
np.save(sys.argv[1] + ".parts.npy", np.array([np.sqrt(np.mean(v[v != 0] ** 2)), np.sqrt(np.mean((mus * (MUS * duck)[:, None])[: int(140 * R)] ** 2))]))
g = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0; mix = mix * g; lim = 0.89; mix = np.where(np.abs(mix) > 0.7, np.sign(mix) * (0.7 + (lim - 0.7) * np.tanh((np.abs(mix) - 0.7) / (lim - 0.7))), mix)
w = wave.open(sys.argv[1], "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
p = np.load(sys.argv[1] + ".parts.npy"); print("seconds", len(mix) / R, "peak", float(np.abs(mix).max()), "music under voice dB", 20 * np.log10(p[1] / p[0]))
