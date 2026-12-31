"""Single 3D objects with a transparent background for the motion graphics of "Cake Street".
python toys.py <out dir> [name,name]   env PX (1000), SMP (32). Same helpers and materials as cake.py."""
import os
import sys

ONLY = sys.argv[2].split(",") if len(sys.argv) > 2 else None
sys.argv = [sys.argv[0], sys.argv[1]]
_c = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "cake.py")).read()
exec(_c[:_c.index("# ------------------------------------------------------------------ times")])
TOY = {}
M = lambda c, r=0.55, e=0.0, me=0.0: mat(c, r, e, me)
GRASS, GRASS2, SOIL, STEEL, TYRE, BLACK = M("#78cf6f", 0.85), M("#5fb85a", 0.85), M("#a9744a", 0.9), M("#c9ced8", 0.35, 0, 0.6), M("#2a2d35", 0.7), M("#1d1a22", 0.35)
R = math.pi / 2


def toy(name, az=28, el=17):
    g = empty()
    TOY[name] = (g, az, el)
    return g


def tile(g, w=4.0, d=3.0, stripes=True):
    box((w, d, 0.7), (0, 0, -0.45), SOIL, g, 0.16, 5)
    n = 5
    for i in range(n):
        box((w / n + 0.02, d + 0.08, 0.22), (-w / 2 + w / n * (i + 0.5), 0, 0), GRASS if i % 2 or not stripes else GRASS2, g, 0.06, 4)


def eyes(g, x, y, z, dx=0.0, dy=0.3, r=0.1, rot=(R, 0, 0)):
    for s in (-1, 1):
        cyl(r * 1.5, 0.05, (x + s * dx, y + s * dy, z), WHITE, g, rot, bevel=0.01, seg=20)


def wheel(g, x, y, z, r=0.42, w=0.3):
    cyl(r, w, (x, y, z), TYRE, g, (R, 0, 0), bevel=0.07, seg=28)
    cyl(r * 0.5, w + 0.06, (x, y, z), STEEL, g, (R, 0, 0), bevel=0.03, seg=20)


# lawn with a mower
g = toy("lawn", 30, 24)
tile(g)
m_ = empty((0.55, -0.1, 0.12), g)
box((1.35, 0.95, 0.34), (0, 0, 0.34), M("#ff5a4d", 0.35), m_, 0.12, 5)
box((0.6, 0.55, 0.34), (0.1, 0, 0.66), M("#33363f", 0.45), m_, 0.09, 4)
cyl(0.16, 0.16, (0.1, 0, 0.9), STEEL, m_)
for x in (-0.48, 0.48):
    for y in (-0.5, 0.5):
        wheel(m_, x, y, 0.2, 0.22, 0.16)
for y in (-0.34, 0.34):
    cyl(0.045, 1.75, (-1.1, y, 1.05), STEEL, m_, (0, -0.86, 0), seg=14)
cyl(0.075, 0.95, (-1.76, 0, 1.62), M("#33363f", 0.6), m_, (R, 0, 0), seg=16)
# the dinosaur that sits under the grass
g = toy("dino", -32, 12)
D, D2, DB = M("#4fc27e", 0.55), M("#39a466", 0.55), M("#fff0c9", 0.6)
box((1.5, 1.15, 1.7), (0.1, 0, 1.75), D, g, 0.3, 6)
box((0.5, 0.86, 1.3), (-0.52, 0, 1.6), DB, g, 0.2, 5)
box((0.85, 0.8, 1.0), (-0.2, 0, 2.6), D, g, 0.2, 5)
h_ = empty((-0.45, 0, 3.0), g)
box((1.75, 1.1, 0.72), (-0.35, 0, 0.36), D, h_, 0.2, 5)
box((1.25, 0.98, 0.3), (-0.5, 0, -0.2), D2, h_, 0.1, 4)
box((0.9, 1.0, 0.5), (0.1, 0, 0.72), D, h_, 0.18, 5)
for i in range(5):
    for y in (-0.42, 0.42):
        box((0.13, 0.12, 0.2), (-1.08 + 0.24 * i, y, -0.02), WHITE, h_, 0.04, 3)
for y in (-0.51, 0.51):
    cyl(0.17, 0.05, (0.05, y, 0.74), WHITE, h_, (R, 0, 0), bevel=0.015, seg=22)
    cyl(0.09, 0.07, (0.02, y * 1.02, 0.74), BLACK, h_, (R, 0, 0), bevel=0.01, seg=18)
