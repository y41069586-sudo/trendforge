"""Mixes the voice and the sound list of CakeStreet: python3 scripts/cake-mix.py <events.json> <out.wav>  (voice: public/voiceover/cake.wav)"""
import json, sys, wave
import numpy as np

R, DUR = 48000, 19471 / 60
def rd(p):
    w = wave.open(p); r = w.getframerate(); d = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32).reshape(-1, w.getnchannels()) / 32768
    if d.shape[1] == 1: d = np.repeat(d, 2, 1)
    if r != R:
        x = np.linspace(0, len(d) - 1, int(len(d) * R / r)); d = np.stack([np.interp(x, np.arange(len(d)), d[:, c]) for c in (0, 1)], 1)
    return d.astype(np.float32)
mix = np.zeros((int(DUR * R) + 2 * R, 2), np.float32); cache = {}
for f, t, v in json.load(open(sys.argv[1])):
    d = cache.setdefault(f, rd(f"public/sfx/{f}.wav") if f not in cache else None); a = int(max(0, t) * R); d = d[: len(mix) - a]; mix[a:a + len(d)] += d * v
vo = rd("public/voiceover/cake.wav"); a = int(0.3 * R); mix[a:a + len(vo)] += vo
mix = mix[: int(DUR * R)] * 0.84  # about -14 LUFS, the level YouTube plays at
w = wave.open(sys.argv[2], "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
print("peak", float(np.abs(mix).max()))
