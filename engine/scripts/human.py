"""People for scripts/sculpt.py: one body with real proportions, clothes that lie on
it as layers of their own, a face with lids, nose, lips and ears, hands with fingers.

A person is data (see `Person` in src/figures.ts), every one is made for one game.
All lengths are for an adult of 5.6 studs and scaled afterwards. The front is -z,
+x is its left side.
"""

import math

import numpy as np

F = np.float32
V = lambda *a: np.array(a, dtype=F)
unit = lambda v: np.asarray(v, dtype=F) / max(1e-9, float(np.linalg.norm(v)))
ease = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
dot = lambda a, b: np.einsum("ij,j->i", a, np.asarray(b, dtype=F))


def soft_min(a, b, k):
    h = np.clip(0.5 + 0.5 * (a - b) / k, 0, 1)
    return a + (b - a) * h - k * h * (1 - h)


def ball(p, at, size):
    q = p - V(*at)
    s = V(*size)
    k = np.linalg.norm(q / s, axis=1)
    return k * (k - 1) / np.maximum(np.linalg.norm(q / (s * s), axis=1), 1e-6)


def aside(p, a, b):
    """How far from the line between two points."""
    e = b - a
    t = np.clip((p - a) @ e / max(1e-9, float(e @ e)), 0, 1)
    return np.linalg.norm(p - a - t[:, None] * e, axis=1)


def curve(rows, steps):
    """Through all rows without overshooting much."""
    p = np.asarray(rows, dtype=np.float64)
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for t in np.linspace(0, len(p) - 1, steps):
        i = min(int(t), len(p) - 2)
        u, (a, b, c, d) = t - i, q[i : i + 4]
        out.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u**3))
    return np.array(out, dtype=F)


class Loft:
    """A body through cross sections: x, y, z, half width, half depth in front and
    behind. `side` is the direction of the width."""

    def __init__(self, rows, side=(1, 0, 0), steps=None, full=2.0):
        rows = [[*r, r[4]] if len(r) == 5 else r for r in rows]
        self.r = curve(rows, steps or max(5, len(rows) * 3 - 2))
        self.r[:, 3:] = np.maximum(self.r[:, 3:], 0.004)
        self.side, self.full = unit(side), full
        far = self.r[:, 3:].max(1)[:, None]
        self.low, self.high = (self.r[:, :3] - far).min(0), (self.r[:, :3] + far).max(0)
        self.parts = []
        for a, b in zip(self.r, self.r[1:]):
            e = b[:3] - a[:3]
            way = unit(e)
            wide = unit(self.side - way * float(self.side @ way))
            front = np.cross(wide, way)
            front = front if front[2] <= 1e-4 else -front
            self.parts.append((a, b - a, e / max(1e-9, float(e @ e)), np.stack([wide, front, way], axis=1).astype(F)))

    def __call__(self, p):
        # Whoever is far from the box only has to know that.
        gap = np.linalg.norm(np.maximum(0, np.maximum(self.low - p, p - self.high)), axis=1)
        near = gap < 0.4
        if near.all():
            return self.exact(p)
        gap[near] = self.exact(p[near])
        return gap

    def exact(self, p):
        best = np.full(len(p), 1e9, dtype=F)
        n = self.full
        for a, step, e, frame in self.parts:
            q = p - a[:3]
            t = np.clip(q @ e, 0, 1)
            wide = a[3] + step[3] * t
            local = (q - step[:3] * t[:, None]) @ frame
            u, v, w = local[:, 0], local[:, 1], local[:, 2]
            deep = np.where(v > 0, a[4] + step[4] * t, a[5] + step[5] * t)
            u, v, small = u / wide, v / deep, np.minimum(wide, deep)
            k = u * u + v * v if n == 2 else (np.abs(u) ** n + np.abs(v) ** n) ** (2 / n)
            k = np.maximum(np.sqrt(k + (w / small) ** 2), 1e-3)
            long = np.sqrt((local * local).sum(1))
            best = np.minimum(best, np.where(k > 1e-3, long - long / k, -small))
        return best


class Field:
    """A distance with a box, in the form sculpt.py knows."""

    def __init__(self, far, low, high):
        self.fn, self.low, self.high = far, np.asarray(low, dtype=F), np.asarray(high, dtype=F)

    def far(self, p, color=False):
        return self.fn(np.asarray(p, dtype=F))

    def slope(self, p, h=0.008):
        # Four looks are enough for a direction.
        g = sum(e * self.far(p + e * h)[:, None] for e in np.array([[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1]], dtype=F))
        return g / np.maximum(1e-9, np.linalg.norm(g, axis=1))[:, None]

    def box(self):
        return self.low, self.high


class Sparse(Field):
    """The same field, worked out only near its surface. That is ten times faster."""

    def __init__(self, field, step):
        super().__init__(field.fn, field.low, field.high)
        self.step = step * 4
        n = np.ceil((self.high - self.low + self.step * 4) / self.step).astype(int) + 1
        self.base, self.n = self.low - self.step * 2, n
        axes = [self.base[i] + np.arange(n[i]) * self.step for i in range(3)]
        self.rough = self.fn(np.stack(np.meshgrid(*axes, indexing="ij"), axis=-1).reshape(-1, 3).astype(F))

    def far(self, p, color=False):
        p = np.asarray(p, dtype=F)
        i = np.clip(np.round((p - self.base) / self.step).astype(int), 0, self.n - 1)
        d = self.rough[(i[:, 0] * self.n[1] + i[:, 1]) * self.n[2] + i[:, 2]].copy()
        near = np.abs(d) < self.step * 1.75
        if near.any():
            d[near] = self.fn(p[near])
        return d


def whole(faces):
    """Only what hangs together with the largest part, crumbs beside it are gone."""
    own = np.arange(int(faces.max()) + 1)
    while True:
        low = own[faces].min(1)
        for k in range(3):
            np.minimum.at(own, faces[:, k], low)
        own = own[own]
        if (own[faces].min(1) == own[faces].max(1)).all():
            break
    part = own[faces[:, 0]]
    kinds, count = np.unique(part, return_counts=True)
    return faces[np.isin(part, kinds[count >= max(8, 0.06 * count.max())])]


class Tailor:
    """Turns fields into finished pieces: surface, seams, hems, colours."""

    def __init__(self, tools, tris):
        self.nets, self.thin, self.split, self.weld, self.light = tools
        self.out, self.share, self.whole = [], tris, None

    def piece(self, field, color, tris, step=0.04, keep=(), hem=0.0, material="SmoothPlastic", bones=None, bone="Body", lit=None, print_=None, single=False):
        """`keep` holds functions that are negative where something stays, `bones` is a
        list of (name, function), whoever is negative first owns the face."""
        size = float((field.high - field.low).max())
        body = Sparse(field, step)
        verts, faces = self.nets(body, max(10, int(size / step)))
        # A first pass without what the cuts throw away, or it would cost points.
        for cut in keep:
            faces = faces[(cut(verts)[faces] < step * 3).any(1)]
        if not len(faces):
            return
        tag = np.zeros(len(faces), dtype=int)
        for cut in keep:
            verts, faces, tag, inside = self.split(verts, faces, tag, cut)
            faces, tag = faces[inside], tag[inside]
            if not len(faces):
                return
        # Close points become one, slivers along a seam would cost triangles.
        _, one, back = np.unique(np.round(verts / (step * 0.12)).astype(np.int64), axis=0, return_index=True, return_inverse=True)
        faces = back.reshape(-1)[faces]
        faces = faces[(faces[:, 0] != faces[:, 1]) & (faces[:, 1] != faces[:, 2]) & (faces[:, 0] != faces[:, 2])]
        if single:
            faces = whole(faces)
        used, back = np.unique(faces, return_inverse=True)
        verts, faces = verts[one][used].astype(F), back.reshape(-1, 3)
        verts, faces = self.thin(verts, faces, max(24, int(tris * (self.share if tris >= 400 else max(0.75, self.share)))))
        for _ in range(2):
            verts = verts - field.slope(verts) * np.clip(field.far(verts), -0.05, 0.05)[:, None]
        printed = np.zeros(len(faces), dtype=bool)
        if print_:
            # Stripes are cut into the cloth one edge at a time, so each is a clean line.
            wide, _ = print_
            for y in np.arange(np.ceil(verts[:, 1].min() / wide), np.ceil(verts[:, 1].max() / wide)) * wide:
                verts, faces, _, _ = self.split(verts, faces, np.zeros(len(faces), dtype=int), lambda p, y=y: p[:, 1] - y)
            printed = np.floor(verts[faces][:, :, 1].mean(1) / wide).astype(int) % 2 == 0
        n = field.slope(verts)
        rows = [(verts, faces, n, None)]
        if hem:
            rows.append(self.hem(verts, faces, n, hem))
        for v, f, m, dark in rows:
            if v is None or not len(f):
                continue
            tone = color(v, m) if callable(color) else np.broadcast_to(np.asarray(color, dtype=F), (len(v), 3))
            if dark:
                tone = tone * dark
            shade = self.light(v, m, self.whole, lit or {"fold": 0.26})
            corner = (tone * shade)[f]
            if print_ and v is verts:
                corner[printed] = (np.asarray(print_[1], dtype=F) * shade)[f[printed]]
            for name, mine in self.owned(v, f, bones, bone):
                g = f[mine]
                self.out.append((name, material, 0, self.weld(v, g, m[g], np.clip(corner[mine], 0, 1))))
            if bones and v is verts:
                # Under the seam lies a strip of the same cloth, so no gap opens
                # when an arm or a leg turns.
                middle = v[f].mean(1)
                near = np.min([fn(middle) for _, fn in bones], axis=0)
                g = f[(near < 0) & (near > -0.13)]
                if len(g):
                    self.out.append((bone, material, 0, self.weld(v - m * 0.016, g, m[g], np.clip(corner[(near < 0) & (near > -0.13)] * 0.92, 0, 1))))

    def owned(self, v, f, bones, bone):
        if not bones:
            return [(bone, np.ones(len(f), dtype=bool))]
        left, out = np.ones(len(f), dtype=bool), []
        middle = v[f].mean(1)
        for name, fn in bones:
            mine = left & (fn(middle) < 0)
            left &= ~mine
            out.append((name, mine))
        return [(k, g) for k, g in [*out, (bone, left)] if g.any()]

    def hem(self, verts, faces, n, deep):
        """The thickness of the cloth where it ends."""
        e = np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]])
        key = e[:, 0].astype(np.int64) * len(verts) + e[:, 1]
        other = e[:, 1].astype(np.int64) * len(verts) + e[:, 0]
        e = e[~np.isin(key, other)]
        if not len(e):
            return None, None, None, None
        a, b = e[:, 0], e[:, 1]
        inner = verts - n * deep
        v = np.stack([verts[a], inner[a], inner[b], verts[a], inner[b], verts[b]], axis=1).reshape(-1, 3)
        way = np.cross(inner[a] - verts[a], verts[b] - verts[a])
        way = way / np.maximum(1e-9, np.linalg.norm(way, axis=1))[:, None]
        # Round over: half cloth, half edge.
        m = np.stack([n[a] * 0.6 - way * 0, -way, -way, n[a] * 0.6, -way, n[b] * 0.6], axis=1).reshape(-1, 3).astype(F)
        f = np.arange(len(v)).reshape(-1, 3)
        p = v[f]
        flat = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
        keep = np.repeat(flat / np.maximum(1e-9, np.linalg.norm(flat, axis=1))[:, None], 3, axis=0)
        m = np.where((np.abs(m).sum(1) < 1e-6)[:, None], keep, m + keep)
        m /= np.maximum(1e-9, np.linalg.norm(m, axis=1))[:, None]
        return v.astype(F), f, m.astype(F), 0.9


