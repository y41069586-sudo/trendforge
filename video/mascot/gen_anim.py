"""Mascot animation for one episode: reads the voice take, its word timings and
the cue file (gestures, faces, layout), and writes
  <out>/anim.json        per-frame channel values for Blender (anim.py)
  <out>/faces/fNNNN.png  one face texture per frame (mouth follows the voice)

Motion: every channel chases its pose target through a damped spring; the
targets themselves blend with an ease, the elbow and hand use softer springs
than the shoulder and lag a few frames, so arms lead, follow through and settle
like a person's instead of snapping between poses.

python3 mascot/gen_anim.py --words src/money/ep1-words.json \
  --voice public/voiceover/money-ep1.mp3 --cues src/money/ep1-mascot.json \
  --vo 0.08 --end 31.2 --fps 30 --out <dir>
"""
import argparse, json, math, os, re, subprocess, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from face import face  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--words", required=True)
ap.add_argument("--voice", required=True)
ap.add_argument("--cues", required=True)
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
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())


def cue_t(c):
    if c is None:
        return 0.0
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


# ------------------------------------------------------------------ mouth
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", A.voice, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True, check=True).stdout
pcm = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
env = np.zeros(NF)
for i in range(NF):
    a = int((T[i] - A.vo - 0.02) * 16000)
    b = int((T[i] - A.vo + 1 / FPS + 0.02) * 16000)
    seg = pcm[max(0, a):max(0, b)]
    env[i] = math.sqrt(float(np.mean(seg ** 2))) if len(seg) else 0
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

# ------------------------------------------------------------------ faces
fc = sorted(((cue_t(c), m) for c, m in cues["faces"]), key=lambda x: x[0])
mode = np.array([[m for t0, m in fc if t0 <= t][-1] if any(t0 <= t for t0, _ in fc) else "happy" for t in T])
wow_boost = np.zeros(NF)
for t0, m in fc:
    if m == "wow":
        wow_boost += np.exp(-np.clip(T - t0, 0, None) * 3.5) * (T >= t0 - 0.05)
blink = np.zeros(NF)
rng = np.random.default_rng(3)
t = 1.2
while t < A.end:
    i0 = int(t * FPS)
    for d, v in enumerate((0.6, 1.0, 0.5)):
        if i0 + d < NF:
            blink[i0 + d] = v
    t += rng.uniform(2.3, 4.2)

# ------------------------------------------------------------------ poses
# arm: flex (forward), abd (outward), tw (upper-arm twist), el (elbow), fingers 0..1 curl per finger (index first), thumb curl
IDLE = dict(flex=8, abd=9, tw=0, el=24, wr=0, fing=[0.35, 0.4, 0.45, 0.5], th=0.3)
OPEN = dict(fing=[0.1, 0.12, 0.15, 0.18], th=0.0)
FIST = dict(fing=[1, 1, 1, 1], th=0.8)
POINT = dict(fing=[0, 1, 1, 1], th=0.8)


def arm(base=IDLE, **kw):
    d = dict(base)
    d.update(kw)
    return d


