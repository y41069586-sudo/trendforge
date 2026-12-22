"""3D props in the mascot's material language (own geometry), rendered with alpha:
blender -b -P props.py -- <scene> <out dir> <start> <end> [pct] [samples]
scenes
  logo    the Risebrick R: bricks fly in (frames 1-84), then a slow sway loop (85-324)
  claude  cream tile with a clay starburst, slow sway loop (1-240)
  hotel   haunted hotel that builds itself, frames 1-504 (see HOTEL_END, GHOST)
  glow    a gray level that gets better step by step (1-406, 30 fps)
  kill    floating game islands for "5 mistakes" (kill_scene.py, SITE env, 30 fps)
  plan    the same hotel as an open clay model: rooms, story, scares (1-246)
  moon    "pizza tycoon on the moon" diorama that builds itself (frames = video time, 60 fps)
With <out dir> = --track the moon scene renders nothing and writes <start> as JSON:
per frame the projected outline boxes (blueprint lines) and label anchors."""
import bpy, bmesh, json, math, os, random, sys
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
SCENE, OUT = argv[0], argv[1]
FPS = 60

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = FPS


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


_m = {}


def mat(hexc, rough=0.45, emit=0.0):
    k = (hexc, rough, emit)
    if k not in _m:
        m = bpy.data.materials.new(hexc)
        m.use_nodes = True
        p = m.node_tree.nodes["Principled BSDF"]
        p.inputs["Base Color"].default_value = (*srgb(hexc), 1)
        p.inputs["Roughness"].default_value = rough
        if emit:
            p.inputs["Emission Color"].default_value = (*srgb(hexc), 1)
            p.inputs["Emission Strength"].default_value = emit
        _m[k] = m
    return _m[k]


def empty(name, loc=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None)
    sc.collection.objects.link(e)
    e.parent = parent
    e.location = loc
    return e


def obj(name, bm, m, loc=(0, 0, 0), parent=None, smooth=True, bevel=0.0, seg=3):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o)
    me.materials.append(m)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    if bevel:
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments, b.limit_method = bevel, seg, "ANGLE"
        w = o.modifiers.new("n", "WEIGHTED_NORMAL")
        w.keep_sharp = False
    o.parent = parent
    o.location = loc
    return o


def box(size, loc, m, parent=None, bevel=0.05, name="box", seg=3):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    return obj(name, bm, m, loc, parent, True, min(bevel, min(size) * 0.45), seg)


def cyl(r, h, loc, m, parent=None, rot=(0, 0, 0), r2=None, bevel=0.03, seg=32, name="cyl"):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    o = obj(name, bm, m, loc, parent, True, min(bevel, h * 0.4), 3)
    o.rotation_euler = rot
    return o


def ball(r, loc, m, parent=None, scale=(1, 1, 1)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=36, v_segments=20, radius=r)
    o = obj("ball", bm, m, loc, parent)
    o.scale = scale
    return o


def prism(pts, depth, loc, m, parent=None, bevel=0.05):
    """polygon in the XZ plane, extruded along Y"""
    bm = bmesh.new()
    a = [bm.verts.new((x, -depth / 2, z)) for x, z in pts]
    b = [bm.verts.new((x, depth / 2, z)) for x, z in pts]
    bm.faces.new(a)
    bm.faces.new(list(reversed(b)))
    n = len(pts)
    for i in range(n):
        bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj("prism", bm, m, loc, parent, True, bevel, 4)


def light(name, loc, size, energy, target=(0, 0, 0), color=(1, 1, 1)):
    l = bpy.data.lights.new(name, "AREA")
    l.size, l.energy, l.color = size, energy, color
    o = bpy.data.objects.new(name, l)
    sc.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


cam_d = bpy.data.cameras.new("cam")
cam = bpy.data.objects.new("cam", cam_d)
sc.collection.objects.link(cam)
sc.camera = cam


def look(loc, target, lens):
    cam.location = loc
    cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    cam_d.lens = lens


def key(o, f, **kw):
    for k, v in kw.items():
        setattr(o, k, v)
        o.keyframe_insert(k, frame=f)


def linear(o):
    act = o.animation_data.action
    try:
        curves = act.fcurves
    except AttributeError:
        curves = [c for l in act.layers for s in l.strips for b in s.channelbags for c in b.fcurves]
    for c in curves:
        for k in c.keyframe_points:
            k.interpolation = "LINEAR"


def back(u, s=1.5):
    u -= 1
    return u * u * ((s + 1) * u + s) + 1


def out3(u):
    return 1 - (1 - u) ** 3


# ------------------------------------------------------------------ logo
def scene_logo():
    root = empty("root")
    S = 1 / 100
    G, W = mat("#97ec38", 0.32), mat("#f3f4f6", 0.35)
    D = 0.95
    P = []

    def at(x0, y0, x1, y1):
        return ((x0 + x1) / 2 - 297) * S, (297 - (y0 + y1) / 2) * S, (x1 - x0) * S, (y1 - y0) * S

    for y0, y1 in ((466, 520), (411, 463), (356, 408), (301, 353), (245, 298), (198, 242)):
        x, z, w, h = at(180, y0, 268, y1)
        P.append((box((w, D, h), (0, 0, 0), G, root, 0.07), (x, 0, z)))
    whites = [((371, 466, 460, 520), (440,)), ((322, 411, 412, 463), ()), ((275, 356, 412, 408), (295, 343)), ((371, 301, 460, 353), (440,)), ((275, 245, 412, 298), (295, 343, 391))]
    for r, studs in whites:
        x, z, w, h = at(*r)
        o = box((w, D, h), (0, 0, 0), W, root, 0.07)
        for sx in studs:
            for y in (-0.23, 0.23):
                cyl(0.14, 0.14, ((sx - 297) * S - x, y, h / 2 + 0.06), W, o, bevel=0.03)
        P.append((o, (x, 0, z)))
    head = prism([(-0.9, 0), (0.9, 0), (0, 1.18)], D, (0, 0, 0), G, root, 0.09)
    P.append((head, ((222.5 - 297) * S, 0, (297 - 192) * S)))
    order = [0, 1, 6, 2, 7, 3, 8, 4, 9, 5, 10, 11]
    random.seed(4)
    for n, i in enumerate(order):
        o, home = P[i]
        t0 = 1 + n * 4.2 if i != 11 else 54
        dur = 24 if i != 11 else 20
        ang = random.uniform(0, 6.28)
        off = Vector((math.cos(ang) * 5.5, -2.5, math.sin(ang) * 5.5)) if i != 11 else Vector((0, 0, 5))
        rot = Vector([random.uniform(-2.6, 2.6) for _ in range(3)]) if i != 11 else Vector((0, 0, 3.14))
        key(o, 0, location=Vector(home) + off, rotation_euler=rot, scale=(0.01,) * 3)
        for k in range(int(dur) + 1):
            u = k / dur
            e = back(u, 1.1)
            key(o, t0 + k, location=Vector(home) + off * (1 - e), rotation_euler=rot * (1 - out3(u)), scale=(min(1, 0.2 + u * 2),) * 3)
    for f in range(0, 326):
        a = max(0, f - 84) / 240 * 2 * math.pi
        inn = 1 - out3(min(1, f / 84))
        # the sway starts at rest where the build ends
        key(root, f, rotation_euler=(0.05 * math.sin(a), 0, -0.42 + 0.34 * math.sin(a) + inn * -1.5))
    look((0, -13, 1.5), (0, 0, 0.1), 66)
    light("key", (-5, -7, 7), 5, 1100)
    light("fill", (6, -6, 1), 6, 380)
    light("rim", (4, 5, 5), 3, 900, color=(0.85, 1, 0.6))
    sc.render.resolution_x = sc.render.resolution_y = 800


# ------------------------------------------------------------------ claude tile
def scene_claude():
    root = empty("root")
    box((4.2, 0.9, 4.2), (0, 0, 0), mat("#efeae0", 0.5), root, 0.4, seg=7)
    box((4.2, 0.35, 4.2), (0, 0.42, 0), mat("#d9d1c2", 0.5), root, 0.17, seg=5)
    C = mat("#d97757", 0.4)
    n = 11
    L = (1.38, 1.22, 1.42, 1.25, 1.36, 1.2, 1.4, 1.28, 1.22, 1.4, 1.26)
    for i in range(n):
        a = i / n * 2 * math.pi + 0.12
        l = L[i]
        o = box((0.27, 0.42, l), (math.sin(a) * (l / 2 + 0.05), -0.52, math.cos(a) * (l / 2 + 0.05)), C, root, 0.125, seg=5)
        o.rotation_euler = (0, a, 0)
    cyl(0.4, 0.44, (0, -0.53, 0), C, root, rot=(math.pi / 2, 0, 0), bevel=0.06, seg=64)
    for f in range(0, 242):
        a = f / 240 * 2 * math.pi
        key(root, f, rotation_euler=(0.1 + 0.07 * math.sin(a * 1 + 1), 0, 0.3 + 0.3 * math.sin(a)))
    look((0, -15, 1.0), (0, 0, 0), 70)
    light("key", (-5, -8, 7), 5, 1050)
    light("fill", (6, -7, 0), 6, 420)
    light("rim", (4, 5, 5), 3, 900, color=(1, 0.85, 0.7))
    sc.render.resolution_x = sc.render.resolution_y = 800


# ------------------------------------------------------------------ moon diorama
T0 = 23.6  # video time of frame 1


def fr(t):
    return (t - T0) * FPS + 1


