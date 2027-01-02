"""Films a reveal from drafts/reveal.luau. A Blender preview, never a Roblox recording.

python3 scripts/film.py <models.json,...> <frames.json> <outdir> <from> <to> <step> <width> <samples>
"""

import json
import math
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from show import *

A = sys.argv[1:]
book = {}
for f in A[0].split(","):
    book.update(json.load(open(f)))
film = json.load(open(A[1]))
out = A[2]
lo, hi, step, W, samples = map(int, A[3:8])
os.makedirs(out, exist_ok=True)
H = W * 9 // 16
scene = stage({"size": [W, H], "samples": samples, "ground": "4cc936", "sunny": 3.4, "ambient": 0.75})
scene.render.use_persistent_data = True
scene.cycles.transparent_max_bounces = 40
scene.cycles.max_bounces = 3
scene.render.image_settings.compression = 5
try:
    scene.render.threads_mode = "FIXED"
    scene.render.threads = int(os.environ.get("T", "4"))
except Exception:
    pass
place(book, {"model": "Place"}, scene)
import random

random.seed(4)
studs = 0
for i in range(-15, 16):
    for j in range(-6, 9):
        x, z = i * 3, j * 3
        if x * x + z * z < 10.6**2:
            continue
        place(book, {"model": "Stud", "at": [x, 0, z]}, scene)
        studs += 1
sun = scene.objects["Sun"]
ramp = next(n for n in scene.world.node_tree.nodes if n.type == "VALTORGB")
back = scene.world.node_tree.nodes["Background"]
objs = {}


def put(model, root, pose, seen):
    m = book[model]
    bones = world_of(m, pose)
    r = frame_of(root)
    for i, d in enumerate(m["meshes"]):
        k = f"{model} {i}"
        if k not in objs:
            objs[k] = bpy.data.objects.new(k, mesh_of(k, d))
            scene.collection.objects.link(objs[k])
        objs[k].matrix_world = UP @ r @ bones[d["bone"]]
        objs[k].hide_render = False
        seen.add(k)


add = bpy.data.materials.new("Add")
add.use_nodes = True
nt = add.node_tree
nt.nodes.clear()
v = nt.nodes.new("ShaderNodeVertexColor")
v.layer_name = "Col"
e = nt.nodes.new("ShaderNodeEmission")
tr = nt.nodes.new("ShaderNodeBsdfTransparent")
ad = nt.nodes.new("ShaderNodeAddShader")
o = nt.nodes.new("ShaderNodeOutputMaterial")
nt.links.new(v.outputs[0], e.inputs[0])
nt.links.new(e.outputs[0], ad.inputs[0])
nt.links.new(tr.outputs[0], ad.inputs[1])
nt.links.new(ad.outputs[0], o.inputs[0])


def rgbl(h):
    return linear(hexed(h))


class Bag:
    def __init__(s):
        s.v = []
        s.f = []
        s.c = []

    def tri(s, pts, cols):
        b = len(s.v)
        s.v += [tuple(p) for p in pts]
        s.c += [(*c, 1) for c in cols]
        s.f.append(tuple(range(b, b + len(pts))))

    def mesh(s, name, mat):
        m = bpy.data.meshes.new(name)
        m.from_pydata(s.v, [], s.f)
        if s.v:
            a = m.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
            a.data.foreach_set("color", np.array(s.c, dtype=np.float32).ravel())
        m.materials.append(mat)
        return m


P = lambda p: np.array([p[0], -p[2], p[1]], dtype=float)


def unit(a):
    return a / max(1e-9, np.linalg.norm(a))


fxo = None
pao = None
lamps = []