POSES = {
    "idle": dict(L=arm(), R=arm(), head=(0, 0, 0), torso=(0, 0, 0)),
    "wave": dict(L=arm(flex=12, abd=68, tw=90, el=105, **OPEN), R=arm(), head=(-4, 6, 6), torso=(0, -3, 6), osc="wave"),
    "pointUp": dict(L=arm(), R=arm(flex=12, abd=158, tw=0, el=8, **POINT), head=(-16, 0, 6), torso=(0, 3, 4)),
    "pointUpRight": dict(L=arm(el=34), R=arm(flex=14, abd=142, tw=0, el=12, **POINT), head=(-14, -4, 18), torso=(0, 4, 8)),
    "pointViewer": dict(L=arm(), R=arm(flex=80, abd=12, tw=0, el=8, **POINT), head=(4, 0, 0), torso=(-4, 0, 0)),
    "cheer": dict(L=arm(flex=25, abd=55, tw=90, el=125, **FIST), R=arm(flex=25, abd=55, tw=90, el=125, **FIST), head=(-10, 0, 0), torso=(0, 0, 0), osc="pump"),
    "count1": dict(L=arm(flex=55, abd=24, tw=0, el=100, fing=[0, 1, 1, 1], th=0.9), R=arm(), head=(-2, 6, -4), torso=(0, -2, -4)),
    "count2": dict(L=arm(flex=55, abd=24, tw=0, el=100, fing=[0, 0, 1, 1], th=0.9), R=arm(), head=(-2, 6, -4), torso=(0, -2, -4)),
    "count3": dict(L=arm(flex=55, abd=24, tw=0, el=100, fing=[0, 0, 0, 1], th=0.9), R=arm(), head=(-2, 6, -4), torso=(0, -2, -4)),
    "open": dict(L=arm(flex=50, abd=32, tw=30, el=78, **OPEN), R=arm(flex=50, abd=32, tw=30, el=78, **OPEN), head=(2, 0, 0), torso=(-2, 0, 0)),
    "no": dict(L=arm(flex=40, abd=28, tw=20, el=60, **OPEN), R=arm(flex=40, abd=28, tw=20, el=60, **OPEN), head=(4, 0, 0), torso=(0, 0, 0), osc="shake"),
    "shrug": dict(L=arm(flex=32, abd=48, tw=40, el=88, **OPEN), R=arm(flex=32, abd=48, tw=40, el=88, **OPEN), head=(0, 10, 0), torso=(0, 0, 0)),
}
HOLD = dict(wave=1.6, pointUp=1.1, pointUpRight=1.7, pointViewer=1.0, cheer=0.9, count1=1.0, count2=1.0, count3=1.0, open=1.1, no=1.3, shrug=1.3)

gs = sorted(((cue_t(c), g) for c, g in cues["gestures"]), key=lambda x: x[0])
segs = []  # (start, end, pose)
for k, (t0, g) in enumerate(gs):
    a = max(0, t0 - 0.22)  # anticipate the word a little
    nxt = gs[k + 1][0] - 0.22 if k + 1 < len(gs) else A.end + 1
    b = min(nxt, a + HOLD.get(g, 1.0) + 0.22)
    segs.append((a, b, g))


def flat(p):
    """pose -> flat channel dict"""
    out = {}
    for s in "LR":
        for key in ("flex", "abd", "tw", "el", "wr", "th"):
            out[f"{s}.{key}"] = p[s][key]
        for i, v in enumerate(p[s]["fing"]):
            out[f"{s}.f{i}"] = v
    out["head.pitch"], out["head.roll"], out["head.yaw"] = p["head"]
    out["torso.fwd"], out["torso.side"], out["torso.yaw"] = p["torso"]
    return out


CH = list(flat(POSES["idle"]).keys())
target = {c: np.zeros(NF) for c in CH}
osc = np.zeros((NF,), dtype=object)
cur_from = flat(POSES["idle"])
timeline = []
t_prev_end = 0
# build a piecewise target: idle between segments, pose inside; eased blends
events = []
last = 0.0
for a, b, g in segs:
    if a > last + 0.05:
        events.append((last, "idle"))
    events.append((a, g))
    last = b
events.append((last, "idle"))
events.sort(key=lambda x: x[0])
BLEND = 0.32
prev = flat(POSES["idle"])
vals = {c: np.full(NF, prev[c], float) for c in CH}
for k, (t0, g) in enumerate(events):
    p = flat(POSES[g])
    i0 = int(t0 * FPS)
    i1 = int(events[k + 1][0] * FPS) if k + 1 < len(events) else NF
    for i in range(i0, min(i1, NF)):
        u = min(1, (T[i] - t0) / BLEND)
        e = u * u * u * (u * (u * 6 - 15) + 10)  # smootherstep
        for c in CH:
            vals[c][i] = prev[c] + (p[c] - prev[c]) * e
    # what we actually reached when the next event starts
    if i1 - 1 < NF and i1 - 1 >= 0:
        prev = {c: vals[c][min(i1 - 1, NF - 1)] for c in CH}
    else:
        prev = p
    for i in range(i0, min(i1, NF)):
        osc[i] = POSES[g].get("osc")