def drop(o, t, h=4.0, dur=0.42, spin=0.0, pop=False):
    """fall from above with a small bounce; pop = scale up in place"""
    home, rot = o.location.copy(), Vector(o.rotation_euler)
    f0 = fr(t)
    n = int(dur * FPS)
    s1 = Vector(o.scale)
    key(o, f0 - 1, scale=(0, 0, 0))
    for k in range(n + 1):
        u = k / n
        if pop:
            key(o, f0 + k, scale=s1 * max(0.001, back(u, 2.4)))
            continue
        if u < 0.6:
            z = h * (1 - (u / 0.6) ** 2)
        else:
            v = (u - 0.6) / 0.4
            z = h * 0.05 * 4 * v * (1 - v)
        key(o, f0 + k, location=home + Vector((0, 0, z)), scale=s1 * min(1, 0.3 + u * 4), rotation_euler=rot + Vector((0, 0, spin * (1 - min(1, u / 0.6)))))


def scene_moon():
    boxes, anchors = [], {}
    rnd = random.Random(11)

    def outline(c, s, t):
        boxes.append((c, s, t))

    # ground: studded moon plate in 4 x 4 tiles
    GREY, GREY2, DARK = mat("#b9bdc9", 0.75), mat("#a3a8b6", 0.75), mat("#8a90a0", 0.8)
    TS = 2.0
    for ix in range(4):
        for iy in range(4):
            c = ((ix - 1.5) * TS, (iy - 1.5) * TS, -0.3)
            g = box((TS - 0.03, TS - 0.03, 0.6), c, GREY if (ix + iy) % 2 else GREY2, None, 0.09)
            for sx in range(4):
                for sy in range(4):
                    cyl(0.13, 0.1, ((sx - 1.5) * 0.5, (sy - 1.5) * 0.5, 0.33), g.data.materials[0], g, bevel=0.02, seg=16)
            drop(g, 25.0 + (ix + (3 - iy)) * 0.075, 5, 0.5)
    outline((0, 0, -0.3), (8, 8, 0.6), 23.95)
    # craters and rocks
    for x, y, r, t in ((-2.9, -2.9, 0.62, 25.75), (3.0, -3.1, 0.42, 25.85), (3.2, 1.0, 0.5, 25.95), (-3.3, 0.2, 0.36, 26.0)):
        g = empty("crater", (x, y, 0.02))
        cyl(r, 0.24, (0, 0, 0.07), DARK, g, r2=r * 0.8, bevel=0.06)
        cyl(r * 0.62, 0.05, (0, 0, 0.19), mat("#5f6575", 0.9), g, bevel=0.01)
        drop(g, t, 0, 0.35, pop=True)
    for x, y, s, t in ((-3.4, 3.2, 0.5, 25.9), (-2.8, 3.5, 0.32, 26.0), (3.5, 3.4, 0.42, 26.05), (1.2, -3.5, 0.22, 26.1)):
        o = ball(s, (x, y, s * 0.5), DARK, None, (1, 0.9, 0.8))
        drop(o, t, 0, 0.35, pop=True)
    anchors["map"] = (-3.0, -2.9, 0.3)

    # shop: brick walls (front open with a counter), 6 courses
    RED, CREAM = mat("#e5402f", 0.4), mat("#fff3dc", 0.45)
    X0, X1, Y0, Y1 = -1.6, 1.6, 0.9, 3.1
    H = 0.36
    t = 25.75
    outline((0, 2.0, 1.1), (3.4, 2.4, 2.2), 24.15)
    for c in range(6):
        cells = []
        off = 0.4 if c % 2 else 0
        x = X0 - off
        while x < X1 - 0.01:
            a, b = max(x, X0), min(x + 0.8, X1)
            if b - a > 0.1:
                cells.append(((a + b) / 2, Y1, b - a, 0.4))
                if c < 2:
                    cells.append(((a + b) / 2, Y0, b - a, 0.4))
            x += 0.8
        for sx in (X0 + 0.0, X1 - 0.0):
            for y in (1.3, 2.0, 2.7):
                cells.append((sx, y, 0.4, 0.68))
        for j, (bx, by, w, d) in enumerate(cells):
            o = box((w - 0.02, d - 0.02, H - 0.02), (bx, by, 0.04 + H * (c + 0.5)), RED if c % 3 != 2 else CREAM, None, 0.035)
            drop(o, t + j * 0.012, 3.2, 0.34)
        t += 0.17
    # counter top, roof, awning
    o = box((3.7, 0.7, 0.12), (0, 0.8, 0.84), CREAM, None, 0.05)
    drop(o, 26.85, 3)
    o = box((3.9, 2.9, 0.22), (0, 2.0, 2.33), mat("#3a4152", 0.5), None, 0.07)
    drop(o, 27.0, 3)
    aw = empty("awning", (0, 0.42, 2.02))
    aw.rotation_euler = (0.5, 0, 0)
    for i in range(8):
        box((0.46, 1.0, 0.1), ((i - 3.5) * 0.46, 0, 0), RED if i % 2 else CREAM, aw, 0.04)
        cyl(0.23, 0.1, ((i - 3.5) * 0.46, -0.5, 0), RED if i % 2 else CREAM, aw, bevel=0.03)
    drop(aw, 27.62, 0, 0.4, pop=True)
    # giant pizza on the roof (sign)
    sign = empty("sign", (0, 1.7, 3.55))
    sign.rotation_euler = (math.radians(80), 0, 0)
    cyl(1.12, 0.26, (0, 0, 0), mat("#d98a35", 0.6), sign, bevel=0.12, seg=48)
    cyl(0.95, 0.1, (0, 0, 0.12), mat("#ffc83d", 0.45), sign, bevel=0.04, seg=48)
    for a, r in ((0.3, 0.55), (1.5, 0.6), (2.6, 0.5), (3.7, 0.62), (4.9, 0.55), (0, 0.0)):
        cyl(0.2, 0.08, (math.cos(a) * r, math.sin(a) * r, 0.18), mat("#d8372a", 0.45), sign, bevel=0.03)
    for a, r in ((0.9, 0.42), (2.1, 0.72), (3.1, 0.35), (4.3, 0.42), (5.6, 0.68)):
        box((0.16, 0.07, 0.05), (math.cos(a) * r, math.sin(a) * r, 0.19), mat("#5fbf3a", 0.5), sign, 0.02).rotation_euler = (0, 0, a * 2)
    drop(sign, 27.72, 0, 0.5, pop=True)
    for f in range(int(fr(28.2)), int(fr(31))):
        key(sign, f, rotation_euler=(math.radians(80), 0, 0.12 * math.sin((f - fr(28.2)) / 60 * 2.6)))
    outline((0, 1.7, 3.55), (2.2, 0.3, 2.2), 24.45)
    anchors["shop"] = (1.1, 1.6, 3.5)

    # conveyor with pizzas (the "scripts" run it), oven and cash box
    BELT, STEEL = mat("#23262e", 0.6), mat("#6d7484", 0.35)
    cv = empty("conveyor", (0.0, -1.35, 0))
    box((5.0, 1.0, 0.3), (0, 0, 0.32), STEEL, cv, 0.08)
    box((4.8, 0.78, 0.08), (0, 0, 0.5), BELT, cv, 0.03)
    for x in (-2.1, 0, 2.1):
        box((0.22, 0.8, 0.2), (x, 0, 0.1), BELT, cv, 0.03)
    drop(cv, 26.6, 3.5)
    outline((0, -1.35, 0.3), (5.0, 1.0, 0.55), 24.3)
    ov = empty("oven", (-2.75, -1.35, 0))
    box((1.2, 1.35, 1.35), (0, 0, 0.7), mat("#7b4bff", 0.4), ov, 0.12)
    box((0.12, 0.95, 0.5), (0.58, 0, 0.72), mat("#ffa23a", 0.5, 3.0), ov, 0.04)
    cyl(0.2, 0.7, (-0.2, 0.2, 1.65), STEEL, ov, bevel=0.04)
    drop(ov, 26.75, 3.5)
    outline((-2.75, -1.35, 0.7), (1.2, 1.35, 1.4), 24.4)
    cb = empty("cash", (2.95, -1.35, 0))
    box((1.0, 1.3, 0.8), (0, 0, 0.42), mat("#2fae5b", 0.4), cb, 0.12)
    box((0.7, 0.16, 0.06), (0, 0, 0.84), mat("#0d3d1f", 0.6), cb, 0.02)
    drop(cb, 26.9, 3.5)
    outline((2.95, -1.35, 0.42), (1.0, 1.3, 0.85), 24.5)
    anchors["scripts"] = (0.0, -1.7, 0.75)
    for n in range(9):
        p = empty("pizza", (-2.3, -1.35, 0.58))
        cyl(0.33, 0.09, (0, 0, 0), mat("#d98a35", 0.6), p, bevel=0.035)
        cyl(0.27, 0.05, (0, 0, 0.04), mat("#ffc83d", 0.45), p, bevel=0.015)
        for a in (0.4, 2.4, 4.5):
            cyl(0.07, 0.04, (math.cos(a) * 0.14, math.sin(a) * 0.14, 0.07), mat("#d8372a", 0.45), p, bevel=0.01, seg=16)
        st, dur = 27.04 + n * 0.42, 2.0
        key(p, fr(st) - 1, scale=(0, 0, 0))
        key(p, fr(st), scale=(1, 1, 1), location=(-2.3, -1.35, 0.6))
        key(p, fr(st + dur), location=(2.5, -1.35, 0.6), scale=(1, 1, 1))
        key(p, fr(st + dur) + 1, scale=(0, 0, 0))
        linear(p)
        # coin pops out of the cash box when a pizza arrives
        if n < 5:
            c = cyl(0.26, 0.09, (2.95, -1.35, 0.9), mat("#ffcf33", 0.25, 0.25), None, (math.pi / 2, 0, 0), bevel=0.03)
            ct = 27.55 + n * 0.42
            key(c, fr(ct) - 1, scale=(0, 0, 0))
            for k in range(31):
                u = k / 30
                key(c, fr(ct) + k, scale=(1 - max(0, u - 0.75) * 4,) * 3, location=(2.95, -1.35, 0.9 + 1.9 * out3(u)), rotation_euler=(math.pi / 2, 0, u * 7))

    # tycoon upgrade pads
    for x, col, t in ((-1.4, "#8df23a", 27.2), (0, "#8df23a", 27.3), (1.4, "#ff5a5a", 27.4)):
        g = empty("pad", (x, -2.85, 0))
        cyl(0.42, 0.12, (0, 0, 0.1), mat("#2b2f3a", 0.5), g, bevel=0.04)
        cyl(0.33, 0.12, (0, 0, 0.16), mat(col, 0.4, 0.8), g, bevel=0.04)
        drop(g, t, 0, 0.35, pop=True)

    # customers: blocky astronauts, each hops in place
    def astro(x, y, rot, col, t):
        g = empty("astro", (x, y, 0.05))
        g.rotation_euler = (0, 0, rot)
        W = mat("#f2f4f8", 0.4)
        for sx in (-0.13, 0.13):
            box((0.22, 0.26, 0.4), (sx, 0, 0.22), mat("#cfd4de", 0.5), g, 0.05)
        box((0.54, 0.34, 0.5), (0, 0, 0.67), W, g, 0.08)
        box((0.3, 0.05, 0.16), (0, -0.18, 0.72), mat(col, 0.4, 0.3), g, 0.02)
        for sx in (-0.36, 0.36):
            box((0.17, 0.24, 0.46), (sx, 0, 0.68), mat(col, 0.45), g, 0.05)
        box((0.52, 0.5, 0.46), (0, 0, 1.16), W, g, 0.14, seg=5)
        box((0.4, 0.1, 0.28), (0, -0.23, 1.17), mat("#20283c", 0.12), g, 0.05, seg=4)
        drop(g, t, 3.6, 0.4, spin=1.5)
        z0 = 0.05
        for f in range(int(fr(t + 0.45)), int(fr(31))):
            u = (f - fr(t + 0.45)) / 60
            key(g, f, location=(x, y, z0 + abs(math.sin(u * 5.2)) * 0.2 * min(1, u * 3)))

    astro(-0.9, -0.15, 0.25, "#ff8a3d", 27.75)
    astro(0.25, -0.2, -0.1, "#3d8bff", 27.87)
    astro(2.6, 0.2, -0.5, "#8df23a", 27.99)
    outline((2.6, 0.2, 0.7), (0.6, 0.5, 1.4), 24.6)

    # delivery rocket lands on "all of it"
    rk = empty("rocket", (-2.75, 1.75, 0.1))
    cyl(0.42, 1.5, (0, 0, 1.15), mat("#f2f4f8", 0.35), rk, bevel=0.06)
    cyl(0.42, 0.75, (0, 0, 2.27), RED, rk, r2=0.04, bevel=0.02)
    ball(0.2, (0, -0.36, 1.45), mat("#3d8bff", 0.15), rk, (1, 0.5, 1))
    for i in range(3):
        a = i * 2.094 - math.pi / 2
        f_ = box((0.12, 0.55, 0.7), (math.cos(a) * 0.5, math.sin(a) * 0.5, 0.5), RED, rk, 0.05)
        f_.rotation_euler = (0, 0, a - math.pi / 2)
    fl = cyl(0.3, 0.9, (0, 0, -0.1), mat("#ffa02e", 0.5, 4), rk, r2=0.02, rot=(math.pi, 0, 0), bevel=0.0)
    t1, t2 = 27.75, 28.62
    key(rk, fr(t1) - 1, scale=(0, 0, 0))
    for k in range(int((t2 - t1) * 60) + 1):
        u = k / ((t2 - t1) * 60)
        key(rk, fr(t1) + k, scale=(1, 1, 1), location=(-2.75, 1.75, 0.1 + 7.5 * (1 - u) ** 2.4))
        key(fl, fr(t1) + k, scale=(1, 1, max(0.01, (1 - u ** 4) * (1 + 0.25 * math.sin(k * 1.9)))))
    outline((-2.75, 1.75, 1.4), (0.9, 0.9, 2.7), 24.7)

    # camera: slow orbit with a push, a touch faster at the start
    for f in range(0, int(fr(31)) + 1):
        u = f / fr(31)
        e = 1 - (1 - u) ** 2
        az = math.radians(-46 + 66 * e)
        d = 22.0 - 1.6 * e
        el = math.radians(33 - 6 * e)
        tgt = Vector((0, 0, 1.35))
        p = tgt + Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * d
        cam.location = p
        cam.rotation_euler = (tgt - p).to_track_quat("-Z", "Y").to_euler()
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_euler", frame=f)
    cam_d.lens = 62
    light("key", (-7, -8, 11), 5, 3000, (0, 0, 1))
    light("fill", (9, -7, 5), 7, 900, (0, 0, 1), (0.8, 0.87, 1))
    light("rim", (4, 9, 7), 5, 1700, (0, 0, 1), (0.85, 1.0, 0.6))
    sc.render.resolution_x, sc.render.resolution_y = 1080, 1160
    return boxes, anchors


