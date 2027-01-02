"""Renders an exported map with sun, shadows, studs and materials (Blender, on the processor).

  python3 scripts/look.py <geometry.json> <shots.json>

geometry.json comes from scripts/geometry.luau. shots.json:
  { "size": [w, h], "samples": 32, "extra": [parts in the same form],
    "shots": [{ "out": "a.png", "eye": [x, y, z], "at": [x, y, z], "fov": 60 }],
    "save": "place.blend", "sky": "79c8ff", "sun": [0.5, 0.8, -0.4], "sunny": 3.2 }
It needs the free package `bpy`. The result is a Blender preview, never a Roblox screenshot.
"""
import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

geometry = json.load(open(sys.argv[1]))
# In a film the meshes lie once beside all pictures.
for key, shape in dict(geometry.get("drawings") or {}).items():
    if isinstance(shape, str):
        beside = os.path.join(os.path.dirname(sys.argv[1]), shape)
        geometry["drawings"][key] = json.load(open(beside))
job = json.load(open(sys.argv[2]))
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
# Roblox is y up, Blender z up.
UP = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))


def linear(c):
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)


def hexed(text):
    return tuple(int(text[i:i + 2], 16) / 255 for i in (0, 2, 4))


def block():
    faces = []
    for axis in range(3):
        for side in (-1, 1):
            a, b = [k for k in range(3) if k != axis]
            q = []
            for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                p = [0, 0, 0]
                p[axis], p[a], p[b] = side, u, v
                q.append(p)
            faces.append(q)
    return faces, False


def wedge():
    # Roblox: the slope falls towards the front (-z).
    a, b, c = (-1, -1), (-1, 1), (1, 1)  # y, z
    ring = [a, b, c]
    faces = [[[s, *p] for p in ring] for s in (-1, 1)]
    for p, q in ((a, b), (b, c), (c, a)):
        faces.append([[-1, *p], [1, *p], [1, *q], [-1, *q]])
    return faces, False


def cylinder(n=24):
    ring = [(math.cos(2 * math.pi * i / n), math.sin(2 * math.pi * i / n)) for i in range(n)]
    faces = [[[s, *p] for p in ring] for s in (-1, 1)]
    for i in range(n):
        p, q = ring[i], ring[(i + 1) % n]
        faces.append([[-1, *p], [1, *p], [1, *q], [-1, *q]])
    return faces, True


def ball(n=16):
    at = lambda i, j: [math.sin(math.pi * i / n) * math.cos(2 * math.pi * j / n), math.cos(math.pi * i / n), math.sin(math.pi * i / n) * math.sin(2 * math.pi * j / n)]
    return [[at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)] for i in range(n) for j in range(n)], True


# The small keys of library/world/studs, with the same numbers.
RELIEFS = {"keys": (32, 12, 576), "caps": (32, 10, 480), "night": (32, 12, 576)}


# Fronts of houses, the game leaves the roof of such a block plain.
FRONTS = ("sash", "office", "curtainwall")


