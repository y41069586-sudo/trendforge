"""Mascot animation for one episode: reads the voice take, its word timings and
the cue file (gestures, faces, layout), and writes
  <out>/anim.json        per-frame channel values for Blender (anim.py) + pointer beams
  <out>/faces/fNNNN.png  one face texture per frame (mouth follows the voice)

Two passes when the cues point at things on screen:
  1. gen_anim.py ...            writes <out>/points.json and stops
  2. blender -b mascot.blend -P solve.py -- <out>/points.json <out>/solved.json
  3. gen_anim.py ... again      uses solved.json for the pointing poses

Motion
- Every channel chases its pose target through a damped spring; targets blend
  with an ease. Elbows and hands use softer springs and lag the shoulder, so the
  arm leads, follows through and settles. Fingers are critically damped and
  clamped, so they never bend backwards or past a fist.
- While he talks and no gesture runs, the hands sit in front of the body and
  beat on stressed words (alternating hands); head and body keep moving with
  the phrase (tilts per phrase, nods on stresses, soft drift), so he never
  freezes.
- Pointing gestures aim at screen positions (solved in Blender), the head and
  eyes turn to the target, and the beam list tells Remotion when to draw the
  line from the fingertip to the target.

python3 mascot/gen_anim.py --words src/money/ep1-words.json \
  --voice public/voiceover/money-ep1.mp3 --cues src/money/ep1-mascot.json \
  --presets src/money/mascot-presets.json --vo 0.08 --end 31.2 --fps 30 --out <dir>
"""
import argparse, json, math, multiprocessing, os, re, subprocess, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from face import face  # noqa: E402
from poses import AIM, EXTRA  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--words", required=True)
ap.add_argument("--voice", required=True)
ap.add_argument("--cues", required=True)
ap.add_argument("--presets", required=True)
ap.add_argument("--vo", type=float, default=0.08)
ap.add_argument("--end", type=float, required=True)
ap.add_argument("--fps", type=int, default=30)
ap.add_argument("--out", required=True)
A = ap.parse_args()

FPS = A.fps
NF = int(math.ceil(A.end * FPS))
T = np.arange(NF) / FPS
words = json.load(open(A.words))
cues = json.load(open(A.cues))
PR = json.load(open(A.presets))
IW, IH = 960, 1200  # mascot render size
rng = np.random.default_rng(7)
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
os.makedirs(A.out, exist_ok=True)


def cue_t(c):
    if c is None:
        return 0.0
    if isinstance(c, (int, float)):
        return float(c)
    if isinstance(c, dict):
        return A.end + c["end"]
    text, nth = (c, 1) if isinstance(c, str) else c
    seen = 0
    for w in words:
        if norm(w["w"]) == norm(text):
            seen += 1
            if seen == nth:
                return w["s"] + A.vo
    raise SystemExit(f"cue {c} not in take")


lay = sorted(((cue_t(c), p) for c, p in cues.get("layout", [])), key=lambda x: x[0])


def preset_at(t):
    return [p for t0, p in lay if t0 <= t + 1e-6][-1]


def to_image(xy, preset):
    p = PR["presets"][preset]
    h = p["h"]
    w = h * PR["aspect"]
    left, top = p["cx"] - PR["bodyX"] * w, p["foot"] - PR["hemY"] * h
    return ((xy[0] - left) / w * IW, (xy[1] - top) / h * IH)


def bump(t0, tau=0.12):
    """smooth 0 -> 1 -> 0 pulse peaking tau after t0"""
    x = np.clip((T - t0) / tau, 0, None)
    return x * x * np.exp(2 * (1 - x))


def spring(x_target, w=12.0, z=0.7, lag=0, sub=8):
    x_target = np.concatenate([np.full(lag, x_target[0]), x_target])[:NF]
    out = np.zeros(NF)
    x, v = x_target[0], 0.0
    dt = 1 / FPS / sub
    for i in range(NF):
        for _ in range(sub):
            a = w * w * (x_target[i] - x) - 2 * z * w * v
            v += a * dt
            x += v * dt
        out[i] = x
    return out


