"""Face texture for the mascot: eyes, blush, mouth on a transparent 1024² canvas.
face(open, smile, eyes, blink) -> PIL image. open 0..1 = mouth opening,
eyes 'happy' (closed arcs) or 'open', blink 0..1, look (dx, dy) for pupils,
wide -1..1 mouth shape (round .. spread), brow None, a height 0..1, or
(height left, height right, slant)."""
from PIL import Image, ImageDraw, ImageFilter
import math

N = 1024
INK = (28, 18, 16, 255)
MOUTH = (110, 24, 32, 255)
TONGUE = (238, 108, 128, 255)
TEETH = (252, 250, 246, 255)
BLUSH = (255, 128, 140, 120)


def face(open_=0.0, smile=1.0, eyes="open", blink=0.0, look=(0.0, 0.0), brow=None, wide=0.0, ss=2):
    S = N * ss
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    k = S / N

    # blush (soft)
    bl = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bl)
    for cx in (215, 809):
        bd.ellipse([(cx - 70) * k, (585 - 40) * k, (cx + 70) * k, (585 + 40) * k], fill=BLUSH)
    bl = bl.filter(ImageFilter.GaussianBlur(14 * k))
    im.alpha_composite(bl)

    # eyes
    for cx, side in ((330, -1), (694, 1)):
        cy = 430
        if eyes == "happy":
            w = 22 * k
            d.arc([(cx - 80) * k, (cy - 50) * k, (cx + 80) * k, (cy + 100) * k], 200, 340, fill=INK, width=int(30 * k))
            for a in (200, 340):
                x = cx + 70 * math.cos(math.radians(a)); y = cy + 25 + 65 * math.sin(math.radians(a))
                d.ellipse([(x - 11) * k, (y - 11) * k, (x + 11) * k, (y + 11) * k], fill=INK)
        else:
            h = 78 * (1 - 0.92 * blink)
            w = 46
            d.rounded_rectangle([(cx - w) * k, (cy - h) * k, (cx + w) * k, (cy + h) * k], radius=min(w, h) * k, fill=INK)
            if blink < 0.5:
                lx, ly = look
                d.ellipse([(cx - 18 + lx * 10) * k, (cy - 44 + ly * 10) * k, (cx + 6 + lx * 10) * k, (cy - 20 + ly * 10) * k], fill=(255, 255, 255, 255))
        if brow is None:
            continue
        # brows
        up_l, up_r, slant = brow if isinstance(brow, tuple) else (brow, brow, 8 + brow * 6)
        by = cy - 120 - (up_l if side < 0 else up_r) * 30
        tilt = side * slant  # slant > 0 = stern, < 0 = open, worried
        d.line([(cx - 50) * k, (by + tilt) * k, (cx + 50) * k, (by - tilt) * k], fill=INK, width=int(20 * k))
        for ex, ey in ((cx - 50, by + tilt), (cx + 50, by - tilt)):
            d.ellipse([(ex - 10) * k, (ey - 10) * k, (ex + 10) * k, (ey + 10) * k], fill=INK)

    # mouth: a D shape, flat top (teeth) and round bottom; open_ scales depth
    cx, top = 512, 640
    # wide > 0: spread lips ("ee", "s"); wide < 0: round, narrow ("oo", "o")
    halfw = (150 + 40 * smile - 30 * (1 - open_)) * (1 + 0.17 * wide)
    depth = (26 + 210 * open_) * (1 - 0.1 * wide)
    if open_ < 0.06:
        # closed smile line
        if smile < 0:
            d.arc([(cx - halfw) * k, (top + 10) * k, (cx + halfw) * k, (top + 120) * k], 205, 335, fill=INK, width=int(22 * k))
        else:
            d.arc([(cx - halfw) * k, (top - 90) * k, (cx + halfw) * k, (top + 60 + 40 * smile) * k], 20, 160, fill=INK, width=int(22 * k))
    else:
        pts = []
        for i in range(41):
            a = math.pi * i / 40
            x = cx - halfw * math.cos(a)
            y = top + depth * math.sin(a) ** 0.9
            pts.append((x * k, y * k))
        # slight upward corners for the smile
        poly = [((cx - halfw - 8) * k, (top - 18 * smile) * k)] + pts + [((cx + halfw + 8) * k, (top - 18 * smile) * k)]
        mask = Image.new("L", (S, S), 0)
        ImageDraw.Draw(mask).polygon(poly, fill=255)
        inner = Image.new("RGBA", (S, S), MOUTH)
        idr = ImageDraw.Draw(inner)
        # tongue
        tw = halfw * 0.62
        idr.ellipse([(cx - tw) * k, (top + depth * 0.55) * k, (cx + tw) * k, (top + depth * 1.5) * k], fill=TONGUE)
        # teeth band
        th = min(52, 18 + depth * 0.3)
        idr.rounded_rectangle([(cx - halfw * 0.86) * k, (top - 30) * k, (cx + halfw * 0.86) * k, (top + th) * k], radius=18 * k, fill=TEETH)
        im.paste(inner, (0, 0), mask)
        d.line(poly + [poly[0]], fill=INK, width=int(12 * k), joint="curve")
    # features fill more of the face: crop the centre and scale up
    c = (int(110 * k), int(70 * k), int(914 * k), int(874 * k))
    return im.crop(c).resize((N, N), Image.LANCZOS)


if __name__ == "__main__":
    import sys
    out = sys.argv[1]
    sheet = Image.new("RGBA", (N * 4 // 2, N // 2), (240, 200, 160, 255))
    for i, im in enumerate([face(0.85, 1, "happy"), face(0.0, 1, "open"), face(0.45, 1, "open"), face(0.9, 1, "open", brow=1)]):
        sheet.alpha_composite(im.resize((N // 2, N // 2)), (i * N // 2, 0))
    sheet.save(out)


def face_png(key, path):
    """draws the face texture for one content key of gen_anim.py"""
    o, eyes, blink, lx, ly, wd, brow, smile = key
    face(o / 16, smile, eyes, blink / 2, (lx / 3, ly / 3), brow=tuple(brow) if isinstance(brow, list) else brow, wide=wd / 2).save(path, compress_level=1)
