"""People as Roblox characters: square shoulders, straight arms and legs that turn at
hip, shoulder, elbow and knee, the round tin of a head, a drawn face, hair in thick
locks and clothes that lie on the body as layers.

Drawn by us from the proportions everybody knows, no asset of Roblox is in here. It
takes the same data as scripts/human.py. The front is -z, +x is its left side, all
lengths are for a grown up of 5.6 studs.
"""

import math

import numpy as np

from human import ARMS, POSES, F, Field, Loft, Tailor, V, rgb, unit

HIP, NECK, HEAD = 2.2, 4.2, 4.88
W, D, ARM, LEG = 0.84, 0.44, 0.36, 0.4
UP, LOW = 1.0, 0.86


def frame(way, side=(1, 0, 0)):
    """Axes of a limb: x across, y back along it, z."""
    y = -unit(way)
    x = np.asarray(side, dtype=F) - y * float(np.dot(side, y))
    x = unit(x if np.linalg.norm(x) > 0.2 else np.cross(y, V(0, 0, 1)))
    return np.stack([x, y, np.cross(x, y)], axis=1).astype(F)


class Box:
    """A block with broken edges, `top` is how much narrower it is above."""

    def __init__(self, at, half, R=None, r=0.07, top=(0, 0)):
        self.at, self.half, self.R, self.r, self.top = V(*at), V(*half), np.eye(3, dtype=F) if R is None else R, r, top
        reach = np.abs(self.R) @ self.half
        self.low, self.high = self.at - reach, self.at + reach

    def __call__(self, p):
        q = (p - self.at) @ self.R
        half = np.broadcast_to(self.half, q.shape).copy()
        if any(self.top):
            t = np.clip(q[:, 1] / (2 * self.half[1]) + 0.5, 0, 1)
            half[:, 0] -= self.top[0] * t
            half[:, 2] -= self.top[1] * t
        d = np.abs(q) - half + self.r
        return np.linalg.norm(np.maximum(d, 0), axis=1) + np.minimum(d.max(1), 0) - self.r


    def mesh(self, steps=2):
        """Flat sides that stay flat and an edge that catches the light."""
        k = [math.pi / 2 * i / steps for i in range(steps + 1)]
        r = min(self.r, float(self.half.min()) * 0.95)
        # Every corner is the eighth of a ball, sides and edges lie between them.
        lat = [-math.pi / 2 + a for a in k] + list(k)
        lon = [q * math.pi / 2 + a for q in range(4) for a in k]
        v, n = [], []
        for i, a in enumerate(lat):
            for b in lon:
                m = V(math.cos(a) * math.cos(b), math.sin(a), math.cos(a) * math.sin(b))
                n.append(m)
                v.append(m * r)
        w, h = len(lon), len(lat)
        for j in range(h):
            for i in range(w):
                q = i // (steps + 1)
                corner = V((1, -1, -1, 1)[q], -1 if j <= steps else 1, (1, 1, -1, -1)[q])
                v[j * w + i] = v[j * w + i] + corner * (self.half - r)
        f = []
        for j in range(h - 1):
            for i in range(w):
                a, b = j * w + i, j * w + (i + 1) % w
                f += [[a, b + w, b], [a, a + w, b + w]]
        # The poles are the flat sides above and below.
        for j, turn in ((0, 1), (h - 1, -1)):
            ring = [j * w + q * (steps + 1) for q in range(4)]
            f += [[ring[0], ring[1], ring[2]][::turn], [ring[0], ring[2], ring[3]][::turn]]
        v, n, f = np.array(v, dtype=F), np.array(n, dtype=F), np.array(f)
        if any(self.top):
            t = np.clip(v[:, 1] / (2 * self.half[1]) + 0.5, 0, 1)
            v[:, 0] *= 1 - self.top[0] * t / self.half[0]
            v[:, 2] *= 1 - self.top[1] * t / self.half[2]
        p = v[f]
        flat = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
        good = np.linalg.norm(flat, axis=1) > 1e-9
        f, flat = f[good], flat[good]
        wrong = (flat * n[f].sum(1)).sum(1) < 0
        f[wrong] = f[wrong][:, ::-1]
        return v @ self.R.T + self.at, n @ self.R.T, f


def tin(at, r, h, edge, deep=1.0):
    """The head: a round tin with a wide soft edge."""

    def far(q):
        x, y, z = q[:, 0] - at[0], q[:, 1] - at[1], (q[:, 2] - at[2]) / deep
        d = np.stack([np.hypot(x, z) - r + edge, np.abs(y) - h + edge], axis=1)
        return np.linalg.norm(np.maximum(d, 0), axis=1) + np.minimum(d.max(1), 0) - edge

    return far


def turned(v, n, f):
    """Every face looks where its normals point."""
    p = v[f]
    wrong = (np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]) * n[f].sum(1)).sum(1) < 0
    f = f.copy()
    f[wrong] = f[wrong][:, ::-1]
    return np.asarray(v, dtype=F), np.asarray(n, dtype=F), f


