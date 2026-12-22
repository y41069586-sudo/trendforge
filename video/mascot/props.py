"""3D props in the mascot's material language (own geometry), rendered with alpha:
blender -b -P props.py -- <scene> <out dir> <start> <end> [pct] [samples]
scenes
  logo    the Risebrick R: bricks fly in (frames 1-84), then a slow sway loop (85-324)
  claude  cream tile with a clay starburst, slow sway loop (1-240)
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


def scene_moon():
    boxes, anchors = [], {}
    rnd = random.Random(11)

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


res = {"logo": scene_logo, "claude": scene_claude, "moon": scene_moon}[SCENE]()

world = bpy.data.worlds.new("w")
sc.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.9, 0.93, 1, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.45

if OUT == "--track":
    from bpy_extras.object_utils import world_to_camera_view as w2c
    boxes, anchors = res
    out = {"t0": T0, "fps": FPS, "boxes": [], "anchors": {}, "w": 1080, "h": 1160}
    nf = int(fr(29.6))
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