def rgb(text):
    return np.array([int(text[i : i + 2], 16) / 255 for i in (0, 2, 4)], dtype=F)


# Shoulder, elbow, wrist, where the fingers point, where the palm looks, how far
# they close. For the left arm (+x), the right one is mirrored.
ARMS = {
    "hang": ([0.8, 3.46, 0.07], [0.87, 2.64, -0.14], [0.02, -1, -0.12], [-1, 0, 0.1], 0.55),
    "back": ([0.86, 3.52, 0.3], [0.88, 2.74, 0.42], [0, -1, 0.1], [-1, 0, -0.1], 1.35),
    "front": ([0.8, 3.46, -0.02], [0.5, 3.32, -0.82], [-0.25, 0.02, -1], [0, -1, 0], 0.3),
    "phone": ([0.76, 3.42, -0.12], [0.36, 3.82, -0.72], [-0.3, 0.75, -0.35], [-0.25, 0.35, 1], 0.95),
    "hip": ([1.12, 3.56, 0.22], [0.66, 3.06, -0.08], [-0.6, -0.6, -0.5], [-0.8, 0.5, 0.2], 0.5),
    "wave": ([1.12, 3.86, -0.1], [1.24, 4.66, -0.28], [0.12, 1, -0.05], [0.1, 0, -1], 0.12),
    "lap": ([0.8, 3.44, -0.08], [0.42, 3.04, -0.74], [-0.2, -0.22, -1], [0, -1, -0.1], 0.35),
    "cross": ([0.74, 3.46, -0.16], [-0.12, 3.66, -0.56], [-1, 0.12, 0.05], [0, 0.1, 1], 0.4),
    "point": ([0.86, 3.7, -0.3], [0.8, 3.98, -1.06], [-0.05, 0.12, -1], [0, -1, 0], 0.1),
    "wheel": ([0.86, 3.62, -0.24], [0.5, 3.74, -0.98], [-0.45, 0.3, -0.7], [-0.6, -0.3, -0.4], 1.2),
}
POSES = {
    "stand": ("hang", "hang"),
    "phone": ("phone", "hang"),
    "case": ("back", "hang"),
    "caller": ("back", "phone"),
    "desk": ("front", "front"),
    "hips": ("hip", "hip"),
    "ease": ("hip", "hang"),
    "wave": ("hang", "wave"),
    "greet": ("hip", "wave"),
    "cross": ("cross", "cross"),
    "point": ("hang", "point"),
    "sit": ("lap", "lap"),
    "drive": ("wheel", "wheel"),
}