def noise(amp, lo=0.25, hi=1.0):
    """smooth drift: three slow sines with random phases"""
    out = np.zeros(NF)
    for k in range(3):
        f = rng.uniform(lo, hi)
        out += np.sin(T * 2 * math.pi * f + rng.uniform(0, 6.3)) / (k + 1)
    return out * amp / 1.6


# ------------------------------------------------------------------ voice
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", A.voice, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True, check=True).stdout
pcm = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
env = np.zeros(NF)
zcr = np.zeros(NF)
for i in range(NF):
    a = int((T[i] - A.vo - 0.02) * 16000)
    b = int((T[i] - A.vo + 1 / FPS + 0.02) * 16000)
    seg = pcm[max(0, a):max(0, b)]
    if len(seg) > 8:
        env[i] = math.sqrt(float(np.mean(seg ** 2)))
        zcr[i] = float(np.mean(np.abs(np.diff(np.sign(seg))) > 0))
ref = np.percentile(env[env > 0.005], 90) if np.any(env > 0.005) else 1
mo = np.clip(env / ref, 0, 1.2) ** 0.75
speaking = np.zeros(NF, bool)
for w in words:
    a, b = w["s"] + A.vo - 0.03, w["e"] + A.vo + 0.03
    speaking[(T >= a) & (T <= b)] = True
mo = np.where(speaking, mo, 0)
sm = np.zeros(NF)
for i in range(1, NF):
    k = 0.65 if mo[i] > sm[i - 1] else 0.45  # fast open, slightly slower close
    sm[i] = sm[i - 1] + (mo[i] - sm[i - 1]) * k
mouth = np.clip(sm, 0, 1)
# mouth shape: many zero crossings = hissy / bright ("s", "ee") -> spread; few = round ("oo", "o")
zs = zcr[speaking & (env > 0.01)]
zmed, zhi = (np.median(zs), np.percentile(zs, 85)) if len(zs) else (0.1, 0.2)
wide = np.clip((zcr - zmed) / max(1e-6, zhi - zmed), -1, 1)
wide = np.where(speaking, wide, 0.3)
ws = np.zeros(NF)
for i in range(1, NF):
    ws[i] = ws[i - 1] + (wide[i] - ws[i - 1]) * 0.5
wide = ws

# phrases: words with short gaps belong together
phrases = []
for w in words:
    s, e = w["s"] + A.vo, w["e"] + A.vo
    if phrases and s - phrases[-1][1] < 0.32:
        phrases[-1][1] = e
    else:
        phrases.append([s, e])
in_phrase = np.zeros(NF, bool)
for s, e in phrases:
    in_phrase[(T >= s - 0.2) & (T <= e + 0.3)] = True

# stressed words: long, or loud for their length
stress = []
for w in words:
    s, e = w["s"] + A.vo, w["e"] + A.vo
    i0, i1 = int(s * FPS), max(int(s * FPS) + 1, int(e * FPS))
    pk = float(np.max(env[i0:i1])) / ref if i1 <= NF else 0
    if e - s > 0.24 or pk > 0.95:
        stress.append((s, min(1.0, 0.5 + (e - s) * 1.4)))

# ------------------------------------------------------------------ faces
fc = sorted(((cue_t(c), m) for c, m in cues["faces"]), key=lambda x: x[0])
mode = np.array([[m for t0, m in fc if t0 <= t][-1] if any(t0 <= t for t0, _ in fc) else "happy" for t in T])
wow_boost = np.zeros(NF)
for t0, m in fc:
    if m == "wow":
        wow_boost += np.exp(-np.clip(T - t0, 0, None) * 3.5) * (T >= t0 - 0.05)
blink = np.zeros(NF)
t = 1.2
while t < A.end:
    i0 = int(t * FPS)
    for d, v in enumerate((0.6, 1.0, 0.5)):
        if i0 + d < NF:
            blink[i0 + d] = v
    t += rng.uniform(2.3, 4.2)