def text3d(txt, size, depth, m, parent, loc, rot=(math.pi / 2, 0, 0)):
    c = bpy.data.curves.new(txt, "FONT")
    c.body, c.size, c.extrude, c.bevel_depth = txt, size, depth, size * 0.03
    c.align_x, c.align_y = "CENTER", "CENTER"
    c.offset = size * 0.035
    f_ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "title.ttf")
    if SCENE == "kill" and os.path.exists(f_):  # Archivo Black width 104 (OFL, see public/fonts)
        c.font, c.offset, c.bevel_depth = bpy.data.fonts.load(f_, check_existing=True), 0, size * 0.015
    c.materials.append(m)
    o = bpy.data.objects.new(txt, c)
    sc.collection.objects.link(o)
    o.parent, o.location, o.rotation_euler = parent, loc, rot
    return o


HOTEL_END = 8.4
GHOST = 6.65


def scene_hotel():
    """haunted hotel, builds itself in 3.4 s, elevator that lies, a giant ghost at GHOST"""
    global T0
    T0 = 0.0
    rnd = random.Random(5)
    f_end = int(fr(HOTEL_END))

    # ground
    G1, G2 = mat("#3f7a45", 0.8), mat("#366c3d", 0.8)
    for ix in range(4):
        for iy in range(4):
            m = G1 if (ix + iy) % 2 else G2
            g = box((1.97, 1.97, 0.6), ((ix - 1.5) * 2, (iy - 1.5) * 2, -0.3), m, None, 0.09)
            for sx in range(4):
                for sy in range(4):
                    cyl(0.13, 0.1, ((sx - 1.5) * 0.5, (sy - 1.5) * 0.5, 0.33), m, g, bevel=0.02, seg=16)
            drop(g, 0.05 + (ix + (3 - iy)) * 0.055, 5, 0.42)
    STONE = mat("#c9c3d6", 0.7)
    for k in range(4):
        o = box((1.0, 0.62, 0.16), (0.06 * (-1) ** k, -3.5 + k * 0.74, 0.08), STONE, None, 0.06)
        drop(o, 0.62 + k * 0.05, 1.5, 0.3)

    # walls: plum bricks in 10 courses, cream band per floor
    PLUM, PLUM2, CREAM = mat("#7a4fd0", 0.45), mat("#6a41bd", 0.45), mat("#fff0d6", 0.45)
    X, Y0, Y1, H, N = 1.9, 0.0, 2.6, 0.42, 10
    t = 0.7
    for c in range(N):
        band = c in (3, 6, 9)
        zc = 0.04 + H * (c + 0.5)
        cells = []
        off = 0.475 if c % 2 else 0
        x = -X - off
        while x < X - 0.01:
            a, b = max(x, -X), min(x + 0.95, X)
            if b - a > 0.1:
                cells.append(((a + b) / 2, Y0, b - a, 0.4))
                cells.append(((a + b) / 2, Y1, b - a, 0.4))
            x += 0.95
        for sx in (-X + 0.2, X - 0.2):
            for y in (0.65, 1.3, 1.95):
                cells.append((sx, y, 0.4, 0.63))
        for j, (bx, by, w, dd) in enumerate(cells):
            m = CREAM if band else (PLUM if rnd.random() < 0.6 else PLUM2)
            e = 0.1 if band else 0
            o = box((w - 0.02 + e * 0.4, dd - 0.02 + e, H - 0.02), (bx, by, zc), m, None, 0.035)
            drop(o, t + j * 0.008, 3.0, 0.3)
        t += 0.115

    # windows: warm light that flickers, one of them red
    FRAME = mat("#2a1d4a", 0.5)
    for i, (wx, wz) in enumerate([(sx, z) for z in (0.95, 2.2, 3.45) for sx in (-1.32, 1.32)]):
        g = empty("win", (wx, -0.21, wz))
        box((0.74, 0.12, 0.86), (0, 0, 0), FRAME, g, 0.05)
        gl = box((0.56, 0.1, 0.68), (0, -0.04, 0), mat("#ff4438" if i == 3 else "#ffc94a", 0.4, 2.6 if i == 3 else 1.7), g, 0.03)
        box((0.05, 0.14, 0.7), (0, -0.05, 0), FRAME, g, 0.01)
        box((0.58, 0.14, 0.05), (0, -0.05, 0), FRAME, g, 0.01)
        box((0.86, 0.26, 0.1), (0, -0.06, -0.47), CREAM, g, 0.03)
        drop(g, 1.95 + i * 0.05, 0, 0.32, pop=True)
        for sy in (1.3,):
            s_ = box((0.1, 0.6, 0.72), (math.copysign(X + 0.02, wx), sy, wz), mat("#ffc94a", 0.4, 1.7), None, 0.03)
            drop(s_, 2.0 + i * 0.05, 0, 0.3, pop=True)

    # elevator shaft in the middle of the front, with a green car that never goes where it should
    sh = empty("shaft", (0, -0.42, 0))
    DARK, STEEL = mat("#17122a", 0.35), mat("#8f86ad", 0.35)
    box((1.12, 0.5, 3.0), (0, 0.06, 2.75), DARK, sh, 0.05)
    for sx in (-0.6, 0.6):
        box((0.16, 0.66, 3.2), (sx, 0, 2.75), STEEL, sh, 0.04)
    for z in (1.22, 4.38):
        box((1.44, 0.74, 0.2), (0, 0, z), CREAM, sh, 0.05)
    drop(sh, 2.05, 3.2, 0.42)
    car = empty("car", (0, -0.72, 1.8))
    box((0.84, 0.2, 0.86), (0, 0, 0), mat("#59d62b", 0.4, 0.9), car, 0.07)
    box((0.05, 0.05, 0.8), (0, -0.1, 0), mat("#1d4a10", 0.5), car, 0.01)
    drop(car, 2.4, 0, 0.3, pop=True)
    stops = [(2.75, 1.8), (3.5, 3.75), (4.0, 1.9), (4.55, 3.2), (4.95, 1.8), (5.6, 3.75), (6.1, 2.2), (6.7, 3.75), (7.4, 1.8), (8.4, 3.6)]
    for (a, z0), (b, z1) in zip(stops, stops[1:]):
        for f in range(int(fr(a)), int(fr(b))):
            u = min(1, (f - fr(a)) / 60 / max(0.1, (b - a) * 0.72))
            u = u * u * (3 - 2 * u)
            key(car, f, location=(0, -0.72, z0 + (z1 - z0) * u))

    # door and red awning
    dr = empty("door", (0, -0.42, 0))
    box((1.0, 0.3, 1.02), (0, 0, 0.55), mat("#1c1430", 0.5), dr, 0.05)
    for sx in (-0.22, 0.22):
        box((0.38, 0.1, 0.84), (sx, -0.14, 0.48), mat("#b8432f", 0.5), dr, 0.04)
        ball(0.05, (sx * 0.35, -0.22, 0.5), mat("#ffcf33", 0.25, 0.3), dr)
    drop(dr, 2.2, 0, 0.3, pop=True)
    aw = empty("awning", (0, -0.98, 1.18))
    aw.rotation_euler = (0.42, 0, 0)
    for i in range(6):
        box((0.3, 0.85, 0.1), ((i - 2.5) * 0.3, 0, 0), mat("#e5402f", 0.4) if i % 2 else CREAM, aw, 0.03)
        cyl(0.15, 0.1, ((i - 2.5) * 0.3, -0.42, 0), mat("#e5402f", 0.4) if i % 2 else CREAM, aw, bevel=0.03)
    drop(aw, 2.45, 0, 0.32, pop=True)

    # roof: two gables, tower with a pointed hat, crooked chimney
    ROOF, ROOF2 = mat("#1f7f78", 0.5), mat("#196a64", 0.5)
    Z = 0.04 + H * N
    for k in range(4):
        w = 4.3 - k * 0.86
        o = box((w, 3.0 - k * 0.52, 0.3), (0, 1.3, Z + 0.15 + k * 0.29), ROOF if k % 2 else ROOF2, None, 0.06)
        drop(o, 2.3 + k * 0.07, 3, 0.34)
    tw = empty("tower", (-1.35, 0.55, Z))
    box((1.15, 1.15, 1.35), (0, 0, 0.7), PLUM, tw, 0.06)
    box((1.3, 1.3, 0.14), (0, 0, 1.4), CREAM, tw, 0.04)
    cyl(0.98, 1.5, (0, 0, 2.2), ROOF, tw, r2=0.03, seg=4, rot=(0, 0, math.pi / 4), bevel=0.04)
    ball(0.12, (0, 0, 2.98), mat("#ffcf33", 0.25, 0.4), tw)
    cyl(0.32, 0.12, (0, -0.58, 0.78), mat("#ffc94a", 0.4, 1.9), tw, rot=(math.pi / 2, 0, 0), bevel=0.03)
    drop(tw, 2.62, 3.2, 0.42)
    ch = box((0.46, 0.46, 1.2), (1.35, 1.7, Z + 1.0), mat("#4b3a6e", 0.6), None, 0.05)
    ch.rotation_euler = (0, 0.12, 0)
    drop(ch, 2.75, 3, 0.36)

    # neon sign
    sg = empty("sign", (0.45, -0.35, Z + 0.72))
    box((2.55, 0.2, 0.86), (0, 0, 0), mat("#17122a", 0.4), sg, 0.09)
    neon = mat("#a6ff4d", 0.4, 2.2)
    text3d("HOTEL", 0.74, 0.05, neon, sg, (0, -0.14, -0.01))
    drop(sg, 2.9, 0, 0.42, pop=True)
    nb = neon.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
    for f in range(1, f_end + 1, 2):
        u = (f - 1) / 60
        nb.default_value = 0.25 if math.sin(u * 7.3) * math.sin(u * 19.7) > 0.62 else 2.2
        nb.keyframe_insert("default_value", frame=f)

    # yard: graves, dead trees, lanterns, fence
    GR = mat("#9a94ad", 0.75)
    for i, (gx, gy, r) in enumerate(((-2.75, -2.3, 0.1), (-1.75, -2.95, -0.12), (-3.2, -3.2, 0.06), (2.1, -2.9, -0.08))):
        g = empty("grave", (gx, gy, 0))
        g.rotation_euler = (0, r, r)
        box((0.56, 0.2, 0.66), (0, 0, 0.36), GR, g, 0.06)
        cyl(0.28, 0.2, (0, 0, 0.68), GR, g, rot=(math.pi / 2, 0, 0), bevel=0.05)
        box((0.32, 0.05, 0.07), (0, -0.11, 0.58), mat("#5d576f", 0.8), g, 0.01)
        box((0.07, 0.05, 0.32), (0, -0.11, 0.56), mat("#5d576f", 0.8), g, 0.01)
        drop(g, 2.55 + i * 0.07, 0, 0.32, pop=True)
    BARK = mat("#3a2b33", 0.8)
    for tx, ty, k, tt in ((3.05, -1.2, 1.0, 2.6), (-3.2, 0.6, 1.2, 2.7), (3.2, 2.7, 1.25, 2.75)):
        g = empty("tree", (tx, ty, 0))
        cyl(0.17, 1.5, (0, 0, 0.75), BARK, g, r2=0.11, bevel=0.02, seg=8)
        for a, z, l, tilt in ((0.4, 1.35, 1.0, 0.7), (2.6, 1.15, 0.9, 0.85), (4.4, 1.45, 0.85, 0.5)):
            b_ = cyl(0.08, l, (math.cos(a) * l * 0.34, math.sin(a) * l * 0.34, z + l * 0.32), BARK, g, r2=0.03, bevel=0.01, seg=8)
            b_.rotation_euler = Vector((math.cos(a) * math.sin(tilt), math.sin(a) * math.sin(tilt), math.cos(tilt))).to_track_quat("Z", "Y").to_euler()
        g.scale = (k, k, k)
        drop(g, tt, 0, 0.36, pop=True)
    for lx in (-0.85, 0.85):
        g = empty("lamp", (lx, -3.3, 0))
        cyl(0.06, 1.1, (0, 0, 0.55), DARK, g, bevel=0.01, seg=12)
        box((0.3, 0.3, 0.36), (0, 0, 1.24), mat("#ffb13a", 0.4, 2.4), g, 0.06)
        cyl(0.26, 0.2, (0, 0, 1.5), DARK, g, r2=0.03, seg=4, rot=(0, 0, math.pi / 4), bevel=0.01)
        drop(g, 2.85, 0, 0.32, pop=True)

    # bats circle the tower
    for i in range(3):
        g = empty("bat", (0, 0, 0))
        ball(0.13, (0, 0, 0), DARK, g, (1, 1.2, 1))
        wings = [prism([(0, 0), (sx * 0.28, 0.16), (sx * 0.6, 0.02), (sx * 0.42, -0.06), (sx * 0.24, -0.02), (0, -0.1)], 0.05, (0, 0, 0), DARK, g, 0.01) for sx in (-1, 1)]
        key(g, fr(3.0 + i * 0.1) - 1, scale=(0, 0, 0))
        for f in range(int(fr(3.0 + i * 0.1)), f_end + 1, 2):
            u = (f - 1) / 60
            a = u * 1.7 + i * 2.1
            key(g, f, scale=(1.15,) * 3, location=(math.cos(a) * (2.5 + 0.3 * i), 0.9 + math.sin(a) * 1.9, 5.7 + 0.45 * i + 0.2 * math.sin(u * 4 + i)), rotation_euler=(0, 0, a + math.pi))
            for sx, w in zip((-1, 1), wings):
                key(w, f, rotation_euler=(0, sx * 0.75 * math.sin(u * 17 + i), 0))

    # "one more sentence": a giant ghost rises behind the roof and waves
    gh = empty("ghost", (1.75, 2.9, 0))
    GW = mat("#f4f7ff", 0.35, 0.28)
    cyl(1.25, 2.6, (0, 0, 1.3), GW, gh, bevel=0.1, seg=48)
    ball(1.25, (0, 0, 2.6), GW, gh)
    for sx in (-0.42, 0.42):
        ball(0.2, (sx, -1.1, 2.85), mat("#17122a", 0.15), gh, (1, 0.6, 1.4))
        ball(0.17, (sx * 1.75, -0.98, 2.42), mat("#ff9db4", 0.6), gh, (1.1, 0.5, 0.6))
    ball(0.3, (0, -1.13, 2.25), mat("#17122a", 0.15), gh, (0.85, 0.5, 1.1))
    arms = [ball(0.36, (sx * 1.35, -0.55, 2.05), GW, gh, (1.35, 0.8, 0.8)) for sx in (-1, 1)]
    key(gh, fr(GHOST) - 1, scale=(0, 0, 0))
    for f in range(int(fr(GHOST)), f_end + 1):
        u = (f - fr(GHOST)) / 60
        p = back(min(1, u / 0.5), 1.6)
        key(gh, f, scale=(1, 1, 1), location=(1.75, 2.9, 0.2 + 4.0 * p + 0.12 * math.sin(u * 5)), rotation_euler=(0, 0.1 * math.sin(u * 5), 0.12))
        for sx, a_ in zip((-1, 1), arms):
            key(a_, f, location=(sx * 1.35, -0.55, 2.15 + 0.32 * math.sin(u * 11 + sx)))

    for f in range(0, f_end + 1):
        u = f / f_end
        e = 1 - (1 - u) ** 2
        az = math.radians(-34 + 58 * e)
        el = math.radians(23 - 4 * e)
        d, tgt = 25.0, Vector((0, 0, 3.0))
        p = tgt + Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * d
        key(cam, f, location=p, rotation_euler=(tgt - p).to_track_quat("-Z", "Y").to_euler())
    cam_d.lens = 62
    light("key", (-7, -9, 12), 5, 3300, (0, 0, 2))
    light("fill", (9, -7, 5), 7, 1000, (0, 0, 2), (0.85, 0.85, 1))
    light("rim", (4, 9, 8), 5, 2000, (0, 0, 2), (0.8, 1.0, 0.7))
    sc.render.resolution_x, sc.render.resolution_y = 1080, 1160
    return [], {"map": (-2.9, -2.6, 0.5), "scripts": (0.0, -0.9, 3.2), "shop": (0.0, -1.3, 1.1)}


