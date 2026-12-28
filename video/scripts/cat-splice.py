"""Voice of the cat film out of two recordings of the same speaker: python3 scripts/cat-splice.py <new48k.wav> <new words.json> <out.wav> <out words.json>
"new" is the text of src/cat/script.txt, "cake" are sentences that the cake film already says word for word (public/voiceover/cake.wav, src/cake/words.json)."""
import json, re, sys, wave
import numpy as np
CUT = [("new", "okay that cat is", "character in there", 0.6), ("new", "so lets make you", "make you one", 0.45), ("cake", "you need three things", "it in step 1", 0.6),
       ("cake", "step 1 get the skill", "in the description", 0.3), ("cake", "type in your email", "upload the file", 0.6), ("new", "a skill is just", "it says its done", 0.6),
       ("cake", "step 2 connect claude", "while you watch", 0.6), ("new", "step three send the", "comes up with that", 0.7), ("cake", "step 5 something will", "will still break", 0.4),
       ("new", "here the house was", "take that message", 0.6), ("cake", "dont open the code", "what you see", 0.5), ("cake", "say the coin is", "where to go", 0.4), ("cake", "talk like a player", "like a programmer", 0.7),
       ("new", "i also sent the", "with one friend", 0.5), ("cake", "when youre happy click", "friends the link", 0.7), ("new", "and if you want your own", "your phone back", 0.7),
       ("cake", "now that was five", "risebrickcom slash skill", 0.7), ("new", "and tell me in", "me isnt it", 0.6)]
def wav(p):
    w = wave.open(p); assert w.getframerate() == 48000 and w.getnchannels() == 1; return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)
SRC = {"new": (wav(sys.argv[1]), json.load(open(sys.argv[2]))), "cake": (wav("public/voiceover/cake.wav"), json.load(open("src/cake/words.json")))}
level = lambda a: np.sqrt(np.mean(a[np.abs(a) > 600] ** 2))
ref = level(SRC["new"][0]); R = 48000; out, words, T = [], [], 0.0
def find(N, p, a=0):
    q = p.split(); i = next((k for k in range(a, len(N) - len(q) + 1) if N[k:k + len(q)] == q), None)
    if i is None: raise SystemExit("not found: " + p)
    return i, i + len(q) - 1
def quiet(a, lo, hi):  # the quietest 40 ms between two words
    return min(np.arange(lo, max(hi, lo + 0.01), 0.005), key=lambda t: np.abs(a[int(t * R):int((t + 0.04) * R)]).mean()) + 0.02
for src, first, last, gap in CUT:
    a, W = SRC[src]; N = [re.sub(r"[^a-z0-9]", "", x["w"].lower()) for x in W]
    i = find(N, first)[0]; j = find(N, last, i)[1]
    s = quiet(a, max(W[i - 1]["e"] + 0.02, W[i]["s"] - 0.25), W[i]["s"] - 0.05) if i else 0.0
    e = quiet(a, W[j]["e"] + 0.06, min(W[j + 1]["s"] - 0.06, W[j]["e"] + 0.45)) if j + 1 < len(W) else len(a) / R
    x = a[int(s * R):int(e * R)].copy() * (ref / level(a)); f = int(0.012 * R); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    words += [{"w": w["w"], "s": round(w["s"] - s + T, 2), "e": round(w["e"] - s + T, 2)} for w in W[i:j + 1]]
    print(f"{T:6.1f} {src:4} {len(x) / R:5.1f}s  {' '.join(w['w'] for w in W[i:j + 1])[:70]}")
    out += [x, np.zeros(int(gap * R), np.float32)]; T += (len(x) + int(gap * R)) / R
y = np.concatenate(out); o = wave.open(sys.argv[3], "wb"); o.setnchannels(1); o.setsampwidth(2); o.setframerate(R); o.writeframes(y.clip(-32768, 32767).astype(np.int16).tobytes())
json.dump(words, open(sys.argv[4], "w"), ensure_ascii=False, separators=(",", ":")); print("total", T, len(words), "words")