def person(piece, tools):
    """Returns [(bone, material, clear, mesh)] and where the bones turn."""
    rnd = np.random.default_rng(piece.get("seed", 1))
    wide, belly = piece.get("wide", 1.0), piece.get("belly", 0.0)
    pose = piece.get("pose", "stand")
    left, right = piece["arms"] if piece.get("arms") else POSES[pose]
    sit = pose in ("sit", "drive")
    skin = rgb(piece.get("skin", "d9a07a"))
    wear = {w["wear"]: w for w in piece.get("wear", [])}
    T = Tailor(tools, piece.get("share", 1.0))
    jacket = wear.get("jacket") or wear.get("coat") or wear.get("uniform")
    top = wear.get("hoodie") or wear.get("sweater") or wear.get("tee") or wear.get("shirt") or wear.get("blouse")
    low = wear.get("trousers") or wear.get("jeans") or wear.get("shorts")
    dress, skirt = wear.get("dress"), wear.get("skirt") or wear.get("dress")
    hem_ = jacket or top or dress
    w = W * (0.6 + 0.4 * wide) * (1 - 0.08 * piece.get("curvy", 0))
    white = V(0.94, 0.94, 0.92)

    def put(fn, low_, high_, color, tris, step=0.06, bone="Body", **more):
        T.piece(Field(fn, np.asarray(low_) - 0.05, np.asarray(high_) + 0.05), color, tris, step, bone=bone, lit={"fold": 0.2}, **more)

    def solid(v, n, f, color, bone):
        tone = np.broadcast_to(np.asarray(color, dtype=F), v.shape) * T.light(v, n, T.whole, {"fold": 0.2})
        T.out.append((bone, "SmoothPlastic", 0, T.weld(v.astype(F), f, n[f].astype(F), np.clip(tone, 0, 1)[f].astype(F))))

    def box(at, half, color, R=None, r=0.07, bone="Body", top_=(0, 0), print_=None):
        b = Box(at, half, R, r, top_)
        solid(*b.mesh(1 if min(half) < 0.12 or T.share < 0.5 else 2), color, bone)
        if print_:
            # Stripes lie on it as bands.
            high, tone = print_
            n = int(2 * half[1] / high)
            for i in range(1, n, 2):
                c = V(*at) + (np.eye(3, dtype=F) if R is None else R) @ V(0, -half[1] + (i + 0.5) * high + 0.03, 0)
                box(c, (half[0] + 0.008, high / 2, half[2] + 0.008), tone, R, r, bone)

    def panel(outline, z, color, deep=0.03, bone="Body"):
        """A flat piece of cloth on the chest, drawn from the front."""
        p = np.array(outline, dtype=F)
        k = len(p)
        c = p.mean(0)
        front_ = np.concatenate([[[*c, z]], [[*q, z] for q in p]])
        f = [[0, 1 + i, 1 + (i + 1) % k] for i in range(k)]
        n = np.broadcast_to(V(0, 0, -1), front_.shape)
        solid(*turned(front_, n, np.array(f)), color, bone)
        for i in range(k):
            a, b = p[i], p[(i + 1) % k]
            v = np.array([[*a, z], [*b, z], [*b, z + deep], [*a, z + deep]], dtype=F)
            way = V(b[1] - a[1], a[0] - b[0], 0)
            way = unit(way if float(way[:2] @ ((a + b) / 2 - c)) > 0 else -way)
            solid(*turned(v, np.broadcast_to(way, v.shape), np.array([[0, 1, 2], [0, 2, 3]])), color, bone)

    # ------------------------------------------------------------------ the torso
    mid, tall = (HIP + NECK) / 2, (NECK - HIP) / 2
    main = rgb(hem_["color"]) if hem_ else skin
    inner = rgb((jacket or {}).get("under") or (top or {}).get("color") or "eeeeea") if jacket else main
    trim = rgb(hem_["trim"]) if hem_ and hem_.get("trim") else main * 0.72
    pants = rgb(low["color"]) if low else rgb(skirt["color"]) if skirt else rgb("2c3442")
    print_ = (0.27, rgb(hem_["stripes"])) if hem_ and hem_.get("stripes") else None
    body = Box((0, mid, 0), (w, tall, D + belly * 0.4), None, 0.09)
    T.whole = Field(body, body.low, body.high)
    box((0, mid, 0), (w, tall, D + belly * 0.4), inner, r=0.09, print_=None if jacket else print_)
    # Trousers and a belt close it below, a shirt that is not tucked in hangs over them.
    tucked = jacket or (top and top.get("tucked")) or not hem_
    box((0, HIP + 0.16, 0), (w + 0.015, 0.18, D + belly * 0.4 + 0.015), pants if not dress else main, r=0.06)
    if tucked and low:
        box((0, HIP + 0.36, 0), (w + 0.03, 0.055, D + belly * 0.4 + 0.03), pants * 0.45, r=0.03)
        box((0, HIP + 0.36, -D - belly * 0.4 - 0.03), (0.11, 0.07, 0.03), rgb("c9a94e"), r=0.02)
    elif hem_ and not dress:
        box((0, HIP + 0.3, 0), (w + 0.035, 0.07, D + belly * 0.4 + 0.035), trim if (top or {}).get("trim") or "sweater" in wear or "hoodie" in wear else main * 0.9, r=0.04)
    front = -D - belly * 0.4
    if jacket:
        long = 0.55 if "coat" in wear and not sit else 0.06
        thick_ = D + belly * 0.4 + 0.07
        box((0, mid - long / 2, 0), (w + 0.07, tall + long / 2 + 0.02, thick_), main, r=0.1)
        point = jacket.get("open", 3.7) - 0.45 if "uniform" not in wear else 3.35
        high = NECK - 0.02
        panel([(-0.36, high), (0.36, high), (0.02, point), (-0.02, point)], -thick_ - 0.004, inner)
        panel([(-0.012, point), (0.012, point), (0.03, HIP - long + 0.1), (-0.03, HIP - long + 0.1)], -thick_ - 0.003, main * 0.6, 0.01)
        for s in (1, -1):
            # Lapels along the opening and a pocket with a flap.
            panel([(s * 0.02, point), (s * 0.36, high), (s * 0.5, high), (s * 0.56, high - 0.34), (s * 0.44, high - 0.36), (s * 0.46, high - 0.44)], -thick_ - 0.03, main * 0.85)
            box((s * w * 0.55, HIP + 0.5, -thick_ - 0.01), (0.2, 0.05, 0.02), main * 0.82, r=0.02)
        front = -thick_
        for i in range(2 if "uniform" not in wear else 4):
            for s in (1, -1) if "uniform" in wear else (1,):
                box((s * 0.15, point - 0.12 - i * 0.24, front - 0.01), (0.045, 0.045, 0.025), trim if jacket.get("trim") else main * 0.45, r=0.02)
        if inner is not main and (jacket.get("under") or "uniform" in wear or "jacket" in wear):
            tie = trim if jacket.get("trim") else main * 0.55
            box((0, NECK - 0.13, front - 0.02), (0.07, 0.065, 0.035), tie, r=0.03)
            panel([(-0.04, NECK - 0.18), (0.04, NECK - 0.18), (0.085, point + 0.3), (0, point + 0.12), (-0.085, point + 0.3)], front - 0.02, tie)
        if "uniform" in wear:
            for s in (1, -1):
                box((s * (w - 0.05), NECK + 0.03, 0), (0.2, 0.035, 0.2), trim, r=0.03)
            box((w * 0.55, NECK - 0.5, front - 0.02), (0.17, 0.05, 0.02), trim, r=0.02)
    collar = "shirt" in wear or "blouse" in wear or bool(jacket)
    if collar:
        c = inner if jacket else main
        for s in (1, -1):
            box((s * 0.21, NECK - 0.04, front * 0.78 - 0.08), (0.2, 0.1, 0.05), np.clip(c * 1.06, 0, 1), frame(V(-s * 0.35, -1, 0)), 0.03)
        box((0, NECK + 0.02, 0.06), (0.44, 0.08, 0.36), np.clip(c * 1.03, 0, 1), r=0.05)
        if not jacket:
            box((0, mid + 0.1, front - 0.005), (0.055, tall - 0.2, 0.02), main * 0.93, r=0.015)
            for i in range(4):
                box((0, NECK - 0.35 - i * 0.38, front - 0.03), (0.032, 0.032, 0.015), trim if hem_.get("trim") else white * 0.9, r=0.012)
    elif "hoodie" in wear:
        hood = Loft([[-0.5, NECK - 0.02, front * 0.75, 0.13, 0.13], [-0.56, NECK + 0.07, 0.1, 0.17, 0.17], [0, NECK + 0.05, D + 0.05, 0.26, 0.24], [0.56, NECK + 0.07, 0.1, 0.17, 0.17], [0.5, NECK - 0.02, front * 0.75, 0.13, 0.13], [0, NECK - 0.18, front - 0.02, 0.09, 0.09]], (0, 1, 0))
        put(hood, hood.low, hood.high, main * 0.92, 320, 0.05)
        box((0, HIP + 0.72, front - 0.03), (0.44, 0.25, 0.045), main * 0.9, r=0.04, top_=(0.12, 0))
        for s in (1, -1):
            box((s * 0.13, NECK - 0.47, front - 0.03), (0.02, 0.22, 0.02), white, r=0.012)
    elif hem_:
        ring = lambda p: np.maximum(np.abs(np.hypot(p[:, 0] / 1.15, p[:, 2]) - 0.4) - 0.05, np.abs(p[:, 1] - NECK) - 0.035)
        put(ring, (-0.55, NECK - 0.06, -0.5), (0.55, NECK + 0.06, 0.5), trim, 140, 0.04)

    # -------------------------------------------------------------------- the arms
    spots = {"Body": V(0, HIP + 0.3, 0), "Head": V(0, NECK, 0)}
    sleeve = (jacket or top or dress or {}).get("sleeves") or ("short" if "tee" in wear else "none" if dress and not jacket else "long")
    if not hem_:
        sleeve = "none"
    for s, how in ((1, left), (-1, right)):
        elbow, wrist, _, palm, close = ARMS[how]
        old, m = V(0.585, 4.32, 0.03), V(s, 1, 1)
        a = V(s * (w + ARM + 0.015), NECK - 0.34, 0)
        u = unit((V(*elbow) - old) * V(0.35 if how == "hang" else 1, 1, 1) * m)
        l = unit((V(*wrist) - V(*elbow)) * V(0.35 if how == "hang" else 1, 1, 1) * m)
        if how == "hang":
            u, l = unit(V(s * 0.03, -1, 0.02)), unit(V(s * 0.01, -1, -0.1))
        elif how == "cross":
            u, l = unit(V(-s * 0.12, -0.72, -0.62)), unit(V(-s * 1, 0.1 if s > 0 else -0.04, -0.2 if s > 0 else -0.08))
        elif how in ("front", "lap", "wheel"):
            u, l = unit(V(-s * 0.05, u[1], min(u[2], -0.3))), unit(V(-s * 0.16, l[1], l[2]))
        elif how == "hip":
            u, l = unit(V(s * 0.55, -0.8, 0.15)), unit(V(-s * 0.85, -0.55, -0.35))
        bone = "ArmL" if s > 0 else "ArmR"
        spots[bone] = a
        start = a + V(0, 0.32, 0) if u[1] < -0.6 else a - u * 0.32
        e = a + u * 0.78
        h = e + l * LOW
        Ru, Rl = frame(u), frame(l)
        cloth = lambda short: main if (sleeve == "long" or (sleeve in ("rolled", "short") and short)) else skin
        upper = (start + e + u * 0.12) / 2
        thick = ARM * (0.7 + 0.3 * wide)
        box(upper, (thick, float(np.linalg.norm(e + u * 0.12 - start)) / 2, ARM), cloth(True) if sleeve != "none" else skin, Ru, 0.08, bone, print_=print_ if sleeve != "none" and not jacket else None)
        if sleeve in ("short", "rolled"):
            box(a + u * (0.42 if sleeve == "short" else 0.72), (thick + 0.04, 0.06, ARM + 0.04), trim if hem_.get("trim") else main * 0.92, Ru, 0.04, bone)
        box((e - l * 0.12 + h) / 2, (thick * 0.96, (LOW + 0.12) / 2, ARM * 0.96), cloth(False), Rl, 0.08, bone)
        if sleeve == "long":
            box(h - l * 0.07, (thick + 0.02, 0.07, ARM + 0.02), inner if jacket and collar else trim if hem_.get("trim") else main * 0.88, Rl, 0.04, bone)
            for i in range((jacket or {}).get("rings", 0)):
                box(h - l * (0.24 + i * 0.12), (thick + 0.015, 0.03, ARM + 0.015), trim, Rl, 0.02, bone)
        # The hand: a palm, three thick fingers and a thumb that closes against them.
        pal = unit(V(*palm) * m)
        across = unit(np.cross(l, pal))
        pal = np.cross(across, l)
        R = np.stack([across, -l, pal * float(np.sign(np.linalg.det(np.stack([across, -l, pal], axis=1))))], axis=1).astype(F)
        box(h + l * 0.15, (0.29, 0.19, 0.17), skin, R, 0.07, bone)
        bend = min(1.35, 0.25 + close * 0.8)
        for i in (-1, 0, 1):
            root = h + l * 0.3 + across * i * 0.19
            f1 = unit(l * math.cos(bend * 0.6) + pal * math.sin(bend * 0.6))
            f2 = unit(l * math.cos(bend * 1.6) + pal * math.sin(bend * 1.6))
            for at, way, n in ((root, f1, 0.13), (root + f1 * 0.2, f2, 0.1)):
                box(at + way * (n - 0.03), (0.088, n + 0.03, 0.095), skin, frame(way, across), 0.045, bone)
        inside = across * (1 if float(np.dot(across, V(0, 0, -1) if abs(l[1]) > 0.7 else V(0, 1, 0))) > 0 else -1)
        t = unit(l * 0.7 + inside * 0.6 + pal * 0.45)
        box(h + l * 0.14 + inside * 0.3 + pal * 0.05 + t * 0.08, (0.095, 0.16, 0.1), skin, frame(t, pal), 0.05, bone)

    # -------------------------------------------------------------------- the legs
    shoe = next((wear[k] for k in ("shoes", "sneakers", "boots", "heels") if k in wear), None)
    leather = rgb(shoe["color"]) if shoe else rgb("22262d")
    bare = not low
    step = 0.0 if sit else (0.05 if piece.get("seed", 1) % 2 else -0.05)
    bends = not sit and not piece.get("still")
    for s in (1, -1):
        side = "L" if s > 0 else "R"
        x = s * (w / 2 + 0.005)
        hip = V(x, HIP - (0.0 if not sit else 0.0), 0)
        spots["Leg" + side] = hip + V(0, 0.1, 0)
        half = w / 2 - 0.012
        # Whoever can walk bends the knee.
        shin = ("Shin" if bends else "Leg") + side
        if bends:
            spots[shin] = V(x, HIP - 1.06, 0)
        short = "shorts" in wear
        if sit:
            y = HIP - 0.02 + 0.38
            knee = V(x, y, -1.18)
            box((x, y, -0.45), (half, 0.38, 0.82), pants if not bare else skin, None, 0.08, "Leg" + side)
            ground = y - 0.38 - 1.42
            box((x, (y + 0.36 + ground) / 2, -1.2), (half * 0.96, (y + 0.36 - ground) / 2, 0.36), pants if not bare and not short else skin, None, 0.08, "Leg" + side)
            foot = V(x, ground, -1.2)
        else:
            lean = unit(V(0, -1, step * s))
            knee = hip + lean * 1.06
            R = frame(lean)
            box(hip + lean * 0.5, (half, 0.64, D * 0.94), pants if not bare else skin, R, 0.07, "Leg" + side)
            box(hip + lean * 1.55, (half * 0.97, 0.6, D * 0.9), pants if not bare and not short else skin, R, 0.07, shin)
            foot = hip + lean * 2.18
            ground = 0.0
            foot[1] = 0.0
            if short:
                box(hip + lean * 1.02, (half + 0.03, 0.09, D * 0.94 + 0.03), pants * 0.92, R, 0.05, shin)
        tall_ = 0.62 if "boots" in wear else 0.2
        box((x, ground + tall_ / 2 + 0.06, foot[2] - 0.0), (half + 0.03, tall_ / 2 + 0.05, D * 0.92 + 0.03), leather, None, 0.06, shin)
        box((x, ground + 0.17, foot[2] - 0.32), (half + 0.03, 0.12, 0.24), leather, None, 0.08, shin)
        sole = rgb(shoe["trim"]) if shoe and shoe.get("trim") else white if "sneakers" in wear else leather * 0.45
        box((x, ground + 0.045, foot[2] - 0.07), (half + 0.045, 0.045, 0.52), sole, None, 0.03, shin)
        if "sneakers" in wear:
            for i in range(2):
                box((x, ground + 0.27 + i * 0.05, foot[2] - 0.2 - 0.08 * (1 - i)), (half * 0.5, 0.016, 0.035), white, None, 0.012, shin)
    if skirt:
        c, flare = rgb(skirt["color"]), skirt.get("flare", 0.35)
        if sit:
            box((0, HIP + 0.32, -0.42), (w + 0.05, 0.46, 0.86), c, r=0.14)
        else:
            bottom = max(0.9, skirt.get("hem", 1.5) * 0.9)
            size = (HIP + 0.34 - bottom) / 2
            cone = Box((0, bottom + size, 0), (w + 0.05 + flare * 0.6, size, D + 0.06 + flare * 0.45), None, 0.08, (flare * 0.6, flare * 0.45))
            fold = lambda p: cone(p) + 0.018 * np.sin(p[:, 0] * 17 + p[:, 2] * 13) * np.clip((HIP + 0.2 - p[:, 1]) / 1.0, 0, 1)
            put(fold, cone.low, cone.high, c, 420, keep=[lambda p: bottom + 0.02 - p[:, 1]], hem=0.05)

    # -------------------------------------------------------------------- the head
    big = 1.0 + 0.12 * piece.get("young", 0.0)
    r, h = 0.6 * big, 0.62 * big
    at = V(0, NECK + h + 0.04, 0)
    yaw, nod, tip = [math.radians(v) for v in piece.get("look", [float(rnd.uniform(-9, 9)), float(rnd.uniform(-3, 3)), float(rnd.uniform(-3, 3))])]
    cy, sy, cx, sx, cz, sz = math.cos(yaw), math.sin(yaw), math.cos(-nod), math.sin(-nod), math.cos(tip), math.sin(tip)
    R = (np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])).astype(F)
    pin = V(0, NECK, 0)
    # Inside the head everything is measured from its middle, in halves of its height.
    into = lambda p: ((p - pin) @ R + pin - at) / h
    outof = lambda q: (np.asarray(q, dtype=F) * h + at - pin) @ R.T + pin
    rr = r / h

    def head(fn, lo, hi, color, tris, step=0.05, **more):
        b = outof(np.array([[x, y, z] for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]))
        T.piece(Field(lambda p: fn(into(p)) * h, b.min(0) - 0.03, b.max(0) + 0.03), color, tris, step, bone="Head", lit=more.pop("lit", {"plain": True}), **more)

    skull = tin((0, 0, 0), rr, 1.0, 0.3)
    head(skull, (-1.05, -1.05, -1.05), (1.05, 1.05, 1.05), skin, 620, 0.05, lit={"fold": 0.1})
    neck = Box((0, NECK + 0.01, 0), (0.3, 0.1, 0.3), None, 0.05)
    put(neck, neck.low, neck.high, skin * 0.94, 40, 0.05)

    def drawn(outline, color, lift=0.012, material="SmoothPlastic"):
        """Paint on the tin: a flat shape bent around it."""
        p = np.asarray(outline, dtype=np.float64)
        c = p.mean(0)
        rows, faces, n = [c], [], len(p)
        for k in (0.5, 1.0):
            rows += [c + (q - c) * k for q in p]
        for i in range(n):
            j = (i + 1) % n
            faces += [[0, 1 + i, 1 + j], [1 + i, 1 + n + i, 1 + n + j], [1 + i, 1 + n + j, 1 + j]]
        q = np.array(rows)
        a = q[:, 0] / rr
        v = np.stack([np.sin(a) * (rr + lift), q[:, 1], -np.cos(a) * (rr + lift)], axis=1)
        m = np.stack([np.sin(a), a * 0, -np.cos(a)], axis=1)
        v, m, f = outof(v).astype(F), (m @ R.T).astype(F), np.array(faces)
        t = v[f]
        wrong = (np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]) * m[f].sum(1)).sum(1) < 0
        f[wrong] = f[wrong][:, ::-1]
        T.out.append(("Head", material, 0, T.weld(v, f, m[f], np.broadcast_to(np.asarray(color, dtype=F), v.shape)[f])))

    def oval(x, y, a, b, n=18, flat=0.0):
        return [(x + a * math.cos(i / n * math.tau), y + b * max(-1 + flat, math.sin(i / n * math.tau))) for i in range(n)]

    def stroke(points, thick):
        """A line with a round belly, thinner towards its ends."""
        p = np.array(points, dtype=np.float64)
        d = np.gradient(p, axis=0)
        n = np.stack([-d[:, 1], d[:, 0]], axis=1) / np.maximum(1e-6, np.linalg.norm(d, axis=1))[:, None]
        k = np.sin(np.linspace(0.12, math.pi - 0.12, len(p)))[:, None] ** 0.6 * thick
        return p + n * k, p - n * k

    def line(points, thick, color, lift=0.014):
        a, b = stroke(points, thick)
        for i in range(len(a) - 1):
            drawn([a[i], a[i + 1], b[i + 1], b[i]], color, lift)

    ink = rgb("17161a")
    curvy, young = piece.get("curvy", 0), piece.get("young", 0)
    ex, ey = 0.3, 0.12
    ew, eh = 0.1 + 0.02 * young + 0.015 * curvy, (0.17 + 0.03 * young) * piece.get("eyes", 1.0)
    iris = rgb(piece["iris"]) if piece.get("iris") else None
    hair_ = rgb(piece["hair"]["color"]) if piece.get("hair") else rgb("3a2a20")
    for s in (1, -1):
        drawn(oval(s * ex, ey, ew, eh), ink)
        if iris is not None:
            drawn(oval(s * ex, ey - eh * 0.28, ew * 0.74, eh * 0.56), iris * 0.9, 0.017)
        drawn(oval(s * ex + 0.03, ey + eh * 0.42, ew * 0.38, eh * 0.26, 10), V(1, 1, 1), 0.022, "Neon")
        bold = 0.028 * piece.get("brows", 1.0) ** 0.7
        y = ey + eh + 0.13
        mood = piece.get("smile", 0.35)
        line([(s * (ex - 0.13), y - 0.02 - 0.05 * max(0, -mood)), (s * ex, y + 0.035), (s * (ex + 0.14), y - 0.01)], bold, hair_ * 0.75)
        if curvy > 0.5:
            line([(s * (ex + ew * 0.6), ey + eh * 0.75), (s * (ex + ew + 0.06), ey + eh * 1.02)], 0.022, ink)
        if young > 0.4 or piece.get("cheeks", 0) > 0.7:
            drawn(oval(s * 0.52, -0.16, 0.1, 0.055, 12), np.clip(skin * V(1.0, 0.78, 0.76), 0, 1), 0.011)
    smile = piece.get("smile", 0.35)
    mouth = rgb(piece["lips"]) if piece.get("lips") else skin * V(0.42, 0.28, 0.26)
    xs = np.linspace(-1, 1, 9)
    size = 0.17 + 0.1 * max(0, smile)
    if smile > 0.6:
        # A wide laugh with teeth.
        lower = [(x * size, -0.36 - 0.17 * (1 - x * x)) for x in xs]
        drawn([(-size, -0.34), *[(x * size, -0.36) for x in xs[1:-1]], (size, -0.34), *lower[::-1][1:-1]], rgb("4a1518"))
        drawn([(-size * 0.8, -0.36), (size * 0.8, -0.36), (size * 0.66, -0.42), (-size * 0.66, -0.42)], V(1, 1, 1), 0.018)
    else:
        line([(x * size, -0.42 + 0.09 * smile * x * x * 1.4) for x in xs], 0.024 + (0.012 if piece.get("lips") else 0), mouth)

    # -------------------------------------------------------------------- the hair
    hair, hat = piece.get("hair"), piece.get("hat")
    if hair and hair["cut"] != "bald":
        cut, full = hair["cut"], hair.get("full", 1.0)
        parts = []
        line_ = 0.5 if not hair.get("fringe") else 0.34
        cap = tin((0, 0.12, 0.05), rr + 0.07 * full, 0.98 + 0.02 * full, 0.42)
        # Free of the face, down to the neck behind.
        edge = lambda q: np.where(q[:, 2] < -0.15, line_ + 0.25 * np.abs(q[:, 0]) * -1 + 0.0, np.where(q[:, 2] < 0.25, 0.12, -0.55)) - q[:, 1]
        soft = lambda q: np.maximum(cap(q), edge(q) * 0.7)
        end = {"short": -0.35, "crop": 0.1, "bob": -0.95, "long": -2.1, "waves": -1.9, "bun": -0.35, "tail": -0.35, "curly": -0.7, "afro": -0.3}[cut]
        if cut in ("curly", "afro"):
            n, k = (54, 0.27) if cut == "afro" else (46, 0.21)
            for i in range(n):
                y = 1 - 1.5 * (i + 0.5) / n
                a = i * 2.39996
                q = math.sqrt(max(0, 1 - y * y))
                x, z = math.cos(a) * q, math.sin(a) * q
                if z < -0.25 and y < 0.42:
                    continue
                out = (1.2 if cut == "afro" else 1.02) * full
                c, ra = V(x * out, 0.28 + y * out * 0.92, 0.06 + z * out), k * (0.85 + 0.3 * rnd.random())
                parts.append(((lambda c, ra: lambda q: np.linalg.norm(q - c, axis=1) - ra)(c, ra), c - ra, c + ra))
        else:
            # Thick locks from the crown outwards, each ends in a point.
            crown = V(0.12 * (1 if rnd.random() < 0.5 else -1), 1.12, 0.1)
            count = {"crop": 11, "short": 15}.get(cut, 17)
            for i in range(count):
                a = (i + 0.35 * rnd.random()) / count * math.tau
                x, z = math.sin(a), math.cos(a)
                before = z < -0.42
                stop = (line_ - 0.12 - 0.16 * rnd.random() if hair.get("fringe") or cut in ("short", "long", "bob") else line_ + 0.1) if before else (0.0 if abs(x) > 0.8 and z < 0.1 and cut in ("short", "crop", "bun", "tail") else end + 0.18 * rnd.random())
                far_ = rr + 0.1 * full
                sweep = 0.34 * (1 if crown[0] < 0 else -1) if before else 0.0
                rows = [[crown[0], crown[1] - 0.05, crown[2], 0.1, 0.1], [x * far_ * 0.72 + crown[0] * 0.3, 1.02, z * far_ * 0.72, 0.21, 0.13], [x * far_ * 1.02 + sweep * 0.4, 0.66, z * far_ * 1.02, 0.22, 0.12]]
                if stop < 0.2:
                    flip_ = 0.1 if cut in ("bob", "waves") else 0.02
                    rows += [[x * far_ * 1.05, (0.6 + stop) / 2, z * far_ * 1.05, 0.21, 0.12], [x * (far_ + flip_), stop + 0.12, z * (far_ + flip_), 0.13, 0.08]]
                rows.append([x * far_ * 1.0 + sweep, stop, z * far_ * 1.0 - (0.03 if before else 0), 0.03, 0.03])
                if cut == "waves":
                    rows = [[q[0] + 0.07 * math.sin(q[1] * 5 + i), q[1], q[2], *q[3:]] for q in rows]
                L = Loft(rows, (z, 0, -x) if abs(z) + abs(x) > 0 else (1, 0, 0), full=2.6)
                parts.append((L, L.low, L.high))
            if cut == "bun":
                c = V(0, 1.22, 0.45)
                parts.append((lambda q, c=c: np.linalg.norm(q - c, axis=1) - 0.36 + 0.02 * np.sin(q[:, 1] * 26), c - 0.36, c + 0.36))
            if cut == "tail":
                L = Loft([[0, 0.8, 0.8, 0.2, 0.2], [0, 0.95, 1.2, 0.28, 0.26], [0.05, 0.3, 1.42, 0.3, 0.26], [0.02, -0.5, 1.3, 0.2, 0.17], [0, -0.95, 1.12, 0.03, 0.03]], full=2.4)
                parts.append((L, L.low, L.high))
        if hat:
            parts = [q for q in parts if q[1][1] < 0.35]
        every = lambda q: np.min([soft(q), *[fn(q) for fn, *_ in parts]], axis=0)
        if hat:
            every = lambda q, e=every: np.maximum(e(q), q[:, 1] - 0.55)
        lo = np.min([[-1.2, -0.6, -1.2], *[p[1] for p in parts]], axis=0)
        hi = np.max([[1.2, 1.25, 1.25], *[p[2] for p in parts]], axis=0)
        # Lighter along the ridge of a lock, darker between two.
        shine = lambda p, n: hair_ * (0.86 + 0.2 * np.clip(n[:, 1:2], 0, 1) + 0.1 * np.clip(-n[:, 2:3], 0, 1))
        head(every, lo, hi, shine, 2300, 0.045, lit={"fold": 0.16})
    if piece.get("beard"):
        deep = min(0.5, 0.16 * piece["beard"])
        shell = tin((0, 0, 0), rr + 0.05 + deep * 0.12, 1.05 + deep * 0.25, 0.3)
        low_ = lambda q: np.maximum(shell(q), np.maximum(q[:, 1] + 0.2 - 0.32 * np.clip(np.abs(q[:, 0]) - 0.32, 0, 1), q[:, 2] - 0.12))
        hole = lambda q: ((q[:, 0] / 0.24) ** 2 + ((q[:, 1] + 0.43) / 0.09) ** 2) - 1
        head(lambda q: np.maximum(low_(q), -np.maximum(hole(q) * 0.08, q[:, 2] + 0.5)), (-1.1, -1.3, -1.15), (1.1, 0.2, 0.2), hair_ * 0.95, 420, 0.045)

    # ---------------------------------------------------------------------- hats
    if hat:
        c, band = rgb(hat["color"]), rgb(hat.get("trim", "d9b45a"))
        if hat["kind"] == "cap":
            dome = tin((0, 0.72, 0.03), rr + 0.13, 0.52, 0.42)
            peak = Box((0, 0.36, -1.22), (0.66, 0.05, 0.48), None, 0.05)
            head(lambda q: np.maximum(dome(q), 0.32 - q[:, 1]), (-1.2, 0.3, -1.2), (1.2, 1.3, 1.25), c, 340)
            head(peak, (-0.7, 0.28, -1.75), (0.7, 0.44, -0.7), c * 0.82, 70, 0.04)
            head(tin((0, 1.25, 0.03), 0.1, 0.05, 0.04), (-0.12, 1.18, -0.1), (0.12, 1.32, 0.15), c * 0.8, 40, 0.03)
        elif hat["kind"] == "officer":
            head(tin((0, 0.7, 0), rr + 0.11, 0.2, 0.05), (-1.15, 0.48, -1.15), (1.15, 0.92, 1.15), c * 0.75, 200)
            plate = lambda q: tin((0, 1.12, 0), rr + 0.34, 0.2, 0.17)(np.stack([q[:, 0], q[:, 1] + 0.16 * q[:, 2], q[:, 2]], axis=1))
            head(plate, (-1.4, 0.65, -1.4), (1.4, 1.6, 1.4), c, 360)
            peak = lambda q: Box((0, 0.5, -1.16), (0.62, 0.045, 0.34), None, 0.04)(np.stack([q[:, 0], q[:, 1] - 0.3 * np.minimum(0, q[:, 2] + 0.95), q[:, 2]], axis=1))
            head(peak, (-0.65, 0.25, -1.52), (0.65, 0.58, -0.75), rgb("14161a"), 80, 0.04)
            head(tin((0, 0.57, 0), rr + 0.14, 0.05, 0.03), (-1.2, 0.51, -1.2), (1.2, 0.63, 1.2), band, 160, 0.04)
            head(Box((0, 0.92, -1.19), (0.15, 0.17, 0.06), None, 0.05), (-0.17, 0.74, -1.28), (0.17, 1.1, -1.1), band, 50, 0.03)
        else:
            dome = tin((0, 0.66, 0.02), rr + 0.12, 0.62, 0.5)
            head(lambda q: np.maximum(dome(q) + 0.018 * (1 - np.abs(np.sin(np.arctan2(q[:, 0], q[:, 2]) * 11))), 0.4 - q[:, 1]), (-1.2, 0.35, -1.2), (1.2, 1.35, 1.2), c, 420)
            head(tin((0, 0.42, 0.02), rr + 0.17, 0.14, 0.1), (-1.25, 0.25, -1.25), (1.25, 0.6, 1.25), c * 0.86, 200)
            head(lambda q: np.linalg.norm(q - V(0, 1.42, 0.02), axis=1) - 0.2, (-0.22, 1.2, -0.2), (0.22, 1.64, 0.24), band if hat.get("trim") else c * 1.1, 80, 0.04)
    if piece.get("glasses"):
        c = rgb(piece["glasses"])
        z = -rr - 0.05
        for s in (1, -1):
            f_ = lambda q, s=s: np.maximum(np.abs(np.maximum(np.abs(q[:, 0] - s * ex) - 0.21, np.abs(q[:, 1] - ey) - 0.19)) - 0.028, np.abs(q[:, 2] - z + 0.04 - 0.35 * q[:, 0] ** 2) - 0.03)
            head(f_, (s * ex - 0.25, ey - 0.24, z - 0.12), (s * ex + 0.25, ey + 0.24, z + 0.2), c, 110, 0.026)
            head(Box((s * (rr + 0.03), ey + 0.08, -0.35), (0.025, 0.03, 0.55), None, 0.015), (s * (rr + 0.03) - 0.04, ey, -0.95), (s * (rr + 0.03) + 0.04, ey + 0.15, 0.25), c, 30, 0.026)

    # ------------------------------------------------------------ onto the ground
    grow = piece.get("tall", 5.6) / 5.6
    move = V(0, -(HIP - 0.02 - 1.42), 0) if sit else V(0, 0, 0)
    out = [(b, m, c, ((v + move) * grow, n, t, f_)) for b, m, c, (v, n, t, f_) in T.out]
    return out, {b: np.round((v + move) * grow, 3).tolist() for b, v in spots.items()}
