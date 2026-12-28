"""Small pictures around the 3D footage of the film Host: python3 scripts/host-assets.py <props/host>
glow/ = every 6th picture, tiny and soft (colour behind the cards), thumb/ = 60 small pictures for the wall, grain.png = film grain"""
import os, sys, random
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageFilter
d = sys.argv[1]; F = sorted(f for f in os.listdir(d) if f.endswith(".webp"))
os.makedirs(f"{d}/glow", exist_ok=True); os.makedirs(f"{d}/thumb", exist_ok=True)
def glow(f): Image.open(f"{d}/{f}").convert("RGB").resize((192, 108), Image.BOX).filter(ImageFilter.GaussianBlur(13)).resize((480, 270), Image.BICUBIC).save(f"{d}/glow/{f}", quality=88)
if __name__ == "__main__":
    by = {}
    for f in F: by.setdefault(f.split("_")[0], []).append(f)
    G = [f for n in ("hookC",) for f in by.get(n, []) if (int(f[-10:-5]) - 171) % 6 == 0]
    with ProcessPoolExecutor(4) as ex: list(ex.map(glow, G))
    names = [n for n in ("hookA", "hookB", "hookC", "build", "grows", "pals", "bug", "fixed", "coin", "friend") if n in by]; R = random.Random(3)
    for i in range(60):
        L = by[names[i % len(names)]]; im = Image.open(f"{d}/{L[R.randrange(len(L))]}").convert("RGB"); w, h = im.size; s = R.uniform(0.62, 1) * h; x = R.uniform(0.2, 0.8) * (w - s); y = R.uniform(0.2, 1) * (h - s)
        im.crop((int(x), int(y), int(x + s), int(y + s))).resize((250, 250), Image.LANCZOS).save(f"{d}/thumb/{i:02d}.webp", quality=86)
    n = np.random.default_rng(1).normal(128, 60, (512, 512)).clip(0, 255).astype(np.uint8); Image.fromarray(n).save(f"{d}/grain.png")
    print(len(G), "glows")