# ------------------------------------------------------------------ poses
# arm: flex (forward), abd (outward), tw (upper-arm twist), el (elbow), wr (wrist), pr (forearm twist, + = palm to body)
# fingers: fi fm fr fp curl 0..1 (index, middle, ring, pinky), sp spread, th thumb curl
RELAX = dict(fi=0.2, fm=0.27, fr=0.34, fp=0.42, sp=0.12, th=0.2)
OPEN = dict(fi=0.05, fm=0.06, fr=0.08, fp=0.1, sp=1.0, th=0.0)
FIST = dict(fi=1, fm=1, fr=1, fp=1, sp=0, th=1)
POINT = dict(fi=0, fm=1, fr=1, fp=1, sp=0, th=1)
IDLE = dict(flex=5, abd=6, tw=0, el=14, wr=0, pr=75, eabd=0, **RELAX)


def arm(base=IDLE, **kw):
    d = dict(base)
    d.update(kw)
    return d


TALK_L = arm(flex=26, abd=14, tw=20, el=72, pr=40, fi=0.14, fm=0.2, fr=0.26, fp=0.32, sp=0.35)
TALK_R = arm(flex=22, abd=16, tw=20, el=66, pr=40, fi=0.14, fm=0.2, fr=0.26, fp=0.32, sp=0.35)
COUNT = dict(flex=22, abd=48, tw=78, el=100, pr=128)
POSES = {
    "idle": dict(L=arm(), R=arm(), head=(0, 0, 0), torso=(0, 0, 0)),
    "talk": dict(L=TALK_L, R=TALK_R, head=(0, 0, 0), torso=(-1.5, 0, 0)),
    "wave": dict(L=arm(flex=12, abd=68, tw=90, el=105, pr=140, **OPEN), R=arm(), head=(-4, 6, 6), torso=(0, -3, 6), osc="wave"),
    "pointViewer": dict(L=arm(TALK_L, el=50), R=arm(flex=80, abd=12, tw=0, el=8, pr=0, **POINT), head=(4, 0, 0), torso=(-4, 0, 0)),
    "cheer": dict(L=arm(flex=25, abd=55, tw=90, el=125, pr=0, **FIST), R=arm(flex=25, abd=55, tw=90, el=125, pr=0, **FIST), head=(-10, 0, 0), torso=(0, 0, 0), osc="pump"),
    "count1": dict(L=arm(**COUNT, fi=0, fm=1, fr=1, fp=1, sp=0, th=1), R=arm(TALK_R), head=(-2, 6, -4), torso=(0, -2, -4)),
    "count2": dict(L=arm(**COUNT, fi=0, fm=0, fr=1, fp=1, sp=0.6, th=1), R=arm(TALK_R), head=(-2, 6, -4), torso=(0, -2, -4)),
    "count3": dict(L=arm(**COUNT, fi=0, fm=0, fr=0, fp=1, sp=0.6, th=1), R=arm(TALK_R), head=(-2, 6, -4), torso=(0, -2, -4)),
    "open": dict(L=arm(flex=50, abd=32, tw=30, el=78, pr=-20, **OPEN), R=arm(flex=50, abd=32, tw=30, el=78, pr=-20, **OPEN), head=(2, 0, 0), torso=(-2, 0, 0)),
    "no": dict(L=arm(flex=40, abd=28, tw=20, el=60, pr=-20, **OPEN), R=arm(flex=40, abd=28, tw=20, el=60, pr=-20, **OPEN), head=(4, 0, 0), torso=(0, 0, 0), osc="shake"),
    "shrug": dict(L=arm(flex=32, abd=48, tw=40, el=88, pr=-30, **OPEN), R=arm(flex=32, abd=48, tw=40, el=88, pr=-30, **OPEN), head=(0, 10, 0), torso=(0, 0, 0)),
}
POSES.update(EXTRA)
HOLD = dict(wave=1.6, point=1.7, pointViewer=1.0, cheer=0.9, count1=1.0, count2=1.0, count3=1.0, open=1.1, no=1.3, shrug=1.3)
HEAD_PX = (480, 470)  # head centre in the mascot render

gs = []
for k, g in enumerate(cues["gestures"]):
    gs.append((cue_t(g[0]), g[1], g[2] if len(g) > 2 else {}, k))
