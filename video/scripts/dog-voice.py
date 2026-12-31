"""Sets the pauses of the "Dog" video: python3 scripts/dog-voice.py <voice48k.wav> <raw words.json> <out.wav>
Writes src/dog/words.json with film times. PAUSE = (after this word, nth time it is spoken, extra seconds)."""
import json, sys, wave
import numpy as np
LEAD = 0.3
PAUSE = [("now.", 1, 0.55), ("car.", 1, 0.55), ("bus.", 1, 0.55), ("happens.", 2, 0.25), ("it?", 1, 0.75), ("way.", 2, 0.45), ("dog?", 1, 1.1), ("fine.", 1, 0.35)]
w = wave.open(sys.argv[1]); R = w.getframerate(); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)
W = json.load(open(sys.argv[2])); cuts = []
for p, n, ex in PAUSE:
    i = [k for k, x in enumerate(W) if x["w"] == p][n - 1]
    e, s = W[i]["e"], W[i + 1]["s"]
    # quietest 60 ms between the two words
    c = min(np.arange(e + 0.05, s - 0.05, 0.02), key=lambda q: np.abs(a[int(q * R):int((q + 0.06) * R)]).mean()) + 0.03
    cuts.append((c, ex, i))
out, pos, F = [np.zeros(int(LEAD * R), np.float32)], 0, int(0.02 * R)
for c, ex, _ in sorted(cuts):
    j = int(c * R); s = a[pos:j].copy(); s[-F:] *= np.linspace(1, 0, F); out += [s, np.zeros(int(ex * R), np.float32)]; pos = j
    a[j:j + F] *= np.linspace(0, 1, F)
out.append(a[pos:]); y = np.concatenate(out)
for i, x in enumerate(W):
    d = LEAD + sum(ex for _, ex, k in cuts if k < i); x["s"], x["e"] = round(x["s"] + d, 2), round(x["e"] + d, 2)
json.dump(W, open("src/dog/words.json", "w"), ensure_ascii=False, separators=(",", ":"))
o = wave.open(sys.argv[3], "wb"); o.setnchannels(1); o.setsampwidth(2); o.setframerate(R); o.writeframes(y.clip(-32768, 32767).astype(np.int16).tobytes())
print("last word ends", W[-1]["e"], "voice", len(y) / R)