def person(piece, tools):
    """Returns [(bone, material, clear, mesh)] and where the bones turn."""
    rnd = np.random.default_rng(piece.get("seed", 1))
    f, wide, belly = piece.get("curvy", 0.0), piece.get("wide", 1.0), piece.get("belly", 0.0)
    pose = piece.get("pose", "stand")
    left, right = piece["arms"] if piece.get("arms") else POSES[pose]
    sit = pose in ("sit", "drive")
    young = piece.get("young", 0.0)
    skin = rgb(piece.get("skin", "d9a07a"))
    wear = {w["wear"]: w for w in piece.get("wear", [])}
    T = Tailor(tools, piece.get("share", 1.0))
    jacket = wear.get("jacket") or wear.get("coat") or wear.get("uniform")
    top = wear.get("hoodie") or wear.get("sweater") or wear.get("tee") or wear.get("shirt") or wear.get("blouse")
    low = wear.get("trousers") or wear.get("jeans") or wear.get("shorts")
    skirt = wear.get("skirt") or wear.get("dress")
    tucked = not jacket and bool(top) and bool(top.get("tucked") or skirt)

    # ------------------------------------------------------------------ the body
    k = 1 + (wide - 1) * 0.8
    lean = 0 if sit or pose == "desk" else (0.05 if piece.get("seed", 1) % 2 else -0.05)
    torso = Loft(
        [
            [lean * 0.8, 2.6, 0.02, 0.33 * k, 0.22, 0.28],
            [lean, 2.84, 0.02, (0.47 + 0.05 * f) * k, 0.27 + belly * 0.4, 0.34],
            [lean, 3.12, 0.02, (0.475 + 0.02 * f) * k, 0.28 + belly * 0.9, 0.28],
            [lean * 0.7, 3.46, 0.01, (0.445 - 0.07 * f) * k + belly * 0.25, 0.27 + belly, 0.235],
            [lean * 0.4, 3.78, 0.0, (0.5 - 0.05 * f) * k + belly * 0.1, 0.31 + belly * 0.5, 0.28],
            [0, 4.06, 0.0, (0.54 - 0.055 * f) * k, 0.335 + 0.05 * f, 0.31],
            [0, 4.3, 0.02, (0.5 - 0.06 * f) * k, 0.24, 0.28],
            [0, 4.47, 0.04, (0.36 - 0.03 * f) * k, 0.18, 0.22],
            [0, 4.62, 0.05, 0.22, 0.155, 0.16],
        ],
        full=2.3,
    )
    nk = 0.165 + 0.025 * (1 - f) * wide
    neck = Loft([[0, 4.36, 0.07, nk * 1.25, nk * 1.2], [0, 4.62, 0.04, nk, nk], [0, 4.92, -0.01, nk * 0.96, nk]])
    reach = (0.585 - 0.055 * f) * k
    arms, joints = {}, {}
    for s, how in ((1, left), (-1, right)):
        elbow, wrist, way, palm, close = ARMS[how]
        m = V(s, 1, 1)
        a = V(s * reach, 4.32, 0.03)
        spread = V((reach - 0.6), 0, -belly * 0.5 if how in ("front", "lap", "phone", "cross") else 0) * m
        e, h = V(*elbow) * m + spread, V(*wrist) * m + spread
        if how == "cross" and s < 0:
            h, e = h + V(0, -0.2, -0.05), e + V(0, -0.02, 0)
        thick = (0.84 - 0.12 * f) * (0.75 + 0.25 * wide)
        u, l = e - a, h - e
        side = np.cross(unit(u), unit(l)) if np.linalg.norm(np.cross(unit(u), unit(l))) > 0.15 else V(0, 0, 1)
        r = lambda at, x, z=None: [*at, x * thick, (z or x) * thick]
        arms[s] = Loft([r(a + V(-s * 0.1, 0.02, 0), 0.19), r(a + u * 0.14, 0.2), r(a + u * 0.45, 0.17, 0.185), r(a + u * 0.8, 0.14, 0.145), r(e, 0.135), r(e + l * 0.25, 0.14, 0.15), r(e + l * 0.62, 0.115, 0.12), r(h, 0.085, 0.1)], side, 20)
        joints[s] = (a, e, h, unit(V(*way) * m), unit(V(*palm) * m), close)
    legs, feet, knees = {}, {}, {}
    for s in (1, -1):
        hip = V(s * 0.25 * k + lean, 2.78, 0.02)
        step = (0.1 if (s > 0) == (piece.get("seed", 1) % 2 == 0) else -0.04) * (0.35 if skirt else 1) if not sit else 0
        if sit:
            hip, knee, foot = V(s * 0.24 * k, 2.72, 0.05), V(s * 0.3, 2.62, -1.16), V(s * 0.3, 1.14, -1.1)
        else:
            knee, foot = V(s * (0.26 + 0.01 * k) + lean * 0.4, 1.52, -0.05 - step * 0.8), V(s * 0.29, 0.26, 0.07 - step)
        u, l = knee - hip, foot - knee
        t = (0.93 + 0.07 * f) * (0.7 + 0.3 * wide)
        r = lambda at, x, z=None, b=None: [*at, x * t, (z or x) * t, (b or z or x) * t]
        front = V(0, 0, 0)
        legs[s] = Loft([r(hip, 0.27, 0.27, 0.3), r(hip + u * 0.3, 0.262, 0.27, 0.27), r(hip + u * 0.7, 0.21, 0.225), r(knee, 0.175, 0.19, 0.18), r(knee + l * 0.3 + front, 0.17, 0.165, 0.21), r(knee + l * 0.65, 0.135, 0.14, 0.16), r(foot, 0.105, 0.12)], (1, 0, 0), 18)
        feet[s], knees[s] = foot, knee
    lift = -(feet[1][1] - 0.26)  # who sits keeps the feet on the ground

    # ------------------------------------------------------------------- the head
    big = 1.0 + 0.16 * young
    H = 0.495 * big
    mid = V(0, 4.76 + H, -0.05)
    yaw, nod, tip = [math.radians(v) for v in piece.get("look", [float(rnd.uniform(-9, 9)), float(rnd.uniform(-3, 3)), float(rnd.uniform(-3, 3))])]
    if "phone" in (left, right) and "look" not in piece:
        nod, yaw = math.radians(13), math.radians(10 if left == "phone" else -10)
    cy, sy, cx, sx, cz, sz = math.cos(yaw), math.sin(yaw), math.cos(-nod), math.sin(-nod), math.cos(tip), math.sin(tip)
    R = (np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])).astype(F)
    pin = V(0, 4.72, 0.02)
    inner = lambda p: ((p - pin) @ R + pin - mid) / H
    outer = lambda q: (np.asarray(q, dtype=F) * H + mid - pin) @ R.T + pin
    jaw, cheeks, nose = piece.get("jaw", 0.5 - 0.4 * f), piece.get("cheeks", 0.5), piece.get("nose", 0.5)
    w = 0.94 + 0.08 * wide
    face = Loft(
        [
            [0, 0.45, 0.0, 0.72 * w, 0.8, 0.7],
            [0, 0.12, -0.02, 0.725 * w, 0.8, 0.7],
            [0, -0.22, -0.04, 0.68 * w, 0.77, 0.6],
            [0, -0.55, -0.09, (0.53 + 0.09 * jaw) * w, 0.7, 0.45],
            [0, -0.8, -0.2, (0.36 + 0.12 * jaw) * w, 0.58, 0.3],
            [0, -0.93, -0.32, (0.2 + 0.12 * jaw) * w, 0.42, 0.2],
        ],
        full=2.15,
    )
    skull = lambda q: soft_min(ball(q, (0, 0.24, 0.12), (0.76 * w, 0.76, 0.88)), face(q), 0.12)
    bridge = Loft([[0, 0.2, -0.76, 0.05, 0.05], [0, 0.0, -0.86, 0.055, 0.06], [0, -0.16, -0.95 - 0.06 * nose, 0.075 + 0.02 * nose, 0.075], [0, -0.22, -0.93 - 0.05 * nose, 0.07 + 0.02 * nose, 0.05]])

    open_ = piece.get("eyes", 1.0)
    EX, EY, ER = 0.31, 0.05, 0.2
    EZ = -0.6
    WIDE, HIGH = 0.158 * (0.6 + 0.4 * open_), 0.082 * open_

    def almond(q):
        """Positive in the opening between the lids."""
        x = (np.abs(q[:, 0]) - EX) / WIDE
        y = q[:, 1] - EY - 0.012 * x
        arch = np.where(y > 0, HIGH * (1 - np.abs(x + 0.1) ** 2.3 / 1.1), HIGH * 0.72 * (1 - np.abs(x - 0.12) ** 2.2 / 1.1))
        return np.minimum(np.minimum(arch - np.abs(y), (1 - np.abs(x)) * WIDE * 0.7), -0.5 - q[:, 2])

    def head(q):
        x = np.abs(q[:, 0:1])
        m = np.concatenate([x, q[:, 1:]], axis=1)
        d = skull(q)
        d = soft_min(d, ball(m, (0.4, -0.2, -0.56), (0.26, 0.22 + 0.04 * cheeks, 0.2 + 0.05 * cheeks)), 0.16)
        d = soft_min(d, ball(m, (0.24, 0.3, -0.7), (0.26, 0.09, 0.12)), 0.14)
        d = soft_min(d, ball(q, (0, -0.8, -0.66), (0.19 + 0.06 * jaw, 0.13, 0.12)), 0.14)
        d = -soft_min(-d, ball(m, (0.31, 0.06, -0.99), (0.24, 0.17, 0.24)), 0.13)
        d = soft_min(d, bridge(q), 0.07)
        d = soft_min(d, ball(m, (0.095 + 0.02 * nose, -0.22, -0.86), (0.068, 0.058, 0.085)), 0.045)
        d = -soft_min(-d, ball(m, (0.06, -0.3, -0.92), (0.032, 0.03, 0.05)), 0.02)
        # The ball of the eye lifts the lids.
        d = soft_min(d, ball(m, (EX, EY, EZ), (ER * 1.13, ER * 1.13, ER * 1.13)), 0.05)
        # The mouth area comes forward a little, below it is a dent.
        d = soft_min(d, ball(q, (0, -0.48, -0.7), (0.26, 0.15, 0.13)), 0.12)
        ear = ball(m, (0.79 * w, -0.02, 0.1), (0.075, 0.235, 0.15))
        ear = -soft_min(-ear, ball(m, (0.9 * w, 0.0, 0.05), (0.09, 0.15, 0.09)), 0.04)
        return soft_min(d, ear, 0.05)

    def skins(p):
        q = inner(p)
        return soft_min(head(q) * H, neck(p), 0.09)

    look = Field(skins, outer(V(0, 0, 0)) - 1.02 * H * V(1.1, 1.35, 1.2) - V(0, 0.25, 0), outer(V(0, 0, 0)) + 1.12 * H * V(1, 1, 1.1))

    # ------------------------------------------------------------------ the cloth
    waves = [float(v) for v in rnd.uniform(0, 6.3, 8)]

    def folds(p, deep=1.0):
        """Cloth gathers at elbows, waist and knees."""
        out = np.zeros(len(p), dtype=F)
        for i, s in enumerate((1, -1)):
            a, e, h, *_ = joints[s]
            bend = 1 - float(unit(e - a) @ unit(h - e))
            way = unit(h - a)
            m = np.exp(-(np.sum((p - e) ** 2, axis=1)) / 0.075)
            out += m * (0.007 + 0.018 * min(1, bend)) * np.sin(dot(p - e, way) * 34 + 1.4 * np.sin(p[:, 2] * 11 + waves[i]) + waves[i + 2])
            m = np.exp(-(np.sum((p - a - V(-s * 0.1, -0.16, -0.06)) ** 2, axis=1)) / 0.05)
            out += m * 0.009 * np.sin(dot(p, unit(V(s, 0.8, 0.2))) * 30 + waves[i + 4])
            kn = knees[s]
            m = np.exp(-(np.sum((p - kn) ** 2, axis=1)) / 0.08)
            out += m * 0.011 * np.sin(p[:, 1] * 30 + 1.6 * np.sin(p[:, 0] * 14 + waves[i]) + waves[i + 5])
            m = np.exp(-(np.sum((p - feet[s] - V(0, 0.16, 0)) ** 2, axis=1)) / 0.05)
            out += m * 0.013 * np.sin(p[:, 1] * 36 + np.sin(p[:, 0] * 12 + waves[i + 1]) * 1.2)
        m = np.exp(-(((p[:, 1] - 3.36) / 0.2) ** 2))
        out += m * 0.011 * np.sin(p[:, 1] * 24 + p[:, 0] * 5 + 1.8 * np.sin(p[:, 0] * 6 + waves[6]) + waves[7])
        return out * deep

    def upper(off, sleeves=True, loose=0.0, crease=1.0):
        def far(p):
            d = torso(p)
            if not sit and not tucked:
                # What hangs over trousers lies around the hips as well.
                d = soft_min(d, np.maximum(np.minimum(legs[1](p), legs[-1](p)) + 0.01, p[:, 1] - 3.0), 0.08)
            if sleeves:
                for s in (1, -1):
                    d = soft_min(d, arms[s](p), 0.1)
            grow = off + loose * ease(3.7, 2.7, p[:, 1]) * (np.abs(p[:, 0]) < 0.62)
            return d - grow + folds(p, crease)

        return far

    # Which part of a sleeve or a leg turns with its bone.
    def arm_of(s):
        a, e, *_ = joints[s]
        # Beyond the shoulder and nearer to the arm than to the chest, so the
        # seam runs through the armpit and never across the back.
        return lambda p: np.maximum(0.02 - dot(p - a, V(s, -0.25, 0)), (arms[s](p) - torso(p)) / 2)

    arm_bones = [("ArmL", arm_of(1)), ("ArmR", arm_of(-1))]
    leg_bones = [("LegL", lambda p: np.maximum(p[:, 1] - 2.56, -p[:, 0] + lean * 0.4)), ("LegR", lambda p: np.maximum(p[:, 1] - 2.56, p[:, 0] - lean * 0.4))]
    # Whoever walks or sits down in the game bends the knees, statues need none.
    KNEE = 1.5
    bends = not sit and not piece.get("still")
    if bends:
        leg_bones = [("ShinL", lambda p: np.maximum(p[:, 1] - KNEE, -p[:, 0] + lean * 0.4)), ("ShinR", lambda p: np.maximum(p[:, 1] - KNEE, p[:, 0] - lean * 0.4)), *leg_bones]

    def knee_caps(tone_, grow_):
        """A round knee below the cloth, or a bent leg would be open in front."""
        for s in (1, -1) if bends else ():
            mid = knees[s] * V(1, 0, 1) + V(0, KNEE, 0)
            T.piece(Field(lambda p, mid=mid: np.linalg.norm(p - mid, axis=1) - 0.175 - grow_, mid - 0.32, mid + 0.32), tone_, 90, 0.045, bone="LegL" if s > 0 else "LegR", lit={"plain": True})

    if sit:
        leg_bones = [("LegL", lambda p: np.maximum(p[:, 2] + 0.35, -p[:, 0])), ("LegR", lambda p: np.maximum(p[:, 2] + 0.35, p[:, 0]))]
    box = lambda *parts: (np.min([q.low for q in parts], axis=0) - 0.14, np.max([q.high for q in parts], axis=0) + 0.14)
    outside = [lambda p: skins(p)]
    layers = []
    if jacket:
        far = upper(0.085 if "coat" not in wear else 0.11, loose=0.05)
        layers.append(far)
    elif top or "dress" in wear:
        far = upper({"hoodie": 0.085, "sweater": 0.07}.get((top or {}).get("wear"), 0.045), loose=0.05 if top else 0)
        layers.append(far)
    trouser = lambda off: (lambda p: np.minimum(soft_min(np.maximum(torso(p), p[:, 1] - 3.3), np.minimum(legs[1](p), legs[-1](p)), 0.08), 9) - off - 0.03 * ease(1.4, 0.4, p[:, 1]) * (0 if sit else 1) + folds(p))
    if low:
        layers.append(trouser(0.05))
    else:
        layers.append(lambda p: np.minimum(legs[1](p), legs[-1](p)))
    T.whole = Field(lambda p: np.min([g(p) for g in outside + layers], axis=0), (-2, -1, -2), (2, 7, 2))

    # --------------------------------------------------------------------- skin
    blush = rgb(piece.get("blush", "c8553f"))

    def flesh(p, n):
        q = inner(p)
        c = np.broadcast_to(skin, (len(p), 3)).copy()
        m = np.concatenate([np.abs(q[:, 0:1]), q[:, 1:]], axis=1)
        red = 0.16 * np.exp(-np.sum(((m - V(0.42, -0.2, -0.62)) / V(0.24, 0.2, 0.3)) ** 2, axis=1))
        red += 0.14 * np.exp(-np.sum(((q - V(0, -0.2, -0.98)) / V(0.13, 0.12, 0.2)) ** 2, axis=1))
        red += 0.14 * np.exp(-np.sum(((m - V(0.85, 0, 0.1)) / V(0.12, 0.26, 0.2)) ** 2, axis=1))
        dark = 0.1 * np.exp(-np.sum(((m - V(0.31, 0.1, -0.8)) / V(0.2, 0.13, 0.25)) ** 2, axis=1))
        c = c + (blush * 0.55 + skin * 0.45 - c) * red[:, None]
        return c * (1 - dark[:, None]) * (1 + 0.05 * np.clip(q[:, 1:2], -1, 1))

    T.piece(look, flesh, 3000, 0.0145 * big, [lambda p: 4.5 - p[:, 1] + 0.25 * np.clip(-p[:, 2], -0.3, 0.3), lambda p: almond(inner(p)) * H], hem=0.03, material="SmoothPlastic", bone="Head", lit={"fold": 0.16})
    lip = rgb(piece["lips"]) if piece.get("lips") else skin * V(0.86, 0.62, 0.58)
    smile = piece.get("smile", 0.5)
    def on_face(x, y, out=0.0):
        """A point of the skin seen from in front, out by so much."""
        z = np.full(1, -1.35, dtype=F)
        for _ in range(14):
            z += np.clip(head(np.array([[x, y, z[0]]], dtype=F)), -0.1, 0.4)
        return [x, y, float(z[0]) - out]
    up = 0.05 * smile
    corner = -0.47 + up
    mouth = {
        "top": Loft([[*on_face(-0.235, corner), 0.012, 0.012], [*on_face(-0.13, -0.462, 0.004), 0.032, 0.03], [*on_face(-0.045, -0.435, 0.012), 0.04, 0.036], [*on_face(0, -0.446, 0.01), 0.036, 0.034], [*on_face(0.045, -0.435, 0.012), 0.04, 0.036], [*on_face(0.13, -0.462, 0.004), 0.032, 0.03], [*on_face(0.235, corner), 0.012, 0.012]], (0, 1, 0)),
        "low": Loft([[*on_face(-0.2, corner - 0.016), 0.012, 0.012], [*on_face(-0.1, -0.535, 0.006), 0.04, 0.034], [*on_face(0, -0.548, 0.014), 0.05, 0.04], [*on_face(0.1, -0.535, 0.006), 0.04, 0.034], [*on_face(0.2, corner - 0.016), 0.012, 0.012]], (0, 1, 0)),
    }
    line = Loft([[*on_face(-0.25, corner + 0.006, -0.002), 0.011, 0.014], [*on_face(-0.12, -0.494, 0.012), 0.013, 0.02], [*on_face(0, -0.49, 0.026), 0.013, 0.02], [*on_face(0.12, -0.494, 0.012), 0.013, 0.02], [*on_face(0.25, corner + 0.006, -0.002), 0.011, 0.014]], (0, 1, 0))
    def local(shape, color, tris, step, **how):
        lo, hi = shape.low, shape.high
        c = np.array([[x, y, z] for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])])
        c = outer(c)
        T.piece(Field(lambda p: shape(inner(p)) * H, c.min(0) - 0.01, c.max(0) + 0.01), color, tris, step, material=how.pop("material", "SmoothPlastic"), bone="Head", lit={"plain": True}, **how)
    local(mouth["top"], lip * 0.93, 130, 0.0075)
    local(mouth["low"], lip * 1.04, 130, 0.0075)
    local(line, lip * 0.45, 70, 0.006)
    hair = piece.get("hair", {})
    tone = rgb(hair.get("color", "3a2618"))
    lash = tone * 0.35 if tone.mean() < 0.5 else tone * 0.5
    ex, ey, ew, eh = EX, EY, WIDE, HIGH
    for s in (1, -1):
        arc = lambda dx, dy, out: on_face(s * (ex + dx * ew), ey + dy * eh, out)
        rim = Loft([[*arc(-1.02, -0.05, 0.0), 0.006, 0.008], [*arc(-0.6, 0.78, 0.008), 0.011 + 0.006 * f, 0.012], [*arc(0.0, 1.06, 0.01), 0.013 + 0.008 * f, 0.014], [*arc(0.6, 0.8, 0.01), 0.013 + 0.009 * f, 0.014], [*arc(1.08 + 0.12 * f, 0.1 + 0.2 * f, 0.004), 0.005, 0.007]], (0, 1, 0))
        local(rim, lash, 90, 0.005)
        fold = Loft([[*arc(-0.8, 1.15, -0.004), 0.005, 0.008], [*arc(0.0, 1.75, -0.002), 0.008, 0.01], [*arc(0.95, 1.2, -0.004), 0.005, 0.008]], (0, 1, 0))
        local(fold, skin * V(0.74, 0.64, 0.62), 50, 0.005)
        th = 0.034 * (1 - 0.35 * f) * piece.get("brows", 1.0)
        brow = Loft([[*arc(-1.05, 2.9, 0.004), th * 0.8, 0.02], [*arc(-0.3, 3.35 + 0.3 * f, 0.01), th, 0.024], [*arc(0.65, 3.3 + 0.35 * f, 0.008), th * 0.75, 0.02], [*arc(1.45, 2.4, 0.0), th * 0.2, 0.01]], (0, 1, 0))
        local(brow, tone * 0.82, 80, 0.0075)
    iris = rgb(piece.get("iris", "5a3d24"))
    for s in (1, -1):
        T.out += eyeball(T, outer, H, R, V(s * EX, EY, EZ), ER, iris, V(-s * 0.05, -0.02, -1))

    # --------------------------------------------------------------------- hair
    cut = hair.get("cut", "short")
    if cut != "bald":
        full, seed = hair.get("full", 1.0), float(rnd.uniform(0, 6))
        length = {"short": 0, "crop": 0, "bob": -0.95, "long": -2.1, "bun": 0, "tail": 0, "curly": -0.1, "afro": 0, "waves": -1.5}[cut]
        thick = {"short": 0.13, "crop": 0.06, "bob": 0.14, "long": 0.13, "bun": 0.09, "tail": 0.09, "curly": 0.24, "afro": 0.42, "waves": 0.16}[cut] * full
        part = hair.get("part", 0.25) * (1 if piece.get("seed", 1) % 2 else -1)
        curtain = Loft([[0, 0.35, 0.14, 0.84, 0.8, 0.9], [0, -0.1, 0.16, 0.9, 0.72, 0.92], [0, -0.6, 0.2, 0.9, 0.5, 0.86], [0, length * 0.7 - 0.2, 0.3, 0.86, 0.42, 0.74], [0, length, 0.42, 0.72, 0.36, 0.55]]) if length < -0.5 else None

        def strands(q):
            """Where on the head, as a direction from the parting."""
            if cut in ("bun", "tail"):
                return np.arctan2(q[:, 0], q[:, 1] + 0.15) * 1.6
            around_ = np.arctan2(q[:, 0] - part * 0.4 * (q[:, 2] < 0.3), q[:, 2] - 0.25)
            return around_

        def volume(q):
            base = soft_min(ball(q, (0, 0.24, 0.12), (0.76 * w, 0.76, 0.88)), face(q), 0.12)
            rise = ease(0.1, 0.9, q[:, 1])
            d = base - thick * (0.55 + 0.75 * rise)
            if curtain is not None:
                d = soft_min(d, curtain(q), 0.16)
            a = strands(q)
            if cut in ("curly", "afro"):
                g = 5.2 if cut == "curly" else 9
                n = np.sin(q[:, 0] * g * 1.5 + seed + np.sin(q[:, 1] * g)) * np.sin(q[:, 1] * g * 1.4 + np.sin(q[:, 2] * g + seed)) * np.sin(q[:, 2] * g * 1.5 + np.sin(q[:, 0] * g))
                return d - (0.12 if cut == "curly" else 0.045) * n
            sway = 1.3 * np.sin(q[:, 1] * (2.4 if cut != "waves" else 5.5) + seed)
            big_ = np.abs(np.sin(a * 5.5 + sway + seed))
            small = np.abs(np.sin(a * 14 + sway * 1.6 + seed * 2))
            groove = 0.055 * (1 - big_) ** 2 + 0.02 * (1 - small) ** 2
            return d + groove * (0.35 if cut == "crop" else 1) * full

        # Under a hat nothing stands up, and a knot sits below its rim.
        brim = {"cap": 0.5, "officer": 0.6, "beanie": 0.42}.get((piece.get("hat") or {}).get("kind"))
        if brim:
            thick = min(thick, 0.09)

        def edge(q):
            """Negative where hair grows."""
            a = np.abs(np.arctan2(q[:, 0], -(q[:, 2] - 0.1)))
            line_ = np.interp(a, [0, 0.45, 0.8, 1.02, 1.2, 1.42, 1.75, 2.2, math.pi], [0.66, 0.62, 0.46, 0.2, -0.12, 0.02, -0.2, -0.5, -0.62]).astype(F)
            t_ = np.arctan2(q[:, 0], -q[:, 2])
            teeth = 0.5 + 0.32 * np.sin(t_ * 13 + seed) + 0.18 * np.sin(t_ * 29 + seed * 3)
            if cut in ("bob", "long", "waves"):
                line_ = np.interp(a, [0, 0.4, 0.75, 0.95, 1.1, 1.3, math.pi], [0.5, 0.46, 0.3, -0.2, length - 0.3, length - 0.6, length - 0.6]).astype(F)
                hang = length + 0.12 * teeth
                line_ = np.where(line_ < length, hang, line_ + (0.16 * (teeth - 0.5) if hair.get("fringe") else 0))
                if hair.get("fringe"):
                    line_ = np.where(a < 0.7, 0.3 + 0.13 * teeth, line_)
            elif cut in ("short",) or hair.get("fringe"):
                line_ = line_ - (0.08 + 0.13 * teeth) * ease(1.0, 0.7, a) - 0.02 * teeth
            return np.maximum(line_ - q[:, 1], q[:, 1] - (brim or 9))

        reachy = 1.18 + thick
        lo, hi = outer(V(-reachy, min(-0.8, length - 0.2), -reachy)), outer(V(reachy, 1.35 + thick, reachy + 0.2))
        shine = lambda p, n: tone * (0.78 + 0.34 * ease(-0.2, 1.0, inner(p)[:, 1]) + 0.12 * np.abs(np.sin(strands(inner(p)) * 5.5 + 1.3 * np.sin(inner(p)[:, 1] * 2.4 + seed) + seed)))[:, None]
        T.piece(Field(lambda p: volume(inner(p)) * H, np.minimum(lo, hi) - 0.1, np.maximum(lo, hi) + 0.1), shine, 2100 if length > -0.5 else 2700, 0.021 * big, [lambda p: edge(inner(p)) * H], hem=0.05, material="SmoothPlastic", bone="Head", lit={"fold": 0.12}, single=True)
        if cut in ("bun", "tail"):
            if cut == "bun":
                knot = lambda q: ball(q, (0, 1.0, 0.72), (0.36, 0.33, 0.35)) + 0.035 * (1 - np.abs(np.sin(np.arctan2(q[:, 2] - 0.72, q[:, 0]) * 3 + (q[:, 1] - 1) * 9)))
                shape = (V(-0.42, 0.6, 0.3), V(0.42, 1.4, 1.15))
            else:
                rope = Loft([[0, 0.5, 0.9, 0.12, 0.12], [0, 0.42, 1.2, 0.2, 0.18], [0.05, -0.2, 1.32, 0.22, 0.2], [0.08, -0.9, 1.2, 0.17, 0.16], [0.1, -1.45, 1.12, 0.03, 0.03]])
                knot = lambda q: rope(q) + 0.03 * (1 - np.abs(np.sin(np.arctan2(q[:, 0], q[:, 2] - 1.2) * 4 + q[:, 1] * 2)))
                shape = (V(-0.35, -1.6, 0.6), V(0.45, 0.8, 1.6))
            c = outer(np.array([[x[0], y[1], z[2]] for x in shape for y in shape for z in shape]))
            if brim:
                drop = 0.75 if cut == "bun" else 0.3
                high, c = knot, c - np.array([0, drop * H, 0])
                knot = lambda q: high(q + np.array([0, drop, 0], dtype=F))
            T.piece(Field(lambda p: knot(inner(p)) * H, c.min(0) - 0.03, c.max(0) + 0.03), tone, 520, 0.02, material="SmoothPlastic", bone="Head", lit={"fold": 0.1})
    if piece.get("beard"):
        d_ = piece["beard"]
        def beard(q):
            a = np.arctan2(q[:, 0], -q[:, 2])
            return head(q) - 0.075 * d_ + 0.018 * (1 - np.abs(np.sin(a * 16 + q[:, 1] * 3)))
        def grows(q):
            a = np.abs(np.arctan2(q[:, 0], -q[:, 2]))
            top_ = np.interp(a, [0, 0.2, 0.34, 0.6, 1.0, 1.25, 1.5], [-0.62, -0.6, -0.32, -0.42, -0.2, 0.05, 0.05]).astype(F)
            return np.maximum(q[:, 1] - top_, a - 1.42)
        c = outer(np.array([[x, y, z] for x in (-0.95, 0.95) for y in (-1.15, 0.2) for z in (-1.2, 0.6)]))
        T.piece(Field(lambda p: beard(inner(p)) * H, c.min(0), c.max(0)), tone * 0.9, 620, 0.018, [lambda p: grows(inner(p)) * H], hem=0.02, material="SmoothPlastic", bone="Head", lit={"plain": True})
        tash = Loft([[*on_face(-0.27, -0.42, 0), 0.02, 0.02], [*on_face(-0.12, -0.36, 0.01), 0.045, 0.035], [*on_face(0, -0.35, 0.005), 0.035, 0.03], [*on_face(0.12, -0.36, 0.01), 0.045, 0.035], [*on_face(0.27, -0.42, 0), 0.02, 0.02]], (0, 1, 0))
        local(tash, tone * 0.85, 120, 0.009)

    # -------------------------------------------------------------------- hands
    for s, bone in ((1, "ArmL"), (-1, "ArmR")):
        a, e, h, way, palm, close = joints[s]
        side = unit(np.cross(way, palm))
        palm = unit(np.cross(side, way))
        # The thumb is on the inside: towards the front for an arm that hangs.
        thumb = side if float(side @ (V(0, 0.4, -1) if abs(way[1]) > 0.6 else V(-s, 0.5, 0))) > 0 else -side
        g = (0.94 - 0.1 * f) * (1 - 0.15 * young)
        base = h + way * 0.03
        parts = [(Loft([[*(h - unit(h - e) * 0.16), 0.08 * g, 0.092 * g], [*h, 0.078 * g, 0.095 * g], [*(base + way * 0.12 * g), 0.05 * g, 0.125 * g], [*(base + way * 0.27 * g), 0.045 * g, 0.125 * g], [*(base + way * 0.31 * g), 0.034 * g, 0.115 * g]], palm), 0.03)]
        for i, (at, long) in enumerate(((-0.092, 0.2), (-0.031, 0.235), (0.031, 0.22), (0.09, 0.17))):
            root = base + way * 0.27 * g - thumb * at * g
            bend1, bend2 = close * 0.75, close * 1.7
            d1 = way * math.cos(bend1) + palm * math.sin(bend1)
            d2 = way * math.cos(bend2) + palm * math.sin(bend2)
            m = root + d1 * long * 0.5 * g
            parts.append((Loft([[*root, 0.037 * g, 0.037 * g], [*m, 0.034 * g, 0.034 * g], [*(m + d2 * long * 0.5 * g), 0.026 * g, 0.026 * g]], palm, 6), 0.018))
        t1 = base + way * 0.07 * g + thumb * 0.085 * g
        t2 = t1 + unit(way * 0.75 + thumb * 0.6 + palm * (0.3 + 0.4 * close)) * 0.13 * g
        t3 = t2 + unit(way + palm * (0.2 + 0.5 * close)) * 0.12 * g
        parts.append((Loft([[*(t1 - way * 0.05), 0.045 * g, 0.045 * g], [*t1, 0.046 * g, 0.046 * g], [*t2, 0.036 * g, 0.036 * g], [*t3, 0.027 * g, 0.027 * g]], palm, 8), 0.03))
        def hand(p, parts=parts):
            d = parts[0][0](p)
            for q, m in parts[1:]:
                d = soft_min(d, q(p), m)
            return d
        lo, hi = box(*[q for q, _ in parts])
        T.piece(Field(hand, lo + 0.1, hi - 0.1), lambda p, n: skin * V(1.0, 0.97, 0.95), 560, 0.0125, material="SmoothPlastic", bone=bone, lit={"fold": 0.07})
        if "holds" in piece and piece["holds"].get("arm", "L") == bone[-1] or how_phone(left if s > 0 else right):
            grip = base + way * 0.3 * g + palm * 0.07
            T.out += slab(T, grip, thumb, way, palm, (0.17, 0.33, 0.022), bone)

    bare = lambda s: arms[s]
    sleeves = (top or jacket or {}).get("sleeves", "short" if top and top["wear"] == "tee" else "long")
    if sleeves != "long" and not jacket:
        for s, bone in ((1, "ArmL"), (-1, "ArmR")):
            T.piece(Field(arms[s], arms[s].low - 0.02, arms[s].high + 0.02), skin * V(1, 0.98, 0.96), 420, 0.03, [lambda p, s=s: dot(joints[s][0] + (joints[s][1] - joints[s][0]) * 0.3 - p, unit(joints[s][1] - joints[s][0]))], material="SmoothPlastic", bone=bone)

    # ------------------------------------------------------------- what they wear
    hole = lambda r: (lambda p: np.minimum(r - neck(p), p[:, 1] - 4.3))
    def end_of(s, share, skirt=None):
        """Sleeves end across the arm: at the wrist or somewhere above the elbow."""
        a, e, h, *_ = joints[s]
        if share <= 0.5:
            way, at = unit(e - a), a + (e - a) * share * 2
        else:
            way, at = unit(h - e), e + (h - e) * (share * 2 - 1)
        def cut(p):
            mine = arms[s](p)
            # Only along the rest of this arm, a bent one passes its own shoulder.
            rest = [at, h + (h - e) * 0.3] if share > 0.5 else [at, e, h]
            near = 0.36 - np.min([aside(p, u, v) for u, v in zip(rest, rest[1:])], axis=0)
            other = np.minimum(torso(p), arms[-s](p))
            # A long coat hangs beside the hand and is no sleeve.
            if skirt:
                other = np.minimum(other, skirt(p))
            return np.minimum(np.minimum(dot(p - at, way), near), other + 0.02 - mine)
        return cut
    def vee(deep, broad, at=4.62):
        """An opening in front, from the neck down to a point."""
        return lambda p: np.minimum(np.minimum((p[:, 1] - deep) * broad / (at - deep) - np.abs(p[:, 0]), p[:, 1] - deep + 0.02), 0.04 - p[:, 2])
    within = lambda fn: (lambda p: -fn(p))
    region = lambda fn: (lambda p: np.maximum(fn(p[:, 0], p[:, 1]), p[:, 2] - 0.05))
    whole_box = box(torso, arms[1], arms[-1])
    cap = lambda col, off: [T.piece(Field(lambda p, s=s: ball(p, joints[s][0] + V(-s * 0.02, -0.01, 0), (0.13, 0.15, 0.14)), joints[s][0] - 0.2, joints[s][0] + 0.2), col, 60, 0.05) for s in (1, -1)]

    if not (top and top["wear"] in ("hoodie", "sweater")):
        T.piece(Field(lambda p: soft_min(torso(p), neck(p), 0.1) - 0.004, *box(torso)), skin * V(1, 0.98, 0.96), 200, 0.03, [within(vee(4.05, 0.42, 4.7))])
    if top or (not jacket and "dress" in wear):
        it = top or wear["dress"]
        c, kind = rgb(it["color"]), it["wear"]
        second = rgb(it.get("trim", it["color"]))
        off = {"hoodie": 0.085, "sweater": 0.07}.get(kind, 0.045)
        under = jacket is not None
        far = upper(off if not under else 0.03, not under, 0.05 if top and not under else 0, 1 if not under else 0)
        share = {"long": 0.99, "rolled": 0.72, "short": 0.3, "none": 0.08}[sleeves]
        keep = [hole(0.045 if kind != "blouse" else 0.09)]
        if under:
            deep = jacket.get("open", 3.72)
            keep.append(within(vee(deep - 0.12, 0.42)))
        else:
            hemline = it.get("hem", 2.72 if kind != "dress" else 3.2) if not tucked else 3.14
            if sit:
                hemline = max(hemline, 2.62)
            keep += [end_of(1, share), end_of(-1, share), lambda p: hemline + 0.03 * np.sin(p[:, 0] * 5 + waves[0]) - p[:, 1]]
        if kind == "blouse":
            keep.append(vee(4.2, 0.2))
        lines = (0.115, rgb(it["stripes"])) if it.get("stripes") else None
        T.piece(Field(far, *whole_box), c, 2300 if not under else 260, 0.036 if not under else 0.03, keep, hem=0.035, bones=None if under else arm_bones, print_=lines)
        if not under:
            cap(c * 0.92, off)
        if kind in ("hoodie", "sweater", "tee"):
            ribs = lambda fn, cuts, n=150: T.piece(Field(lambda p: fn(p) - 0.012 - 0.006 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 44), *whole_box), second * 0.94, n, 0.03, cuts, hem=0.04)
            T.piece(Field(lambda p: neck(p) - 0.075, neck.low - 0.12, neck.high + 0.12), second * 0.95, 200, 0.022, [lambda p: np.maximum(4.52 - 0.32 * np.clip(-p[:, 2], -0.1, 0.3) - p[:, 1], p[:, 1] - 4.62 + 0.3 * np.clip(-p[:, 2], -0.1, 0.3))], hem=0.05)
            if not under and kind != "tee":
                ribs(far, [lambda p: np.maximum(p[:, 1] - 2.86, 2.71 - p[:, 1]), lambda p: torso(p) - 0.3])
        if kind == "hoodie" and not under:
            pocket = lambda x, y: np.maximum(np.maximum(np.abs(x) - 0.36 + 0.55 * np.clip(y - 3.02, 0, 1), y - 3.24), 2.9 - y)
            T.piece(Field(lambda p: far(p) - 0.022, *whole_box), c * 0.96, 200, 0.03, [region(pocket)], hem=0.03)
            hood = Loft([[-0.33, 4.52, -0.1, 0.1, 0.09], [-0.36, 4.62, 0.12, 0.13, 0.12], [-0.2, 4.56, 0.36, 0.17, 0.2], [0, 4.5, 0.42, 0.18, 0.24], [0.2, 4.56, 0.36, 0.17, 0.2], [0.36, 4.62, 0.12, 0.13, 0.12], [0.33, 4.52, -0.1, 0.1, 0.09], [0.14, 4.36, -0.33, 0.055, 0.05], [0, 4.29, -0.36, 0.04, 0.03]], (0, 1, 0), 26)
            hood2 = Loft([[-0.33, 4.52, -0.1, 0.1, 0.09], [-0.14, 4.36, -0.33, 0.055, 0.05], [0, 4.29, -0.36, 0.04, 0.03]], (0, 1, 0))
            T.piece(Field(lambda p: soft_min(hood(p), hood2(p), 0.03) + 0.4 * folds(p), *box(hood, hood2)), c, 620, 0.028)
            for s in (1, -1):
                cord = Loft([[s * 0.1, 4.33, -0.37, 0.016, 0.016], [s * 0.115, 4.12, -0.44, 0.016, 0.016], [s * 0.105, 3.9, -0.45, 0.016, 0.016]])
                T.piece(Field(cord, cord.low, cord.high), rgb("f1eee6"), 50, 0.011, material="SmoothPlastic")
        if kind in ("shirt", "blouse"):
            collar(T, neck, c, kind == "blouse", hole)
            if not under:
                plait = region(lambda x, y: np.maximum(np.abs(x) - 0.05, y - 4.45))
                T.piece(Field(lambda p: far(p) - 0.012, *whole_box), c * 0.97, 90, 0.03, [plait, lambda p: hemline + 0.02 - p[:, 1]], hem=0.015)
                for i in range(5 if not tucked else 4):
                    button(T, far, 0, 4.28 - 0.3 * i, second * 0.75 if it.get("trim") else c * 0.72)
    if jacket:
        c, kind = rgb(jacket["color"]), jacket["wear"]
        off = 0.085 if kind != "coat" else 0.11
        far = upper(off, True, 0.05)
        deep = jacket.get("open", 3.72)
        flare = None
        hemline = {"coat": 1.75, "jacket": 2.56, "uniform": 2.56}[kind]
        if kind == "coat" and not sit:
            flare = Loft([[lean, 3.3, 0.02, 0.5 * k, 0.33 + belly, 0.32], [lean, 2.8, 0.02, 0.58 * k, 0.4 + belly * 0.6, 0.44], [lean * 0.6, 2.1, 0.02, 0.64 * k, 0.46, 0.5], [lean * 0.4, 1.6, 0.02, 0.68 * k, 0.5, 0.53]], full=2.3)
            inner_far, wrinkle = far, lambda p: 0.022 * np.sin(np.arctan2(p[:, 0], p[:, 2]) * 7 + waves[2]) * ease(2.9, 1.9, p[:, 1])
            far = lambda p: soft_min(inner_far(p), flare(p) - 0.02 + wrinkle(p), 0.12)
            whole_box = (np.minimum(whole_box[0], flare.low), np.maximum(whole_box[1], flare.high))
        if sit:
            hemline = 2.6
        round_ = lambda p: np.where(p[:, 2] < 0, hemline + 0.16 * np.exp(-((p[:, 0] / 0.13) ** 2)) - p[:, 1], hemline - p[:, 1])
        opened = lambda p: vee(deep, 0.27)(p)
        T.piece(Field(far, *whole_box), c, 2700, 0.036, [hole(0.06), opened, round_, end_of(1, 0.97, flare), end_of(-1, 0.97, flare)], hem=0.04, bones=arm_bones)
        cap(c * 0.9, off)
        if not top:
            # A plain shirt below, somebody in a jacket never wears nothing.
            s_ = rgb(jacket.get("under", "f4f1ea"))
            T.piece(Field(upper(0.03, False, 0, 0), *box(torso)), s_, 260, 0.03, [hole(0.04), within(vee(deep - 0.12, 0.42))], hem=0.02)
            collar(T, neck, s_, False, hole)
        slope_ = lambda y: (y - deep) * 0.27 / (4.62 - deep)
        for s in (1, -1):
            notch = lambda x, y, s=s: np.maximum(np.maximum(slope_(y) - 0.012 - s * x, s * x - slope_(y) - 0.2 * np.clip((y - deep) / 0.42, 0, 1) + 0.12 * np.clip((y - 4.2) / 0.1, 0, 1) * (y < 4.27)), np.maximum(deep - 0.015 - y, y - 4.56))
            T.piece(Field(lambda p: far(p) - 0.022, *whole_box), c * 0.9 if not jacket.get("trim") or kind == "uniform" else rgb(jacket["trim"]), 170, 0.028, [region(notch), hole(0.07)], hem=0.028)
        roll = Loft([[-0.27, 4.5, -0.13, 0.05, 0.04], [-0.27, 4.62, 0.06, 0.07, 0.05], [-0.16, 4.66, 0.25, 0.08, 0.05], [0, 4.67, 0.3, 0.085, 0.05], [0.16, 4.66, 0.25, 0.08, 0.05], [0.27, 4.62, 0.06, 0.07, 0.05], [0.27, 4.5, -0.13, 0.05, 0.04]], (0, 1, 0))
        T.piece(Field(roll, roll.low, roll.high), c * 0.92, 240, 0.022)
        seam_ = region(lambda x, y: np.maximum(np.abs(x + 0.015) - 0.009, np.maximum(y - deep, hemline + 0.1 - y)))
        T.piece(Field(lambda p: far(p) - 0.003, *whole_box), c * 0.55, 40, 0.03, [seam_])
        gold = rgb(jacket.get("trim", "d9b45a")) if kind == "uniform" else c * 0.5
        for i in range(2 if kind != "coat" else 3):
            button(T, far, 0.05, deep - 0.09 - 0.3 * i, gold, 0.034 if kind == "uniform" else 0.028, "Metal" if kind == "uniform" else "SmoothPlastic")
        for s in (1, -1):
            flap = region(lambda x, y, s=s: np.maximum(np.abs(s * x - 0.31) - 0.13, np.abs(y - 2.98) - 0.045))
            T.piece(Field(lambda p: far(p) - 0.018, *whole_box), c * 0.9, 60, 0.03, [flap], hem=0.02)
        if kind == "uniform":
            for s, bone in ((1, "ArmL"), (-1, "ArmR")):
                a, e, h, *_ = joints[s]
                way = unit(h - e)
                for i in range(jacket.get("rings", 3)):
                    at = h - way * (0.13 + 0.07 * i)
                    T.piece(Field(lambda p: far(p) - 0.01, at - 0.24, at + 0.24), gold, 110, 0.0115, [lambda p, at=at: np.abs(dot(p - at, way)) - 0.017, lambda p, at=at: np.linalg.norm(p - at, axis=1) - 0.25], hem=0.012, bone=bone, material="SmoothPlastic")
            T.piece(Field(lambda p: far(p) - 0.022, *whole_box), gold, 60, 0.024, [region(lambda x, y: np.maximum(np.abs(x - 0.3) - 0.11, np.abs(y - 4.0) - 0.022 - 0.02 * (np.abs(x - 0.3) < 0.03)))], hem=0.02, material="Metal")
    if piece.get("tie"):
        c = rgb(piece["tie"])
        near = upper(0.075, False, 0, 0)
        shape = region(lambda x, y: np.maximum(np.abs(x) - np.interp(y, [3.46, 3.58, 4.38, 4.46], [0.0, 0.095, 0.045, 0.05]).astype(F), np.maximum(y - 4.46, 3.46 - y)))
        T.piece(Field(near, *box(torso)), c, 130, 0.026, [shape], hem=0.03)
        z = float(first(near, 0, 4.44))
        knot = Loft([[0, 4.52, z + 0.02, 0.066, 0.05], [0, 4.46, z - 0.005, 0.06, 0.05], [0, 4.4, z - 0.005, 0.042, 0.04]])
        T.piece(Field(knot, knot.low, knot.high), c * 0.9, 90, 0.014)
    if piece.get("scarf"):
        c = rgb(piece["scarf"])
        z = float(first(upper(0.08, False, 0, 0), 0, 4.4))
        ring = Loft([[-0.2, 4.56, -0.12, 0.05, 0.05], [-0.23, 4.62, 0.05, 0.05, 0.05], [0, 4.66, 0.24, 0.05, 0.05], [0.23, 4.62, 0.05, 0.05, 0.05], [0.2, 4.56, -0.12, 0.05, 0.05], [0.05, 4.46, z + 0.0, 0.05, 0.045], [-0.2, 4.56, -0.12, 0.05, 0.05]], (0, 1, 0), 26)
        tail = Loft([[0.03, 4.48, z, 0.05, 0.05], [0.1, 4.36, z - 0.05, 0.1, 0.035], [0.16, 4.24, z - 0.04, 0.03, 0.02]])
        tail2 = Loft([[-0.0, 4.48, z, 0.05, 0.05], [-0.08, 4.36, z - 0.05, 0.1, 0.035], [-0.13, 4.24, z - 0.04, 0.03, 0.02]])
        T.piece(Field(lambda p: np.minimum(np.minimum(ring(p), tail(p)), tail2(p)), *box(ring, tail, tail2)), c, 420, 0.02)
    if skirt:
        c = rgb(skirt["color"])
        end = skirt.get("hem", 1.62)
        if sit:
            lap = [Loft([[s * 0.2 * k, 2.74, 0.1, 0.32, 0.3], [s * 0.26, 2.68, -0.6, 0.3, 0.28], [s * 0.27, 2.64, -1.05, 0.27, 0.25]]) for s in (1, -1)]
            far = lambda p: soft_min(soft_min(lap[0](p), lap[1](p), 0.22), torso(p) - 0.05, 0.1)
            T.piece(Field(far, *box(torso, *lap)), c, 700, 0.04, [lambda p: p[:, 1] - 3.42, lambda p: -1.02 - p[:, 2]], hem=0.04)
        else:
            flare = skirt.get("flare", 0.0)
            cone = Loft([[lean, 3.5, 0.02, 0.42 * k, 0.3 + belly, 0.26], [lean, 3.1, 0.02, 0.51 * k, 0.33 + belly * 0.8, 0.33], [lean, 2.8, 0.02, (0.54 + 0.05 * f) * k + flare * 0.1, 0.34 + flare * 0.1, 0.38 + flare * 0.1], [lean * 0.6, 2.1, 0.02, 0.51 * k + flare * 0.5, 0.36 + flare * 0.5, 0.38 + flare * 0.5], [lean * 0.3, end - 0.2, 0.01, 0.45 * k + flare * 0.9, 0.34 + flare * 0.9, 0.35 + flare * 0.9]], full=2.2)
            pleat = lambda p: (0.012 + 0.09 * flare) * np.sin(np.arctan2(p[:, 0], p[:, 2]) * (9 if flare else 5) + waves[3]) * ease(3.0, end, p[:, 1])
            def round_hips(p):
                d = soft_min(cone(p) - 0.01 + pleat(p), np.maximum(torso(p) - 0.1, 2.9 - p[:, 1]), 0.05)
                return soft_min(d, np.minimum(legs[1](p), legs[-1](p)) - 0.03, 0.14) if flare < 0.1 else d

            T.piece(Field(round_hips, *box(cone, torso)), c, 900, 0.036, [lambda p: np.maximum(p[:, 1] - 3.3, end - p[:, 1])], hem=0.04)
    if low:
        c = rgb(low["color"])
        far = trouser(0.05 if low["wear"] != "jeans" else 0.04)
        end = 1.75 if low["wear"] == "shorts" else 0.15
        bottom = (lambda p: end - lift - p[:, 1]) if not sit else (lambda p: np.where(p[:, 2] < -0.8, 1.02 + (0.9 if low["wear"] == "shorts" else 0) - p[:, 1], -0.5))
        denim = (lambda p, n: c * (1 + 0.16 * np.exp(-np.min([np.sum((p - knees[s] - V(0, 0.25, -0.15)) ** 2, axis=1) for s in (1, -1)], axis=0) / 0.12))[:, None]) if low["wear"] == "jeans" else c
        # What lies over the waist hides it, two layers there would fight.
        over = jacket or (top if top and not tucked else None)
        rise = 3.24 if not over else (over.get("hem", 2.56 if jacket else 2.72) if not sit else 2.62) + 0.1
        T.piece(Field(far, *box(legs[1], legs[-1])), denim, 1700, 0.036, [bottom, lambda p: p[:, 1] - rise if not sit else np.minimum(p[:, 1] - rise, p[:, 2] + 0.26)], hem=0.04, bones=leg_bones)
        if low["wear"] != "shorts":
            knee_caps(c * 0.92, 0.02)
        # Below the bones that turn stays something, so no gap opens.
        T.piece(Field(lambda p: np.maximum(torso(p) - 0.02, p[:, 1] - 3.0), torso.low, torso.high), c * 0.9, 120, 0.06)
        if not (jacket or skirt):
            belt = rgb(piece.get("belt", "2b2420"))
            if tucked:
                T.piece(Field(lambda p: torso(p) - 0.095, *box(torso)), belt, 200, 0.03, [lambda p: np.abs(p[:, 1] - 3.21) - 0.05], hem=0.05)
                z = float(first(lambda p: torso(p) - 0.1, lean, 3.21))
                T.piece(Field(lambda p: np.maximum(np.abs(p[:, 0] - lean) - 0.075, np.maximum(np.abs(p[:, 1] - 3.21) - 0.06, np.abs(p[:, 2] - z) - 0.02)), V(lean - 0.1, 3.1, z - 0.05), V(lean + 0.1, 3.32, z + 0.05)), rgb("c9b27a"), 60, 0.02, material="Metal", lit={"plain": True})
    if not low or low["wear"] == "shorts":
        tights = rgb(piece["tights"]) if piece.get("tights") else skin * V(1, 0.98, 0.96)
        for s, bone in ((1, "LegL"), (-1, "LegR")):
            cutoff = (lambda p: p[:, 1] - 2.3) if not sit else (lambda p: p[:, 2] + 0.7)
            T.piece(Field(legs[s], legs[s].low - 0.02, legs[s].high + 0.02), tights, 420, 0.032, [cutoff], material="SmoothPlastic", bone=bone, bones=[("Shin" + bone[-1], lambda p: p[:, 1] - KNEE)] if bends else None)
        knee_caps(tights, -0.012)

    # --------------------------------------------------------------------- shoes
    it = wear.get("boots") or wear.get("sneakers") or wear.get("heels") or wear.get("shoes") or {"wear": "shoes", "color": "22262d"}
    c, kind = rgb(it["color"]), it["wear"]
    sole = rgb(it.get("trim", {"sneakers": "f3f1ec", "boots": "2a211b"}.get(kind, "17181b")))
    for s, bone in ((1, "ShinL"), (-1, "ShinR")) if bends else ((1, "LegL"), (-1, "LegR")):
        ft = feet[s]
        g, heel = 0.0, 0.05 if kind != "heels" else 0.15
        at = lambda x, y, z: [ft[0] + s * x, ft[1] - 0.26 + y, ft[2] + z]
        lastw = 0.93 if kind != "heels" else 0.8
        foot = Loft([[*at(0, 0.16 + heel, 0.17), 0.09, 0.13, 0.13], [*at(0, 0.17 + heel, 0.08), 0.115 * lastw, 0.17, 0.15], [*at(0.0, 0.15 + heel * 0.7, -0.12), 0.125 * lastw, 0.15, 0.13], [*at(0.015, 0.115 + heel * 0.2, -0.32), 0.15 * lastw, 0.1, 0.11], [*at(0.01, 0.1, -0.5), 0.135 * lastw, 0.075, 0.09], [*at(0, 0.09, -0.6), 0.085 * lastw, 0.045, 0.07]], full=2.4, steps=20)
        ankle = Loft([[*(ft + V(0, 0.0, 0.0)), 0.125, 0.14], [*(ft + V(0, 0.18 if kind != "boots" else 0.42, 0.0)), 0.13, 0.15]])
        ground = ft[1] - 0.26
        far = (lambda p, foot=foot, ankle=ankle: soft_min(foot(p), ankle(p), 0.09)) if kind != "heels" else (lambda p, foot=foot: foot(p))
        openy = {"boots": 0.6, "sneakers": 0.34, "shoes": 0.3, "heels": 0.36}[kind]
        rim_ = lambda p, ground=ground, ft=ft: p[:, 1] - ground - openy + (0 if kind != "heels" else 0.9 * np.clip(-(p[:, 2] - ft[2]) - 0.02, 0, 0.17))
        lo, hi = box(foot, ankle)
        T.piece(Field(far, lo + 0.1, hi - 0.1), c, 420, 0.021, [rim_, lambda p, ground=ground: ground + 0.055 - p[:, 1]], hem=0.03, material="SmoothPlastic", bone=bone, lit={"fold": 0.12})
        T.piece(Field(lambda p, foot=foot, ground=ground: np.maximum(foot(np.stack([p[:, 0], np.maximum(p[:, 1], ground + 0.1), p[:, 2]], axis=1)) - 0.014, np.abs(p[:, 1] - ground - 0.035) - 0.036), lo + 0.05, hi - 0.05), sole, 190, 0.018, material="SmoothPlastic", bone=bone, lit={"plain": True})
        if kind in ("sneakers", "boots"):
            for i in range(3):
                y, z = ground + 0.235 + 0.035 * i, -0.17 + 0.055 * i
                lace = Loft([[ft[0] - 0.075, y, ft[2] + z - 0.02, 0.013, 0.013], [ft[0], y + 0.05, ft[2] + z - 0.05, 0.013, 0.013], [ft[0] + 0.075, y, ft[2] + z - 0.02, 0.013, 0.013]], (0, 1, 0))
                T.piece(Field(lace, lace.low, lace.high), sole, 36, 0.011, material="SmoothPlastic", bone=bone, lit={"plain": True})
        if kind == "heels" and low is None and not piece.get("tights"):
            pass

    # ---------------------------------------------------------------------- hats
    hat = piece.get("hat")
    if hat:
        c = rgb(hat["color"])
        trim = rgb(hat.get("trim", "d9b45a"))
        if hat["kind"] == "cap":
            crown = lambda q: np.maximum(ball(q, (0, 0.42, 0.1), (0.93, 0.78, 1.03)), 0.42 - q[:, 1])
            peak = lambda q: np.maximum(np.abs(q[:, 1] - 0.46 + 0.22 * np.clip(-q[:, 2] - 0.8, 0, 1) + 0.25 * q[:, 0] ** 2) - 0.022, np.hypot(q[:, 0] / 0.72, (q[:, 2] + 0.72) / 0.72) * 0.72 - 0.72)
            local2 = [(crown, c, 420), (lambda q: np.maximum(peak(q), q[:, 2] + 0.6), c * 0.85, 200)]
        elif hat["kind"] == "officer":
            band = lambda q: np.maximum(ball(q, (0, 0.55, 0.1), (0.92, 3, 1.02)), np.abs(q[:, 1] - 0.62) - 0.13)
            plate = lambda q: ball(np.stack([q[:, 0], q[:, 1] - 0.22 * (0.3 - q[:, 2]) * 0.6, q[:, 2]], axis=1), (0, 0.86, 0.06), (1.22, 0.2, 1.3))
            peak = lambda q: np.maximum(np.abs(q[:, 1] - 0.5 + 0.62 * np.clip(-q[:, 2] - 0.86, 0, 1) + 0.2 * q[:, 0] ** 2) - 0.022, np.maximum(np.hypot(q[:, 0] / 0.7, (q[:, 2] + 0.72) / 0.66) * 0.66 - 0.66, q[:, 2] + 0.74))
            cord = lambda q: np.maximum(ball(q, (0, 0.55, 0.1), (0.95, 3, 1.05)), np.abs(q[:, 1] - 0.52) - 0.03)
            badge = lambda q: np.maximum(ball(q, (0, 0.8, -1.0), (0.13, 0.15, 0.17)), -9)
            local2 = [(band, c * 0.8, 240), (plate, c, 520), (peak, rgb("14161a"), 200), (cord, trim, 160), (badge, trim, 90)]
        else:
            beanie = lambda q: ball(q, (0, 0.44, 0.1), (0.9, 0.82, 1.0)) + 0.02 * (1 - np.abs(np.sin(np.arctan2(q[:, 0], q[:, 2]) * 13)))
            local2 = [(lambda q: np.maximum(beanie(q), 0.34 - q[:, 1]), c, 700), (lambda q: np.maximum(beanie(q) - 0.05, np.abs(q[:, 1] - 0.42) - 0.13), c * 0.9, 300)]
        for fn, tone_, n in local2:
            b = outer(np.array([[x, y, z] for x in (-1.35, 1.35) for y in (0.1, 1.45) for z in (-1.6, 1.5)]))
            T.piece(Field(lambda p, fn=fn: fn(inner(p)) * H, b.min(0), b.max(0)), tone_, n, 0.024, material="SmoothPlastic", bone="Head", lit={"plain": True})
    if piece.get("glasses"):
        c = rgb(piece["glasses"])
        for s in (1, -1):
            pts = []
            for i in range(9):
                a = i / 8 * math.tau
                q = on_face(s * (ex + 0.205 * math.cos(a)), ey + 0.175 * math.sin(a), 0)
                pts.append([q[0], q[1], -0.985 + 0.1 * abs(q[0]) , 0.018, 0.018])
            ring = Loft(pts, (0, 0, 1), 22)
            local(ring, c, 170, 0.011)
            stem = Loft([[s * 0.52, ey + 0.03, -0.92, 0.018, 0.018], [s * 0.76, ey + 0.05, -0.5, 0.018, 0.018], [s * 0.82, ey + 0.06, 0.05, 0.016, 0.016]], (0, 1, 0))
            local(stem, c, 60, 0.012)
        nose_ = Loft([[-0.11, ey + 0.05, -0.97, 0.016, 0.016], [0, ey + 0.09, -1.0, 0.016, 0.016], [0.11, ey + 0.05, -0.97, 0.016, 0.016]], (0, 1, 0))
        local(nose_, c, 40, 0.011)

    # ------------------------------------------------------------ onto the ground
    grow = piece.get("tall", 5.6) / 5.6
    down = -lift if False else feet[1][1] - 0.26
    move = V(0, -down, 0)
    out = [(b, m, c, ((v + move) * grow, n, t, f_)) for b, m, c, (v, n, t, f_) in T.out]
    spots = {
        "Body": (V(0, 2.9, 0) + move) * grow,
        "Head": (V(0, 4.72, 0.02) + move) * grow,
        "ArmL": (joints[1][0] + move) * grow,
        "ArmR": (joints[-1][0] + move) * grow,
        "LegL": (V(0.25 * k, 2.78, 0.02) + move) * grow,
        "LegR": (V(-0.25 * k, 2.78, 0.02) + move) * grow,
        **({"Shin" + n: ((knees[s] * V(1, 0, 1) + V(0, KNEE, 0)) + move) * grow for s, n in ((1, "L"), (-1, "R"))} if bends else {}),
    }
    return out, {b: np.round(v, 3).tolist() for b, v in spots.items()}