for y in (-0.3, 0.3):
    box((0.12, 0.14, 0.05), (-1.2, y, 0.62), D2, h_, 0.02)
for y in (-0.5, 0.5):
    box((0.78, 0.5, 1.0), (0.25, y, 0.62), D, g, 0.18, 5)
    box((0.95, 0.52, 0.3), (0.08, y, 0.15), D2, g, 0.12, 4)
    box((0.55, 0.22, 0.22), (-0.78, y * 1.08, 1.95), D2, g, 0.08, 4)
for i, (x, z, s) in enumerate(((1.0, 1.35, 0.95), (1.6, 1.05, 0.72), (2.12, 0.85, 0.5), (2.5, 0.75, 0.32))):
    box((0.85, s, s), (x, 0, z), D, g, s * 0.24, 5)
for x, z, s in ((0.8, 2.42, 0.36), (0.2, 3.05, 0.36), (0.1, 3.72, 0.34), (1.05, 1.84, 0.32), (1.6, 1.42, 0.26), (2.12, 1.1, 0.2)):
    box((s, 0.16, s), (x, 0, z), M("#ffb53d", 0.5), g, 0.05, 3).rotation_euler = (0, 0.78, 0)
# car and the robot it turns into (same red, same wheels)
CR, CD, GLASS = M("#ff5147", 0.28), M("#d23a34", 0.35), M("#9fd8ff", 0.15)
g = toy("car", -34, 18)
box((3.6, 1.65, 0.72), (0, 0, 0.82), CR, g, 0.2, 6)
box((1.95, 1.45, 0.75), (0.15, 0, 1.5), CR, g, 0.24, 6, 0.8)
box((1.5, 1.5, 0.42), (0.15, 0, 1.52), GLASS, g, 0.1, 4)
box((1.98, 1.0, 0.4), (0.15, 0, 1.52), GLASS, g, 0.1, 4)
for x in (-1.12, 1.12):
    for y in (-0.8, 0.8):
        wheel(g, x, y, 0.45, 0.45, 0.28)
for y in (-0.52, 0.52):
    cyl(0.17, 0.08, (-1.82, y, 0.95), M("#fff3b0", 0.3, 0.8), g, (0, R, 0), bevel=0.02, seg=22)
box((0.12, 1.5, 0.2), (-1.84, 0, 0.6), STEEL, g, 0.05)
for i, (x, y, z, r_) in enumerate(((-1.0, -0.95, 1.25, 0.24), (-0.6, -1.0, 1.02, 0.17), (0.9, -0.95, 1.3, 0.28), (1.35, -0.92, 1.05, 0.18), (0.3, -0.8, 2.0, 0.26), (-0.25, -0.7, 2.02, 0.2), (0.75, -0.6, 2.02, 0.18))):
    cyl(r_, r_ * 1.4, (x, y, z), M("#f4fbff", 0.25), g, (R, 0, 0), bevel=r_ * 0.62, seg=22)
g = toy("robot", 24, 12)
box((1.7, 1.05, 1.5), (0, 0, 2.5), CR, g, 0.16, 5)
box((1.2, 0.12, 0.5), (0, -0.53, 2.75), GLASS, g, 0.06, 4)
for x in (-0.55, 0.55):
    cyl(0.16, 0.1, (x, -0.55, 2.2), M("#fff3b0", 0.3, 0.8), g, (R, 0, 0), bevel=0.02, seg=22)
box((1.2, 0.9, 0.32), (0, 0, 1.62), M("#33363f", 0.45), g, 0.09, 4)
box((1.02, 0.86, 0.82), (0, 0, 3.78), CD, g, 0.16, 5)
box((0.84, 0.1, 0.34), (0, -0.43, 3.84), BLACK, g, 0.07, 4)
for x in (-0.2, 0.2):
    cyl(0.1, 0.06, (x, -0.49, 3.84), M("#8ff0ff", 0.3, 2.2), g, (R, 0, 0), bevel=0.01, seg=18)
for x in (-0.62, 0.62):
    cyl(0.05, 0.5, (x * 0.8, 0, 4.35), STEEL, g, seg=12)
    cyl(0.1, 0.12, (x * 0.8, 0, 4.62), M("#ffcf3f", 0.4), g, seg=16)
