"""Films scenes of a game. A Blender preview, never a Roblox recording.

python3 scripts/film-scene.py <models.json> <frames.json> <outdir> <from> <to> <step> <width> <samples>

Models are unpacked figures (bones, meshes), frames come from scripts/scene-frames.luau.
Everything stands where the game would put it: the same poses, blocks and camera.
"""

import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from show import *

book = json.load(open(sys.argv[1]))
film = json.load(open(sys.argv[2]))
out = sys.argv[3]
lo, hi, step, W, samples = map(int, sys.argv[4:9])
os.makedirs(out, exist_ok=True)
H = W * 9 // 16
# The place around it: {"day": …, "low": …, "ground": …, "things": […]}
site = film.get("site", {})
scene = stage({"size": [W, H], "samples": samples, "ground": None if site.get("place") else site.get("ground", "4cc936"), "sunny": 3.4, "ambient": 0.75})
scene.render.use_persistent_data = True
scene.cycles.transparent_max_bounces = 40
scene.cycles.max_bounces = 3
scene.render.threads_mode = "FIXED"
scene.render.threads = int(os.environ.get("T", "4"))
for thing in site.get("things", []):
    place(book, thing, scene)
sun = scene.objects["Sun"]
# "place": the real map from scripts/look.py. The stage stands in it at "at", turned by "turn".
real = site.get("place")
walls = set()
if real:
    stand = film.get("stage", {})
    # The game turns a stage around the up axis like every part.
    back_home = (UP @ frame_of([*stand.get("at", [0, 0, 0]), 0, stand.get("turn", 0), 0])).inverted()
    with bpy.data.libraries.load(real) as (has, wants):
        wants.objects = [k for k in has.objects if k not in ("Sun", "Camera")]
    for o in wants.objects:
        # What was just loaded only knows its own place, its place in the world comes later.
        o.matrix_world = UP @ back_home @ o.matrix_basis
        scene.collection.objects.link(o)
        walls.add(o.name)


def clear_view(eye, to):
    """No wall stands in the picture, like in the game: the camera comes in front of it."""
    a, b = UP @ Vector(to), UP @ Vector(eye)
    way, start, tries = b - a, a.copy(), 0
    while tries < 12:
        hit, at, _, _, o, _ = scene.ray_cast(bpy.context.evaluated_depsgraph_get(), start, way.normalized(), distance=(b - start).length)
        if not hit:
            return eye
        if o.name in walls:
            v = UP.inverted() @ (a + (at - a) * 0.92)
            return [v.x, v.y, v.z]
        start, tries = at + way.normalized() * 0.02, tries + 1
    return eye


sky = scene.world.node_tree.nodes
ramp = next(n for n in sky if n.type == "VALTORGB")
back = sky["Background"]
rgbl = lambda h: linear(hexed(h))
figures, bits, lamps, paints = {}, [], [], {}


def unit(form):
    k = "Unit " + form
    if k not in bpy.data.meshes:
        import bmesh

        bm = bmesh.new()
        if form == "ball":
            bmesh.ops.create_icosphere(bm, subdivisions=3, radius=0.5)
        elif form == "can":
            bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=0.5, radius2=0.5, depth=1)
            bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, "X"))
        else:
            bmesh.ops.create_cube(bm, size=1)
        m = bpy.data.meshes.new(k)
        bm.to_mesh(m)
        bm.free()
        for f in m.polygons:
            f.use_smooth = form == "ball"
        m.materials.append(None)
    return bpy.data.meshes[k]


def paint(color, clear, glow):
    k = (color, round(clear * 12) / 12, glow)
    if k not in paints:
        m = bpy.data.materials.new("Bit")
        m.use_nodes = True
        n = m.node_tree.nodes
        body = n["Principled BSDF"]
        c = (*rgbl(color), 1)
        body.inputs["Base Color"].default_value = c
        body.inputs["Roughness"].default_value = 0.45
        if glow:
            body.inputs["Emission Color"].default_value = c
            body.inputs["Emission Strength"].default_value = 1.7
        body.inputs["Alpha"].default_value = 1 - k[1]
        paints[k] = m
    return paints[k]


def soft(a, r):
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), dtype=np.float32) / 255


def finish(path, f):
    a = np.asarray(Image.open(path).convert("RGB"), dtype=np.float32) / 255
    h, w = a.shape[:2]
    # Neon glows in the game as well (Bloom).
    hot = np.clip((a - 0.74) / 0.26, 0, 1) * a
    a = 1 - (1 - a) * (1 - 0.4 * soft(hot, w / 160)) * (1 - 0.35 * soft(hot, w / 45))
    if real:
        a = np.clip(a * (1 + 0.12 * f["dark"]) - 0.42 * f["dark"], 0, 1)
    a = a + (np.array(hexed(f["flashColor"])) - a) * min(0.9, f["flash"]) * 0.85
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    for x in f["words"]:
        cy, size = {"top": (0.17, 0.115), "small": (0.29, 0.055)}.get(x["place"], (0.86, 0.055))
        size = int(h * size * min(1.3, x["k"]))
        if size > 3:
            font = ImageFont.truetype(os.environ["FONTS"] + f"/{site.get('font', 'FredokaOne')}.woff2", size)
            s = max(2, int(size * 0.12))
            for dy, fill in ((s * 0.7, "#120a2a"), (0, "#" + x["color"])):
                d.text((w / 2, h * cy + dy), x["text"], font=font, fill=fill, anchor="mm", stroke_width=s, stroke_fill="#120a2a")
    im.save(path)