def relief(name):
    import os
    import re

    text = open(os.path.join(os.path.dirname(__file__), "../library/world/studs/shared.luau")).read()
    font = {m[0]: [int(v) for v in m[1].split(",")] for m in re.findall(r"\n\t([A-Z]) = \{ ([\d, ]+) \}", text)}
    order = re.search(r'local order = "(\w+)"', text)[1]
    covers = [0.62, 0.24, 0.78, 0.44, 0.86, 0.3, 0.7, 0, 0.5, 0.8, 0.36]
    loud = [(255, 111, 181), (47, 211, 192), (255, 210, 63), (91, 184, 255)]
    wide, cells, size = RELIEFS[name]
    step = size // cells
    out = np.zeros((size, size, 4), dtype=np.float32)
    v, u = [(k + 0.5) / step for k in np.mgrid[0:step, 0:step]]
    side = np.maximum(abs(u - 0.5), abs(v - 0.5))
    for r in range(cells):
        for c in range(cells):
            n = (c * 5 + r * 3 + (c * c + r) // 3) % 11
            tint = loud[(c + r) % 4] if n == 7 else None
            key = np.zeros((step, step, 4), dtype=np.float32)
            key[:] = (*tint, 0.95) if tint else (255, 255, 255, covers[n])
            rows = font[order[(c * 7 + r * 5) % len(order)]]
            x, y = np.floor((u - 0.3) / 0.08).astype(int), np.floor((v - 0.24) / 0.075).astype(int)
            for j in range(7):
                for i in range(5):
                    if rows[j] >> (4 - i) & 1:
                        key[(x == i) & (y == j)] = (43, 36, 64, 0.82)
            rim = side > 0.385
            low, high = rim & (v > 0.5) & (v - 0.5 >= abs(u - 0.5)), rim & (v < 0.5) & (0.5 - v >= abs(u - 0.5))
            if tint:
                for where, k in ((rim, 0.8), (low, 0.62), (high, 1)):
                    key[where] = (*[t * k for t in tint], 0.95)
            else:
                key[rim], key[low], key[high] = (40, 30, 70, 0.2), (40, 30, 70, 0.42), (255, 255, 255, 0.5)
            if name == "night":
                lit = key[:, :, 3] == np.float32(0.82)
                key[:] = (24, 20, 48, 0.45 + (0 if tint else covers[n]) * 0.5)
                key[lit] = (*loud[ord(order[(c * 7 + r * 5) % len(order)]) % 4], 1)
                key[rim] = (90, 80, 150, 0.35)
                key[high] = (90, 80, 150, 0.7)
            key[side > 0.468] = (30, 22, 52, 0.62)
            out[r * step:(r + 1) * step, c * step:(c + 1) * step] = key
    out[:, :, :3] /= 255
    image = bpy.data.images.new("Relief " + name, size, size, alpha=True)
    # Blender keeps pictures from the bottom up.
    image.pixels.foreach_set(out[::-1].ravel())
    image.alpha_mode = "CHANNEL_PACKED"
    image.pack()
    return image


def drawn(name):
    """Reliefs come from the very lines the game draws them with (scripts/reliefs.luau)."""
    import glob
    import hashlib
    import os
    import subprocess
    import tempfile

    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
    own = hashlib.sha256(open(os.path.join(root, "library/world/studs/shared.luau"), "rb").read()).hexdigest()[:16]
    shelf = os.path.join(tempfile.gettempdir(), "reliefs-" + own)
    os.makedirs(shelf, exist_ok=True)
    found = glob.glob(os.path.join(shelf, name + "-*.rgba"))
    if not found:
        # Whole or not at all, other pictures read here too.
        half = tempfile.mkdtemp()
        subprocess.run(["lune", "run", "scripts/reliefs.luau", half, name], cwd=root, check=True, capture_output=True)
        file = os.listdir(half)[0]
        os.replace(os.path.join(half, file), os.path.join(shelf, file))
        found = [os.path.join(shelf, file)]
    wide, size = os.path.basename(found[0])[:-5].split("-")[1:]
    out = np.frombuffer(open(found[0], "rb").read(), dtype=np.uint8).reshape(int(size), int(size), 4).astype(np.float32) / 255
    image = bpy.data.images.new("Relief " + name, int(size), int(size), alpha=True)
    image.pixels.foreach_set(out[::-1].ravel())
    image.alpha_mode = "CHANNEL_PACKED"
    image.pack()
    return image, float(wide)


def counts(parts):
    """Leaves out what no picture shows: smaller than a dot, or small and behind the camera."""
    if job.get("save") or not job["shots"] or not parts:
        return parts
    at = np.array([p["cframe"][:3] for p in parts], dtype=np.float32)
    wide = np.linalg.norm(np.array([p["size"] for p in parts], dtype=np.float32), axis=1)
    keep = np.array([bool(p.get("lamp")) for p in parts])
    w, h = job.get("size", [1280, 720])
    for shot in job["shots"]:
        eye = np.array(shot["eye"], dtype=np.float32)
        ahead = np.array(shot["at"], dtype=np.float32) - eye
        ahead /= np.linalg.norm(ahead)
        way = at - eye
        far = np.maximum(0.1, np.linalg.norm(way, axis=1) - wide / 2)
        tall = math.tan(math.radians(shot.get("fov", 60)) / 2)
        # Half the picture from corner to corner, and a little for shadows.
        half = min(1.5, math.atan(tall * math.hypot(1, w / h)) + 0.12)
        side = np.arccos(np.clip(way @ ahead / np.maximum(1e-3, np.linalg.norm(way, axis=1)), -1, 1)) - np.arctan2(wide / 2, far)
        keep |= (side < half) & (wide / far > tall * 2 / h * 1.2)
        # Walls and roofs behind one's back still throw shadows and light.
        keep |= (far < 45) | (wide > far * 0.35)
    return [p for p, k in zip(parts, keep) if k]


geometry["parts"] = counts(geometry["parts"])
shapes = {None: block(), "Wedge": wedge(), "Cylinder": cylinder(), "Ball": ball(), "Egg": ball()}
groups = {}
drawings, sculpted = geometry.get("drawings", {}), []
for p in geometry["parts"] + job.get("extra", []):
    if str(p.get("drawn")) in drawings:
        sculpted.append(p)
        continue
    # Transparency in steps of a tenth, one surface for each. "lit" casts no shadow.
    groups.setdefault((f'Relief {p["relief"]} {p.get("material", "SmoothPlastic")}' if p.get("relief") else p.get("material", "SmoothPlastic"), round(p.get("clear") or 0, 1), bool(p.get("lit"))), []).append(p)


def surface(name):
    # Roblox draws its own pictures for materials. These are drawn after their
    # description, so a board has grain and a wall is never one flat colour.
    carved = name.split(" ")[1] if name.startswith("Relief ") else None
    if carved:
        name = name.split(" ")[2]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.clear()
    out = n.new("ShaderNodeOutputMaterial")
    color = n.new("ShaderNodeVertexColor")
    color.layer_name = "Col"
    if name == "Neon":
        glow = n.new("ShaderNodeEmission")
        glow.inputs[1].default_value = 1.5
        l.new(color.outputs[0], glow.inputs[0])
        l.new(glow.outputs[0], out.inputs[0])
        return m
    body = n.new("ShaderNodeBsdfPrincipled")
    body.inputs["Roughness"].default_value = 0.12 if name in ("Glass", "Ice") else 0.2 if name == "CeramicTiles" else 0.42 if name == "Leather" else 0.34 if name in ("Metal", "DiamondPlate", "Marble") else 0.5 if "Plastic" in name else 0.62 if name.startswith("Wood") else 0.92
    if name in ("Metal", "DiamondPlate"):
        body.inputs["Metallic"].default_value = 0.35
    l.new(body.outputs[0], out.inputs[0])
    last = color.outputs[0]

    def math_(op, a, b=None):
        k = n.new("ShaderNodeMath")
        k.operation = op
        for i, v in enumerate((a, b)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                k.inputs[i].default_value = v
            else:
                l.new(v, k.inputs[i])
        return k.outputs[0]

    def times(fac):
        nonlocal last
        k = n.new("ShaderNodeVectorMath")
        k.operation = "SCALE"
        l.new(last, k.inputs[0])
        l.new(fac, k.inputs["Scale"])
        last = k.outputs[0]

    uv = n.new("ShaderNodeUVMap")
    uv.uv_map = "UV"
    split = n.new("ShaderNodeSeparateXYZ")
    l.new(uv.outputs[0], split.inputs[0])
    def noise(sx, sy, detail=2, bend=0.0, scale=1.0):
        """Between 0 and 1, stretched along the two sides of a face, in studs."""
        k = n.new("ShaderNodeVectorMath")
        k.operation = "MULTIPLY"
        k.inputs[1].default_value = (sx, sy, 1)
        l.new(uv.outputs[0], k.inputs[0])
        t = n.new("ShaderNodeTexNoise")
        t.inputs["Scale"].default_value = scale
        t.inputs["Detail"].default_value = detail
        t.inputs["Distortion"].default_value = bend
        l.new(k.outputs[0], t.inputs["Vector"])
        return t.outputs[0]

    def around(value, by):
        """Brightness around one."""
        return math_("ADD", 1 - by / 2, math_("MULTIPLY", value, by))

    def rough(value, deep):
        k = n.new("ShaderNodeBump")
        k.inputs["Strength"].default_value = 0.55
        k.inputs["Distance"].default_value = deep
        l.new(value, k.inputs["Height"])
        l.new(k.outputs[0], body.inputs["Normal"])

    if carved:
        tile = n.new("ShaderNodeTexImage")
        if carved in RELIEFS:
            tile.image, wide = relief(carved), RELIEFS[carved][0]
        else:
            tile.image, wide = drawn(carved)
        size = n.new("ShaderNodeVectorMath")
        size.operation = "SCALE"
        size.inputs["Scale"].default_value = 1 / wide
        l.new(uv.outputs[0], size.inputs[0])
        l.new(size.outputs[0], tile.inputs[0])
    if name == "Plastic" and not geometry.get("smooth"):
        # The same stud the game draws in library/world/studs, two studs wide.
        u = math_("SUBTRACT", math_("FRACT", math_("DIVIDE", split.outputs[0], 2)), 0.5)
        v = math_("SUBTRACT", math_("FRACT", math_("DIVIDE", split.outputs[1], 2)), 0.5)
        r = math_("SQRT", math_("ADD", math_("MULTIPLY", u, u), math_("MULTIPLY", v, v)))
        rim = math_("LESS_THAN", math_("ABSOLUTE", math_("SUBTRACT", r, 0.315)), 0.04)
        side = math_("DIVIDE", math_("SUBTRACT", v, u), 0.45)
        inside = math_("LESS_THAN", r, 0.28)
        fac = math_("ADD", math_("ADD", 0.97, math_("MULTIPLY", rim, math_("MULTIPLY", side, 0.3))), math_("MULTIPLY", inside, 0.07))
        times(fac)
    elif name in ("Wood", "WoodPlanks"):
        grain = noise(7, 0.35, 4, 0.8)
        times(around(grain, 0.55))
        times(around(noise(0.5, 0.2, 1), 0.3))
        deep = grain
        if name == "WoodPlanks" and not carved:
            gap = math_("GREATER_THAN", math_("FRACT", split.outputs[1]), 0.05)
            times(math_("ADD", 0.45, math_("MULTIPLY", gap, 0.55)))
            deep = math_("ADD", grain, gap)
        rough(deep, 0.03)
    elif name == "Fabric":
        a = math_("SINE", math_("MULTIPLY", split.outputs[0], 75))
        b = math_("SINE", math_("MULTIPLY", split.outputs[1], 75))
        weave = math_("MULTIPLY", a, b)
        times(math_("ADD", 0.97, math_("MULTIPLY", weave, 0.05)))
        times(around(noise(0.9, 0.9, 4), 0.35))
        rough(weave, 0.004)
    elif name == "Carpet":
        pile = noise(30, 30, 2)
        times(around(pile, 0.5))
        rough(pile, 0.03)
    elif name == "Leather":
        grain = noise(14, 14, 5, 0.6)
        times(around(grain, 0.18))
        times(around(noise(0.7, 0.7, 3), 0.4))
        rough(grain, 0.015)
    elif name in ("Cardboard", "Rubber"):
        times(around(noise(6, 0.8, 2), 0.14))
        times(around(noise(0.5, 0.5, 3), 0.22))
    elif name == "CorrodedMetal":
        # Rust eats in from spots, what is left keeps its paint.
        eaten = noise(1.1, 1.1, 6, 0.7)
        times(around(math_("GREATER_THAN", eaten, 0.55), -0.6))
        times(around(noise(9, 9, 4), 0.35))
        rough(eaten, 0.03)
    elif name == "CeramicTiles":
        joint = math_("MULTIPLY", math_("GREATER_THAN", math_("FRACT", math_("DIVIDE", split.outputs[0], 1.5)), 0.05), math_("GREATER_THAN", math_("FRACT", math_("DIVIDE", split.outputs[1], 1.5)), 0.05))
        times(math_("ADD", 0.55, math_("MULTIPLY", joint, 0.45)))
        times(around(noise(0.5, 0.5, 2), 0.16))
        rough(joint, 0.03)
    elif name in ("Metal", "DiamondPlate"):
        times(around(noise(9, 0.6, 2), 0.12))
        times(around(noise(0.6, 0.6, 5), 0.5))
    elif name == "Marble":
        vein = math_("ABSOLUTE", math_("SUBTRACT", noise(0.45, 0.45, 5, 1.6), 0.5))
        times(math_("ADD", 0.72, math_("MINIMUM", math_("MULTIPLY", vein, 5), 0.3)))
    elif name in ("Concrete", "Slate", "Granite", "Cobblestone", "Plaster", "Sand", "Grass", "Snow", "Asphalt", "Ground", "LeafyGrass", "Limestone", "Mud", "Pavement", "Pebble", "Rock", "Sandstone"):
        grit = noise(5, 5, 4)
        times(around(grit, 0.45 if name in ("Granite", "Grass", "LeafyGrass", "Pebble", "Ground") else 0.25))
        times(around(noise(0.25, 0.25, 4), 0.4))
        rough(grit, 0.04)
    elif name in ("Brick", "ClayRoofTiles", "RoofShingles"):
        t = n.new("ShaderNodeTexBrick")
        t.inputs["Scale"].default_value = 1
        for key, v in (("Brick Width", 1.6), ("Row Height", 0.6), ("Mortar Size", 0.04), ("Bias", 0)):
            t.inputs[key].default_value = v
        t.inputs["Color1"].default_value, t.inputs["Color2"].default_value, t.inputs["Mortar"].default_value = (0.72, 0.72, 0.72, 1), (1.1, 1.1, 1.1, 1), (0.5, 0.5, 0.5, 1)
        l.new(uv.outputs[0], t.inputs["Vector"])
        bw = n.new("ShaderNodeRGBToBW")
        l.new(t.outputs["Color"], bw.inputs[0])
        times(bw.outputs[0])
        times(around(noise(3, 3, 4), 0.4))
        rough(bw.outputs[0], 0.06)
    if carved:
        over = n.new("ShaderNodeMix")
        over.data_type = "RGBA"
        l.new(tile.outputs[1], over.inputs[0])
        l.new(last, over.inputs[6])
        l.new(tile.outputs[0], over.inputs[7])
        last = over.outputs[2]
    l.new(last, body.inputs["Base Color"])
    return m


def hazed(m):
    """Air between the camera and a thing. How thick Roblox draws it is a guess."""
    thick = job.get("density")
    if not thick or m.get("Hazed"):
        return m
    m["Hazed"] = True
    n, l = m.node_tree.nodes, m.node_tree.links
    out = next(k for k in n if k.type == "OUTPUT_MATERIAL")
    if not out.inputs[0].links:
        return m
    last = out.inputs[0].links[0].from_socket
    view = n.new("ShaderNodeCameraData")
    far, fade, mix, air = n.new("ShaderNodeMath"), n.new("ShaderNodeMath"), n.new("ShaderNodeMixShader"), n.new("ShaderNodeEmission")
    far.operation, fade.operation = "MULTIPLY", "SUBTRACT"
    # Thin air reaches far, thick air closes within a street.
    far.inputs[1].default_value = -(thick * 0.0011 + max(0, thick - 0.55) * 0.04)
    l.new(view.outputs["View Distance"], far.inputs[0])
    power = n.new("ShaderNodeMath")
    power.operation = "EXPONENT"
    l.new(far.outputs[0], power.inputs[0])
    fade.inputs[0].default_value = 1
    l.new(power.outputs[0], fade.inputs[1])
    air.inputs[0].default_value = (*linear(hexed(job.get("horizon", "c9ecff"))), 1)
    air.inputs[1].default_value = job.get("ambient", 0.85)
    l.new(fade.outputs[0], mix.inputs[0])
    l.new(last, mix.inputs[1])
    l.new(air.outputs[0], mix.inputs[2])
    l.new(mix.outputs[0], out.inputs[0])
    return m


def veiled(m, clear):
    return hazed(faded(m, clear))


def faded(m, clear):
    if clear <= 0:
        return m
    n, l = m.node_tree.nodes, m.node_tree.links
    out = next(k for k in n if k.type == "OUTPUT_MATERIAL")
    last = out.inputs[0].links[0].from_socket
    mix, through = n.new("ShaderNodeMixShader"), n.new("ShaderNodeBsdfTransparent")
    mix.inputs[0].default_value = clear
    l.new(last, mix.inputs[1])
    l.new(through.outputs[0], mix.inputs[2])
    l.new(mix.outputs[0], out.inputs[0])
    return m


def seen_outside(m):
    """Roblox draws only the front of a face: whoever sits in a thin hull looks out."""
    n, l = m.node_tree.nodes, m.node_tree.links
    out = next(k for k in n if k.type == "OUTPUT_MATERIAL")
    last = out.inputs[0].links[0].from_socket
    mix, through, side = n.new("ShaderNodeMixShader"), n.new("ShaderNodeBsdfTransparent"), n.new("ShaderNodeNewGeometry")
    l.new(side.outputs["Backfacing"], mix.inputs[0])
    l.new(last, mix.inputs[1])
    l.new(through.outputs[0], mix.inputs[2])
    l.new(mix.outputs[0], out.inputs[0])
    return m


for (name, clear, lit), parts in groups.items():
    if clear >= 1:
        continue
    verts, sizes, cols, uvs, smooth, below = [], [], [], [], [], []
    for p in parts:
        faces, soft = shapes[p.get("shape")]
        half = [v / 2 for v in p["size"]]
        c = p["cframe"]
        turn = UP @ Matrix((c[3:6], c[6:9], c[9:12]))
        at = UP @ Vector(c[:3])
        tone = (*linear(p["color"]), 1)
        for f in faces:
            local = [Vector((q[0] * half[0], q[1] * half[1], q[2] * half[2])) for q in f]
            world = [turn @ q + at for q in local]
            normal = (local[1] - local[0]).cross(local[2] - local[0])
            if normal.length < 1e-9:
                normal = (local[2] - local[0]).cross(local[3] - local[0]) if len(local) > 3 else normal
            out = sum(local, Vector((0, 0, 0)))
            if p.get("shape") == "Wedge":
                out = sum(local, Vector((0, 0, 0))) / len(local) - Vector((0, -half[1] / 3, half[2] / 3))
            if normal.dot(out) < 0:
                world.reverse()
                local.reverse()
            axis = max(range(3), key=lambda k: abs(normal[k]))
            a, b = [(2, 1), (0, 2), (0, 1)][axis]
            # The game draws nothing on the bottom of a block.
            below.append(axis == 1 and (sum(local, Vector((0, 0, 0)))[1] < 0 or name.split(" ")[1:2] and name.split(" ")[1] in FRONTS))
            verts += world
            sizes.append(len(world))
            cols += [tone] * len(world)
            if name.startswith("Relief "):
                # Letters read from the left, whichever side one looks at.
                sign = 1 if sum(local, Vector((0, 0, 0)))[axis] > 0 else -1
                right = [Vector((0, 0, -sign)), Vector((1, 0, 0)), Vector((sign, 0, 0))][axis]
                up = Vector((0, 0, -sign)) if axis == 1 else Vector((0, 1, 0))
                uvs += [(q.dot(right) + half[2 if axis == 0 else 0], q.dot(up) - half[2 if axis == 1 else 1]) for q in local]
            else:
                uvs += [(q[a] + half[a], q[b] + half[b]) for q in local]
            smooth.append(soft and len(world) == 4)
    mesh = bpy.data.meshes.new(name)
    start = np.concatenate([[0], np.cumsum(sizes)[:-1]])
    mesh.from_pydata([tuple(v) for v in verts], [], [range(int(s), int(s + k)) for s, k in zip(start, sizes)])
    layer = mesh.color_attributes.new("Col", "FLOAT_COLOR", "CORNER")
    layer.data.foreach_set("color", np.array(cols, dtype=np.float32).ravel())
    mesh.uv_layers.new(name="UV").data.foreach_set("uv", np.array(uvs, dtype=np.float32).ravel())
    if any(smooth):
        import bmesh

        bm = bmesh.new()
        bm.from_mesh(mesh)
        for f, s in zip(bm.faces, smooth):
            f.smooth = s
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        bm.to_mesh(mesh)
    thing = bpy.data.objects.new(name, mesh)
    thing.visible_shadow = not lit
    mesh.materials.append(veiled(surface(name), clear))
    if name.startswith("Relief "):
        mesh.materials.append(veiled(surface(name.split(" ")[2]), clear))
        mesh.polygons.foreach_set("material_index", np.array(below, dtype=np.int32))
    scene.collection.objects.link(thing)

if geometry.get("land"):
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import ground

    ground.lay(geometry["land"], scene, surface, veiled, linear, hexed)

ruler = bpy.data.scenes.new("Ruler")
# Sculpted figures, one mesh for all copies of the same one.
moulds, paints = {}, {}
for p in sculpted:
    clear = round(p.get("clear") or 0, 1)
    if clear >= 1:
        continue
    material = p.get("material", "SmoothPlastic")
    slim = bool(p.get("lit"))
    # The colour of the part lies over the colours of its corners.
    over = tuple(round(v, 2) for v in p.get("color") or (1, 1, 1))
    key = (str(p["drawn"]), material, clear, slim, over)
    if key not in moulds:
        d = drawings[key[0]]
        at = np.array(d["at"], dtype=np.float32).reshape(-1, 3)
        mould = bpy.data.meshes.new("Sculpted")
        mould.from_pydata(at.tolist(), [], np.array(d["faces"], dtype=np.int32).reshape(-1, 3).tolist())
        tone = np.array(d["color"], dtype=np.float32).reshape(-1, 3)
        tone = np.where(tone <= 0.04045, tone / 12.92, ((tone + 0.055) / 1.055) ** 2.4).astype(np.float32)
        tone = tone * np.array(linear(over), dtype=np.float32)
        layer = mould.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
        layer.data.foreach_set("color", np.hstack([tone, np.ones((len(at), 1), dtype=np.float32)]).ravel())
        # Materials lie on a mesh by its own sides, in studs.
        size = np.array(p["size"], dtype=np.float32)
        real = (at * size)[np.array(d["faces"], dtype=np.int32).reshape(-1, 3)]
        axis = np.abs(np.cross(real[:, 1] - real[:, 0], real[:, 2] - real[:, 0])).argmax(1)
        spots = np.stack([np.take_along_axis(real, np.array(k)[axis][:, None, None].repeat(3, 1), 2)[:, :, 0] for k in ([2, 0, 0], [1, 2, 1])], axis=2)
        mould.uv_layers.new(name="UV").data.foreach_set("uv", spots.astype(np.float32).ravel())
        mould.polygons.foreach_set("use_smooth", np.ones(len(mould.polygons), dtype=bool))
        # Normals belong to the real size, the mould is squeezed into a cube.
        normal = np.array(d["normal"], dtype=np.float32).reshape(-1, 3) * np.array(p["size"], dtype=np.float32)
        length = np.linalg.norm(normal, axis=1, keepdims=True)
        mould.normals_split_custom_set_from_vertices((normal / np.maximum(length, 1e-6)).tolist())
        if (material, clear, slim) not in paints:
            made = veiled(surface(material), clear)
            paints[material, clear, slim] = seen_outside(made) if slim else made
        mould.materials.append(paints[material, clear, slim])
        moulds[key] = mould
    c = p["cframe"]
    thing = bpy.data.objects.new("Sculpted", moulds[key])
    pose = Matrix((c[3:6], c[6:9], c[9:12])).to_4x4() @ Matrix.Diagonal((*p["size"], 1))
    pose.translation = Vector(c[:3])
    thing.matrix_world = UP.to_4x4() @ pose
    thing.visible_shadow = not p.get("lit")
    scene.collection.objects.link(thing)

ink = bpy.data.materials.new("Ink")
ink.use_nodes = True
def glow(m, color, strength=0.9):
    """Boards in the game hardly take the light around them, they stay readable."""
    shader = m.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Emission Color"].default_value = (*color, 1)
    shader.inputs["Emission Strength"].default_value = strength
glow(ink, (1, 1, 1))
edge = ink.copy()
glow(edge, linear((0.07, 0.09, 0.13)), 0.2)
inks = {}
def inked(color):
    if not color or color.lower() == "ffffff":
        return ink
    if color not in inks:
        m = ink.copy()
        glow(m, linear(hexed(color)))
        inks[color] = m
    return inks[color]
for p in geometry["parts"]:
    # Names on boards, written on the front like the game does.
    if not p.get("sign") or p["sign"] == "Label":
        continue
    c, (w, h, d) = p["cframe"], p["size"]
    text = bpy.data.curves.new("Sign", "FONT")
    text.body = p["sign"]
    text.align_x, text.align_y = "CENTER", "CENTER"
    text.materials.append(inked(p.get("ink")))
    turn = UP @ Matrix((c[3:6], c[6:9], c[9:12]))
    thing = bpy.data.objects.new("Sign", text)
    # Which side of the part carries it, front when nothing is said.
    quarter = {"Back": math.pi, "Left": math.pi / 2, "Right": -math.pi / 2}.get(p.get("face"), 0)
    turn = turn @ Matrix.Rotation(quarter, 3, "Y")
    if p.get("face") in ("Left", "Right"):
        w, d = d, w
    face = turn @ Matrix(((-1, 0, 0), (0, 1, 0), (0, 0, -1)))
    thing.matrix_world = Matrix.Translation(UP @ Vector(c[:3]) + turn @ Vector((0, 0, -d / 2 - 0.05))) @ face.to_4x4()
    # Measured in a scene of its own, the large one would be worked out every time.
    ruler.collection.objects.link(thing)
    ruler.view_layers[0].update()
    k = min(w * 0.86 / max(0.1, thing.dimensions.x), h * 0.6 / max(0.1, thing.dimensions.y))
    ruler.collection.objects.unlink(thing)
    scene.collection.objects.link(thing)
    text.size *= k
    # The dark line around the letters.
    around = text.copy()
    around.materials.clear()
    around.materials.append(edge)
    around.offset = text.size * 0.045
    behind = bpy.data.objects.new("Edge", around)
    behind.matrix_world = thing.matrix_world.copy()
    behind.matrix_world.translation += turn @ Vector((0, 0, 0.03))
    scene.collection.objects.link(behind)

for p in job.get("panels", []):
    # A painted surface on the front of a part. It glows by itself and takes only
    # as much of the light around it as the game says.
    c, (w, h, d) = p["at"], p["size"]
    m = bpy.data.materials.new("Panel")
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.clear()
    tile = n.new("ShaderNodeTexImage")
    tile.image = bpy.data.images.load(p["png"])
    own, body, taken, clear, through, out = (n.new("ShaderNode" + k) for k in ("Emission", "BsdfDiffuse", "MixShader", "MixShader", "BsdfTransparent", "OutputMaterial"))
    own.inputs[1].default_value = p.get("bright") or 1
    taken.inputs[0].default_value = 1 if p.get("taken") is None else p["taken"]
    for k in (own, body):
        l.new(tile.outputs[0], k.inputs[0])
    l.new(own.outputs[0], taken.inputs[1])
    l.new(body.outputs[0], taken.inputs[2])
    l.new(tile.outputs[1], clear.inputs[0])
    l.new(through.outputs[0], clear.inputs[1])
    l.new(taken.outputs[0], clear.inputs[2])
    l.new(clear.outputs[0], out.inputs[0])
    mesh = bpy.data.meshes.new("Panel")
    z = -d / 2 - 0.015
    # Its left is +x, because it looks at whoever stands in front of it.
    corners = [(w / 2, -h / 2, z), (-w / 2, -h / 2, z), (-w / 2, h / 2, z), (w / 2, h / 2, z)]
    turn = UP @ Matrix((c[3:6], c[6:9], c[9:12]))
    mesh.from_pydata([tuple(turn @ Vector(v) + UP @ Vector(c[:3])) for v in corners], [], [(0, 1, 2, 3)])
    mesh.uv_layers.new(name="UV").data.foreach_set("uv", [0, 0, 1, 0, 1, 1, 0, 1])
    mesh.materials.append(m)
    thing = bpy.data.objects.new("Panel", mesh)
    thing.visible_shadow = False
    scene.collection.objects.link(thing)

sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
sun.data.energy = job.get("sunny", 3.4)
sun.data.angle = 0.02
sun.data.color = (1, 0.95, 0.86)
way = UP @ Vector(job.get("sun", [0.5, 0.8, -0.45]))
sun.rotation_euler = way.to_track_quat("Z", "Y").to_euler()
scene.collection.objects.link(sun)
# Lamps of the game near the camera, so rooms are not darker than they will be.
near = [UP @ Vector(s["eye"]) for s in job["shots"]] or [Vector((0, 0, 0))]
lamps = [(min((UP @ Vector(p["cframe"][:3]) - e).length for e in near), i, p) for i, p in enumerate(geometry["parts"] + (geometry.get("lights") or [])) if p.get("lamp")]
for far, _, p in sorted(lamps)[: job.get("lamps", 16)]:
    lamp = p["lamp"]
    if far > 220 and job["shots"]:
        break
    # The beam of a flashlight goes where its part looks.
    beam = lamp.get("angle")
    light = bpy.data.lights.new("Lamp", "SPOT" if beam else "POINT")
    if beam:
        light.spot_size, light.spot_blend = math.radians(beam), 0.45
        # Beams in Roblox fade slowly, they do not burn a hole into the next wall.
        light.use_nodes = True
        nodes = light.node_tree.nodes
        fade = nodes.new("ShaderNodeLightFalloff")
        fade.inputs["Strength"].default_value = 0.09
        light.node_tree.links.new(fade.outputs["Linear"], nodes["Emission"].inputs["Strength"])
    light.color = linear(hexed(lamp["color"]))[:3]
    light.energy = lamp["bright"] * lamp["range"] ** 2 * 0.8
    light.shadow_soft_size = 0.2 if beam else 2
    light.use_shadow = bool(lamp["shadows"])
    thing = bpy.data.objects.new("Lamp", light)
    c = p["cframe"]
    thing.matrix_world = UP.to_4x4() @ Matrix(((c[3], c[4], c[5], c[0]), (c[6], c[7], c[8], c[1]), (c[9], c[10], c[11], c[2]), (0, 0, 0, 1))) if beam else Matrix.Translation(UP @ Vector(c[:3]))
    scene.collection.objects.link(thing)
sky = bpy.data.worlds.new("Sky")
sky.use_nodes = True
n, l = sky.node_tree.nodes, sky.node_tree.links
back = n["Background"]
back.inputs[1].default_value = job.get("ambient", 0.85)
coord, split, ramp = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeValToRGB")
l.new(coord.outputs["Generated"], split.inputs[0])
lean = job.get("lean")
if lean and any(lean):
    # The sky leans with the land. Y first, then X, then Z, as Roblox turns it.
    a, b, c = (math.radians(v) for v in lean)
    turned = Matrix.Rotation(b, 3, "Y") @ Matrix.Rotation(a, 3, "X") @ Matrix.Rotation(c, 3, "Z")
    up = n.new("ShaderNodeVectorMath")
    up.operation = "DOT_PRODUCT"
    up.inputs[1].default_value = UP @ (turned @ Vector((0, 1, 0)))
    l.new(coord.outputs["Generated"], up.inputs[0])
    l.new(up.outputs["Value"], ramp.inputs[0])
else:
    l.new(split.outputs[2], ramp.inputs[0])
top = linear(hexed(job.get("sky", "3fa9ff")))
low = linear(hexed(job.get("horizon", "c9ecff")))
ramp.color_ramp.elements[0].color = (*low, 1)
ramp.color_ramp.elements[1].color = (*top, 1)
ramp.color_ramp.elements[1].position = 0.45
# Stars, the moon and clouds as the game draws them, on what one sees of the sky.
painted = ramp.outputs[0]


def math_(way_, a, b=None, clamp=False):
    node = n.new("ShaderNodeMath")
    node.operation, node.use_clamp = way_, clamp
    for slot, v in enumerate((a, b)):
        if v is None:
            continue
        if isinstance(v, (int, float)):
            node.inputs[slot].default_value = v
        else:
            l.new(v, node.inputs[slot])
    return node.outputs[0]


def laid(amount, color):
    """Another colour over the sky, by an amount from 0 to 1."""
    global painted
    node = n.new("ShaderNodeMix")
    node.data_type = "RGBA"
    l.new(amount, node.inputs[0])
    l.new(painted, node.inputs[6])
    if isinstance(color, tuple):
        node.inputs[7].default_value = color
    else:
        l.new(color, node.inputs[7])
    painted = node.outputs[2]


high = math_("MULTIPLY", math_("SUBTRACT", split.outputs[2], 0.04), 5, True)
if job.get("stars"):
    cells = n.new("ShaderNodeTexVoronoi")
    cells.inputs["Scale"].default_value = 90
    l.new(coord.outputs["Generated"], cells.inputs["Vector"])
    dots = math_("MULTIPLY", math_("SUBTRACT", 0.075, cells.outputs["Distance"]), 22, True)
    laid(math_("MULTIPLY", math_("MULTIPLY", dots, high), 0.8), (0.5, 0.55, 0.7, 1))
    toward = (UP @ Vector(job.get("sun", [0.5, 0.8, -0.45]))).normalized()
    facing = n.new("ShaderNodeVectorMath")
    facing.operation = "DOT_PRODUCT"
    facing.inputs[1].default_value = toward
    l.new(coord.outputs["Generated"], facing.inputs[0])
    laid(math_("MULTIPLY", math_("POWER", math_("MAXIMUM", facing.outputs["Value"], 0), 160), 0.3), (0.3, 0.35, 0.48, 1))
    laid(math_("MULTIPLY", math_("SUBTRACT", facing.outputs["Value"], 0.9984), 3000, True), (0.75, 0.78, 0.82, 1))
lid = job.get("clouds")
if lid and lid["cover"] > 0.02 and lid["much"] > 0.02:
    # A layer far above: the place where the look meets it, so clouds shrink to the edge.
    over = math_("MAXIMUM", math_("ADD", split.outputs[2], 0.09), 0.02)
    meets = n.new("ShaderNodeCombineXYZ")
    l.new(math_("DIVIDE", split.outputs[0], over), meets.inputs[0])
    l.new(math_("DIVIDE", split.outputs[1], over), meets.inputs[1])
    folds = n.new("ShaderNodeTexNoise")
    folds.inputs["Scale"].default_value, folds.inputs["Detail"].default_value, folds.inputs["Roughness"].default_value = 0.85, 7, 0.56
    l.new(meets.outputs[0], folds.inputs["Vector"])
    # The noise lies around 0.5, half a cover shows about half of it.
    much = math_("MULTIPLY", math_("SUBTRACT", folds.outputs[0], 0.72 - 0.45 * lid["cover"]), 6, True)
    edge = math_("MULTIPLY", math_("MULTIPLY", much, high), lid["much"], True)
    # Thick places are darker below, thin rims catch the light.
    dark = linear(hexed(lid["color"]))
    shade_ = n.new("ShaderNodeMix")
    shade_.data_type = "RGBA"
    l.new(much, shade_.inputs[0])
    shade_.inputs[6].default_value = (*dark[:3], 1)
    shade_.inputs[7].default_value = (*[v * 0.62 for v in dark[:3]], 1)
    laid(edge, shade_.outputs[2])
# What the sky throws into shadows is nearly grey in the game (OutdoorAmbient), only
# whoever looks up sees it blue.
seen, pale, picked = n.new("ShaderNodeLightPath"), n.new("ShaderNodeMix"), n.new("ShaderNodeMix")
pale.data_type = picked.data_type = "RGBA"
grey = n.new("ShaderNodeRGBToBW")
l.new(ramp.outputs[0], grey.inputs[0])
pale.inputs[0].default_value = 0.65
l.new(ramp.outputs[0], pale.inputs[6])
l.new(grey.outputs[0], pale.inputs[7])
l.new(seen.outputs["Is Diffuse Ray"], picked.inputs[0])
l.new(painted, picked.inputs[6])
if job.get("fill"):
    strength = max(0.01, job.get("ambient", 0.85))
    picked.inputs[7].default_value = (*[v / strength for v in linear(hexed(job["fill"]))[:3]], 1)
else:
    l.new(pale.outputs[2], picked.inputs[7])
l.new(picked.outputs[2], back.inputs[0])
scene.world = sky
scene.render.engine = "CYCLES"
scene.cycles.samples = job.get("samples", 32)
scene.cycles.use_denoising = True
scene.cycles.max_bounces = job.get("bounces", 4)
if job.get("inside"):
    # Rooms are never darker than the game's own light for them, however far the window.
    scene.cycles.use_fast_gi = True
    scene.cycles.fast_gi_method = "REPLACE"
    scene.cycles.ao_bounces_render = 1
    sky.light_settings.distance = 14
    sky.light_settings.ao_factor = job["inside"] * job.get("indoors", 2)
scene.view_settings.view_transform = "Standard"
scene.render.resolution_x, scene.render.resolution_y = job.get("size", [1280, 720])
scene.render.image_settings.file_format = "PNG"
if job.get("save"):
    # The finished place for scripts/film-scene.py.
    bpy.ops.wm.save_as_mainfile(filepath=job["save"])
camera = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
camera.data.clip_end = 16000
scene.collection.objects.link(camera)
scene.camera = camera
for shot in job["shots"]:
    eye, at = UP @ Vector(shot["eye"]), UP @ Vector(shot["at"])
    camera.location = eye
    camera.rotation_euler = (at - eye).to_track_quat("-Z", "Y").to_euler()
    camera.data.sensor_fit = "VERTICAL"
    camera.data.angle = math.radians(shot.get("fov", 60))
    scene.render.filepath = shot["out"]
    bpy.ops.render.render(write_still=True)