how_phone = lambda arm: arm == "phone"


def first(far, x, y):
    """How far in front the surface lies there."""
    z = np.full(1, -1.6, dtype=F)
    for _ in range(16):
        z += np.clip(far(np.array([[x, y, z[0]]], dtype=F)), -0.05, 0.4)
    return z[0]


def eyeball(T, outer, H, R, at, r, iris, gaze):
    """The front of an eyeball: white, a ring, the iris lighter below, the pupil and a glint."""
    way = unit(gaze)
    side = unit(np.cross(way, V(0, 1, 0)))
    up = np.cross(side, way)
    n, out = 20, []
    white, dark = V(0.95, 0.94, 0.92), V(0.03, 0.025, 0.03)
    # Angle from the middle, colour inside and outside of that ring.
    rows = [(0.0, dark, dark), (0.21, dark, iris * 0.7), (0.34, iris * 1.05, iris * 1.05), (0.48, iris * 0.75, iris * 0.3), (0.53, iris * 0.3, white * 0.97), (0.8, white, white), (1.15, white * 0.8, white * 0.8)]
    point = lambda a, i, k=1.0: at + (way * math.cos(a) + (side * math.cos(i / n * math.tau) + up * math.sin(i / n * math.tau)) * math.sin(a)) * r * k
    v, m, c, f = [], [], [], []
    for (a, _, ca), (b, cb, _) in zip(rows, rows[1:]):
        for i in range(n):
            quad = [(a, i, ca), (a, i + 1, ca), (b, i + 1, cb), (b, i, cb)]
            k = len(v)
            for t, j, col in quad:
                p = point(t, j)
                v.append(p)
                m.append((p - at) / r)
                low = math.sin(j / n * math.tau)
                # Lids throw a shadow on the upper half.
                c.append(col * (1.0 - 0.28 * max(0, low) * min(1, t / 0.5)) * (1 + 0.35 * max(0, -low) * (0.2 < t < 0.5)))
            f += [[k, k + 1, k + 2], [k, k + 2, k + 3]]
    def add(v, m, c, f, material):
        v, m, f = outer(np.array(v, dtype=F)), np.array(m, dtype=F) @ R.T, np.array(f)
        p = v[f]
        wrong = (np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]) * m[f].sum(1)).sum(1) < 0
        f[wrong] = f[wrong][:, ::-1]
        out.append(("Head", material, 0, T.weld(v, f, m[f], np.clip(np.array(c, dtype=F), 0, 1)[f])))
    add(v, m, c, f, "SmoothPlastic")
    spot = unit(way + side * 0.2 * (1 if side[0] > 0 else -1) + up * 0.24)
    a, b = unit(np.cross(spot, V(0, 1, 0))), None
    b = np.cross(a, spot)
    ring = [at + spot * r * 1.03] + [at + spot * r * 1.03 + (a * math.cos(i / 8 * math.tau) + b * math.sin(i / 8 * math.tau)) * r * 0.075 for i in range(8)]
    add(ring, [spot] * 9, [V(1, 1, 1)] * 9, [[0, i + 1, (i + 1) % 8 + 1] for i in range(8)], "Neon")
    return out


