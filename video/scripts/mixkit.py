"""Small quiet sounds and the voice of a film (FILM=host | cat), used by scripts/<film>-mix.py. Times come from src/<film>/words.json."""
import json, os, re, wave
import numpy as np
FILM = os.environ.get("FILM", "host"); TAIL = {"host": 8.6, "cat": 10}[FILM]; R = 48000; W = json.load(open(f"src/{FILM}/words.json")); LAST = W[-1]["e"]; DUR = round((LAST + TAIL) * 60) / 60
cl = lambda s: re.sub(r"[^a-z0-9 ]", "", s.lower()).split(); T = [cl(w["w"])[0] if cl(w["w"]) else "" for w in W]
def P(p, i=0, nth=1):
    p = cl(p)
    for k in range(len(T)):
        if T[k:k + len(p)] == p:
            nth -= 1
            if not nth: return W[k + i]["s"]
    raise SystemExit("not found: " + " ".join(p))
N = int((DUR + 3) * R); rng = np.random.default_rng(4); fx = np.zeros((N, 2), np.float32); tt = lambda d: np.arange(int(d * R)) / R
def rd(p):
    w = wave.open(p); r = w.getframerate(); d = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32).reshape(-1, w.getnchannels()).mean(1) / 32768
    return d if r == R else np.interp(np.linspace(0, len(d) - 1, int(len(d) * R / r)), np.arange(len(d)), d)
def thud(f=74, d=0.35): t = tt(d); return np.sin(2 * np.pi * (f * t + 1.6 * (1 - np.exp(-30 * t)))) * np.exp(-12 * t) * np.minimum(1, t / 0.002)
def pop(f=420, d=0.12): t = tt(d); return np.sin(2 * np.pi * f * (t + 0.45 * t * t / d)) * np.exp(-24 * t) * np.minimum(1, t / 0.002)
def ding(f=1046.5, d=0.8): t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-9 * t)) * np.exp(-6 * t) * np.minimum(1, t / 0.003)
def bark(d=0.16): t = tt(d); p = 2 * np.pi * np.cumsum(330 * np.exp(-5 * t) + 170) / R; return np.tanh(2.4 * (np.sin(p) + 0.5 * np.sin(2 * p) + 0.3 * np.sin(3 * p) + 0.12 * rng.standard_normal(len(t)))) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.7
def air(d=0.6, c=700):
    x = rng.standard_normal(int(d * R)); X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / R); X *= np.exp(-((np.log(f + 1) - np.log(c)) ** 2) / 0.8); x = np.fft.irfft(X, len(x)); return x / np.abs(x).max() * np.sin(np.pi * tt(d) / d) ** 2
L = {n: rd(f"public/sfx/{n}.wav") for n in ("click", "coin", "key-1", "key-2", "key-3", "key-4")}
def E(t, x, v, pan=0.0):
    x = L[x] if isinstance(x, str) else x; a = int(t * R)
    if 0 <= a < N: x = x[: N - a]; fx[a:a + len(x), 0] += x * v * (1 - pan); fx[a:a + len(x), 1] += x * v * (1 + pan)
def typing(a, b):
    t = a
    while t < b: E(t, f"key-{rng.integers(1, 5)}", 0.05 * rng.uniform(0.7, 1.1)); t += rng.uniform(0.06, 0.1)
click = lambda *ts: [E(t - 0.02, "click", 0.17) for t in ts]
def crunch(seed=1, d=0.34):  # a foot in dry leaves: many tiny snaps
    r = np.random.default_rng(seed); x = np.zeros(int((d + 0.08) * R))
    for _ in range(46):
        a = int(min(d, r.gamma(1.6, 0.06)) * R); n = int(r.uniform(0.003, 0.016) * R); x[a:a + n] += r.standard_normal(n)[: len(x) - a] * np.exp(-np.arange(n) / n * 4) * r.uniform(0.25, 1)
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / R); X *= 1 / (1 + (700 / (f + 1)) ** 4) / (1 + (f / 6500) ** 4); x = np.fft.irfft(X, len(x)); return x / np.abs(x).max()
def save(voice, out):
    vo = rd(voice); mix = np.zeros((N, 2), np.float32); mix[: len(vo)] += vo[:N, None]; mix = (mix + fx)[: int(round(DUR * R))]
    w = wave.open(out, "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes()); print("seconds", len(mix) / R, "peak", float(np.abs(mix).max()), "voice peak", float(np.abs(vo).max()))