for s in (-1, 1):
    wheel(g, s * 1.12, 0, 3.02, 0.42, 0.36)
    a_ = empty((s * 1.15, 0, 2.9), g)
    a_.rotation_euler = (0, -s * (0.35 if s > 0 else 2.45), 0)
    box((0.46, 0.5, 1.0), (0, 0, -0.62), STEEL, a_, 0.1, 4)
    box((0.6, 0.62, 0.72), (0, 0, -1.36), CR, a_, 0.14, 5)
    box((0.52, 0.6, 0.95), (s * 0.42, 0, 1.0), STEEL, g, 0.1, 4)
    box((0.78, 1.15, 0.5), (s * 0.45, -0.12, 0.27), CR, g, 0.14, 5)
# dog and bus
F, F2 = M("#d9954f", 0.7), M("#8a5327", 0.7)
g = toy("dog", -38, 12)
box((1.9, 0.95, 0.9), (0.25, 0, 1.2), F, g, 0.24, 6)
h_ = empty((-0.85, 0, 1.95), g)
box((1.0, 1.0, 0.92), (0, 0, 0.1), F, h_, 0.24, 6)
box((0.5, 0.6, 0.42), (-0.62, 0, -0.08), M("#fff0d9", 0.7), h_, 0.14, 5)
box((0.16, 0.26, 0.17), (-0.88, 0, 0.08), BLACK, h_, 0.05, 4)
for y in (-0.27, 0.27):
    cyl(0.1, 0.06, (-0.51, y, 0.25), BLACK, h_, (0, R, 0), bevel=0.02, seg=18)
    box((0.42, 0.2, 0.72), (0.1, y * 2.05, 0.12), F2, h_, 0.09, 4).rotation_euler = (-0.18 if y > 0 else 0.18, 0, 0)
box((0.08, 0.2, 0.26), (-0.86, 0, -0.32), M("#ff7f93", 0.4), h_, 0.03)
box((0.24, 1.04, 0.2), (-0.48, 0, 1.42), RED, g, 0.06, 4)
cyl(0.12, 0.08, (-0.66, 0, 1.28), GOLD, g, (0, R, 0), seg=18)
for x in (-0.42, 0.92):
    for y in (-0.3, 0.3):
        box((0.34, 0.32, 0.85), (x, y, 0.42), F, g, 0.1, 4)
        box((0.42, 0.34, 0.2), (x - 0.05, y, 0.1), M("#fff0d9", 0.7), g, 0.07, 4)
t_ = box((0.24, 0.24, 0.9), (1.35, 0, 1.75), F, g, 0.1, 4)
t_.rotation_euler = (0, 0.6, 0)
g = toy("bus", -34, 13)
Y = M("#ffc72e", 0.35)
box((5.4, 1.9, 1.9), (0, 0, 1.55), Y, g, 0.24, 6)
box((5.42, 1.94, 0.18), (0, 0, 1.18), M("#33363f", 0.5), g, 0.05)
for i in range(5):
    box((0.76, 1.96, 0.66), (-1.75 + 0.92 * i, 0, 1.92), GLASS, g, 0.1, 4)
box((5.44, 1.5, 0.75), (0, 0, 1.88), GLASS, g, 0.1, 4)
for x in (-1.75, 1.7):
    for y in (-0.92, 0.92):
        wheel(g, x, y, 0.55, 0.55, 0.26)
for y in (-0.62, 0.62):
    cyl(0.16, 0.08, (-2.71, y, 0.92), M("#fff3b0", 0.3, 0.8), g, (0, R, 0), bevel=0.02, seg=22)
# seed in a pot, rocket
g = toy("seed", 20, 18)
cyl(0.72, 1.15, (0, 0, 0.6), M("#e8794a", 0.6), g, r2=0.95, bevel=0.06, seg=36)
cyl(1.06, 0.34, (0, 0, 1.2), M("#f08a58", 0.6), g, bevel=0.07, seg=36)
cyl(0.88, 0.1, (0, 0, 1.36), M("#6b4329", 0.95), g, bevel=0.03, seg=30)
cyl(0.07, 0.8, (0, 0, 1.75), M("#4fae4a", 0.6), g, seg=14)
for s in (-1, 1):
    box((0.72, 0.12, 0.42), (s * 0.36, 0, 2.2), M("#63c95c", 0.5), g, 0.055, 5).rotation_euler = (0, -s * 0.5, 0)