# oscillations layered on the targets
ex = {c: np.zeros(NF) for c in ("L.eabd", "R.eabd", "head.shake", "pump")}
for i in range(NF):
    o = osc[i]
    if o == "wave":
        ex["L.eabd"][i] = math.sin(T[i] * 2 * math.pi * 2.4) * 20
    elif o == "shake":
        ex["head.shake"][i] = math.sin(T[i] * 2 * math.pi * 2.3) * 13
    elif o == "pump":
        ex["pump"][i] = math.sin(T[i] * 2 * math.pi * 3.0) * 10

# talking: head nods on longer words, small arm beats, body bounce from the voice
nod = np.zeros(NF)
for w in words:
    d = w["e"] - w["s"]
    if d > 0.28:
        i0 = int((w["s"] + A.vo) * FPS)
        if i0 < NF:
            nod[i0] += min(1.0, d * 2.2)
bounce = mouth * 0.035

# ------------------------------------------------------------------ springs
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


res = {}
for c in CH:
    side, key = c.split(".")
    if side in "LR":
        if key in ("flex", "abd", "tw"):
            res[c] = spring(vals[c], 11, 0.72)
        elif key == "el":
            res[c] = spring(vals[c], 9.5, 0.55, lag=2)
        else:
            res[c] = spring(vals[c], 14, 0.62, lag=3)
    else:
        res[c] = spring(vals[c], 8.5, 0.7, lag=1)
res["L.eabd"] = spring(ex["L.eabd"], 16, 0.5)
res["R.eabd"] = spring(ex["R.eabd"], 16, 0.5)
res["head.yaw"] = res["head.yaw"] + spring(ex["head.shake"], 18, 0.5)
pump = spring(ex["pump"], 16, 0.5)
res["L.el"] = res["L.el"] + pump
res["R.el"] = res["R.el"] + pump
nodk = spring(nod * 9, 14, 0.45)  # impulse -> nod down and back
res["head.pitch"] = res["head.pitch"] + nodk
# breathing + idle sway
res["torso.fwd"] = res["torso.fwd"] + np.sin(T * 2 * math.pi * 0.28) * 1.2
res["torso.yaw"] = res["torso.yaw"] + np.sin(T * 2 * math.pi * 0.17 + 1) * 3
res["torso.z"] = spring(bounce, 12, 0.6) + np.sin(T * 2 * math.pi * 0.28) * 0.012
res["breath"] = 1 + np.sin(T * 2 * math.pi * 0.28) * 0.008

# ------------------------------------------------------------------ write
os.makedirs(os.path.join(A.out, "faces"), exist_ok=True)
cache = {}
for i in range(NF):
    m = mode[i]
    o = float(mouth[i])
    if m == "happy" and not speaking[i]:
        o = 0.82 + 0.06 * math.sin(T[i] * 9)
    o = min(1.0, o + 0.35 * wow_boost[i] * (o > 0.05))
    eyes = "happy" if m == "happy" else "open"
    look = (float(np.clip(res["head.yaw"][i] / 25, -1, 1)), float(np.clip(res["head.pitch"][i] / 20, -1, 1)))
    key = (round(o * 16), eyes, round(blink[i] * 2) if eyes == "open" else 0, round(look[0] * 2), round(look[1] * 2))
    if key not in cache:
        p = os.path.join(A.out, "faces", f"c{len(cache):04d}.png")
        face(key[0] / 16, 1.0, key[1], key[2] / 2, (key[3] / 2, key[4] / 2)).save(p)
        cache[key] = p
    dst = os.path.join(A.out, "faces", f"f{i + 1:04d}.png")
    if os.path.lexists(dst):
        os.remove(dst)
    os.symlink(os.path.basename(cache[key]), dst)

lay = sorted(((cue_t(c), p) for c, p in cues["layout"]), key=lambda x: x[0])
json.dump({"fps": FPS, "frames": NF, "ch": {k: [round(float(x), 4) for x in v] for k, v in res.items()}, "layout": lay}, open(os.path.join(A.out, "anim.json"), "w"))
print("frames", NF, "faces", len(cache))
