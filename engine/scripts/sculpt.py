"""Shapes real 3D models with bones from recipes (Blender runs the thinning).

  python3 scripts/sculpt.py <recipes.json> <models.json>

A recipe is data, no code. y is up, the front looks towards -z, one unit is one stud.
See README, "Sculpted models". The result holds one mesh per bone and material with
normals and colours in its corners, no textures, no upload.
"""

import base64
import json
import math
import os
import subprocess
import sys

import numpy as np

import bpy
import bmesh  # only there after bpy

F = np.float32


def rgb(text):
    return np.array([int(text[i : i + 2], 16) / 255 for i in (0, 2, 4)], dtype=F)


def turn(tilt):
    """Degrees around x, y, z in the order the engine uses (YXZ)."""
    x, y, z = (math.radians(v) for v in tilt)
    cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z)
    rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return (ry @ rx @ rz).astype(F)


def smooth_path(points, n):
    """Catmull-Rom through points of any width."""
    p = np.array(points, dtype=F)
    if len(p) < 3:
        t = np.linspace(0, 1, n)[:, None]
        return p[0] * (1 - t) + p[-1] * t
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for t in np.linspace(0, len(p) - 1, n):
        i = min(int(t), len(p) - 2)
        u = t - i
        a, b, c, d = q[i], q[i + 1], q[i + 2], q[i + 3]
        out.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u**3))
    return np.array(out, dtype=F)


def ring_of(shape):
    """A closed outline in the plane, softly rounded unless it is sharp."""
    p = np.array(shape["outline"], dtype=F)
    if shape.get("sharp"):
        return p
    n = len(p)
    out = []
    for i in range(n):
        a, b, c, d = p[i - 1], p[i], p[(i + 1) % n], p[(i + 2) % n]
        for u in np.arange(0, 1, 0.2):
            out.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u**3))
    return np.array(out, dtype=F)


def outline_far(p, ring):
    """Signed distance to a closed outline, negative inside."""
    far = np.full(len(p), 1e9, dtype=F)
    inside = np.zeros(len(p), dtype=bool)
    for a, b in zip(ring, np.roll(ring, -1, axis=0)):
        e, w = b - a, p - a
        t = np.clip((w @ e) / max(1e-9, float(e @ e)), 0, 1)
        far = np.minimum(far, np.sum((w - t[:, None] * e) ** 2, axis=1))
        up = (a[1] <= p[:, 1]) != (b[1] <= p[:, 1])
        if abs(e[1]) > 1e-9:
            inside ^= up & (p[:, 0] < a[0] + (p[:, 1] - a[1]) * e[0] / e[1])
    return np.where(inside, -1, 1) * np.sqrt(far)


class Shape:
    """One form as a distance field with its own colour."""

    def __init__(self, d):
        self.d = d
        self.kind = d["form"]
        self.at = np.array(d.get("at", [0, 0, 0]), dtype=F)
        self.turn = turn(d.get("tilt", [0, 0, 0]))
        self.size = np.array(d.get("size", [1, 1, 1]), dtype=F) / 2
        self.melt = d.get("melt", 0.3)
        c = d.get("color", "ffffff")
        self.colors = [rgb(v) for v in (c if isinstance(c, list) else [c])]
        if self.kind == "tube":
            # Points are x, y, z, thickness.
            path = smooth_path(d["path"], d.get("steps", max(6, len(d["path"]) * 4)))
            path[:, 3] = np.maximum(0.02, path[:, 3] / 2)
            self.path = path
        if self.kind == "leaf":
            self.ring = ring_of(d)
            self.thick = d.get("thick", 0.2) / 2
            self.bend = d.get("bend", 0)
            self.puff = d.get("puff", 0)

    def box(self):
        if self.kind == "tube":
            r = self.path[:, 3:4]
            low, high = (self.path[:, :3] - r).min(0), (self.path[:, :3] + r).max(0)
        elif self.kind == "leaf":
            wide = np.abs(self.ring).max()
            deep = self.thick + self.puff + abs(self.bend) * wide * wide
            c = np.array([[x, y, z] for x in (self.ring[:, 0].min(), self.ring[:, 0].max()) for y in (self.ring[:, 1].min(), self.ring[:, 1].max()) for z in (-deep, deep)])
            low, high = c.min(0), c.max(0)
            c = np.array([[x, y, z] for x in (low[0], high[0]) for y in (low[1], high[1]) for z in (low[2], high[2])]) @ self.turn.T + self.at
            return c.min(0), c.max(0)
        else:
            low, high = -self.size, self.size
            if self.kind == "ring":
                high = np.array([self.size[0], self.size[0], self.size[1]])
                low = -high
        c = np.array([[x, y, z] for x in (low[0], high[0]) for y in (low[1], high[1]) for z in (low[2], high[2])])
        c = c @ self.turn.T + self.at
        return c.min(0), c.max(0)

    def beside(self, p):
        """How far from its box, never more than the true distance of a tube."""
        low, high = self.box()
        return np.linalg.norm(np.maximum(0, np.maximum(low - p, p - high)), axis=1)

    def far(self, p):
        """Distance and how far along (0..1) for a colour that runs."""
        q = (p - self.at) @ self.turn
        s = self.size
        if self.kind == "ball":
            k = np.linalg.norm(q / s, axis=1)
            g = np.linalg.norm(q / (s * s), axis=1)
            return k * (k - 1) / np.maximum(g, 1e-6), np.clip(q[:, 1] / s[1] / 2 + 0.5, 0, 1)
        if self.kind == "egg":
            # A ball that gets narrower towards the top.
            y = np.clip(q[:, 1] / s[1], -1, 1)
            w = 1 - 0.2 * y - 0.05 * y * y
            w = q / np.stack([w, np.ones_like(w), w], axis=1)
            k = np.linalg.norm(w / s, axis=1)
            g = np.linalg.norm(w / (s * s), axis=1)
            return k * (k - 1) / np.maximum(g, 1e-6), np.clip(y / 2 + 0.5, 0, 1)
        if self.kind == "box":
            r = min(self.d.get("round", 0.15), min(s))
            e = np.abs(q) - (s - r)
            return np.linalg.norm(np.maximum(e, 0), axis=1) + np.minimum(e.max(1), 0) - r, np.clip(q[:, 1] / s[1] / 2 + 0.5, 0, 1)
        if self.kind == "can":
            # An upright round post with soft edges.
            r = min(self.d.get("round", 0.12), min(s) * 0.9)
            k = s[0] / max(1e-6, s[2])
            e = np.stack([np.hypot(q[:, 0], q[:, 2] * k) - s[0] + r, np.abs(q[:, 1]) - s[1] + r], axis=1)
            return np.linalg.norm(np.maximum(e, 0), axis=1) + np.minimum(e.max(1), 0) - r, np.clip(q[:, 1] / s[1] / 2 + 0.5, 0, 1)
        if self.kind == "ring":
            # size: outer width, thickness of the tube.
            r = s[1]
            flat = np.hypot(q[:, 0], q[:, 1]) - (s[0] - r)
            return np.hypot(flat, q[:, 2]) - r, np.clip(np.arctan2(q[:, 1], q[:, 0]) / math.pi / 2 + 0.5, 0, 1)
        if self.kind == "tube":
            best = np.full(len(q), 1e9, dtype=F)
            along = np.zeros(len(q), dtype=F)
            n = len(self.path) - 1
            for i in range(n):
                a, b = self.path[i], self.path[i + 1]
                e = b[:3] - a[:3]
                t = np.clip(((q - a[:3]) @ e) / max(1e-9, float(e @ e)), 0, 1)
                d = np.linalg.norm(q - a[:3] - t[:, None] * e, axis=1) - (a[3] + (b[3] - a[3]) * t)
                near = d < best
                best = np.where(near, d, best)
                along = np.where(near, (i + t) / n, along)
            return best, along
        if self.kind == "leaf":
            # A flat form, thicker in the middle with puff, bent with bend.
            z = q[:, 2] - self.bend * (q[:, 0] ** 2 + q[:, 1] ** 2)
            f = outline_far(q[:, :2], self.ring)
            wide = max(1e-6, -float(f.min())) if len(f) else 1
            half = self.thick + self.puff * np.sqrt(np.clip(-f / wide, 0, 1))
            r = min(self.thick, 0.12)
            e = np.stack([f + r, np.abs(z) - half + r], axis=1)
            return np.linalg.norm(np.maximum(e, 0), axis=1) + np.minimum(e.max(1), 0) - r, np.clip(
                (q[:, 1] - self.ring[:, 1].min()) / max(1e-6, float(np.ptp(self.ring[:, 1]))), 0, 1
            )
        raise ValueError("Unknown form " + self.kind)

    def tone(self, along):
        if len(self.colors) == 1:
            return np.broadcast_to(self.colors[0], (len(along), 3))
        t = along * (len(self.colors) - 1)
        i = np.minimum(t.astype(int), len(self.colors) - 2)
        c = np.array(self.colors)
        return c[i] + (c[i + 1] - c[i]) * (t - i)[:, None]


