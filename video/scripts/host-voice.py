"""Sets the pauses of the "Host" video: python3 scripts/host-voice.py <voice48k.wav> <raw words.json> <out.wav>
Writes src/host/words.json with film times. PAUSE = (after this phrase, extra seconds)."""
import json, re, sys, wave
import numpy as np
LEAD = 0.35
PAUSE = [("single line of code", 0.55), ("so you can follow along with me", 0.2), ("from one sentence", 0.15), ("takes five steps", 0.6), ("in small pieces", 0.25), ("you get the file", 0.25), ("when its ready", 0.45), ("file right there", 0.35), ("do it once", 0.6),
         ("in one sentence like", -1), ("big he can get right", 0.4), ("totally fine", 0.15), ("make me a roblox game because", -1), ("would want to play yourself", 0.3), ("the dog obviously", 0.75), ("always this big", 0.55), ("anyway step three", 0.6),
         ("inside your game", 0.3), ("claude app on it", 0.3), ("assistant up here", 0.3), ("turn on this switch", 0.35), ("talk to studio", 0.4), ("open it again", 0.3), ("wont find studio", 0.4), ("into studio yourself", 0.15), ("but it works too", 0.6),
         ("we actually build it", 0.3), ("build me the whole game", 0.35), ("where to look", 0.3), ("in small rounds", 0.3), ("a little park", 0.35), ("if everything works", 0.4), ("a coin for it", 0.3), ("i press play again now", -1), ("part better first", 0.35), ("or a bigger city", 0.6),
         ("happens to everybody", 0.2), ("stuck in the road", 0.5), ("look at the code for that", 0.2), ("should happen instead", 0.35), ("stand on top of it", 0.35), ("i play it again", 0.5), ("then you play again", 0.6), ("then youre done", 0.3), ("get a coin it", -1), ("so much better", 0.35), ("people just leave", 0.4),
         ("then publish to roblox", 0.3), ("to a friend", 0.3), ("just watch", 0.25), ("next thing you fix", 0.6), ("game with claude the", -1), ("list for risebrick", 0.35), ("in the next video", 0.7), ("need a bigger room", 0.45)]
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
json.dump(W, open("src/host/words.json", "w"), ensure_ascii=False, separators=(",", ":"))
o = wave.open(sys.argv[3], "wb"); o.setnchannels(1); o.setsampwidth(2); o.setframerate(R); o.writeframes(y.clip(-32768, 32767).astype(np.int16).tobytes())
print("last word ends", W[-1]["e"], "voice", len(y) / R)