gs.sort(key=lambda x: x[0])

# pointing requests in image pixels, solved in Blender
points = []
for t0, name, arg, k in gs:
    if name == "point":
        x, y = arg["px"] if "px" in arg else to_image(arg["at"], preset_at(t0))
        points.append({"id": f"p{k}", "side": arg.get("side", "R"), "x": round(x, 1), "y": round(y, 1)})
solved_path = os.path.join(A.out, "solved.json")
if points:
    json.dump(points, open(os.path.join(A.out, "points.json"), "w"), indent=1)
    solved = json.load(open(solved_path)) if os.path.exists(solved_path) else {}
    if any(p["id"] not in solved for p in points):
        print("SOLVE FIRST: blender -b mascot.blend -P mascot/solve.py --", os.path.join(A.out, "points.json"), solved_path)
        raise SystemExit(2)
    for p in points:
        s = solved[p["id"]]
        side = p["side"]
        other = "L" if side == "R" else "R"
        dx = float(np.clip((p["x"] - HEAD_PX[0]) / 480, -1, 1))
        dy = float(np.clip((p["y"] - HEAD_PX[1]) / 600, -1, 1))
        pz = dict(head=(float(np.clip(dy * 26, -24, 12)), -dx * 5, float(np.clip(dx * 30, -28, 28))), torso=(0, 0, dx * 7), look=(dx, dy))
        pz[side] = arm(flex=s["flex"], abd=s["abd"], tw=0, el=s["el"], wr=0, pr=0, **AIM)
        pz[other] = arm(TALK_L if other == "L" else TALK_R, el=40, flex=12)
        POSES[p["id"]] = pz

segs = []  # (start, end, pose, cue args)
for k, (t0, name, arg, idx) in enumerate(gs):
    pose = f"p{idx}" if name == "point" else name
    a = max(0, t0 - 0.22)  # anticipate the word a little
    nxt = gs[k + 1][0] - 0.22 if k + 1 < len(gs) else A.end + 1
    b = min(nxt, a + arg.get("hold", HOLD.get(name, 1.0)) + 0.22)
    segs.append((a, b, pose, arg))

# per-frame label: gesture, else talk while a phrase runs, else idle
label = np.array(["talk" if in_phrase[i] else "idle" for i in range(NF)], dtype=object)
for a, b, g, _ in segs:
    label[(T >= a) & (T < b)] = g
# talk/idle runs shorter than 0.35 s keep the previous pose (no twitching)
events = []
i = 0
while i < NF:
    j = i
    while j < NF and label[j] == label[i]:
        j += 1
    short = (j - i) / FPS < 0.35 and label[i] in ("talk", "idle")
    if short and events:
        label[i:j] = events[-1][1]
    else:
        events.append((T[i], label[i]))
    i = j


def flat(p):
    out = {}
    for s in "LR":
        for key, v in p[s].items():
            out[f"{s}.{key}"] = v
    out["head.pitch"], out["head.roll"], out["head.yaw"] = p["head"]
    out["torso.fwd"], out["torso.side"], out["torso.yaw"] = p["torso"]
    lk = p.get("look", (0.0, 0.0))
    out["look.x"], out["look.y"], out["look.on"] = lk[0], lk[1], 1.0 if "look" in p else 0.0
    return out


CH = list(flat(POSES["idle"]).keys())
prev = flat(POSES["idle"])
vals = {c: np.full(NF, prev[c], float) for c in CH}
osc = np.full(NF, None, dtype=object)
for k, (t0, g) in enumerate(events):
    p = flat(POSES[g])
    blend = 0.45 if g in ("talk", "idle") else 0.32
    i0 = int(round(t0 * FPS))
    i1 = int(round(events[k + 1][0] * FPS)) if k + 1 < len(events) else NF
    for i in range(i0, min(i1, NF)):
        u = min(1, (T[i] - t0) / blend)
        e = u * u * u * (u * (u * 6 - 15) + 10)  # smootherstep
        for c in CH:
            vals[c][i] = prev[c] + (p[c] - prev[c]) * e
        osc[i] = POSES[g].get("osc")
    prev = {c: vals[c][min(i1, NF) - 1] for c in CH}