g = toy("rocket", 20, 8)
W_ = M("#f7f8fb", 0.35)
cyl(0.8, 2.5, (0, 0, 2.3), W_, g, bevel=0.1, seg=40)
cyl(0.8, 0.8, (0, 0, 3.93), RED, g, r2=0.5, bevel=0.05, seg=40)
cyl(0.5, 0.75, (0, 0, 4.66), RED, g, r2=0.1, bevel=0.05, seg=40)
cyl(0.84, 0.2, (0, 0, 1.35), RED, g, bevel=0.05, seg=40)
cyl(0.42, 0.16, (0, -0.76, 2.85), STEEL, g, (R, 0, 0), bevel=0.05, seg=30)
cyl(0.3, 0.2, (0, -0.78, 2.85), GLASS, g, (R, 0, 0), bevel=0.05, seg=30)
for i in range(4):
    e_ = empty((0, 0, 0), g)
    e_.rotation_euler = (0, 0, i * R + 0.6)
    box((0.85, 0.16, 1.0), (1.05, 0, 1.15), RED, e_, 0.06, 4).rotation_euler = (0, 0.42, 0)
cyl(0.42, 0.34, (0, 0, 0.92), M("#4a4f5a", 0.4, 0, 0.5), g, r2=0.6, bevel=0.03, seg=30)
for r_, h2, z, c_ in ((0.5, 1.0, 0.25, "#ff8a1f"), (0.32, 0.75, 0.32, "#ffd84a")):
    cyl(0.07, h2, (0, 0, z), M(c_, 0.5, 1.4), g, r2=r_, bevel=0.03, seg=28)
# hole with a shovel, candy world
g = toy("hole", 26, 30)
tile(g, 3.6, 3.0, False)
cyl(1.02, 0.1, (-0.35, -0.1, 0.09), M("#8a5a38", 0.95), g, bevel=0.03, seg=40)
cyl(0.84, 0.1, (-0.35, -0.1, 0.11), M("#2c1b14", 1.0), g, bevel=0.02, seg=40)
for x, y, s in ((1.15, 0.7, 0.62), (0.85, 0.98, 0.42), (1.38, 0.28, 0.38)):
    box((s, s, s * 0.7), (x, y, 0.28), SOIL, g, 0.16, 5).rotation_euler = (0, 0, x * 3)
sh = empty((0.95, -0.45, 0.1), g)
sh.rotation_euler = (0.12, 0.32, 0.5)
cyl(0.075, 1.7, (0, 0, 1.25), M("#c98a4b", 0.6), sh, seg=16)
box((0.62, 0.1, 0.75), (0, 0, 0.28), STEEL, sh, 0.045, 4)
box((0.56, 0.12, 0.14), (0, 0, 2.12), RED, sh, 0.05, 4)
g = toy("candy", 22, 20)
cyl(2.1, 0.5, (0, 0, -0.3), CREAM, g, bevel=0.16, seg=50)
cyl(2.16, 0.3, (0, 0, 0.0), PINK, g, bevel=0.12, seg=50)
for x, y, k, c_ in ((-1.0, 0.6, 1.25, 1), (0.95, 0.75, 1.05, 2), (0.1, 1.2, 1.5, 3)):
    l_ = lolly(x, y, k, c_)
    l_.parent, l_.location = g, (x, y, 0.1)
for i, (x, y, c_) in enumerate(((-0.9, -0.95, "#7fe0c0"), (0.0, -1.25, "#ffd84a"), (1.0, -0.85, "#8fa8ff"), (1.45, 0.0, "#ff9d6b"), (-1.55, -0.2, "#ff5f8f"))):
    cyl(0.36, 0.55, (x, y, 0.3), M(c_, 0.35), g, bevel=0.24, seg=30)
for s, z in ((0.85, 0.42), (0.6, 0.9), (0.34, 1.3)):
    cyl(s * 0.72, 0.52, (0.05, -0.1, z), WHITE, g, bevel=0.22, seg=34)
# an empty map, an egg, friends
g = toy("land", 30, 24)
box((5.0, 4.0, 0.8), (0, 0, -0.5), SOIL, g, 0.2, 5)
box((5.08, 4.08, 0.3), (0, 0, 0), GRASS, g, 0.12, 5)


