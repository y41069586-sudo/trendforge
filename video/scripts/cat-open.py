"""Puts the opening (three real games) in front of the cat film: python3 scripts/cat-open.py <opening48k.wav> <opening words.json> <voice.wav> <words.json> <out.wav>
Writes src/cat/words.json. OFF = seconds the film of before starts later (whole pictures of 1/30 s); the 3D pictures keep their old numbers, see Foot in src/cat/kit.tsx."""
import json, sys, wave
import numpy as np
LEAD, OFF, R = 0.35, 19.8, 48000
def wav(p):
    w = wave.open(p); assert w.getframerate() == R and w.getnchannels() == 1; return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)
level = lambda a: np.sqrt(np.mean(a[np.abs(a) > 600] ** 2))
a, b = wav(sys.argv[1]), wav(sys.argv[3]); a = a * (level(b) / level(a)); f = int(0.01 * R); a[:f] *= np.linspace(0, 1, f)
room = int((OFF + LEAD - LEAD) * R); y = np.zeros(room + len(b), np.float32); n = min(len(a), room + int(0.3 * R) - int(LEAD * R)); a = a[:n]; a[-f:] *= np.linspace(1, 0, f)
y[int(LEAD * R):int(LEAD * R) + n] += a; y[room:] += b
W = [{"w": w["w"], "s": round(w["s"] + LEAD, 2), "e": round(w["e"] + LEAD, 2)} for w in json.load(open(sys.argv[2]))] + [{"w": w["w"], "s": round(w["s"] + OFF, 2), "e": round(w["e"] + OFF, 2)} for w in json.load(open(sys.argv[4]))]
json.dump(W, open("src/cat/words.json", "w"), ensure_ascii=False, separators=(",", ":"))
o = wave.open(sys.argv[5], "wb"); o.setnchannels(1); o.setsampwidth(2); o.setframerate(R); o.writeframes(y.clip(-32768, 32767).astype(np.int16).tobytes())
print("opening ends", W[[i for i, w in enumerate(W) if w["w"].startswith("Okay")][0] - 1], "voice", len(y) / R, "peak", np.abs(y).max())
