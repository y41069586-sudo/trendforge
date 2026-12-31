"""Sets the pauses of the "Host" video: python3 scripts/host-voice.py <voice48k.wav> <raw words.json> <out.wav>
Writes src/host/words.json with film times. src/host/pauses.json = [after this phrase, extra seconds]. FILM=cat uses src/cat."""
import json, os, re, sys, wave
import numpy as np
LEAD = 0.35
SRC = f"src/{os.environ.get('FILM', 'host')}"
PAUSE = json.load(open(f"{SRC}/pauses.json"))
w = wave.open(sys.argv[1]); R = w.getframerate(); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32).copy()
W = json.load(open(sys.argv[2])); N = [re.sub(r"[^a-z0-9]", "", x["w"].lower()) for x in W]; cuts = []; last = -1
for p, ex in PAUSE:
    q = p.split(); back = 0 if ex > 0 else 1; ex = ex if ex > 0 else 0.3
    i = next((k for k in range(max(0, last - 3), len(N) - len(q) + 1) if N[k:k + len(q)] == q), None)
    if i is None: raise SystemExit("not found in order: " + p)
    i += len(q) - 1 - back; last = i
    e, s = W[i]["e"], W[i + 1]["s"]
    lo, hi = (e + 0.02, max(e + 0.05, s - 0.08))
    c = min(np.arange(lo, hi, 0.01), key=lambda q_: np.abs(a[int(q_ * R):int((q_ + 0.05) * R)]).mean()) + 0.025  # quietest 50 ms between the two words
    cuts.append((c, ex, i))
out, pos, F = [np.zeros(int(LEAD * R), np.float32)], 0, int(0.015 * R)
for c, ex, _ in sorted(cuts):
    j = int(c * R); s = a[pos:j].copy(); s[-F:] *= np.linspace(1, 0, F); out += [s, np.zeros(int(ex * R), np.float32)]; pos = j
    a[j:j + F] *= np.linspace(0, 1, F)
out.append(a[pos:]); y = np.concatenate(out)
for i, x in enumerate(W):
    d = LEAD + sum(ex for _, ex, k in cuts if k < i); x["s"], x["e"] = round(x["s"] + d, 2), round(x["e"] + d, 2)
json.dump(W, open(f"{SRC}/words.json", "w"), ensure_ascii=False, separators=(",", ":"))
o = wave.open(sys.argv[3], "wb"); o.setnchannels(1); o.setsampwidth(2); o.setframerate(R); o.writeframes(y.clip(-32768, 32767).astype(np.int16).tobytes())
print("last word ends", W[-1]["e"], "voice", len(y) / R)