def scene_glow():
    """one small game level that gets better step by step (30 fps, every frame shown twice):
    1 ugly, -26 light, -62 three colours, -122 trees/rocks/lamps, -226 movement, -286 loop, -346 clouds, -406 loop"""
    L0, C0, F0, M0, K0, S0, E1 = 1, 27, 63, 123, 227, 287, 406
    rnd = random.Random(4)

    def ease(u):
        u = min(1, max(0, u))
        return u * u * (3 - 2 * u)

    def paint(m, keys, sock="Base Color"):
        inp = m.node_tree.nodes["Principled BSDF"].inputs[sock]
        for f, h in keys:
            inp.default_value = (*srgb(h), 1)
            inp.keyframe_insert("default_value", frame=f)

    GREEN, CREAM, CORAL = "#55b45f", "#ffeccb", "#ff7358"
    WAVE = {GREEN: C0, CREAM: C0 + 12, CORAL: C0 + 24}

    def two(ugly, nice, x=0.0, rough=0.6):
        """own material: ugly colour until its wave comes past"""
        m = bpy.data.materials.new("two")
        m.use_nodes = True
        m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = rough
        a = WAVE.get(nice, C0) + (x + 10) * 0.35
        paint(m, [(1, ugly), (a, ugly), (a + 5, nice)])
        return m

    # baseplate with studs' worth of grid, edge visible against the empty sky
    base = two("#8d9096", GREEN)
    nt = base.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    chk, mul, tc = nt.nodes.new("ShaderNodeTexChecker"), nt.nodes.new("ShaderNodeMixRGB"), nt.nodes.new("ShaderNodeTexCoord")
    mul.blend_type, mul.inputs[0].default_value = "MULTIPLY", 1.0
    chk.inputs["Scale"].default_value = 1.0
    chk.inputs["Color1"].default_value, chk.inputs["Color2"].default_value = (1, 1, 1, 1), (0.86, 0.87, 0.88, 1)
    nt.links.new(tc.outputs["Object"], chk.inputs["Vector"])
    nt.links.new(chk.outputs["Color"], mul.inputs[2])
    for f, h in [(1, "#8d9096"), (C0, "#8d9096"), (C0 + 9, GREEN)]:
        mul.inputs[1].default_value = (*srgb(h), 1)
        mul.inputs[1].keyframe_insert("default_value", frame=f)
    nt.links.new(mul.outputs[0], bsdf.inputs["Base Color"])
    box((30, 24, 1.0), (0, 2, -0.5), base, None, 0.12)

    def pop(o, f0, n=11, h=0.0, turn=0.0):
        s1, home, r0 = Vector(o.scale), o.location.copy(), Vector(o.rotation_euler)
        key(o, f0 - 1, scale=(0, 0, 0))
        for k in range(n + 1):
            u = k / n
            q = back(u, 2.2)
            key(o, f0 + k, scale=s1 * max(0.001, q), location=home + Vector((0, 0, h * (1 - ease(u)))), rotation_euler=r0 + Vector((0, 0, turn * (1 - ease(u)))))

    # house
    hx, hy = -5.4, 4.2
    WALL, ROOF, TRIM = two("#c91f1f", CREAM, hx), two("#f2d21b", CORAL, hx), two("#1c4fd8", GREEN, hx)
    box((5.6, 4.4, 3.6), (hx, hy, 1.8), WALL, None, 0.08)
    prism([(-3.3, 0), (3.3, 0), (0, 2.5)], 5.2, (hx, hy, 3.6), ROOF, None, 0.08)
    fy = hy - 2.2
    box((1.7, 0.2, 2.6), (hx + 0.9, fy, 1.3), mat("#2b1d24", 0.6), None, 0.04)
    box((1.34, 0.12, 2.3), (hx + 0.9, fy - 0.06, 1.18), mat("#ffbe55", 0.5, 2.2), None, 0.02)
    hinge = empty("hinge", (hx + 0.23, fy - 0.16, 0))
    box((1.36, 0.14, 2.34), (0.68, 0, 1.2), TRIM, hinge, 0.04)
    ball(0.1, (1.16, -0.12, 1.2), mat("#ffd45a", 0.3), hinge)
    win = bpy.data.materials.new("win")
    win.use_nodes = True
    wp = win.node_tree.nodes["Principled BSDF"]
    for f, h, e in [(1, "#9fb3c4", 0.0), (8, "#9fb3c4", 0.0), (22, "#ffc661", 2.4)]:
        for k_ in ("Base Color", "Emission Color"):
            wp.inputs[k_].default_value = (*srgb(h), 1)
            wp.inputs[k_].keyframe_insert("default_value", frame=f)
        wp.inputs["Emission Strength"].default_value = e
        wp.inputs["Emission Strength"].keyframe_insert("default_value", frame=f)
    box((1.4, 0.16, 1.2), (hx - 1.4, fy - 0.02, 2.0), win, None, 0.03)
    for part in (box((1.7, 0.24, 0.16), (hx - 1.4, fy - 0.1, 1.32), CREAM and mat("#ffffff", 0.6), None, 0.04), box((0.1, 0.22, 1.2), (hx - 1.4, fy - 0.06, 2.0), mat("#ffffff", 0.6), None, 0.02),
                 box((1.5, 0.5, 0.36), (hx - 1.4, fy - 0.32, 1.1), two("#8d9096", CORAL), None, 0.05), box((0.8, 0.8, 1.7), (hx - 1.6, hy + 0.6, 5.4), two("#8d9096", CREAM), None, 0.06)):
        pop(part, F0 + 38 + rnd.randrange(8))

    # obby steps
    UG = ["#ff2fd0", "#19e3ff", "#f2d21b", "#29ff3a", "#ff7a00", "#8b2bff"]
    steps = [(1.2, -1.2, 0.55), (3.6, -0.2, 1.15), (6.0, 1.0, 1.8), (7.9, 3.0, 2.5), (6.2, 5.2, 3.2), (3.6, 6.2, 3.9)]
    for i, (x, y, z) in enumerate(steps):
        box((2.0, 2.0, 0.45), (x, y, z - 0.22), two(UG[i], CORAL if i % 2 else CREAM, x), None, 0.08)
        box((0.5, 0.5, z - 0.4), (x, y, (z - 0.4) / 2), two("#6f7278", CREAM, x), None, 0.05)
    fx, fy2, fz = steps[-1]
    cyl(0.07, 2.4, (fx + 0.5, fy2 + 0.4, fz + 1.2), mat("#ffffff", 0.4))
    flag = box((1.1, 0.06, 0.7), (fx + 1.08, fy2 + 0.4, fz + 2.0), two("#1c4fd8", CORAL, fx), None, 0.02)
    for f in range(1, E1 + 1):
        key(flag, f, rotation_euler=(0, 0, 0.35 * math.sin((f - K0) * math.tau / 30) * ease((f - M0) / 10)))

    # coins, still until step four
    GOLD = mat("#ffc21f", 0.25, 0.25)
    coins = []
    for i, (x, y, z) in enumerate(steps[:5] + [(-1.2, -3.2, 0.1)]):
        g = empty("coin", (x, y, z + 0.95))
        cyl(0.42, 0.13, (0, 0, 0), GOLD, g, (math.pi / 2, 0, 0), bevel=0.04)
        cyl(0.26, 0.17, (0, 0, 0), mat("#f09a00", 0.3), g, (math.pi / 2, 0, 0), bevel=0.02)
        coins.append(g)
    # character: own block figure in the mascot's colours
    ch = empty("ch", (-3.0, -4.4, 0))
    SK, HO, PA, HA = mat("#ffd9b0", 0.6), mat("#8fe03a", 0.6), mat("#2a3350", 0.6), mat("#8a3f22", 0.6)
    legs, arms = [], []
    for sx in (-1, 1):
        l_ = empty("leg", (sx * 0.27, 0, 0.95), ch)
        box((0.5, 0.52, 0.95), (0, 0, -0.475), PA, l_, 0.05)
        legs.append(l_)
        a_ = empty("arm", (sx * 0.8, 0, 1.9), ch)
        box((0.46, 0.5, 1.0), (0, 0, -0.45), HO, a_, 0.05)
        box((0.44, 0.48, 0.26), (0, 0, -0.95), SK, a_, 0.05)
        arms.append(a_)
    box((1.1, 0.56, 1.1), (0, 0, 1.5), HO, ch, 0.06)
    box((0.82, 0.78, 0.8), (0, 0, 2.48), SK, ch, 0.14)
    box((0.94, 0.9, 0.34), (0, 0.03, 2.84), HA, ch, 0.12)
    box((0.94, 0.34, 0.62), (0, 0.3, 2.58), HA, ch, 0.1)
    for sx in (-1, 1):
        ball(0.075, (sx * 0.18, -0.4, 2.5), mat("#17131a", 0.3), ch, (1, 0.5, 1.5))
    # he jumps from step to step and picks the coins up
    P = [Vector((-3.0, -4.4, 0)), Vector((-1.2, -3.2, 0))] + [Vector(q) for q in steps[:5]]
    hop = 15
    t0s = [M0 + 6 + i * hop for i in range(len(P) - 1)]
    for f in range(1, E1 + 1):
        i = max(0, min(len(P) - 2, (f - M0 - 6) // hop))
        u = min(1, max(0, (f - t0s[i]) / (hop - 3)))
        a, b = P[i], P[i + 1]
        loc = a.lerp(b, u) + Vector((0, 0, (0.9 if i == 0 else 1.7) * 4 * u * (1 - u)))
        run = math.sin(f * 0.9) * 0.9 * (1 if 0 < u < 1 else 0)
        d = b - a
        yaw = math.atan2(d.x, -d.y) * (1 if f >= t0s[0] else 0.0)
        if f > t0s[-1] + hop:
            yaw = math.atan2(d.x, -d.y) * (1 - ease((f - t0s[-1] - hop) / 8)) + math.radians(-22) * ease((f - t0s[-1] - hop) / 8)
        key(ch, f, location=loc, rotation_euler=(0, 0, yaw), scale=(1, 1, 1 + 0.05 * math.sin(max(0, f - K0) * math.tau / 30)))
        for k_, sx in enumerate((-1, 1)):
            key(legs[k_], f, rotation_euler=(run * sx, 0, 0))
            up = ease((f - t0s[-1] - hop) / 8) * (2.6 + 0.25 * math.sin((f - K0) * math.tau / 20)) if k_ else 0
            key(arms[k_], f, rotation_euler=(-run * sx, -up if k_ else 0, 0))
    order = [coins[5]] + coins[:5]
    for i, g in enumerate(order):
        z0, hit = g.location.z, t0s[i] + hop - 5
        for f in range(1, E1 + 1):
            sp_ = ease((f - M0) / 8)
            ang = sp_ * (f - K0) * math.pi / 30 * 1.0
            v = f - hit
            s_ = 1.0 if v < 0 else max(0.0, (1 + 0.6 * math.sin(min(1, v / 5) * math.pi)) * (1 - ease((v - 2) / 6)))
            if v > 22:
                s_ = back(min(1, (v - 22) / 9), 1.8)  # respawns
                z0_ = z0 + (1.75 if i == len(order) - 1 else 0)
            else:
                z0_ = z0
            key(g, f, rotation_euler=(0, 0, ang), scale=(max(0.001, s_),) * 3, location=(g.location.x, g.location.y, z0_ + sp_ * 0.12 * math.sin((f - K0) * math.tau / 30 + i) + max(0, min(8, v)) * 0.12 * (1 if 0 <= v <= 8 else 0)))
    for f in range(M0, E1 + 1):  # the door swings open and stays a little loose
        v = f - (M0 + 28)
        key(hinge, f, rotation_euler=(0, 0, -(1.9 * back(min(1, max(0, v / 16)), 1.4) + (0.08 * math.sin((f - K0) * math.tau / 60)) * ease((v - 16) / 10))))
    key(hinge, M0 - 1, rotation_euler=(0, 0, 0))

    # step three: trees, rocks, lamps
    LEAF = [mat(h, 0.75) for h in ("#3f9a4d", "#4fb05a", "#67c46b")]
    TRUNK, ROCK = mat("#8a5a3a", 0.8), mat("#b9b2ae", 0.85)
    for i, (x, y, k_) in enumerate([(-11.2, 7.5, 1.35), (-1.3, 8.6, 1.5), (10.6, 8.2, 1.4), (-10.8, 0.6, 1.0), (12.0, 2.0, 1.1), (0.9, 11.2, 1.2), (-6.5, 11.4, 1.5), (7.8, 11.6, 1.5), (-12.3, 3.9, 0.85)]):
        g = empty("tree", (x, y, 0))
        g.scale = (k_,) * 3
        cyl(0.26, 1.5, (0, 0, 0.75), TRUNK, g, r2=0.2, bevel=0.03)
        for j, (w, z) in enumerate(((2.3, 1.9), (1.8, 2.75), (1.15, 3.5))):
            box((w, w, 1.0), (0, 0, z), LEAF[(i + j) % 3], g, 0.16).rotation_euler = (0, 0, 0.3 * j + i)
        pop(g, F0 + i * 2, 12, 1.5, 1.2)
    for i, (x, y, k_) in enumerate([(9.6, -3.4, 1.0), (10.8, -2.4, 0.65), (-10.2, -3.0, 0.9), (-9.2, -3.9, 0.55), (3.6, 2.9, 0.7), (-1.0, 1.6, 0.5), (11.6, 5.3, 0.9)]):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.95 * k_)
        for v in bm.verts:
            v.co *= rnd.uniform(0.82, 1.15)
            v.co.z *= 0.75
        pop(obj("rock", bm, ROCK, (x, y, 0.35 * k_), None, False, 0.06 * k_), F0 + 18 + i * 2, 10, 2.5)
    for i, (x, y) in enumerate([(-7.9, -1.7), (-2.0, -0.4), (8.9, -0.9), (10.0, 5.6)]):
        g = empty("lamp", (x, y, 0))
        cyl(0.1, 2.5, (0, 0, 1.25), PA, g, bevel=0.02)
        cyl(0.26, 0.2, (0, 0, 0.1), PA, g, bevel=0.04)
        box((0.52, 0.52, 0.62), (0, 0, 2.75), mat("#ffcf6b", 0.4, 5.0), g, 0.06)
        box((0.72, 0.72, 0.14), (0, 0, 3.12), PA, g, 0.04)
        pl = bpy.data.lights.new("pl", "POINT")
        pl.color, pl.shadow_soft_size = (1.0, 0.66, 0.3), 0.3
        po = bpy.data.objects.new("pl", pl)
        sc.collection.objects.link(po)
        po.location = (x, y - 0.5, 2.7)
        on = F0 + 38 + i * 3
        for f, e in ((1, 0), (on + 5, 0), (on + 7, 260), (on + 9, 60), (on + 12, 190)):
            pl.energy = e
            pl.keyframe_insert("energy", frame=f)
        pop(g, on, 8)
    for i in range(6):
        o = box((1.1, 0.75, 0.12), (hx + 1.0 + 0.55 * i + rnd.uniform(-0.1, 0.1), 1.2 - i * 0.95, 0.05), mat("#efe4d2", 0.8), None, 0.05)
        o.rotation_euler = (0, 0, rnd.uniform(-0.3, 0.3))
        pop(o, F0 + 26 + i * 2, 8)
    for i in range(16):
        g = empty("fl", (rnd.uniform(-12, 11), rnd.uniform(-7, -4.6) if i % 2 else rnd.uniform(-2.5, 0.2), 0))
        cyl(0.04, 0.4, (0, 0, 0.2), LEAF[0], g, bevel=0.0, seg=8)
        ball(0.17, (0, 0, 0.45), mat([CORAL, CREAM][i % 2], 0.6), g, (1, 1, 0.7))
        pop(g, F0 + 34 + i, 8)

    # step five: clouds and floating islands for the empty sky
    CL = mat("#fff4ea", 0.9, 0.25)
    for i, (x, y, z, k_) in enumerate([(-13, 22, 9.2, 1.7), (3, 26, 11.6, 2.0), (15, 22, 8.4, 1.6), (-4, 30, 7.6, 1.5), (9.5, 30, 13.6, 1.3)]):
        g = empty("cl", (x, y, z))
        g.scale = (k_,) * 3
        for dx, dz, w, h_ in ((0, 0, 3.6, 1.0), (-0.9, 0.65, 1.7, 1.0), (0.6, 0.8, 1.9, 1.3), (1.9, 0.1, 1.5, 0.8)):
            box((w, 1.5, h_), (dx, 0, dz), CL, g, 0.3)
        pop(g, S0 + 6 + i * 6, 14)
        home = g.location.copy()
        for f in range(S0 + 22 + i * 6, E1 + 1):
            key(g, f, location=home + Vector((0, 0, 0.16 * math.sin((f - 347) * math.tau / 60 + i) - 0.16 * math.sin((S0 + 22 + i * 6 - 347) * math.tau / 60 + i) * (1 - ease((f - S0 - 22 - i * 6) / 20)))))

    # light: flat noon -> low warm sun from the back left
    sun = bpy.data.lights.new("sun", "SUN")
    so = bpy.data.objects.new("sun", sun)
    sc.collection.objects.link(so)
    for f in range(1, C0 + 1):
        u = ease((f - 3) / 20)
        d = Vector((lerp_(-0.2, -1.0, u), lerp_(-0.3, -0.42, u), lerp_(1.0, 0.56, u)))
        so.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
        so.keyframe_insert("rotation_euler", frame=f)
        sun.energy, sun.angle = lerp_(0.6, 5.6, u), lerp_(1.2, 0.05, u)
        sun.color = (1, lerp_(1, 0.78, u), lerp_(1, 0.52, u))
        for a in ("energy", "angle", "color"):
            sun.keyframe_insert(a, frame=f)
    global WORLD_KEYS
    WORLD_KEYS = [(1, (1, 1, 1, 1), 1.0), (3, (1, 1, 1, 1), 1.0), (23, (0.66, 0.62, 1.0, 1), 0.62)]
    look((0.6, -17.6, 6.9), (0.1, 3.2, 3.25), 31)
    cam_d.sensor_fit = "HORIZONTAL"
    sc.render.resolution_x, sc.render.resolution_y = 1000, 820
    return [], {}


def lerp_(a, b, u):
    return a + (b - a) * u


WORLD_KEYS = None


exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "kill_scene.py")).read(), "kill_scene.py", "exec")) if SCENE == "kill" else None