def button(T, far, x, y, color, r=0.026, material="SmoothPlastic"):
    z = float(first(far, x, y))
    T.piece(Field(lambda p: ball(p, (x, y, z), (r, r, r * 0.55)), V(x, y, z) - r * 1.3, V(x, y, z) + r * 1.3), color, 40, r * 0.36, material=material, lit={"plain": True})


def collar(T, neck, color, wide, hole):
    """A shirt collar: a band that stands around the neck and folds over in front."""
    front = lambda p: np.clip(-p[:, 2], -0.05, 0.3)
    far = lambda p: neck(p) - 0.045 - 0.12 * np.clip(4.72 - p[:, 1], 0, 0.3)
    gap = lambda p: np.where(p[:, 2] < 0, (0.02 + (4.74 - p[:, 1]) * (0.42 if not wide else 0.9)) - np.abs(p[:, 0]), -0.5)
    drop = lambda p: np.maximum(p[:, 1] - 4.74 + 0.55 * front(p), 4.6 - 0.62 * front(p) - 0.0 - p[:, 1])
    T.piece(Field(far, neck.low - 0.16, neck.high + 0.16), color, 260, 0.022, [drop, gap], hem=0.035)


def slab(T, at, side, up, out, size, bone):
    """Something flat in a hand: a phone. It shines towards whoever holds it."""
    rows = []
    for (w, h, d), color, material, move in ((size, "15181d", "SmoothPlastic", 0), ((size[0] * 0.88, size[1] * 0.88, 0.004), "a8d6ef", "Neon", size[2] + 0.004)):
        c = [at + out * move + side * x * w + up * y * h + out * z * d for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
        v, n, f = [], [], []
        for quad, way in (((0, 1, 3, 2), -side), ((4, 6, 7, 5), side), ((0, 4, 5, 1), -up), ((2, 3, 7, 6), up), ((0, 2, 6, 4), -out), ((1, 5, 7, 3), out)):
            q = [c[i] for i in quad]
            if np.cross(q[1] - q[0], q[2] - q[0]) @ way < 0:
                q = q[::-1]
            b = len(v)
            v += q
            n += [way] * 4
            f += [[b, b + 1, b + 2], [b, b + 2, b + 3]]
        v, n, f = np.array(v, dtype=F), np.array(n, dtype=F), np.array(f)
        rows.append((bone, material, 0, T.weld(v, f, n[f], np.broadcast_to(rgb(color), (len(v), 3))[f])))
    return rows