# oscillations layered on the targets
ex = {c: np.zeros(NF) for c in ("L.eabd", "head.shake", "pump")}
for i in range(NF):
    o = osc[i]
    if o == "wave":
        ex["L.eabd"][i] = math.sin(T[i] * 2 * math.pi * 2.4) * 20
    elif o == "shake":
        ex["head.shake"][i] = math.sin(T[i] * 2 * math.pi * 2.3) * 13
    elif o == "pump":
        ex["pump"][i] = math.sin(T[i] * 2 * math.pi * 3.0) * 10

# ------------------------------------------------------------------ springs
res = {}
for c in CH:
    side, key = c.split(".")
    if side in "LR":
        if key in ("flex", "abd", "tw"):
            res[c] = spring(vals[c], 11, 0.72)
        elif key in ("el", "eabd"):
            res[c] = spring(vals[c], 9.5, 0.6, lag=2)
        elif key in ("wr", "pr"):
            res[c] = spring(vals[c], 12, 0.8, lag=3)
        else:  # fingers: no overshoot, never past straight or a fist
            res[c] = np.clip(spring(vals[c], 16, 1.0, lag=3), -0.8 if key == "th" else 0, 2.6 if key == "sp" else 1)
    elif side == "look":
        res[c] = spring(vals[c], 10, 1.0)
    else:
        res[c] = spring(vals[c], 8.5, 0.72, lag=1)
talkw = np.clip(spring(np.array([1.0 if l == "talk" else 0.0 for l in label]), 7, 1.0), 0, 1)
speakw = np.clip(spring(in_phrase.astype(float), 6, 1.0), 0, 1)

# talking beats: alternate hands, quick drop of the forearm and a flick of the wrist on stressed words
beat = {"L": np.zeros(NF), "R": np.zeros(NF)}
side = "R"
for s, amp in stress:
    beat[side] += bump(s - 0.06, 0.13) * amp
    if rng.random() < 0.7:
        side = "L" if side == "R" else "R"
for s in "LR":
    b = beat[s] * talkw
    res[f"{s}.el"] -= b * 16
    res[f"{s}.flex"] += b * 5
    res[f"{s}.wr"] += b * 14
    res[f"{s}.sp"] = np.clip(res[f"{s}.sp"] + b * 0.4, 0, 2.6)
    for f in ("fi", "fm", "fr", "fp"):
        res[f"{s}.{f}"] = np.clip(res[f"{s}.{f}"] - b * 0.12, 0, 1)
    # hands never fully still while talking
    res[f"{s}.el"] += noise(5, 0.3, 0.8) * talkw
    res[f"{s}.abd"] += noise(3, 0.2, 0.6) * talkw
    res[f"{s}.pr"] += noise(8, 0.2, 0.5) * talkw

# motions of the poses in poses.py: weight follows the pose, so they fade in and out
def oscw(name, w=9):
    return np.clip(spring(np.array([1.0 if o == name else 0.0 for o in osc]), w, 1.0), 0, 1)


TAU = 2 * math.pi
F4 = ("fi", "fm", "fr", "fp")
typ, wig, wag, ham, rub, wv, wei, bob = (oscw(n) for n in ("type", "wiggle", "wag", "hammer", "rub", "wave2", "weigh", "bob"))
# typing: the hands hit alternately, a different finger strikes every time
KEY = 0.115
order = rng.integers(0, 4, int(A.end / KEY) + 4)
for n in range(int(A.end / KEY)):
    s, hit = "LR"[n % 2], bump(n * KEY, 0.045)
    res[f"{s}.{F4[order[n]]}"] = np.clip(res[f"{s}.{F4[order[n]]}"] + typ * hit * 0.42, 0, 1)
    res[f"{s}.el"] -= typ * hit * 6
    res[f"{s}.wr"] += typ * hit * 7