def egg_(m, parent, loc, k=1.0):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=40, radius=1)
    for v in bm.verts:
        z = v.co.z
        f_ = 1 - 0.16 * z - 0.05 * z * z
        v.co = Vector((v.co.x * f_ * k, v.co.y * f_ * k, z * 1.3 * k))
    return put(("egg", k), lambda: bm, m, loc, parent)


g = toy("egg", 20, 10)
egg_(M("#ffe9d2", 0.5), g, (0, 0, 1.3))
for i in range(1, 5):
    d_ = guy(i, 0.4)
    d_["arms"][1].rotation_euler = (0, -2.6 if i % 2 else -0.2, 0)
    d_["arms"][0].rotation_euler = (0, 2.6 if i % 2 == 0 else 0.2, 0)
    TOY[f"kid{i}"] = (d_["g"], 14 if i % 2 else -14, 8)
# the game's own things
for name, k, win, s in (("cake", "berry", 0, 1), ("house", "berry", 1, 1), ("tower", "choco", 1, 1), ("castle", "castle", 1, 1), ("cake2", "choco", 0, 1), ("cake3", "castle", 0, 1)):
    h = cake(k, {"berry": 3, "choco": 5, "castle": 8}[k])
    if not win:
        for o in h["x"]:
            o.scale = (0.001,) * 3
    TOY[name] = (h["g"], 26, 15)
TOY["bakery"] = (BAK, 20, 14)
TOY["coin"] = (coin(None, r=1.0), 24, 8)
CHEF["g"].location = (0, 0, 0)
CHEF["arms"][0].rotation_euler = (0, 2.5, 0)
TOY["chef"] = (CHEF["g"], 16, 8)

cam_d = bpy.data.cameras.new("cam")
cam = bpy.data.objects.new("cam", cam_d)
sc.collection.objects.link(cam)
sc.camera, cam_d.lens = cam, 85
light((-8, -9, 13), 7, 1500, (0, 0, 1.5), (1, 0.96, 0.91))
light((10, -8, 7), 8, 420, (0, 0, 1.5), (0.93, 0.95, 1))
light((2, 9, 9), 6, 420, (0, 0, 2), (1, 1, 1))
w = bpy.data.worlds.new("w")
sc.world, w.use_nodes = w, True
w.node_tree.nodes["Background"].inputs[0].default_value, w.node_tree.nodes["Background"].inputs[1].default_value = (1, 0.98, 0.98, 1), 0.5
r = sc.render
r.engine, r.film_transparent = "CYCLES", True
r.resolution_x = r.resolution_y = int(os.environ.get("PX", 1000))
r.image_settings.file_format, r.image_settings.color_mode = "PNG", "RGBA"
if os.environ.get("THREADS"):
    r.threads_mode, r.threads = "FIXED", int(os.environ["THREADS"])
sc.view_settings.view_transform = "Standard"
sc.cycles.samples, sc.cycles.use_denoising, sc.cycles.max_bounces = int(os.environ.get("SMP", 32)), True, 4


def tree_of(o):
    return [o] + [x for c in o.children for x in tree_of(c)]


ALLO = [o for o in sc.objects if o.type in ("MESH", "FONT")]
os.makedirs(OUT, exist_ok=True)
for n in ONLY or TOY:
    root, az, el = TOY[n]
    keep = set(tree_of(root))
    for o in ALLO:
        o.hide_render = o not in keep
    root.location = (0, 0, 0)
    bpy.context.view_layer.update()
    P = [o.matrix_world @ Vector(c) for o in keep if o.type == "MESH" for c in o.bound_box if max(o.matrix_world.to_scale()) > 0.01]
    a, e = math.radians(az), math.radians(el)
    d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    rt, up = Vector((math.cos(a), math.sin(a), 0)), Vector((0, 0, 0))
    up = d.cross(rt)
    us, vs = [p.dot(rt) for p in P], [p.dot(up) for p in P]
    size = max(max(us) - min(us), max(vs) - min(vs)) * 1.12
    c = rt * (max(us) + min(us)) / 2 + up * (max(vs) + min(vs)) / 2 + d * (sum(p.dot(d) for p in P) / len(P))
    cam.location = c + d * (size * 85 / 36 * 1.02)
    cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
    r.filepath = os.path.join(OUT, n + ".png")
    bpy.ops.render.render(write_still=True)
    print("TOY", n, flush=True)