class Several:
    """Bodies side by side, for the shadows they throw on each other."""

    def __init__(self, bodies):
        self.bodies = bodies

    def far(self, p):
        return np.minimum.reduce([b.far(p) for b in self.bodies])


class Billow:
    """Heads on heads, as steam, smoke, clouds, foam and treetops grow: large ones
    sit on the form, small ones on the large ones, close together and never in rows."""

    def __init__(self, d, body):
        self.base, self.size = d.get("base"), d["size"]
        self.ink = rgb(d["color"]) if d.get("color") else None
        self.reach = self.size * 0.75
        self.heads = []
        dice = np.random.default_rng(d.get("seed", 1))
        for wide, out in ((self.size, d.get("deep", 0.4)), (self.size * 0.44, 0.34)):
            r = wide / 2
            spots = self.spread(body, wide * 0.62, dice)
            if self.heads and d["tris"] / len(spots) < 6:
                # A head of a handful of triangles is a splinter, not a head.
                break
            way = body.slope(spots, wide * 0.1)
            r = r * dice.uniform(0.68, 1.22, len(spots)).astype(F)
            if self.base is not None:
                # A cloud is flat below, its heads begin above that and grow upwards.
                t = (spots[:, 1] - self.base) / self.size
                on = (t > 0.02) & (way[:, 1] > -0.55)
                spots, way, r = spots[on], way[on], r[on] * np.clip(0.45 + t[on] * 0.8, 0, 1)
            if not len(spots):
                continue
            self.heads.append((spots + way * (r * (2 * out - 1))[:, None], r, wide * 0.055))
            body.billow = self

    def spread(self, body, gap, dice):
        """Points on the skin of a body, no two closer than gap."""
        low, high = body.box()
        spots, _ = nets(body, int(min(100, max(24, float((high - low).max()) / gap * 2.2))))
        spots = spots[dice.permutation(len(spots))].astype(F)
        kept, cells = [], {}
        for p in spots:
            c = tuple(np.floor(p / gap).astype(int))
            near = [q for o in np.ndindex(3, 3, 3) for q in cells.get((c[0] + o[0] - 1, c[1] + o[1] - 1, c[2] + o[2] - 1), ())]
            if any(((p - q) ** 2).sum() < gap * gap for q in near):
                continue
            cells.setdefault(c, []).append(p)
            kept.append(p)
        return np.array(kept, dtype=F)

    def far(self, p, d):
        for at, r, k in self.heads:
            many = np.full(len(p), 1e6, dtype=F)
            # Neighbours are asked together and only meet the heads around them.
            wide = float(r.max()) * 3
            key = np.floor(p / wide).astype(np.int64)
            _, home = np.unique(key[:, 0] * 73856093 ^ key[:, 1] * 19349663 ^ key[:, 2] * 83492791, return_inverse=True)
            order = np.argsort(home, kind="stable")
            for part in np.split(order, np.flatnonzero(np.diff(home[order])) + 1):
                q = p[part]
                near = ((at > q.min(0) - wide / 2) & (at < q.max(0) + wide / 2)).all(1)
                if not near.any():
                    continue
                e = np.sqrt(((q[:, None, :] - at[None, near]) ** 2).sum(2)) - r[near]
                low = e.min(1)
                many[part] = low - k * np.log(np.exp(-(e - low[:, None]) / k).sum(1))
            h = np.clip(0.5 + 0.5 * (d - many) / (k * 2), 0, 1)
            d = d + (many - d) * h - k * 2 * h * (1 - h)
        return d


class Body:
    """Forms that melt into each other."""

    billow = None

    def __init__(self, shapes):
        self.add = [Shape(s) for s in shapes if not s.get("cut")]
        self.cut = [Shape(s) for s in shapes if s.get("cut")]

    def far(self, p, color=False):
        d = np.full(len(p), 1e6, dtype=F)
        tones = np.zeros((len(p), 3), dtype=F)
        for i, s in enumerate(self.add):
            if i and s.kind == "tube" and len(p) > 500:
                # Hair and folds are many thin tubes: whoever is farther from the
                # box of a tube than from the body so far is not touched by it.
                gap = s.beside(p)
                near = (gap <= 0) | (gap < d + max(1e-4, s.melt))
                if not near.any():
                    continue
                e = np.full(len(p), 1e6, dtype=F)
                along = np.zeros(len(p), dtype=F)
                e[near], along[near] = s.far(p[near])
            else:
                e, along = s.far(p)
            if i == 0:
                d = e
                if color:
                    tones = np.array(s.tone(along), dtype=F)
                continue
            k = max(1e-4, s.melt)
            h = np.clip(0.5 + 0.5 * (d - e) / k, 0, 1)
            d = d + (e - d) * h - k * h * (1 - h)
            if color:
                # Colours meet in a narrower band than the forms.
                w = np.clip(0.5 + (h - 0.5) * (1 + s.d.get("edge", 1.2)), 0, 1)[:, None]
                tones = tones + (s.tone(along) - tones) * w
        for s in self.cut:
            e, along = s.far(p)
            k = max(1e-4, s.melt)
            h = np.clip(0.5 - 0.5 * (d + e) / k, 0, 1)
            d = d + (-e - d) * h + k * h * (1 - h)
            if color:
                w = np.clip(h * 2, 0, 1)[:, None]
                tones = tones + (s.tone(along) - tones) * w
        b = self.billow
        if b:
            # Deep inside and far outside no head changes anything.
            near = np.abs(d) < b.reach
            if near.any():
                plain, d = d, d.copy()
                d[near] = b.far(p[near], plain[near])
                if color:
                    # Folds between the heads lie in the shade.
                    fold = np.clip(1 - plain[near] / (b.size * 0.42), 0, 1)
                    ink = b.ink if b.ink is not None else tones.mean(0) * 0.55
                    tones = np.array(tones, dtype=F)
                    tones[near] += (ink - tones[near]) * (fold * fold * 0.75)[:, None]
        return (d, tones) if color else d

    def slope(self, p, h=None):
        h = h or (self.billow.size * 0.03 if self.billow else 0.02)
        g = np.stack([self.far(p + np.array(e, dtype=F) * h) - self.far(p - np.array(e, dtype=F) * h) for e in np.eye(3)], axis=1)
        return g / np.maximum(1e-9, np.linalg.norm(g, axis=1))[:, None]

    def box(self):
        b = [s.box() for s in self.add]
        more = self.billow.reach + max(s.melt for s in self.add) if self.billow else 0
        return np.min([x[0] for x in b], axis=0) - more, np.max([x[1] for x in b], axis=0) + more