res["torso.side"] += typ * np.sin(T * TAU * 2.1) * 1.6
for n, f in enumerate(F4):
    for s, ph in (("L", 0.0), ("R", 0.9)):
        res[f"{s}.{f}"] = np.clip(res[f"{s}.{f}"] + wig * (0.26 + 0.26 * np.sin(T * TAU * 2.0 - n * 0.95 + ph)), 0, 1)
        res[f"{s}.{f}"] = np.clip(res[f"{s}.{f}"] + wv * (0.16 + 0.16 * np.sin(T * TAU * 2.6 - n * 0.6)), 0, 1)
for s, ph in (("L", 0.0), ("R", math.pi)):
    res[f"{s}.eabd"] += wig * np.sin(T * TAU * 1.3 + ph) * 6
    res[f"{s}.el"] += wei * np.sin(T * TAU * 0.8 + ph) * 7
    res[f"{s}.el"] += bob * np.sin(T * TAU * 2.2) * 5
res["R.eabd"] += wag * np.sin(T * TAU * 2.5) * 21 + wv * np.sin(T * TAU * 2.2) * 20
res["head.yaw"] += wag * np.sin(T * TAU * 2.5 + 0.6) * 7
pound = np.abs(np.sin(T * TAU * 1.9))
res["R.el"] += ham * (pound * 34 - 8)
res["L.el"] -= ham * (1 - pound) ** 3 * 9
res["torso.fwd"] += ham * (1 - pound) ** 3 * 3
jab = oscw("jab")
for s in "LR":  # pointing: two small pushes toward the target
    res[f"{s}.el"] += jab * (res[f"{s}.abd"] > 80) * (3 + 7 * np.sin(T * TAU * 1.7))
res["R.fi"] = np.clip(res["R.fi"] + rub * np.sin(T * TAU * 3.2) * 0.16, 0, 1)
res["R.fm"] = np.clip(res["R.fm"] + rub * np.sin(T * TAU * 3.2 + 0.5) * 0.16, 0, 1)
res["R.th"] = np.clip(res["R.th"] - rub * np.sin(T * TAU * 3.2) * 0.2, -0.8, 1)
# whole-body accents: hops on cue
hop = np.zeros(NF)
for c in cues.get("hops", []):
    h0 = cue_t(c)
    u = (T - h0 + 0.1) / 0.36
    hop += np.where((u > 0) & (u < 1), 4 * u * (1 - u), 0) * 0.32 - bump(h0 - 0.26, 0.09) * 0.07 - bump(h0 + 0.25, 0.07) * 0.09

res["L.eabd"] = res["L.eabd"] + spring(ex["L.eabd"], 16, 0.5)
res["head.yaw"] = res["head.yaw"] + spring(ex["head.shake"], 18, 0.5)
pump = spring(ex["pump"], 16, 0.5)
res["L.el"] = res["L.el"] + pump
res["R.el"] = res["R.el"] + pump

# head: a new tilt per phrase, nods on stresses, slow drift; less of it while he looks at a target
tilt_r, tilt_y = np.zeros(NF), np.zeros(NF)
for s, e in phrases:
    m = (T >= s - 0.15) & (T <= e + 0.2)
    tilt_r[m] = rng.uniform(-5, 5)
    tilt_y[m] = rng.uniform(-7, 7)
free = 1 - 0.6 * np.clip(res["look.on"], 0, 1)
nods = np.zeros(NF)
for s, amp in stress:
    nods += bump(s - 0.04, 0.11) * amp
res["head.roll"] += spring(tilt_r, 4.5, 0.9) * free + noise(2.0, 0.3, 0.9) * (0.4 + 0.6 * speakw)
res["head.yaw"] += spring(tilt_y, 4.5, 0.9) * free + noise(3.0, 0.25, 0.8) * (0.4 + 0.6 * speakw)
res["head.pitch"] += nods * 6 + noise(1.6, 0.3, 1.0) * (0.4 + 0.6 * speakw)
# body: leans into stresses, bounces with the voice, breathes and sways
res["torso.fwd"] += nods * 2.2 + np.sin(T * 2 * math.pi * 0.28) * 1.2
res["torso.side"] += noise(1.4, 0.15, 0.4) + spring(tilt_r, 3.5, 0.9) * 0.35 * free
res["torso.yaw"] += noise(3.0, 0.12, 0.35)
res["torso.z"] = spring(mouth * 0.03, 12, 0.6) + nods * 0.02 + np.sin(T * 2 * math.pi * 0.28) * 0.012
res["torso.z"] = res["torso.z"] + hop
res["breath"] = 1 + np.sin(T * 2 * math.pi * 0.28) * 0.008