def strip(bag, a, b, wa, wb, eye, col, ks=(1, 0.5, 0)):
    d = unit(b - a)
    side = np.cross(d, unit(eye - (a + b) / 2))
    side = unit(side)
    n = len(ks) - 1
    for i in range(n):
        p, q = a + (b - a) * i / n, a + (b - a) * (i + 1) / n
        wp, wq = wa + (wb - wa) * i / n, wa + (wb - wa) * (i + 1) / n
        for s in (1, -1):
            bag.tri([p, q, q + side * s * wq / 2, p + side * s * wp / 2], [col * ks[i], col * ks[i + 1], col * 0, col * 0])


for n in range(lo, min(hi, len(film["frames"])), step):
    if os.environ.get("FR") and str(n) not in open(os.environ["FR"]).read().split():
        continue
    path = f"{out}/{n:04d}.png"
    if os.path.exists(path):
        continue
    f = film["frames"][n]
    seen = set()
    for t in f["things"]:
        put(t["model"], t["root"], t.get("pose") or {}, seen)
    for k, ob in objs.items():
        if k not in seen:
            ob.hide_render = True
    look(scene, {"eye": f["eye"], "at": f["look"], "fov": f["fov"]})
    eye = P(f["eye"])
    cam = scene.camera.matrix_world if False else None
    fwd = unit(P(f["look"]) - eye)
    right = unit(np.cross(fwd, [0, 0, 1]))
    up = np.cross(right, fwd)
    bag, pap = Bag(), Bag()
    for x in f["fx"]:
        c = rgbl(x["color"]) * x.get("clear", 1)
        k = x["kind"]
        if k in ("glow", "spark"):
            at = P(x["at"])
            r = x["size"] / 2
            to = unit(eye - at)
            rr = unit(np.cross([0, 0, 1], to))
            uu = np.cross(to, rr)
            if k == "glow":
                rings = [(0, 1.0), (0.22, 0.55), (0.5, 0.17), (0.75, 0.045), (1, 0)]
                m = 20
                for (ra, ka), (rb, kb) in zip(rings, rings[1:]):
                    for i in range(m):
                        a0, a1 = i / m * math.tau, (i + 1) / m * math.tau
                        q = [at + (rr * math.cos(a) * q_ + uu * math.sin(a) * q_) * r for q_, a in ((ra, a0), (rb, a0), (rb, a1), (ra, a1))]
                        if ra == 0:
                            bag.tri([q[0], q[1], q[2]], [c * ka, c * kb, c * kb])
                        else:
                            bag.tri(q, [c * ka, c * kb, c * kb, c * ka])
            else:
                w = c * 0.3 + x.get("clear", 1) * 0.7
                for i in range(8):
                    a0, a1 = i / 8 * math.tau, (i + 1) / 8 * math.tau
                    r0, r1 = (1 if i % 2 == 0 else 0.24), (1 if i % 2 else 0.24)
                    bag.tri(
                        [at, at + (rr * math.cos(a0) + uu * math.sin(a0)) * r * r0, at + (rr * math.cos(a1) + uu * math.sin(a1)) * r * r1],
                        [w * 1.6, c * 0.12, c * 0.12],
                    )
        elif k == "ray":
            a, d = P(x["at"]), unit(P(x["dir"]))
            strip(bag, a + d * x["from"], a + d * (x["from"] + x["long"]), x["wide"] * 0.35, x["wide"] * 2.4, eye, c, (1, 0.45, 0.14, 0))
        elif k == "fan":
            at = P(x["at"])
            a = x["angle"]
            d = right * math.cos(a) + up * math.sin(a)
            b = at + fwd * 4.5
            strip(bag, b + d * x["from"], b + d * (x["from"] + x["long"]), 0.2, x["wide"], eye, c, (1, 0.6, 0.22, 0))
        elif k == "pillar":
            a = P(x["at"])
            strip(bag, a, a + np.array([0, 0, x["high"]]), x["wide"], x["wide"] * 1.15, eye, c, (1, 0.7, 0.4, 0))
            strip(bag, a, a + np.array([0, 0, x["high"]]), x["wide"] * 0.4, x["wide"] * 0.5, eye, c * 0.6 + x["clear"] * 0.4, (1, 0.7, 0.4, 0))
        elif k == "bolt":
            q = [P(p) for p in x["points"]]
            for a, b in zip(q, q[1:]):
                strip(bag, a, b, x["wide"] * 3.4, x["wide"] * 3.4, eye, c * 0.5, (1, 1))
                strip(bag, a, b, x["wide"], x["wide"], eye, c * 0.4 + 1.2, (1, 1))
        elif k == "ring":
            m = 56
            at = P(x["at"])
            R = np.eye(3)
            if x.get("tilt"):
                R = np.array((UP @ frame_of([0, 0, 0, *x["tilt"]]) @ UP.inverted()).to_3x3())
            r, wd = x["size"], x["wide"]
            rs = [(max(0.05, r - wd), 0), (r - wd * 0.15, 1), (r, 1.15), (r + wd * 0.35, 0)]
            for (ra, ka), (rb, kb) in zip(rs, rs[1:]):
                for i in range(m):
                    a0, a1 = i / m * math.tau, (i + 1) / m * math.tau
                    bag.tri(
                        [at + R @ np.array([math.cos(a) * q_, math.sin(a) * q_, 0]) for q_, a in ((ra, a0), (rb, a0), (rb, a1), (ra, a1))],
                        [c * ka, c * kb, c * kb, c * ka],
                    )
        elif k == "paper":
            at = P(x["at"])
            R = np.array((UP @ frame_of([0, 0, 0, *x["tilt"]])).to_3x3())
            s = x["size"] / 2
            cc = rgbl(x["color"])
            pap.tri([at + R @ np.array([a * s, 0, b * s * 1.5]) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [cc] * 4)
    for old in (fxo, pao):
        if old:
            me = old.data
            bpy.data.objects.remove(old)
            bpy.data.meshes.remove(me)
    fxo = bpy.data.objects.new("Fx", bag.mesh("Fx", add))
    pao = bpy.data.objects.new("Pa", pap.mesh("Pa", surface("SmoothPlastic")))
    for q in (fxo, pao):
        scene.collection.objects.link(q)
    fxo.visible_diffuse = False
    fxo.visible_glossy = False
    fxo.visible_shadow = False
    for l in lamps:
        d = l.data
        bpy.data.objects.remove(l)
        bpy.data.lights.remove(d)
    lamps = []
    for x in f["lights"]:
        # in front of and behind the thing, so it lights its surroundings
        for off in ((0, 0, 0),) if x.get("front") else ((0, 0, 9), (0, -7, 2)):
            l = bpy.data.objects.new("L", bpy.data.lights.new("L", "POINT"))
            l.data.energy = x["power"] * 520
            l.data.color = rgbl(x["color"]) * 0.7 + 0.3
            l.data.shadow_soft_size = 1
            l.location = P(x["at"]) + np.array(off)
            scene.collection.objects.link(l)
            lamps.append(l)
    d = 1 - (1 - f["dark"]) ** 2
    tint = rgbl(f["tint"])
    day, night = rgbl("c9ecff"), rgbl("4a1f9c") * 0.8 + tint * 0.05
    ramp.color_ramp.elements[0].color = (*(day * (1 - d) + night * d), 1)
    ramp.color_ramp.elements[1].color = (*(rgbl("3fa9ff") * (1 - d) + rgbl("0c0530") * d), 1)
    sun.data.energy = 3.4 * (1 - d) + 0.75 * d
    sun.data.color = tuple(np.array([1, 0.95, 0.86]) * (1 - d) + np.array([0.72, 0.74, 1]) * d)
    back.inputs[1].default_value = 0.75 * (1 - d) + 0.85 * d
    scene.render.filepath = path + ".tmp.png"
    t0 = time.time()
    bpy.ops.render.render(write_still=True)
    os.replace(path + ".tmp.png", path)
    print("F", n, round(time.time() - t0, 2), flush=True)
