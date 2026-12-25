"""Glow, flash and words on top: python3 scripts/film-words.py <frames.json> <rawdir> <outdir>"""

import glob
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

film = json.load(open(sys.argv[1]))
raw, out = sys.argv[2:4]
os.makedirs(out, exist_ok=True)
font = [os.environ["FONTS"] + "/FredokaOne.woff2"]
C = {"Common": "b8c4d6", "Rare": "ffa52e", "Epic": "c86bff", "Legendary": "ffcf2e", "Secret": "ff4fb0"}[film["rarity"]]


def blur(a, r):
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), dtype=np.float32) / 255


def word(im, text, cx, cy, size, color, k):
    if k <= 0.02:
        return
    f = ImageFont.truetype(font[0], max(4, int(size * k)))
    d = ImageDraw.Draw(im)
    s = max(2, int(size * k * 0.13))
    d.text((cx, cy + s * 0.7), text, font=f, fill="#120a2a", anchor="mm", stroke_width=s, stroke_fill="#120a2a")
    d.text((cx, cy), text, font=f, fill=color, anchor="mm", stroke_width=s, stroke_fill="#120a2a")


for p in sorted(glob.glob(raw + "/[0-9]*.png")):
    if p.endswith("tmp.png"):
        continue
    q = out + "/" + os.path.basename(p)
    if os.path.exists(q) and os.path.getmtime(q) > os.path.getmtime(p):
        continue
    f = film["frames"][int(os.path.basename(p)[:4])]
    a = np.asarray(Image.open(p).convert("RGB"), dtype=np.float32) / 255
    h, w = a.shape[:2]
    hot = np.clip((a - 0.72) / 0.28, 0, 1) * a
    a = 1 - (1 - a) * (1 - 0.55 * blur(hot, w / 160)) * (1 - 0.5 * blur(hot, w / 45))
    a = a + (1 - a) * min(1, f["flash"])
    a = a * (1 - f["black"])
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    k = max(0, f["word"])
    word(im, film["rarity"].upper() + "!", w / 2, h * 0.115, h * 0.125, "#" + C, k)
    word(im, film["name"], w / 2, h * 0.855, h * 0.092, "#ffffff", k)
    word(im, film["odds"], w / 2, h * 0.94, h * 0.05, "#ffe27a", k)
    im.save(q)