# camera: slow orbit between cued angles [cue, azimuth, elevation]
cams = sorted(((cue_t(c), az, el) for c, az, el in cues.get("cam", [])), key=lambda x: x[0])
if cams:
    az, el = np.zeros(NF), np.zeros(NF)
    for t0, a_, e_ in cams:
        az[T >= t0], el[T >= t0] = a_, e_
    res["cam.az"], res["cam.el"] = spring(az, 3.2, 1.0) + noise(1.2, 0.1, 0.3), spring(el, 3.2, 1.0)

# eyes: at the target while pointing, else at the viewer with small glances
sacc = np.zeros((NF, 2))
t = 0.0
while t < A.end:
    sacc[int(t * FPS):] = (rng.uniform(-0.25, 0.25), rng.uniform(-0.15, 0.12))
    t += rng.uniform(0.7, 1.8)
on = np.clip(res.pop("look.on"), 0, 1)
look_x = on * res.pop("look.x") + (1 - on) * (sacc[:, 0] - res["head.yaw"] / 45)
look_y = on * res.pop("look.y") + (1 - on) * (sacc[:, 1] - res["head.pitch"] / 40)

# ------------------------------------------------------------------ beams (for Remotion)
beams = [{"from": round(a + 0.45, 3), "to": round(b - 0.12, 3), "side": arg.get("side", "R"), "at": arg["at"]}
         for a, b, g, arg in segs if "at" in arg]

# ------------------------------------------------------------------ write
os.makedirs(os.path.join(A.out, "faces"), exist_ok=True)
cache, jobs = {}, []
for i in range(NF):
    m = mode[i]
    o = float(mouth[i])
    if m == "happy" and not speaking[i]:
        o = 0.82 + 0.06 * math.sin(T[i] * 9)
    o = min(1.0, o + 0.35 * wow_boost[i] * (o > 0.05))
    eyes = "happy" if m == "happy" else "open"
    brow, smile = {"wow": ((1.0, 1.0, -6), 1.0), "sly": ((1.3, 0.0, 6), 0.7), "oops": ((0.7, 0.7, -14), -0.5)}.get(m, (None, 1.0))
    lk = (float(np.clip(look_x[i], -1, 1)), float(np.clip(look_y[i], -1, 1)))
    wd = float(wide[i]) if speaking[i] else 0.0
    key = (round(o * 16), eyes, round(blink[i] * 2) if eyes == "open" else 0, round(lk[0] * 3), round(lk[1] * 3), round(wd * 2), brow, smile)
    if key not in cache:
        # named after their content, so unchanged faces survive the next run
        p = os.path.join(A.out, "faces", "c_" + re.sub(r"[^0-9a-zA-Z.-]+", "_", str(key)) + ".png")
        if not os.path.exists(p):
            jobs.append((key, p))
        cache[key] = p
    dst = os.path.join(A.out, "faces", f"f{i + 1:04d}.png")
    if os.path.lexists(dst):
        os.remove(dst)
    os.symlink(os.path.basename(cache[key]), dst)

def draw(job):
    key, p = job
    face(key[0] / 16, key[7], key[1], key[2] / 2, (key[3] / 3, key[4] / 3), brow=key[6], wide=key[5] / 2).save(p, compress_level=1)


with multiprocessing.get_context("fork").Pool(os.cpu_count()) as pool:
    pool.map(draw, jobs, chunksize=4)

json.dump({"fps": FPS, "frames": NF, "ch": {k: [round(float(x), 4) for x in v] for k, v in res.items()}, "layout": lay, "beams": beams}, open(os.path.join(A.out, "anim.json"), "w"))
print("frames", NF, "faces", len(cache), "beams", len(beams), "stresses", len(stress))