def scene_plan():
    """Claude's plan as an unpainted clay model: the hotel cut open. Local times: rooms 1.5, story 2.2, scares 3.0"""
    global T0
    T0 = 0.0
    f_end = int(fr(4.1))
    CLAY, CLAY_D, WHITE = mat("#d97757", 0.65), mat("#b95d3f", 0.7), mat("#fbf3e8", 0.6)
    W, S, D, H = 2.95, 0.62, 1.9, 1.5  # half width, half shaft, depth, floor height

    def own(m, tag):
        k = bpy.data.materials.new(tag)
        k.use_nodes = True
        a, b = k.node_tree.nodes["Principled BSDF"], m.node_tree.nodes["Principled BSDF"]
        for i in ("Base Color", "Roughness", "Emission Color", "Emission Strength"):
            a.inputs[i].default_value = b.inputs[i].default_value
        return k

    def fade(m, t, col, emit=0.0, dur=0.1):
        b = m.node_tree.nodes["Principled BSDF"].inputs
        for i in ("Base Color", "Emission Color", "Emission Strength"):
            b[i].keyframe_insert("default_value", frame=fr(t))
        b["Base Color"].default_value = b["Emission Color"].default_value = (*srgb(col), 1)
        b["Emission Strength"].default_value = emit
        for i in ("Base Color", "Emission Color", "Emission Strength"):
            b[i].keyframe_insert("default_value", frame=fr(t + dur))

    # base, then slabs and walls stack up while he says "turns it into a plan"
    o = box((6.9, 3.9, 0.34), (0, 0.0, -0.2), CLAY_D, None, 0.14)
    drop(o, 0.02, 0, 0.36, pop=True)
    for k in range(4):
        o = box((2 * W + 0.3, D + 0.2, 0.16), (0, 0, 0.05 + k * H), CLAY, None, 0.05)
        drop(o, 0.14 + k * 0.17, 3.2, 0.36)
    rooms = {}
    for k in range(3):
        z = 0.13 + k * H
        for x in (-W, -S, S, W):
            o = box((0.16, D, H - 0.16), (x, 0, z + (H - 0.16) / 2), CLAY, None, 0.04)
            drop(o, 0.22 + k * 0.17, 3.0, 0.34)
        for sx in (-1, 1):
            m = own(WHITE, f"room{k}{sx}")
            rooms[(k, sx)] = m
            cx = sx * (W + S) / 2
            o = box((W - S - 0.1, 0.12, H - 0.14), (cx, D / 2 - 0.05, z + (H - 0.16) / 2), m, None, 0.02)
            drop(o, 0.26 + k * 0.17, 3.0, 0.34)
            o = box((W - S - 0.16, D - 0.12, 0.04), (cx, 0, z + 0.02), m, None, 0.01)
            drop(o, 0.26 + k * 0.17, 3.0, 0.34)
    shaft = own(mat("#6b3625", 0.8), "shaft")
    o = box((2 * S - 0.1, 0.12, 3 * H - 0.1), (0, D / 2 - 0.05, 0.1 + 1.5 * H), shaft, None, 0.02)
    drop(o, 0.5, 3.0, 0.34)
    roof = prism([(-W - 0.4, 0), (W + 0.4, 0), (W - 0.8, 0.9), (-W + 0.8, 0.9)], D + 0.5, (0, 0, 3 * H + 0.12), CLAY_D, None, 0.08)
    drop(roof, 0.85, 3.2, 0.42)
    tw = empty("tower", (-1.55, 0, 3 * H + 0.95))
    box((1.0, 1.0, 0.8), (0, 0, 0.4), CLAY, tw, 0.05)
    cyl(0.9, 1.15, (0, 0, 1.36), CLAY_D, tw, r2=0.03, seg=4, rot=(0, 0, math.pi / 4), bevel=0.04)
    drop(tw, 1.0, 3.2, 0.42)

    # "the rooms": furniture pops in, room by room
    C, Cd, Wd = WHITE, CLAY, mat("#e9b49d", 0.6)
    t = 1.5

    def furn(k, sx, build):
        nonlocal t
        g = empty("furn", (sx * (W + S) / 2, 0.15, 0.18 + k * H))
        build(g)
        drop(g, t, 0, 0.34, pop=True)
        fade(rooms[(k, sx)], t, "#ffd98f", 0.32, 0.12)  # the light goes on
        t += 0.1

    def lobby(g):
        box((1.25, 0.42, 0.52), (-0.1, 0.1, 0.27), Cd, g, 0.05)
        box((1.4, 0.54, 0.08), (-0.1, 0.1, 0.56), Wd, g, 0.03)
        ball(0.09, (0.3, 0.0, 0.66), mat("#ffc21a", 0.3, 0.3), g, (1, 1, 0.7))
        for i in range(4):
            box((0.17, 0.06, 0.2), (-0.55 + i * 0.27, 0.68, 1.0), Wd, g, 0.02)

    def kitchen(g):
        cyl(0.42, 0.07, (0, 0, 0.5), Cd, g, bevel=0.03)
        cyl(0.07, 0.48, (0, 0, 0.25), Wd, g, bevel=0.01)
        for sx in (-0.66, 0.66):
            box((0.32, 0.36, 0.3), (sx, 0, 0.15), Wd, g, 0.05)
            box((0.08, 0.36, 0.5), (sx * 1.25, 0, 0.45), Wd, g, 0.03)
        cyl(0.2, 0.18, (0, 0.2, 1.2), mat("#ffc21a", 0.4, 0.8), g, r2=0.05, bevel=0.02)

    def bed(g):
        box((1.5, 0.95, 0.28), (0, 0.15, 0.2), Cd, g, 0.06)
        box((1.42, 0.9, 0.16), (0.02, 0.15, 0.4), C, g, 0.07)
        box((0.36, 0.66, 0.16), (-0.5, 0.15, 0.53), Wd, g, 0.07)
        box((0.1, 1.0, 0.8), (-0.78, 0.15, 0.42), Cd, g, 0.04)

    def library(g):
        box((1.5, 0.3, 1.05), (0, 0.55, 0.53), Cd, g, 0.03)
        for r in range(3):
            for i in range(8):
                box((0.12, 0.16, 0.2 + 0.05 * ((i * 7 + r) % 3)), (-0.56 + i * 0.16, 0.36, 0.17 + r * 0.33), (C, Wd, mat("#ffc21a", 0.5))[(i + r) % 3], g, 0.015)

    def bath(g):
        box((1.3, 0.62, 0.42), (0, 0.15, 0.26), C, g, 0.14, seg=5)
        box((1.08, 0.42, 0.06), (0, 0.15, 0.46), mat("#8fd3e8", 0.2), g, 0.02)
        cyl(0.04, 0.4, (0.56, 0.15, 0.62), Cd, g, bevel=0.01)

    def desk(g):
        box((1.2, 0.5, 0.08), (0.2, 0.3, 0.55), Cd, g, 0.03)
        for sx in (-0.32, 0.72):
            box((0.08, 0.44, 0.52), (sx, 0.3, 0.27), Cd, g, 0.02)
        box((0.5, 0.06, 0.62), (0.2, 0.7, 1.0), Wd, g, 0.03)

    furn(0, -1, lobby)
    furn(0, 1, kitchen)
    furn(1, -1, bed)
    furn(1, 1, library)
    furn(2, -1, bath)
    furn(2, 1, desk)

    # elevator car and the guest: "the story" walks in, rides past a floor and gets out
    car = empty("car", (0, 0, 0.16))
    LIFT = mat("#a6ff4d", 0.45, 0.25)
    box((0.96, 0.9, 0.08), (0, 0, 0.04), LIFT, car, 0.03)
    box((0.96, 0.9, 0.08), (0, 0, 1.24), LIFT, car, 0.03)
    box((0.96, 0.06, 1.2), (0, 0.42, 0.64), LIFT, car, 0.02)
    drop(car, 1.9, 0, 0.3, pop=True)
    me = empty("guest", (-2.4, -0.62, 0.18))
    for sx in (-0.1, 0.1):
        box((0.17, 0.2, 0.3), (sx, 0, 0.16), mat("#2b2f3a", 0.5), me, 0.04)
    box((0.42, 0.28, 0.4), (0, 0, 0.5), mat("#7a4fd0", 0.45), me, 0.06)
    for sx in (-0.28, 0.28):
        box((0.13, 0.2, 0.36), (sx, 0, 0.5), mat("#8f63ea", 0.45), me, 0.04)
    box((0.4, 0.38, 0.36), (0, 0, 0.88), mat("#f0c7a0", 0.5), me, 0.09, seg=5)
    box((0.44, 0.42, 0.14), (0, 0.02, 1.07), mat("#5a3422", 0.7), me, 0.06)
    for sx in (-0.09, 0.09):
        ball(0.035, (sx, -0.19, 0.9), mat("#17122a", 0.2), me, (1, 0.5, 1.5))
    P = [(2.12, -2.4, 0.18), (2.42, 0.0, 0.18), (2.5, 0.0, 0.24), (2.78, 0.0, 0.24 + 2 * H), (3.02, 1.35, 0.18 + 2 * H), (9, 1.35, 0.18 + 2 * H)]
    key(me, fr(2.0), scale=(0, 0, 0))

    def where(u):
        for (a, x0, z0), (b, x1, z1) in zip(P, P[1:]):
            if u < b:
                q = max(0, (u - a) / (b - a))
                q = q * q * (3 - 2 * q)
                return x0 + (x1 - x0) * q, z0 + (z1 - z0) * q
        return P[-1][1:]

    SC = (3.08, 3.24, 3.4)
    for f in range(int(fr(2.05)), f_end + 1):
        u = (f - 1) / 60
        x, z = where(u)
        walk = 2.12 < u < 2.42 or 2.78 < u < 3.02
        hop = abs(math.sin(u * 26)) * 0.09 if walk else 0
        if u > SC[2]:  # jump scare
            v = u - SC[2]
            hop = 0.34 * math.sin(min(1, v / 0.3) * math.pi) + 0.02 * math.sin(v * 90) * (v > 0.3)
        p = back(min(1, (u - 2.03) / 0.22), 2)
        key(me, f, scale=(1.15 * p,) * 3, location=(x, -0.62 if z < 0.2 or x > 0.7 else -0.35, z + hop), rotation_euler=(0, 0.1 * math.sin(u * 26) * walk, 0.5 if walk else 0))
        cz = 0.16
        if 2.5 < u:
            cz = where(u)[1] - 0.08 if u < 2.78 else 0.16 + 2 * H
        if u > SC[1]:  # the car falls
            cz = 0.16 + 2 * H * max(0, 1 - ((u - SC[1]) / 0.26) ** 2) + 0.12 * math.sin(min(1, max(0, (u - SC[1] - 0.26) / 0.18)) * math.pi)
        key(car, f, location=(0, 0, cz))
    for i in range(13):  # trail
        u = 2.16 + i * 0.066
        x, z = where(u)
        b_ = ball(0.075, (x, -1.12, z + 0.32), mat("#7a4fd0", 0.4, 0.5), None)
        drop(b_, u + 0.05, 0, 0.2, pop=True)

    # "the scares": three rooms go dark red, one after the other
    for m, st in ((rooms[(1, -1)], SC[0]), (shaft, SC[1]), (rooms[(2, 1)], SC[2])):
        fade(m, st, "#c4161c", 0.7, 0.06)
    eyes = empty("eyes", (-1.5, 0.05, 0.18 + H + 0.8))
    for sx in (-0.2, 0.2):
        ball(0.17, (sx * 1.2, 0, 0), mat("#ffe14a", 0.4, 3.0), eyes, (1.25, 0.6, 0.8)).rotation_euler = (0, 0.35 * (1 if sx > 0 else -1), 0)
    drop(eyes, SC[0], 0, 0.2, pop=True)
    for f in range(int(fr(3.7)), int(fr(3.8))):
        key(eyes, f, scale=(1, 1, 0.1 if f < fr(3.75) else 1))
    gh = empty("ghost", (2.25, 0.1, 0.3 + 2 * H))
    GW = mat("#f4f7ff", 0.35, 0.5)
    cyl(0.44, 0.62, (0, 0, 0.32), GW, gh, bevel=0.05)
    ball(0.44, (0, 0, 0.63), GW, gh)
    for sx in (-0.15, 0.15):
        ball(0.075, (sx - 0.04, -0.39, 0.72), mat("#17122a", 0.15), gh, (1, 0.6, 1.4))
        ball(0.15, (sx * 3.2, -0.28, 0.55), GW, gh, (1.3, 0.8, 0.8))
    ball(0.1, (-0.04, -0.41, 0.5), mat("#17122a", 0.15), gh, (0.85, 0.5, 1.2))
    drop(gh, SC[2] - 0.02, 0, 0.24, pop=True)
    for f in range(int(fr(SC[2] + 0.26)), f_end + 1):
        u = (f - fr(SC[2] + 0.26)) / 60
        key(gh, f, location=(2.25, 0.1, 0.3 + 2 * H + 0.06 * math.sin(u * 9)), rotation_euler=(0, 0.12 * math.sin(u * 14), 0))

    for f in range(0, f_end + 1):
        u = f / f_end
        e = 1 - (1 - u) ** 2
        az, el = math.radians(-26 + 38 * e), math.radians(13 - 5 * e)
        zoom = 21.8
        tgt = Vector((0, 0, 2.95))
        p = tgt + Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * zoom
        key(cam, f, location=p, rotation_euler=(tgt - p).to_track_quat("-Z", "Y").to_euler())
    cam_d.lens = 72
    light("key", (-6, -10, 9), 5, 3000, (0, 0, 2.4))
    light("fill", (8, -9, 4), 7, 1300, (0, 0, 2.4), (1, 0.92, 0.88))
    light("rim", (4, 9, 9), 5, 1700, (0, 0, 2.4))
    sc.render.resolution_x, sc.render.resolution_y = 1080, 1080
    return [], {}