def nets(body, cells):
    """A closed surface of quads around a distance field."""
    low, high = body.box()
    step = float((high - low).max()) / cells
    low, high = low - step * 2.5, high + step * 2.5
    n = np.ceil((high - low) / step).astype(int) + 1
    axes = [low[i] + np.arange(n[i]) * step for i in range(3)]
    grid = np.stack(np.meshgrid(*axes, indexing="ij"), axis=-1).astype(F)
    d = np.concatenate([body.far(part) for part in np.array_split(grid.reshape(-1, 3), max(1, grid.size // 900000))]).reshape(n)
    inside = d < 0
    corners = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    cut = lambda a, o: a[o[0] : a.shape[0] - 1 + o[0], o[1] : a.shape[1] - 1 + o[1], o[2] : a.shape[2] - 1 + o[2]]
    count = sum(cut(inside, o).astype(np.int8) for o in corners)
    live = (count > 0) & (count < 8)
    index = np.full(live.shape, -1, dtype=np.int64)
    index[live] = np.arange(live.sum())
    total, hits = np.zeros((live.sum(), 3), dtype=F), np.zeros(live.sum(), dtype=F)
    at = np.argwhere(live)
    for a in corners:
        for axis in range(3):
            if a[axis]:
                continue
            b = list(a)
            b[axis] = 1
            da, db = cut(d, a)[live], cut(d, b)[live]
            cross = (da < 0) != (db < 0)
            t = np.where(cross, da / np.where(da == db, 1, da - db), 0)
            spot = np.array(a, dtype=F) + np.eye(3, dtype=F)[axis] * t[:, None]
            total += np.where(cross[:, None], spot, 0)
            hits += cross
    verts = low + (at + total / hits[:, None]) * step
    faces = []
    for axis in range(3):
        u, v = (axis + 1) % 3, (axis + 2) % 3
        sl = [slice(None)] * 3
        a = inside[tuple(slice(0, -1) if i == axis else slice(None) for i in range(3))]
        b = inside[tuple(slice(1, None) if i == axis else slice(None) for i in range(3))]
        for way in (True, False):
            e = np.argwhere(a & ~b if way else ~a & b)
            e = e[(e[:, u] > 0) & (e[:, v] > 0) & (e[:, u] < n[u] - 1) & (e[:, v] < n[v] - 1)]
            q = []
            for du, dv in ((1, 1), (0, 1), (0, 0), (1, 0)):
                c = e.copy()
                c[:, u] -= du
                c[:, v] -= dv
                q.append(index[c[:, 0], c[:, 1], c[:, 2]])
            q = np.stack(q, axis=1)
            faces.append(q if way else q[:, ::-1])
    faces = np.concatenate(faces)
    faces = faces[(faces >= 0).all(1)]
    # Onto the exact surface, the steps of the grid disappear.
    for _ in range(2):
        verts = verts - body.slope(verts) * np.clip(body.far(verts), -step, step)[:, None]
    return verts, np.concatenate([faces[:, [0, 1, 2]], faces[:, [0, 2, 3]]])


def thin(verts, faces, want):
    """Fewer triangles where the surface is calm."""
    if len(faces) <= want:
        return verts, faces
    mesh = bpy.data.meshes.new("m")
    mesh.from_pydata(verts.tolist(), [], faces.tolist())
    thing = bpy.data.objects.new("m", mesh)
    bpy.context.scene.collection.objects.link(thing)
    m = thing.modifiers.new("d", "DECIMATE")
    m.ratio = want / len(faces)
    done = thing.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    done.calc_loop_triangles()
    v = np.empty(len(done.vertices) * 3, dtype=F)
    done.vertices.foreach_get("co", v)
    f = np.empty(len(done.loop_triangles) * 3, dtype=np.int32)
    done.loop_triangles.foreach_get("vertices", f)
    bpy.data.objects.remove(thing)
    bpy.data.meshes.remove(mesh)
    return v.reshape(-1, 3), f.reshape(-1, 3)


def pattern(op, p):
    """Negative where the paint covers."""
    kind = op["paint"]
    if kind == "patch":
        return Shape({"form": op.get("form", "ball"), **{k: op[k] for k in ("at", "size", "tilt", "path", "round") if k in op}}).far(p)[0]
    if kind == "bands":
        # Waves or teeth around the y axis: at is the middle of the first band.
        a = np.arctan2(p[:, 2], p[:, 0])
        n, high = op.get("teeth", 0), op.get("tooth", 0)
        t = (a / (2 * math.pi) * n) % 1
        wave = high * ((np.abs(t - 0.5) * 4 - 1) if op.get("sharp") else np.cos(t * 2 * math.pi)) if n else 0
        y = p[:, 1] - op.get("from", 0) - wave
        every = op.get("every")
        if every:
            y = (y + every / 2) % every - every / 2
        return np.abs(y) - op["wide"] / 2
    if kind == "dots":
        # Points spread evenly over a ball around at, like seeds on a flower.
        at = np.array(op.get("at", [0, 0, 0]), dtype=F)
        size = np.array(op["size"], dtype=F) / 2
        n = op["count"]
        i = np.arange(n) + 0.5
        phi, th = np.arccos(1 - 2 * i / n), math.pi * (1 + 5**0.5) * i
        c = np.stack([np.cos(th) * np.sin(phi), np.cos(phi), np.sin(th) * np.sin(phi)], axis=1) * size + at
        r = op["wide"] / 2 * (0.7 + 0.6 * ((np.arange(n) * 0.618) % 1))
        d = np.full(len(p), 1e9, dtype=F)
        for q, w in zip(c.astype(F), r):
            d = np.minimum(d, np.linalg.norm(p - q, axis=1) - w)
        return d
    if kind == "veins":
        # Lines along paths of x, y, z, thickness.
        d = np.full(len(p), 1e9, dtype=F)
        for path in op["paths"]:
            d = np.minimum(d, Shape({"form": "tube", "path": path, "steps": len(path) * 2}).far(p)[0])
        return d
    raise ValueError("Unknown paint " + kind)


def refine(verts, faces, tag, op):
    """Smaller triangles where a fine paint runs, or its small points get lost."""
    want = op.get("fine") or (op["wide"] * 0.9 if op["paint"] == "dots" else 0.4 if op.get("teeth") else 0)
    if not want:
        return verts, faces, tag
    for _ in range(2):
        p = verts[faces]
        long = np.linalg.norm(p - np.roll(p, -1, axis=1), axis=2).max(1)
        near = np.abs(pattern(op, p.mean(1))) < long * 0.75
        go = near & (long > want)
        if not go.any():
            break
        a, b, c = (p[go][:, i] for i in range(3))
        base, n = len(verts), int(go.sum())
        ab, bc, ca = (base + np.arange(n) + n * i for i in range(3))
        f = faces[go]
        verts = np.vstack([verts, (a + b) / 2, (b + c) / 2, (c + a) / 2]).astype(F)
        faces = np.vstack([faces[~go], np.stack([f[:, 0], ab, ca], 1), np.stack([ab, f[:, 1], bc], 1), np.stack([ca, bc, f[:, 2]], 1), np.stack([ab, bc, ca], 1)])
        tag = np.concatenate([tag[~go], np.tile(tag[go], 4)])
    return verts, faces, tag


def split_along(verts, faces, tag, f):
    """Cuts triangles exactly along the edge of a paint, so it is crisp."""
    s = f(verts)
    s = np.where(np.abs(s) < 1e-5, 1e-5, s)
    side = s[faces] < 0
    mixed = side.any(1) & ~side.all(1)
    if not mixed.any():
        return verts, faces, tag, side.all(1)
    new, seen, out, tags, cover = [], {}, [faces[~mixed]], [tag[~mixed]], [side[~mixed].all(1)]
    base = len(verts)

    def between(a, b):
        key = (min(a, b), max(a, b))
        if key not in seen:
            t = s[key[0]] / (s[key[0]] - s[key[1]])
            seen[key] = base + len(new)
            new.append(verts[key[0]] + (verts[key[1]] - verts[key[0]]) * t)
        return seen[key]

    extra, et, ec = [], [], []
    for face, g in zip(faces[mixed], tag[mixed]):
        a, b, c = (int(v) for v in face)
        for _ in range(3):
            # Until a stands alone on its side.
            if (s[a] < 0) != (s[b] < 0) and (s[a] < 0) != (s[c] < 0):
                break
            a, b, c = b, c, a
        ab, ac = between(a, b), between(a, c)
        alone = s[a] < 0
        for t, k in (((a, ab, ac), alone), ((ab, b, c), not alone), ((ab, c, ac), not alone)):
            extra.append(t)
            et.append(g)
            ec.append(k)
    out.append(np.array(extra))
    tags.append(np.array(et))
    cover.append(np.array(ec, dtype=bool))
    return np.vstack([verts, np.array(new, dtype=F)]), np.concatenate(out), np.concatenate(tags), np.concatenate(cover)


def welded(verts, faces, normals, corner):
    """One entry for each place, normal and colour. Faces of no size go."""
    p, n, c = verts[faces].reshape(-1, 3), normals.reshape(-1, 3), corner.reshape(-1, 3)
    key = np.concatenate([np.round(p * 1000), np.round(n * 120), np.round(np.clip(c, 0, 1) * 255)], axis=1).astype(np.int64)
    _, first, back = np.unique(key, axis=0, return_index=True, return_inverse=True)
    f = back.reshape(-1, 3)
    flat = (f[:, 0] == f[:, 1]) | (f[:, 1] == f[:, 2]) | (f[:, 0] == f[:, 2])
    return p[first], n[first], np.clip(c[first], 0, 1), f[~flat]


def soft(piece, whole):
    body = Body(piece["shapes"])
    if piece.get("billow"):
        Billow({**piece["billow"], "tris": piece.get("tris", 1600)}, body)
    verts, faces = nets(body, piece.get("cells", 60))
    verts, faces = thin(verts, faces, piece.get("tris", 1600))
    verts = verts - body.slope(verts) * np.clip(body.far(verts), -0.08, 0.08)[:, None]
    tag = np.zeros(len(faces), dtype=int)
    paints = piece.get("paints", [])
    crisp = [op for op in paints if not op.get("soft")]
    for i, op in enumerate(crisp):
        verts, faces, tag = refine(verts, faces, tag, op)
        verts, faces, tag, over = split_along(verts, faces, tag, lambda p, op=op: pattern(op, p))
        tag = np.where(over, i + 1, tag)
    n = body.slope(verts)
    _, tones = body.far(verts, True)
    tones = tones.copy()
    for op in paints:
        if op.get("soft"):
            w = np.clip(0.5 - pattern(op, verts) / op["soft"], 0, 1)[:, None] * op.get("clear", 1)
            w = w * w * (3 - 2 * w)
            tones += (rgb(op["color"]) - tones) * w
    corner = tones[faces]
    for i, op in enumerate(crisp):
        c = [rgb(v) for v in (op["color"] if isinstance(op["color"], list) else [op["color"]])]
        low, high = verts[:, 1].min(), verts[:, 1].max()
        h = np.clip((verts[faces][:, :, 1:2] - low) / (high - low), 0, 1)
        corner = np.where((tag == i + 1)[:, None, None], c[0] + (c[-1] - c[0]) * h, corner)
    if body.billow:
        # Few triangles cannot follow the smallest heads: the light follows what is
        # really there, the colours keep what is too fine for it.
        way = np.cross(verts[faces[:, 1]] - verts[faces[:, 0]], verts[faces[:, 2]] - verts[faces[:, 0]])
        n = np.zeros_like(verts)
        for i in range(3):
            np.add.at(n, faces[:, i], way)
        n = n / np.maximum(1e-9, np.linalg.norm(n, axis=1))[:, None]
        return verts, faces, n[faces], (tones * light(verts, n, whole or body, piece))[faces]
    shade = light(verts, n, whole or body, piece)
    return verts, faces, level(body, verts, faces, n[faces]), corner * shade[faces]


def level(body, verts, faces, corners):
    """Where a form is truly flat, its light is flat too: a rounded edge does not
    bleed into a wall or a table top across long triangles."""
    a, b, c = (verts[faces[:, i]] for i in range(3))
    way = np.cross(b - a, c - a)
    far = np.linalg.norm(way, axis=1)
    way = way / np.maximum(far, 1e-9)[:, None]
    calm = far > 1e-6
    # In the middle and towards each corner the form has to look the same way.
    for w in ((1, 1, 1), (3, 1, 1), (1, 3, 1), (1, 1, 3)):
        there = body.slope((a * w[0] + b * w[1] + c * w[2]) / sum(w))
        calm &= (there * way).sum(1) > 0.9996
    return np.where(calm[:, None, None], way[:, None, :], corners).astype(F)


def light(verts, normals, body, piece):
    """Darker in folds and below, a little lighter on top. Lives in the colours."""
    if piece.get("material") == "Neon" or piece.get("plain"):
        return np.ones((len(verts), 3), dtype=F)
    size = piece.get("fold", 0.5)
    open_ = np.ones(len(verts), dtype=F)
    for h in (0.25, 0.6, 1):
        d = body.far(verts + normals * size * h)
        open_ -= np.clip(1 - d / (size * h), 0, 1) * 0.16
    up = normals[:, 1]
    k = open_ * (1 + 0.07 * np.maximum(0, up) - 0.13 * np.maximum(0, -up))
    # Shadows keep their colour instead of turning grey.
    dark = 1 - np.clip(k, 0, 1)
    return np.stack([k - dark * 0.1, k - dark * 0.22, k + dark * 0.02], axis=1).astype(F)


def broken(piece, usual):
    """How far an edge is broken. Paper, lines and labels are thinner than the usual
    edge, more than their own half would turn them inside out."""
    s = piece["size"]
    top = max(0.1, min(1, 1 - abs(piece.get("taper", 0))))
    return min(piece.get("round", usual), min(s[0] * top, s[1], s[2] * top) * 0.3)


def eased(piece):
    """Blocks, crystals, turned forms: hard ones with broken edges."""
    kind = piece["kind"]
    bm = bmesh.new()
    if kind == "block":
        bmesh.ops.create_cube(bm, size=1)
        s = piece["size"]
        for v in bm.verts:
            top = 1 - piece.get("taper", 0) * (v.co.y + 0.5)
            v.co.x, v.co.y, v.co.z = v.co.x * s[0] * top, v.co.y * s[1], v.co.z * s[2] * top
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=broken(piece, 0.12), segments=piece.get("steps", 2), affect="EDGES", profile=0.5)
    elif kind == "wedge":
        # A ramp that rises towards +z, with broken edges.
        w, h, d = (v / 2 for v in piece["size"])
        a = [bm.verts.new(v) for v in ((-w, -h, -d), (w, -h, -d), (w, -h, d), (-w, -h, d), (-w, h, d), (w, h, d))]
        for f in ((0, 1, 2, 3), (3, 2, 5, 4), (0, 4, 5, 1), (0, 3, 4), (1, 5, 2)):
            bm.faces.new([a[i] for i in f])
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=broken(piece, 0.08), segments=1, affect="EDGES", profile=0.5)
    elif kind == "can":
        w, h, d = piece["size"]
        r = min(piece.get("round", 0.1), h * 0.45, w * 0.45)
        n = piece.get("sides", 18)
        rows = [[bm.verts.new((math.cos(i / n * math.tau) * (w / 2 - i_), y, math.sin(i / n * math.tau) * (d / 2 - i_ * d / w))) for i in range(n)] for i_, y in ((r, -h / 2), (0, -h / 2 + r), (0, h / 2 - r), (r, h / 2))]
        for lower, upper in zip(rows, rows[1:]):
            for i in range(n):
                bm.faces.new([upper[i], upper[(i + 1) % n], lower[(i + 1) % n], lower[i]])
        bm.faces.new(rows[0])
        bm.faces.new(rows[-1][::-1])
    elif kind == "gem":
        s, n = piece["size"], piece.get("sides", 6)
        rings = [(0, 0.55), (0.16, 1), (0.66, 0.86), (1, 0)] if not piece.get("cut") else [(0, 0), (0.42, 1), (0.62, 0.92), (0.78, 0.55)]
        rows = []
        for y, r in rings:
            row = (
                [bm.verts.new((math.cos((i + 0.5) / n * math.tau) * r * s[0] / 2, y * s[1], math.sin((i + 0.5) / n * math.tau) * r * s[2] / 2)) for i in range(n)]
                if r
                else [bm.verts.new((0, y * s[1], 0))]
            )
            rows.append(row)
        for a, b in zip(rows, rows[1:]):
            for i in range(n):
                q = [a[i % len(a)], a[(i + 1) % len(a)], b[(i + 1) % len(b)], b[i % len(b)]]
                q = [v for j, v in enumerate(q) if v not in q[:j]]
                bm.faces.new(q[::-1])
        for row, way in ((rows[0], 1), (rows[-1], -1)):
            if len(row) > 2:
                bm.faces.new(row[::way])
    else:
        # lathe: radius and height from the bottom to the top.
        n = piece.get("sides", 20)
        p = piece["profile"]
        rows = [[bm.verts.new((math.cos(i / n * math.tau) * r, y, math.sin(i / n * math.tau) * r)) for i in range(n)] if r > 1e-6 else [bm.verts.new((0, y, 0))] for r, y in p]
        for a, b in zip(rows, rows[1:]):
            for i in range(n):
                q = [a[i % len(a)], a[(i + 1) % len(a)], b[(i + 1) % len(b)], b[i % len(b)]]
                q = [v for j, v in enumerate(q) if v not in q[:j]]
                if len(q) > 2:
                    bm.faces.new(q[::-1])
        # A profile that ends where it began is a ring, everything else gets lids.
        ring = tuple(p[0]) == tuple(p[-1])
        for row, way in () if ring else ((rows[0], 1), (rows[-1], -1)):
            if len(row) > 2:
                bm.faces.new(row[::way])
    bm.normal_update()
    bmesh.ops.triangulate(bm, faces=list(bm.faces))
    bm.normal_update()
    bm.verts.index_update()
    verts = np.array([v.co[:] for v in bm.verts], dtype=F)
    faces = np.array([[v.index for v in f.verts] for f in bm.faces])
    limit = math.cos(math.radians(piece.get("crease", 34)))
    normals = []
    for f in bm.faces:
        for v in f.verts:
            total = sum((g.normal * g.calc_area() for g in v.link_faces if g.normal.dot(f.normal) >= limit), f.normal * 1e-6)
            normals.append(total.normalized()[:])
    bm.free()
    normals = np.array(normals, dtype=F).reshape(-1, 3, 3)
    c = piece.get("color", "ffffff")
    c = [rgb(v) for v in (c if isinstance(c, list) else [c])]
    low, high = verts[:, 1].min(), verts[:, 1].max()
    t = (verts[:, 1] - low) / max(1e-6, high - low) * (len(c) - 1)
    i = np.minimum(t.astype(int), max(0, len(c) - 2))
    c = np.array(c + c[-1:])
    tones = (c[i] + (c[i + 1] - c[i]) * (t - i)[:, None])[faces]
    if kind == "gem" and piece.get("material") != "Neon":
        # Every facet catches the light in its own way.
        own = 0.86 + 0.28 * ((np.arange(len(faces)) // (2 if len(faces) > 12 else 1) * 0.618) % 1)
        tones = tones * own[:, None, None]
    r = turn(piece.get("tilt", [0, 0, 0]))
    return verts @ r.T + np.array(piece.get("at", [0, 0, 0]), dtype=F), faces, normals @ r.T, tones


def eye(piece, face=None):
    """Large glossy eyes: a dome with crisp rings and lights in it. It follows the
    form of the head below, so nothing sticks out."""
    w, h, deep = piece["size"]
    kind = piece.get("look", "open")
    iris, dark, white = rgb(piece.get("iris", "3b6fff")), rgb(piece.get("dark", "15131f")), rgb(piece.get("white", "ffffff"))
    n = 22
    # Every ring has an outside and an inside colour, so the edge is sharp.
    if kind == "bead":
        rings = [(1, dark, dark), (0.5, dark, dark), (0, dark, dark)]
    elif kind == "burn":
        rings = [(1, iris, iris), (0.55, white, white), (0, white, white)]
    else:
        big = piece.get("pupil", 0.62)
        rings = [(1, dark, dark), (0.93, dark, white), (big + 0.1, white, dark), (big + 0.04, dark, iris), (big * 0.62, iris * 0.75, dark), (0, dark, dark)]
    verts, faces, normals, tones = [], [], [], []
    push = np.array(piece.get("gaze", [0, 0]), dtype=F)

    def spot(r, i, k):
        a = i / n * math.tau
        x, y = math.cos(a) * r, math.sin(a) * r
        if 0 < r < 0.9:
            x, y = x + push[0] * (1 - r), y + push[1] * (1 - r)
        m = min(0.999, math.hypot(x, y))
        z = math.sqrt(1 - m * m)
        # Brighter below, that makes an eye look wet.
        tone = k * (0.72 + 0.5 * (0.5 - y / 2)) if k is iris else k
        return (x * w / 2, y * h / 2, -z * deep), (x / w, y / h, -z / 2 / max(deep, 0.05)), tone

    for (ra, _, ca), (rb, cb, _) in zip(rings, rings[1:]):
        for i in range(n):
            q = [spot(ra, i, ca), spot(ra, i + 1, ca), spot(rb, i + 1, cb), spot(rb, i, cb)]
            for t in ((0, 2, 1), (0, 3, 2)) if rb > 0 else ((0, 2, 1),):
                b = len(verts)
                for j in t:
                    verts.append(q[j][0])
                    normals.append(q[j][1])
                    tones.append(q[j][2])
                faces.append((b, b + 1, b + 2))
    lights = [] if kind == "burn" else [(-0.34, 0.4, 0.27), (0.3, -0.38, 0.13)] if kind != "bead" else [(-0.3, 0.38, 0.3), (0.3, -0.3, 0.14)]
    for x, y, r in lights:
        for i in range(12):
            b = len(verts)
            for a, k in ((i, 1), (i + 1, 1), (0, 0)):
                u, v = x + math.cos(a / 12 * math.tau) * r * k, y + math.sin(a / 12 * math.tau) * r * k * w / h
                z = math.sqrt(max(0, 1 - u * u - v * v)) * deep + 0.03
                verts.append((u * w / 2, v * h / 2, -z))
                normals.append((0, 0.5, -1))
                tones.append((1, 1, 1))
            faces.append((b, b + 2, b + 1))
    normals = np.array(normals, dtype=F)
    normals /= np.linalg.norm(normals, axis=1)[:, None]
    verts, faces = np.array(verts, dtype=F), np.array(faces)
    r = turn(piece.get("tilt", [0, 0, 0]))
    out = verts @ r.T + np.array(piece["at"], dtype=F)
    if face is not None:
        ahead = r @ np.array([0, 0, -1], dtype=F)
        # From in front of the head onto its skin, then out by the dome.
        flat = (verts * [1, 1, 0]).astype(F) @ r.T + np.array(piece["at"], dtype=F)
        go = np.full(len(flat), -1.5 * max(w, h), dtype=F)
        for _ in range(24):
            go += np.clip(face.far(flat - ahead * go[:, None]), -0.3, 0.5)
        # Where the head bends away the eye does not follow for ever.
        go = np.minimum(go, np.median(go) + max(w, h) * 0.32)
        # An eye on a stalk, or beside the head, stays where it was drawn.
        if abs(np.median(go)) < max(w, h) * 0.8:
            out = flat - ahead * go[:, None] + ahead * (-verts[:, 2:3] + 0.02)
    return out.astype(F), faces, normals[faces] @ r.T, np.array(tones, dtype=F)[faces]


def shards(piece):
    """An egg that is whole until its parts move: a cup below, pointed pieces above.
    Returns one mesh for each part and a way to tell which part a point belongs to."""
    at, size = np.array(piece["at"], dtype=F), np.array(piece["size"], dtype=F)
    whole = Body([{"form": "egg", "at": piece["at"], "size": piece["size"], "color": piece["color"]}])
    paints = piece.get("paints", [])
    crisp = [op for op in paints if not op.get("soft")]
    count = piece.get("count", 7)
    line, high = at[1] + size[1] * piece.get("open", 0.02), size[1] * piece.get("tooth", 0.07)

    def rim(p):
        t = (np.arctan2(p[:, 2] - at[2], p[:, 0] - at[0]) / math.tau * 9) % 1
        return p[:, 1] - line - high * (np.abs(t - 0.5) * 4 - 1) * (0.7 + 0.5 * np.sin(np.floor(t * 9) * 2.4))

    edges = [(j + 0.32 * math.sin(j * 2.7)) / count * math.tau for j in range(count)]
    bend = lambda p: 0.34 * (np.abs(((p[:, 1] - line) / (size[1] * 0.17)) % 2 - 1) - 0.5)

    def past(p, a):
        d = np.arctan2(p[:, 2] - at[2], p[:, 0] - at[0]) - a - bend(p)
        return (d + math.pi) % math.tau - math.pi

    def part_of(p):
        a = np.arctan2(p[:, 2] - at[2], p[:, 0] - at[0]) - bend(p)
        turns = np.stack([(a - e) % math.tau for e in edges], axis=1)
        return np.where(rim(p) < 0, 0, 1 + turns.argmin(1))

    def pieces_of(verts, faces, tag):
        verts, faces, tag, low = split_along(verts, faces, tag, rim)
        for a in edges:
            d = past(verts, a)
            near = ~low & (np.cos(d)[faces] > 0.1).all(1)
            v, f, both, _ = split_along(verts, faces[near], tag[near] * 2, lambda p, a=a: np.hypot(p[:, 0] - at[0], p[:, 2] - at[2]) * np.sin(past(p, a)))
            faces, tag = np.vstack([faces[~near], f]), np.concatenate([tag[~near], both // 2])
            low = np.concatenate([low[~near], np.zeros(len(f), dtype=bool)])
            verts = v
        middle = verts[faces].mean(1)
        own = np.where(low, 0, np.maximum(1, part_of(middle)))
        return verts, faces, tag, own

    base = nets(whole, piece.get("cells", 70))
    verts, faces = thin(*base, piece.get("tris", 1500))
    tag = np.zeros(len(faces), dtype=int)
    for i, op in enumerate(crisp):
        verts, faces, tag = refine(verts, faces, tag, op)
        verts, faces, tag, over = split_along(verts, faces, tag, lambda p, op=op: pattern(op, p))
        tag = np.where(over, i + 1, tag)
    verts, faces, tag, own = pieces_of(verts, faces, tag)
    # Nobody looks at the inside for long, it stays coarse.
    calm, inner_faces = thin(*base, 420)
    calm, inner_faces, _, inner_own = pieces_of(calm, inner_faces, np.zeros(len(inner_faces), dtype=int))
    calm_n = whole.slope(calm)
    calm = calm - calm_n * piece.get("thick", 0.16)
    n = whole.slope(verts)
    _, tones = whole.far(verts, True)
    tones = tones.copy()
    for op in paints:
        if op.get("soft"):
            w = np.clip(0.5 - pattern(op, verts) / op["soft"], 0, 1)[:, None]
            tones += (rgb(op["color"]) - tones) * w
    corner = tones[faces]
    for i, op in enumerate(crisp):
        c = [rgb(v) for v in (op["color"] if isinstance(op["color"], list) else [op["color"]])]
        h = np.clip((verts[faces][:, :, 1:2] - at[1]) / size[1] + 0.5, 0, 1)
        corner = np.where((tag == i + 1)[:, None, None], c[0] + (c[-1] - c[0]) * h, corner)
    corner = corner * (1 - 0.16 * np.clip(-n[:, 1:2], 0, 1))[faces]
    inside, thick = rgb(piece.get("inside", "fff1d6")), piece.get("thick", 0.16)
    out = []
    for k in range(count + 1):
        mine = own == k
        f, c = faces[mine], corner[mine]
        if not len(f):
            out.append(None)
            continue
        inner = verts - n * thick
        g = inner_faces[inner_own == k][:, ::-1]
        rows = [(verts[f], n[f], c), (calm[g], -calm_n[g], np.broadcast_to(inside * 0.92, (len(g), 3, 3)))]
        seen = {}
        for t in f:
            for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
                seen[(a, b)] = 1
        rim_ = np.array([e for e in seen if (e[1], e[0]) not in seen])
        if len(rim_):
            a, b = rim_[:, 0], rim_[:, 1]
            for q in ((verts[a], inner[a], inner[b]), (verts[a], inner[b], verts[b])):
                v = np.stack(q, axis=1)
                m = np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0])
                m /= np.maximum(1e-9, np.linalg.norm(m, axis=1))[:, None]
                rows.append((v, np.repeat(m[:, None], 3, axis=1), np.broadcast_to(inside, v.shape)))
        v = np.concatenate([r[0] for r in rows]).reshape(-1, 3).astype(F)
        out.append((v, np.arange(len(v)).reshape(-1, 3), np.concatenate([r[1] for r in rows]), np.concatenate([r[2] for r in rows])))
    return out, part_of


def spline(rows, t):
    """Smooth way through all rows, t counts them."""
    k = np.clip(np.floor(t).astype(int), 0, len(rows) - 2)
    u = (t - k)[:, None]
    p = np.vstack([2 * rows[0] - rows[1], rows, 2 * rows[-1] - rows[-2]])
    a, b, c, d = p[k], p[k + 1], p[k + 2], p[k + 3]
    # A slope never larger than three times the smaller step: no waves between rows.
    def slope(x, y, z):
        l, r = y - x, z - y
        m = (l + r) / 2
        cap = 3 * np.minimum(np.abs(l), np.abs(r))
        return np.where(l * r <= 0, 0, np.clip(m, -cap, cap))
    m0, m1 = slope(a, b, c), slope(b, c, d)
    first, last = (k == 0)[:, None], (k == len(rows) - 2)[:, None]
    m0, m1 = np.where(first, c - b, m0), np.where(last, c - b, m1)
    return b * (2 * u**3 - 3 * u**2 + 1) + m0 * (u**3 - 2 * u**2 + u) + c * (3 * u**2 - 2 * u**3) + m1 * (u**3 - u**2)


class Skin:
    """The surface of a hull: rings [z, y, half width, up, down, x?], angle 0 is right (+x), 90 above."""

    def __init__(self, piece):
        self.rows = np.array([[*r, 0][:6] for r in piece["rings"]], dtype=np.float64)
        self.full = piece.get("full", 2)
        t = np.linspace(0, len(self.rows) - 1, 4000)
        r = spline(self.rows, t)
        step = np.sqrt(np.diff(r[:, 0]) ** 2 + np.diff((r[:, 2] * 2 + r[:, 3] + r[:, 4]) / 4) ** 2 + np.diff(r[:, 1]) ** 2 + np.diff(r[:, 5]) ** 2)
        self.t, self.s, self.r = t, np.concatenate([[0], np.cumsum(step)]), r
        self.wide = np.max(r[:, 2:5]) * math.pi / 180  # studs of one degree where it is widest

    def ring(self, s):
        return spline(self.rows, np.interp(s, self.s, self.t))

    def at(self, s, a):
        r = self.ring(s)
        c, d = np.cos(np.radians(a)), np.sin(np.radians(a))
        e = 2 / self.full
        x = r[:, 5] + r[:, 2] * np.sign(c) * np.abs(c) ** e
        y = r[:, 1] + np.where(d > 0, r[:, 3], r[:, 4]) * np.sign(d) * np.abs(d) ** e
        return np.stack([x, y, r[:, 0]], axis=1)

    def normal(self, s, a):
        h, g = 0.02, 0.3
        end = self.s[-1]
        ds = self.at(np.minimum(s + h, end), a) - self.at(np.maximum(s - h, 0), a)
        da = self.at(s, a + g) - self.at(s, a - g)
        n = np.cross(da, ds)
        long = np.linalg.norm(n, axis=1)
        out = n / np.maximum(long, 1e-12)[:, None]
        for tip, way in ((s < 0.03, -1), (s > end - 0.03, 1)):
            r = self.ring(s)[:, 2]
            out[tip & (r < 0.05)] = (0, 0, way)
        # Where rings meet in a point the numbers are too small to tell.
        lost = long < 1e-7
        out[lost] = np.where((s[lost] < end / 2)[:, None], (0, 0, -1), (0, 0, 1))
        return out

    def place(self, view, p, left):
        """Where a point of a drawing lies on the skin: seen from the side [z, y], from
        the front or from behind [x, y], or as [z, angle]."""
        if view in ("front", "back"):
            x, y = abs(p[0]), p[1]
            r = self.r if view == "front" else self.r[::-1]
            s = self.s if view == "front" else self.s[::-1]
            dy = y - r[:, 1]
            inside = (x / np.maximum(r[:, 2], 1e-6)) ** self.full + (np.abs(dy) / np.maximum(np.where(dy > 0, r[:, 3], r[:, 4]), 1e-6)) ** self.full
            hit = np.nonzero(inside <= 1)[0]
            k = hit[0] if len(hit) else len(r) - 1
            e = self.full / 2
            up = r[k, 3] if dy[k] > 0 else r[k, 4]
            a = math.degrees(math.atan2(math.copysign((abs(dy[k]) / up) ** e, dy[k]), (x / r[k, 2]) ** e))
            return s[k], a if p[0] >= 0 else 180 - a
        order = np.argsort(self.r[:, 0], kind="stable")
        s = float(np.interp(p[0], self.r[order, 0], self.s[order]))
        if view == "skin":
            return s, 180 - p[1] if left else p[1]
        r = self.ring(np.array([s]))[0]
        d = p[1] - r[1]
        v = min(1, abs(d) / (r[3] if d > 0 else r[4])) ** (self.full / 2)
        a = math.degrees(math.asin(v)) * (1 if d > 0 else -1)
        return s, 180 - a if left else a


def rounded(points, r):
    """Corners become arcs, never longer than half of a side."""
    if not r:
        return points
    out, n = [], len(points)
    for i in range(n):
        p, a, b = points[i], points[i - 1] - points[i], points[(i + 1) % n] - points[i]
        la, lb = np.linalg.norm(a), np.linalg.norm(b)
        if min(la, lb) < 1e-6:
            continue
        k = min(r, la * 0.48, lb * 0.48)
        q0, q1 = p + a / la * k, p + b / lb * k
        for u in (0, 0.25, 0.5, 0.75, 1):
            out.append(q0 * (1 - u) ** 2 + p * 2 * u * (1 - u) + q1 * u * u)
    return np.array(out)


def within(points, ring):
    x, y = points[:, 0], points[:, 1]
    inside = np.zeros(len(points), dtype=bool)
    for (ax, ay), (bx, by) in zip(ring, np.roll(ring, -1, axis=0)):
        if ay == by:
            continue
        inside ^= ((ay > y) != (by > y)) & (x < (bx - ax) * (y - ay) / (by - ay) + ax)
    return inside


def widened(ring, by):
    a, b = ring - np.roll(ring, 1, axis=0), np.roll(ring, -1, axis=0) - ring
    n = lambda v: np.stack([v[:, 1], -v[:, 0]], axis=1) / np.maximum(np.linalg.norm(v, axis=1), 1e-9)[:, None]
    m = n(a) + n(b)
    m /= np.maximum(np.linalg.norm(m, axis=1), 1e-9)[:, None]
    m /= np.maximum(0.5, (m * n(a)).sum(1))[:, None]
    x, y = ring[:, 0], ring[:, 1]
    way = np.sign((x * np.roll(y, -1) - np.roll(x, -1) * y).sum())
    return ring + m * by * way


def hull(piece):
    """One smooth skin through its rings with exact openings, panes and paint.
    Returns [(material, clear, thin mesh)]."""
    from mathutils import Vector
    from mathutils.geometry import delaunay_2d_cdt

    skin = Skin(piece)
    long, k = skin.s[-1], skin.wide
    areas = []
    for area in piece.get("areas", []):
        for i in range(area.get("count", 1)):
            for left in {1: (False,), -1: (True,)}.get(area.get("side", 0), (False, True)):
                move = i * area.get("every", 0)
                view = area.get("view", "side")
                flip = -1 if left and view in ("front", "back") else 1
                p = [(q[0] * flip, q[1]) if view in ("front", "back") else (q[0] + move, q[1]) for q in area["outline"]]
                # Long sides follow the curve of the skin.
                fine = []
                for a, b in zip(p, p[1:] + p[:1]):
                    m = max(1, int(math.dist(a, b) / 2.5)) if view != "skin" else max(1, int(abs(b[0] - a[0]) / 3), int(abs(b[1] - a[1]) / 12))
                    fine += [(a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m) for j in range(m)] if not area.get("round") else [a]
                ring = np.array([skin.place(view, q, left) for q in fine]) * (1, k)
                ring = rounded(ring, area.get("round", 0))
                if area.get("edge"):
                    areas.append((widened(ring, area["edge"][0]), {"color": area["edge"][1]}))
                areas.append((ring, area))
    # Points of the skin, fewer where it grows thin.
    n = piece.get("sides", 36)
    gap = 360 * k / n
    rows = max(8, int(long / (gap * piece.get("stretch", 1.6))))
    line = np.linspace(0, long, rows + 1)
    bend = piece.get("fine", 0)
    if bend:
        line = np.unique(np.concatenate([line, np.linspace(0, bend, int(bend / gap * 1.3))]))
    points = []
    for i, s in enumerate(line):
        r = skin.ring(np.array([s]))[0]
        m = max(8, int(round(n * max(r[2], (r[3] + r[4]) / 2) / (k * 180 / math.pi))))
        # Thin rings close together need company, or triangles skip rows and a nose
        # gets the creases of a star.
        apart = min(abs(line[j] - s) for j in (i - 1, i + 1) if 0 <= j < len(line))
        m = max(m, min(n, math.ceil(360 * k / (2 * apart))))
        a = np.linspace(-90, 270, m + 1)
        if i % 2 and 0 < i < len(line) - 1:
            a = np.concatenate([[-90], (a[1:] + a[:-1]) / 2, [270]])
        points += [(s, v * k) for v in a]
    points = np.array(points)
    low, high = -90 * k, 270 * k
    keep = np.ones(len(points), dtype=bool)
    border = (points[:, 0] <= 0) | (points[:, 0] >= long) | (points[:, 1] <= low + 1e-6) | (points[:, 1] >= high - 1e-6)
    verts, edges = [], []
    for ring, _ in areas:
        ring[:, 0], ring[:, 1] = np.clip(ring[:, 0], 0, long), np.clip(ring[:, 1], low, high)
        for a, b in zip(ring, np.roll(ring, -1, axis=0)):
            w = b - a
            t = np.clip(((points - a) @ w) / max(1e-9, w @ w), 0, 1)
            keep &= (np.linalg.norm(points - a - t[:, None] * w, axis=1) > gap * 0.3) | border
    points = points[keep]
    verts = [Vector(p) for p in points]
    for ring, _ in areas:
        base = len(verts)
        verts += [Vector(p) for p in ring]
        edges += [(base + i, base + (i + 1) % len(ring)) for i in range(len(ring))]
    flat, _, faces, *_ = delaunay_2d_cdt(verts, edges, [], 0, 1e-4, False)
    flat = np.array([v[:] for v in flat], dtype=np.float64)
    faces = np.array([f for f in faces if len(f) == 3])
    middle = flat[faces].mean(1)
    tag = np.full(len(faces), -1)
    for i, (ring, _) in enumerate(areas):
        tag[within(middle, ring)] = i
    s, a = np.clip(flat[:, 0], 0, long), flat[:, 1] / k
    at, normal = skin.at(s, a), skin.normal(s, a)
    # Every face looks outwards.
    p = at[faces]
    wrong = (np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]) * normal[faces].sum(1)).sum(1) < 0
    faces[wrong] = faces[wrong][:, ::-1]
    base = {"color": piece["color"]}
    groups = {}
    for i in sorted(set(tag)):
        area = areas[i][1] if i >= 0 else base
        if area.get("open"):
            continue
        f = faces[tag == i]
        clear = area.get("clear", 0)
        key = (area.get("material", "Glass" if clear else piece.get("material", "SmoothPlastic")), clear)
        tone = np.broadcast_to(rgb(area.get("color", piece["color"])), (len(f), 3, 3)).copy()
        if not clear:
            tone *= 1 - 0.09 * np.maximum(0, -normal[f][:, :, 1:2])
        groups.setdefault(key, []).append((at[f].reshape(-1, 3), np.arange(len(f) * 3).reshape(-1, 3), normal[f], tone))
    # How thick the wall is shows in every opening.
    for ring, area in areas:
        deep = area.get("deep")
        if not deep:
            continue
        s, a = ring[:, 0], ring[:, 1] / k
        p, q = skin.at(s, a), skin.normal(s, a)
        inner, heart = p - q * deep, p.mean(0)
        v, f, m = [], [], []
        for i in range(len(p)):
            j = (i + 1) % len(p)
            quad = [p[i], p[j], inner[j], inner[i]]
            face = np.cross(quad[1] - quad[0], quad[3] - quad[0])
            face /= max(1e-9, np.linalg.norm(face))
            if face @ (heart - p[i]) < 0:
                quad, face = quad[::-1], -face
            f += [[len(v), len(v) + 1, len(v) + 2], [len(v), len(v) + 2, len(v) + 3]]
            v += quad
            m += [[face] * 3] * 2
        tone = np.broadcast_to(rgb(area.get("wall", piece["color"])) * 0.86, (len(f), 3, 3))
        groups.setdefault((piece.get("material", "SmoothPlastic"), 0), []).append((np.array(v), np.array(f), np.array(m), tone))
    # What one sees from the seats: the same skin a little further in.
    if piece.get("inside"):
        tone, by = piece["inside"]
        gone = [i for i, (_, area) in enumerate(areas) if area.get("open") or area.get("clear")]
        f = faces[~np.isin(tag, gone)]
        inner = at - normal * by
        shade = rgb(tone) * (1 - 0.1 * np.maximum(0, normal[f][:, :, 1:2]))
        groups.setdefault((piece.get("lining", "SmoothPlastic"), 0), []).append((inner[f].reshape(-1, 3), np.arange(len(f) * 3).reshape(-1, 3)[:, ::-1], -normal[f][:, ::-1], np.broadcast_to(shade, (len(f), 3, 3))[:, ::-1]))
    out = []
    spin, move = turn(piece.get("tilt", [0, 0, 0])), np.array(piece.get("at", [0, 0, 0]), dtype=F)
    for (material, clear), parts in groups.items():
        parts = [(np.asarray(v) @ spin.T + move, f, np.asarray(m) @ spin.T, c) for v, f, m, c in parts]
        made = [welded(*[np.asarray(x, dtype=np.int64 if j == 1 else F) for j, x in enumerate(p)]) for p in parts]
        out.append((material, clear, made))
    return out


def mirrored(piece):
    """The same piece on the other side, bones ending in L become R."""
    p = json.loads(json.dumps(piece))
    p.pop("mirror")
    if p.get("bone", "").endswith("L"):
        p["bone"] = p["bone"][:-1] + "R"

    def flip(d):
        if "at" in d:
            d["at"][0] = -d["at"][0]
        if "tilt" in d:
            d["tilt"][1], d["tilt"][2] = -d["tilt"][1], -d["tilt"][2]
        if "path" in d:
            for q in d["path"]:
                q[0] = -q[0]
        if "paths" in d:
            for path in d["paths"]:
                for q in path:
                    q[0] = -q[0]
        if "outline" in d:
            d["outline"] = [[-x, y] for x, y in d["outline"]][::-1]
        if "gaze" in d:
            d["gaze"][0] = -d["gaze"][0]

    flip(p)
    for r in p.get("rings", []):
        if len(r) > 5:
            r[5] = -r[5]
    for area in p.get("areas", []):
        area["side"] = -area.get("side", 0)
    for d in p.get("shapes", []) + p.get("paints", []):
        flip(d)
    return p


def born(recipe):
    """A person becomes ready meshes and eyes, everything else stays a piece."""
    import blocky
    import human

    who = next((p for p in recipe["pieces"] if p["kind"] == "person"), None)
    if not who:
        return recipe, []
    # Dolls, statues and monsters may look real, people are Roblox characters.
    person = (human if who.get("real") else blocky).person
    want = recipe.get("tris", 12000)
    # Around 13,500 when nobody saves, a good guess spares the second try.
    who = {**who, "still": recipe.get("stiff", False), "share": min(1, (want / 13500) ** 1.2)}
    for _ in range(2):
        made, spots = person(who, (nets, thin, split_along, welded, light))
        got = sum(len(m[3]) for *_, m in made)
        if got <= want * 1.08:
            break
        # Seams cost triangles nobody asked for, so the second try is told to save.
        who = {**who, "share": who.get("share", 1) * (want / got) ** 1.25}
    bones = {k: {"at": at, **({"parent": "Body"} if k in ("Head", "ArmL", "ArmR") else {"parent": "Leg" + k[-1]} if k[:4] == "Shin" else {})} for k, at in spots.items()}
    pieces = [p for p in recipe["pieces"] if p["kind"] != "person"]
    return {**recipe, "bones": {**bones, **recipe["bones"]}, "pieces": pieces, "tris": 1e9}, made


def sculpt(recipe):
    recipe, ready = born(recipe)
    bones = {k: dict(v) for k, v in recipe["bones"].items()}
    for k, b in list(bones.items()):
        if k.endswith("L") and k[:-1] + "R" not in bones:
            bones[k[:-1] + "R"] = {**b, "at": [-b["at"][0], *b["at"][1:]]}
    pieces = [q for p in recipe["pieces"] for q in ([p, mirrored(p)] if p.get("mirror") else [p])]
    # Many small things share one budget, or a phone pays for every detail.
    asked = sum(p.get("tris", 1500 if p["kind"] == "shell" else 1600) if p["kind"] in ("soft", "shell") else 180 for p in pieces)
    k = recipe.get("tris", 1e9) / max(1, asked)
    if k < 1:
        for p in pieces:
            if p["kind"] in ("soft", "shell"):
                p["tris"] = max(70, int(p.get("tris", 1500) * k))
    shades = [[{**s, "melt": s.get("melt", 0.05) if s.get("cut") else 0.05} for s in p["shapes"]] for p in pieces if p["kind"] == "soft" and p.get("material") != "Neon"]
    # What is hollowed out stays a body of its own, or whatever lies in a bowl
    # would count as buried and turn black.
    solid = [s for f in shades if not any(s.get("cut") for s in f) for s in f]
    hollow = [Body(f) for f in shades if any(s.get("cut") for s in f)]
    whole = Several(([Body(solid)] if solid else []) + hollow) if solid or hollow else None
    groups = {}
    for bone, material, clear, m in ready:
        groups.setdefault((bone, material, clear, False), []).append(m)
    part_of = None
    for p in pieces:
        if p["kind"] != "shell":
            continue
        made, part_of = shards(p)
        for k, m in enumerate(made):
            if m:
                v, n, c, f = welded(*m)
                bones[f"Shell{k}"] = {"at": np.round((v.min(0) + v.max(0)) / 2 * (1 if k else 0) + (0 if k else np.array(p["at"])), 3).tolist(), "parent": p["bone"]}
                groups.setdefault((f"Shell{k}", p.get("material", "SmoothPlastic"), 0, False), []).append((v, n, c, f))
    for p in pieces:
        if p["kind"] == "shell":
            continue
        if part_of and p["bone"] == "Shell":
            # What decorates the shell flies away with the part it sits on.
            spot = p.get("at") or p["shapes"][0].get("at") or p["shapes"][0]["path"][0][:3]
            p = {**p, "bone": f"Shell{int(part_of(np.array([spot], dtype=F))[0])}"}
        if p["kind"] == "hull":
            for material, clear, made in hull(p):
                groups.setdefault((p["bone"], material, clear, bool(p.get("thin"))), []).extend(made)
            continue
        near = lambda q: abs(float(Body(q["shapes"]).far(np.array([p["at"]], dtype=F))[0]))
        heads = [q for q in pieces if p["kind"] == "eye" and q["kind"] == "soft" and q["bone"] == p["bone"]]
        face = Body(min(heads, key=near)["shapes"]) if heads else None
        made = soft(p, whole) if p["kind"] == "soft" else eye(p, face) if p["kind"] == "eye" else eased(p)
        v, n, c, f = welded(*made)
        if p["kind"] in ("block", "gem", "lathe", "can", "wedge") and whole is not None and p.get("material") != "Neon":
            c = np.clip(c * light(v, n, whole, p), 0, 1)
        groups.setdefault((p["bone"], p.get("material", "SmoothPlastic"), p.get("clear", 0), bool(p.get("thin"))), []).append((v, n, c, f))
    meshes = []
    for (bone, material, clear, slim), made in groups.items():
        base, faces = 0, []
        for v, *_, f in made:
            faces.append(f + base)
            base += len(v)
        at = np.array(bones[bone]["at"], dtype=F)
        meshes.append(
            {
                "bone": bone,
                "material": material,
                "clear": clear,
                **({"thin": True} if slim else {}),
                "at": np.round(np.concatenate([m[0] for m in made]) - at, 3).ravel().tolist(),
                "normal": np.round(np.concatenate([m[1] for m in made]), 3).ravel().tolist(),
                "color": np.round(np.concatenate([m[2] for m in made]) * 255).astype(int).ravel().tolist(),
                "faces": np.concatenate(faces).ravel().tolist(),
            }
        )
    return {"bones": bones, "meshes": meshes}


def packed(model, recipe):
    """Few bytes for the game: places in 16 bits, normals and colours in 8. The
    order is the one library/world/figures reads."""
    names = []

    def put(name):
        if name in names:
            return
        parent = model["bones"][name].get("parent")
        if parent:
            put(parent)
        names.append(name)

    for name in model["bones"]:
        put(name)
    data, meshes = [], []
    for m in model["meshes"]:
        at = np.array(m["at"], dtype=np.float64).reshape(-1, 3)
        low, high = at.min(0), at.max(0)
        wide = np.maximum(high - low, 1e-6)
        row = np.zeros(len(at), dtype=[("at", "<u2", 3), ("n", "i1", 3), ("c", "u1", 3)])
        row["at"] = np.round((at - low) / wide * 65535)
        row["n"] = np.round(np.clip(np.array(m["normal"]).reshape(-1, 3), -1, 1) * 127)
        row["c"] = np.array(m["color"]).reshape(-1, 3)
        faces = np.array(m["faces"], dtype="<u2")
        assert len(at) < 65536, "Too many points in one mesh"
        data += [row.tobytes(), faces.tobytes()]
        meshes.append({"bone": names.index(m["bone"]) + 1, "material": m["material"], "clear": m["clear"], **({"thin": True} if m.get("thin") else {}), "low": np.round(low, 4).tolist(), "high": np.round(low + wide, 4).tolist(), "points": len(at), "faces": len(faces) // 3})
    bones = [[n, names.index(model["bones"][n]["parent"]) + 1 if model["bones"][n].get("parent") else 0, *model["bones"][n]["at"]] for n in names]
    return {"bones": bones, "meshes": meshes, "moves": recipe.get("moves", []), "stiff": recipe.get("stiff", False), **({"posed": True} if any(p["kind"] == "person" for p in recipe["pieces"]) else {}), "data": base64.b64encode(b"".join(data)).decode()}


def split(jobs):
    """The same work on several processors, each with a Blender of its own."""
    book = json.load(open(sys.argv[1]))
    names = sorted(book, key=lambda k: -len(json.dumps(book[k])))
    runs = []
    for j in range(jobs):
        a, b = f"{sys.argv[1]}.{j}", f"{sys.argv[2]}.{j}"
        json.dump({k: book[k] for k in names[j::jobs]}, open(a, "w"))
        runs.append((subprocess.Popen([sys.executable, __file__, a, b, "--packed"]), b))
    out, bad = {}, 0
    for run, b in runs:
        bad = run.wait() or bad
        if os.path.exists(b):
            out.update(json.load(open(b)))
    json.dump({k: out[k] for k in book if k in out}, open(sys.argv[2], "w"), separators=(",", ":"))
    sys.exit(bad)


if __name__ == "__main__":
    jobs = min(int(sys.argv[sys.argv.index("--jobs") + 1]) if "--jobs" in sys.argv else 1, len(json.load(open(sys.argv[1]))))
    if jobs > 1:
        split(jobs)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    book = json.load(open(sys.argv[1]))
    out = {}
    failed = False
    for name, recipe in book.items():
        try:
            made = sculpt(recipe)
        except Exception as error:
            # One bad recipe does not take the others with it.
            print(f"{name}: {type(error).__name__} {error}", file=sys.stderr, flush=True)
            failed = True
            continue
        print(name, sum(len(m["faces"]) // 3 for m in made["meshes"]), "triangles", len(made["meshes"]), "meshes", flush=True)
        out[name] = packed(made, recipe) if "--packed" in sys.argv else made
    json.dump(out, open(sys.argv[2], "w"), separators=(",", ":"))
    sys.exit(failed)