for n in range(lo, min(hi, len(film["frames"])), step):
    path = f"{out}/{n:04d}.png"
    if os.path.exists(path):
        continue
    f = film["frames"][n]
    seen = set()
    for a in f["actors"]:
        if not a["shown"] or a["model"] not in book:
            continue
        m = book[a["model"]]
        p = a.get("pose") or {"root": [0, 0, 0, 0, 0, 0, 1], "wide": 1, "tall": 1, "bones": {}}
        r, k = p["root"], a["scale"]
        base = frame_of([*a["at"], 0, a["turn"], a["roll"]]) @ frame_of([r[0] * k, r[1] * k, r[2] * k, r[3], r[4], r[5]])
        k *= r[6]
        base = base @ Matrix.Diagonal((k * p["wide"], k * p["tall"], k * p["wide"], 1))
        turns = p["bones"] if isinstance(p["bones"], dict) else {}
        bones = world_of(m, {b: [*v[:6], *[v[6] if len(v) > 6 else 1] * 3] for b, v in turns.items()})
        for i, d in enumerate(m["meshes"]):
            key = f"{a['who']} {i}"
            if key not in figures:
                figures[key] = bpy.data.objects.new(key, mesh_of(f"{a['model']} {i}", d))
                scene.collection.objects.link(figures[key])
            figures[key].matrix_world = UP @ base @ bones[d["bone"]]
            seen.add(key)
    for key, o in figures.items():
        o.hide_render = key not in seen
    for i, b in enumerate(f["bits"]):
        if i == len(bits):
            bits.append(bpy.data.objects.new("Bit", unit("block")))
            scene.collection.objects.link(bits[i])
        o = bits[i]
        o.data = unit(b["form"])
        o.material_slots[0].link = "OBJECT"
        o.material_slots[0].material = paint(b["color"], b["clear"], b["glow"])
        o.visible_shadow = not b["glow"]
        o.matrix_world = UP @ frame_of([*b["at"], *b["turn"], *b["size"]])
        o.hide_render = False
    for o in bits[len(f["bits"]) :]:
        o.hide_render = True
    for l in lamps:
        d = l.data
        bpy.data.objects.remove(l)
        bpy.data.lights.remove(d)
    lamps = []
    if f.get("lamp"):
        l = bpy.data.objects.new("L", bpy.data.lights.new("L", "POINT"))
        # The same measure as the lamps of a place in look.py: brightness 3, range 38.
        l.data.energy = f["lamp"]["power"] * (3 * 38**2 * 0.8 if real else 900)
        l.data.color = rgbl(f["lamp"]["color"])
        l.data.shadow_soft_size = 1.5
        x, y, z = f["lamp"]["at"]
        l.location = (x, -z, y) if real else (x, -(z - 3), y + 1)
        scene.collection.objects.link(l)
        lamps.append(l)
    eye, to = f.get("eye") or [9, 7, -15], f.get("look") or [0, 3, 0]
    s = f["shake"] * 0.12
    to = [v + s * math.sin(n * k) for v, k in zip(to, (2.1, 2.7, 1.7))]
    if real:
        eye = clear_view(eye, to)
    look(scene, {"eye": eye, "at": to, "fov": f["fov"]})
    d = 0 if real else min(1, 1.35 * f["dark"])
    tint = rgbl(f["tint"]) if f["tint"] else np.ones(3) * 0.3
    for i, (day, night) in enumerate((("low", tint * 0.55), ("day", tint * 0.16))):
        c = rgbl(site.get(day, {"low": "c9ecff", "day": "3fa9ff"}[day]))
        ramp.color_ramp.elements[i].color = (*(c * (1 - d) + night * d), 1)
    sun.data.energy = site.get("sunny", 3.4) * (1 - d) + 0.9 * d
    sun.data.color = tuple(np.array([1, 0.95, 0.86]) * (1 - d) + (tint * 0.5 + 0.5) * d)
    back.inputs[1].default_value = site.get("ambient", 0.75) * (1 - d) + 0.9 * d
    scene.render.filepath = path + ".tmp.png"
    bpy.ops.render.render(write_still=True)
    finish(path + ".tmp.png", f)
    os.replace(path + ".tmp.png", path)