res = {"logo": scene_logo, "claude": scene_claude, "moon": scene_moon, "hotel": scene_hotel, "plan": scene_plan, "glow": scene_glow, "kill": globals().get("scene_kill")}[SCENE]()

world = bpy.data.worlds.new("w")
sc.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.9, 0.93, 1, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.45
for f, col, e in WORLD_KEYS or []:
    for i, v in ((0, col), (1, e)):
        world.node_tree.nodes["Background"].inputs[i].default_value = v
        world.node_tree.nodes["Background"].inputs[i].keyframe_insert("default_value", frame=f)

if OUT == "--track":
    from bpy_extras.object_utils import world_to_camera_view as w2c
    boxes, anchors = res
    out = {"t0": T0, "fps": FPS, "boxes": [], "anchors": {}, "w": 1080, "h": 1160}
    nf = int(fr(HOTEL_END if SCENE == "hotel" else 29.6))
    P = lambda v: [round(w2c(sc, cam, Vector(v)).x, 4), round(1 - w2c(sc, cam, Vector(v)).y, 4)]
    tr = [[] for _ in boxes]
    an = {k: [] for k in anchors}
    for f in range(1, nf):
        u = sc.frame_current = f
        cam.animation_data  # evaluated through frame_set below
        sc.frame_set(f)
        for i, (c, s, t) in enumerate(boxes):
            if f <= fr(27.0) :
                tr[i].append([P((c[0] + sx * s[0] / 2, c[1] + sy * s[1] / 2, c[2] + sz * s[2] / 2)) for sz in (-1, 1) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        for k, v in anchors.items():
            an[k].append(P(v))
    out["boxes"] = [{"t": b[2], "p": tr[i]} for i, b in enumerate(boxes)]
    out["anchors"] = an
    json.dump(out, open(argv[2], "w"), separators=(",", ":"))
    print("TRACK", nf)
    raise SystemExit(0)

start, end = int(argv[2]), int(argv[3])
pct = int(argv[4]) if len(argv) > 4 else 100
smp = int(argv[5]) if len(argv) > 5 else 6
r = sc.render
r.engine = "CYCLES"
r.film_transparent = True
r.resolution_percentage = pct
r.use_persistent_data = True
r.image_settings.file_format, r.image_settings.color_mode = "PNG", "RGBA"
r.filepath = os.path.join(OUT, "p_")
if os.environ.get("THREADS"):
    r.threads_mode, r.threads = "FIXED", int(os.environ["THREADS"])
sc.view_settings.view_transform = "Standard"
sc.view_settings.exposure = -0.3
c = sc.cycles
c.samples, c.use_denoising, c.use_adaptive_sampling, c.adaptive_threshold = smp, True, True, 0.08
c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 3, 2, 1, 0, 2
c.caustics_reflective = c.caustics_refractive = False
c.use_fast_gi = True
c.denoising_prefilter = "FAST"
os.makedirs(OUT, exist_ok=True)
sc.frame_start, sc.frame_end = start, end
sc.frame_step = int(os.environ.get("STEP", "1"))
bpy.ops.render.render(animation=True)
print("RENDERED", SCENE, start, end)
