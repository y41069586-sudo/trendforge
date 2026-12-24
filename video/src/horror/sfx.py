"""Synthesises the horror effects into public/sfx (no samples): python3 src/horror/sfx.py"""
import os, wave
import numpy as np
SR = 44100
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "sfx")
rng = np.random.default_rng(3)
T = lambda s: np.arange(int(s * SR)) / SR


def lp(x, fc):
    f = np.fft.rfft(x)
    k = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(f / (1 + (k / fc) ** 4), len(x))


def bp(x, a, b):
    return lp(x, b) - lp(x, a)


def save(n, x, peak=0.9):
    x = x / np.abs(x).max() * peak
    e = int(0.006 * SR)
    x[:e] *= np.linspace(0, 1, e)
    x[-e:] *= np.linspace(1, 0, e)
    with wave.open(os.path.join(O, n + ".wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype("<i2").tobytes())


t = T(4.2)  # low room tone that swells until the scare
save("horror-drone", (np.sin(2 * np.pi * 52 * t + 2 * np.sin(2 * np.pi * 0.7 * t)) + 0.6 * np.sin(2 * np.pi * 78.5 * t) + 0.5 * np.sin(2 * np.pi * 110.8 * t) + 2.5 * bp(rng.standard_normal(len(t)), 90, 420)) * (0.25 + 0.75 * (t / 4.2) ** 2))
t = T(0.7)  # one heartbeat: two thumps
th = lambda d: np.where(t > d, np.sin(2 * np.pi * 58 * (t - d) * np.exp(-(t - d) * 3)) * np.exp(-np.clip(t - d, 0, None) * 17), 0)
save("horror-heart", th(0) + 0.7 * th(0.2))
t = T(0.24)  # a lamp gives up: click and mains hum
save("horror-buzz", (np.sign(np.sin(2 * np.pi * 100 * t)) * 0.4 + bp(rng.standard_normal(len(t)), 1800, 6000)) * np.exp(-t * 16) + np.where(t < 0.004, 1.0, 0))
t = T(1.5)  # the scare: dissonant strings over a deep hit
st = sum(np.sin(2 * np.pi * f * t * (1 + 0.012 * np.sin(2 * np.pi * (7 + i) * t)) + i) + 0.5 * np.sin(4 * np.pi * f * t) for i, f in enumerate((622, 659, 932, 988, 1397, 1480)))
save("horror-sting", (0.22 * st + 1.4 * bp(rng.standard_normal(len(t)), 500, 5000)) * np.exp(-t * 2.6) + 2.4 * np.sin(2 * np.pi * 46 * t) * np.exp(-t * 4), 0.95)
t = T(0.9)  # something moves behind the window
save("horror-creep", (sum(np.sin(2 * np.pi * f * t * (1 + 0.05 * t)) for f in (311, 330, 466)) * 0.35 + 0.7 * bp(rng.standard_normal(len(t)), 300, 1400)) * np.sin(np.pi * np.clip(t / 0.9, 0, 1)) ** 2)
