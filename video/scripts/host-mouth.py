"""Mouth and hand beats of the host from the voice: python3 scripts/host-mouth.py <voice48k.wav>  ->  src/host/mouth.json (60 values a second)
o = how far open, w = spread (+) or round (-), l / r = beats of the left and right hand on stressed words"""
import json, math, os, sys, wave
SRC = f"src/{os.environ.get('FILM', 'host')}"  # FILM=cat for the cat film
import numpy as np
f = wave.open(sys.argv[1]); R = f.getframerate(); a = np.frombuffer(f.readframes(f.getnframes()), np.int16).astype(np.float32) / 32768
W = json.load(open(f"{SRC}/words.json")); N = int((W[-1]["e"] + 3) * 60); T = np.arange(N) / 60
sp = np.zeros(N, bool)
for x in W: sp[(T >= x["s"] - 0.04) & (T <= x["e"] + 0.05)] = True
env, z = np.zeros(N), np.zeros(N)
for i in range(N):
    s = a[max(0, int((T[i] - 0.015) * R)):int((T[i] + 0.03) * R)]
    if len(s) > 9: env[i], z[i] = math.sqrt(float((s ** 2).mean())), float((np.abs(np.diff(np.sign(s))) > 0).mean())
ref = np.percentile(env[env > 0.01], 88)
g = np.where(sp, np.clip(env / ref, 0, 1.15) ** 0.8, 0)
o = np.zeros(N)
for i in range(1, N): o[i] = o[i - 1] + (g[i] - o[i - 1]) * (0.5 if g[i] > o[i - 1] else 0.32)
v = z[sp & (env > 0.02)]; m, h = np.median(v), np.percentile(v, 85)
w = np.where(sp, np.clip((z - m) / (h - m), -1, 1), 0); w = np.convolve(w, np.ones(5) / 5, "same")
b = [np.zeros(N), np.zeros(N)]; k = 0; last = -9
for x in W:
    if (x["e"] - x["s"] > 0.27) and x["s"] - last > 0.5:
        u = np.clip((T - x["s"] + 0.08) / 0.13, 0, None); b[k % 2] += u * u * np.exp(2 * (1 - u)); k += 1; last = x["s"]
q = lambda y: [round(float(c), 2) for c in y]
json.dump({"o": q(np.clip(o * 0.85, 0, 1)), "w": q(w), "l": q(np.clip(b[0], 0, 1.2)), "r": q(np.clip(b[1], 0, 1.2))}, open(f"{SRC}/mouth.json", "w"), separators=(",", ":"))
print(N, "values", k, "beats")
