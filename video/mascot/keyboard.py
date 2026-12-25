"""Keyboard Empire: a real keyboard that types a sentence and then turns into a game world (Cycles).
python keyboard.py <out dir> <first frame> <last frame> [step=1] [pct=100] [samples=10]
Frame f = video time f / 60. Every object is a pure function of the time (apply), so shards can start anywhere.
Times come from src/keys/words.json (voice starts at VO)."""
import json, math, os, random, sys

H_ = os.path.dirname(os.path.abspath(__file__))
OUT, F0, F1 = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
STEP = int(sys.argv[4]) if len(sys.argv) > 4 else 1
PCT = int(sys.argv[5]) if len(sys.argv) > 5 else 100
SMP = int(sys.argv[6]) if len(sys.argv) > 6 else 10
import bpy, bmesh
from mathutils import Vector

VO = 0.35
WORDS = json.load(open(os.path.join(H_, "../src/keys/words.json")))


def at(word, nth=1):
    for w in WORDS:
        if "".join(c for c in w["w"].lower() if c.isalnum()) == word:
            nth -= 1
            if nth == 0:
                return w["s"] + VO
    raise SystemExit("no word " + word)


PROMPT = "Build a keyboard empire where every key is a machine that makes coins"
_i0 = next(i for i, w in enumerate(WORDS) if w["w"] == "Build")


def typing():
    """[(char, time)] of the prompt: every word is typed while it is spoken"""
    out, ws = [], PROMPT.split(" ")
    for k, w in enumerate(ws):
        a, b = WORDS[_i0 + k]["s"], WORDS[_i0 + k + 1]["s"] if k < len(ws) - 1 else WORDS[_i0 + k]["e"]
        full = w + (" " if k < len(ws) - 1 else "")
        for j, c in enumerate(full):
            out.append((c, VO + a + (b - a) * j / len(full)))
    return out


T_ENTER, T_MAP, T_SCR, T_SHOP = at("enter"), at("map"), at("scripts"), at("shop")
T_HERE, T_STEP, T_KEY, T_PRINT = at("here"), at("step"), at("key", 2), at("printing")

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


_m = {}


def mat(hexc, rough=0.5, emit=0.0, metal=0.0):
    k = (hexc, rough, emit, metal)
    if k not in _m:
        m = bpy.data.materials.new(hexc)
        m.use_nodes = True
        p = m.node_tree.nodes["Principled BSDF"]
        p.inputs["Base Color"].default_value = (*srgb(hexc), 1)
        p.inputs["Roughness"].default_value = rough
        p.inputs["Metallic"].default_value = metal
        if emit:
            p.inputs["Emission Color"].default_value = (*srgb(hexc), 1)
            p.inputs["Emission Strength"].default_value = emit
        _m[k] = m
    return _m[k]


def empty(loc=(0, 0, 0), parent=None):
    e = bpy.data.objects.new("e", None)
    sc.collection.objects.link(e)
    e.parent, e.location = parent, loc
    return e


_mesh = {}


def put(key, make, m, loc, parent):
    """object with a shared mesh"""
    k = (key, m.name, m.as_pointer())
    if k not in _mesh:
        bm = make()
        me = bpy.data.meshes.new("m")
        bm.to_mesh(me)
        bm.free()
        for p in me.polygons:
            p.use_smooth = True
        if key[0] in ("box", "cyl"):  # weighted normals, baked once instead of a modifier per object
            o_ = bpy.data.objects.new("tmp", me)
            sc.collection.objects.link(o_)
            o_.modifiers.new("n", "WEIGHTED_NORMAL").keep_sharp = False
            dg = bpy.context.evaluated_depsgraph_get()
            me = bpy.data.meshes.new_from_object(o_.evaluated_get(dg), depsgraph=dg)
            bpy.data.objects.remove(o_)
        me.materials.append(m)
        _mesh[k] = me
    o = bpy.data.objects.new("o", _mesh[k])
    sc.collection.objects.link(o)
    o.parent, o.location = parent, loc
    return o


def _bev(bm, w, seg):
    bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.is_manifold and e.calc_face_angle(0) > 0.5], offset=w, segments=seg, affect="EDGES", profile=0.5)


def box(size, loc, m, parent=None, bevel=0.03, seg=3, top=1.0):
    size = tuple(round(s, 4) for s in size)

    def make():
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            k = top if v.co.z > 0 else 1.0
            v.co = (v.co.x * (size[0] - (1 - k)), v.co.y * (size[1] - (1 - k)), v.co.z * size[2])
        _bev(bm, min(bevel, min(size) * 0.45), seg)
        return bm
    o = put(("box", size, bevel, seg, top), make, m, loc, parent)
    return o


def cyl(r, h, loc, m, parent=None, rot=(0, 0, 0), r2=None, bevel=0.012, seg=28):
    def make():
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
        _bev(bm, min(bevel, h * 0.4), 2)
        return bm
    o = put(("cyl", r, h, r2, bevel, seg), make, m, loc, parent)
    o.rotation_euler = rot
    return o


def prism(pts, depth, loc, m, parent=None):
    def make():
        bm = bmesh.new()
        a = [bm.verts.new((x, -depth / 2, z)) for x, z in pts]
        b = [bm.verts.new((x, depth / 2, z)) for x, z in pts]
        bm.faces.new(a)
        bm.faces.new(list(reversed(b)))
        n = len(pts)
        for i in range(n):
            bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        _bev(bm, 0.02, 2)
        return bm
    return put(("pr", tuple(pts), depth), make, m, loc, parent)


# ------------------------------------------------------------------ easing
def cl(x):
    return min(1.0, max(0.0, x))


def glide(t, a, b):
    u = cl((t - a) / (b - a))
    return u * u * u * (u * (u * 6 - 15) + 10)


def grow(t, a, d=0.55):
    """0 -> 1 with one very small overshoot"""
    u = cl((t - a) / d)
    if u <= 0:
        return 0.0
    s = 0.9
    u -= 1
    return max(0.0, u * u * ((s + 1) * u + s) + 1)


def dip(t, a, down=0.045, hold=0.03, up=0.13):
    if t < a:
        return 0.0
    u = t - a
    if u < down:
        return math.sin(u / down * math.pi / 2)
    if u < down + hold:
        return 1.0
    return 1 - glide(u, down + hold, down + hold + up)


# ------------------------------------------------------------------ keyboard
ALPHA, MOD, LIME, ORANGE, CASE = "#f5f1e9", "#43464d", "#9be84a", "#ff8a4c", "#f3efe6"
ROWS = [
    [("esc", 1)] + [(c, 1) for c in "1234567890-="] + [("delete", 2)],
    [("tab", 1.5)] + [(c, 1) for c in "QWERTYUIOP[]"] + [("\\", 1.5)],
    [("caps", 1.75)] + [(c, 1) for c in "ASDFGHJKL;'"] + [("enter", 2.25)],
    [("shift", 2.25)] + [(c, 1) for c in "ZXCVBNM,./"] + [("shift ", 2.75)],
    [("ctrl", 1.25), ("opt", 1.25), ("cmd", 1.25), (" ", 6.25), ("cmd ", 1.25), ("fn", 1.25), ("opt ", 1.25), ("ctrl ", 1.25)],
]
font = bpy.data.fonts.load(os.path.join(H_, "keyfont.ttf"))
KH = 0.46  # cap height
KEYS = {}
rnd = random.Random(5)
root = empty()
CASE = [box((15.7, 5.75, 0.62), (0, 0, 0.0), mat("#f3efe6", 0.55), root, 0.2, 6), box((15.16, 5.16, 0.3), (0, 0, 0.2), mat("#8e897f", 0.8), root, 0.05)]
for o in CASE:
    o["z"] = o.location.z


def legend(txt, size, m, loc, parent, align="CENTER"):
    c = bpy.data.curves.new("t", "FONT")
    c.body, c.font, c.size, c.align_x, c.align_y, c.extrude = txt, font, size, align, "CENTER", 0.002
    c.resolution_u = 4
    o = bpy.data.objects.new("t", c)
    sc.collection.objects.link(o)
    c.materials.append(m)
    o.parent, o.location = parent, loc
    return o


for r, row in enumerate(ROWS):
    x = -7.5
    for name, w in row:
        k = name if name == " " else name.lower()
        e = empty((x + w / 2, 2 - r, 0.55 + 0.03 * abs(r - 2)), root)
        c = LIME if k == "enter" else ORANGE if k == "esc" else ALPHA if (len(name) == 1 and name != "\\") else MOD
        cap = box((w - 0.07, 0.93, KH), (0, 0, 0), mat(c, 0.42), e, 0.085, 5, top=0.86)
        dark = c in (MOD,)
        lm = mat("#f5f1e9" if dark else "#1f2024", 0.6)
        if name.strip():
            if len(name) == 1:
                legend(name, 0.34, lm, (0, 0.01, KH / 2 + 0.0015), e)
            else:
                legend(name.strip(), 0.19, lm, (0, 0.0, KH / 2 + 0.0015), e)
        KEYS[k] = {"o": e, "w": w, "p": Vector(e.location), "z": 0.0}
        x += w

PRESS = {}
for c, t in typing():
    PRESS.setdefault(c.lower(), []).append(t)
    if c.isupper():
        PRESS.setdefault("shift", []).append(t - 0.05)
PRESS["enter"] = [T_ENTER]
# opening: a slow wave runs over the keys
WAVE = [(k, 0.25 + 0.17 * (v["p"].x + 7.5) + 0.05 * v["p"].y) for k, v in KEYS.items()]


# ------------------------------------------------------------------ world
GOLD = mat("#ffbf2b", 0.28, 0.0, 0.55)
GOLD2 = mat("#f59a13", 0.35, 0.0, 0.3)
TOP = KH / 2
POPS = []  # (object, time, base scale)
MACH = []
G = 0.62  # height of the island's grass
T_RISE = T_ENTER + 0.45  # the island comes up, the case of the keyboard goes down
LETTERS = {c for c in "qwertyuiopasdfghjklzxcvbnm"} | {" "}


def show(o, t, s=1.0):
    POPS.append((o, t, s))
    return o


def coin(parent, loc=(0, 0, 0), r=0.12):
    g = empty(loc, parent)
    cyl(r, r * 0.34, (0, 0, 0), GOLD, g, (math.pi / 2, 0, 0))
    cyl(r * 0.62, r * 0.44, (0, 0, 0), GOLD2, g, (math.pi / 2, 0, 0))
    return g


def tree(p, x, y, k=1.0, c=0, z=0.0):
    g = empty((x, y, z), p)
    g.scale = (k,) * 3
    cyl(0.05, 0.26, (0, 0, 0.12), mat("#8a5a3a", 0.8), g)
    for j, (w, h) in enumerate(((0.46, 0.34), (0.35, 0.52), (0.22, 0.68))):
        box((w, w, 0.2), (0, 0, h), mat(("#3f9d55", "#52b264", "#68c675")[(j + c) % 3], 0.75), g, 0.035).rotation_euler = (0, 0, 0.35 * j + c)
    return g


def blob(rx, ry, h, loc, m, parent, seed=0, wob=0.06, n=56, sq=2.6, bevel=0.12):
    """flat land with a soft, slightly irregular coast"""
    def make():
        bm = bmesh.new()
        lo, hi = [], []
        for i in range(n):
            a = math.tau * i / n
            c, q = math.cos(a), math.sin(a)
            d = (abs(c) ** sq + abs(q) ** sq) ** (-1 / sq) * (1 + wob * (math.sin(3 * a + seed) * 0.6 + math.sin(5 * a + seed * 2.3) * 0.4))
            lo.append(bm.verts.new((rx * d * c, ry * d * q, 0)))
            hi.append(bm.verts.new((rx * d * c, ry * d * q, h)))
        bm.faces.new(list(reversed(lo)))
        bm.faces.new(hi)
        for i in range(n):
            bm.faces.new((lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i]))
        bmesh.ops.bevel(bm, geom=[e for e in bm.edges if all(v.co.z > h - 1e-4 for v in e.verts)], offset=bevel, segments=3, affect="EDGES", profile=0.5)
        return bm
    return put(("blob", rx, ry, h, seed, wob, sq, bevel), make, m, loc, parent)


def printer(k, t, col, x=0.0, on=None, at_=None, size=1.0):
    """coin press on a key (or anywhere on the map): the head stamps, a coin jumps out"""
    g = show(empty(at_ or (x, 0.06, TOP), None if at_ else KEYS[k]["o"]), t, size)
    body, dark = mat(col, 0.4), mat("#33363d", 0.5)
    box((0.62, 0.5, 0.3), (0, 0, 0.15), body, g, 0.05, 4)
    box((0.5, 0.05, 0.12), (0, -0.25, 0.14), dark, g, 0.015)
    for sx in (-1, 1):
        cyl(0.03, 0.42, (sx * 0.24, 0.08, 0.48), mat("#c9ccd2", 0.3, 0, 0.8), g)
    box((0.62, 0.34, 0.12), (0, 0.08, 0.72), body, g, 0.04)
    head = empty((0, 0.08, 0.56), g)
    box((0.3, 0.24, 0.1), (0, 0, 0), dark, head, 0.03)
    cyl(0.05, 0.12, (0, 0, 0.09), mat("#c9ccd2", 0.3, 0, 0.8), head)
    lamp = [cyl(0.035, 0.05, (0.2, -0.14, 0.32), mat("#5c6069", 0.4), g), cyl(0.036, 0.055, (0.2, -0.14, 0.32), mat("#a6ff4d", 0.3, 2.5), g)]
    MACH.append({"g": g, "t": t if on is None else on, "head": head, "lamp": lamp, "coins": [coin(g, r=0.1) for _ in range(5)], "seed": rnd.random() * 1.1, "x": rnd.uniform(-0.3, 0.3), "hero": on is not None})


dist = lambda k: (KEYS[k]["p"] - KEYS["enter"]["p"]).length
isle = empty()
SAND, GREEN, PATH = mat("#f6dfa6", 0.9), mat("#7ccb62", 0.9), mat("#eed9ae", 0.9)
blob(16.9, 11.6, 0.3, (0, 1.6, -0.62), mat("#bfe9ff", 0.6), isle, 1, 0.05)  # shallow water
blob(16.1, 10.8, 1.0, (0, 1.6, -0.62), SAND, isle, 1, 0.05)
blob(15.1, 9.8, 1.24, (0, 1.6, -0.62), GREEN, isle, 1, 0.05)
box((11.2, 4.5, 0.12), (-0.98, -0.5, G - 0.03), mat("#3d4048", 0.8), isle, 0.05)  # base of the giant keys


def road(i, x0, y0, x1, y1, w=1.0):
    box((abs(x1 - x0) + w, abs(y1 - y0) + w, 0.08), ((x0 + x1) / 2, (y0 + y1) / 2, G - 0.02 + 0.004 * i), PATH, isle, 0.035)


for i, q in enumerate(((-7.6, -3.7, 6.0, -3.7), (-7.6, 2.8, 9.0, 2.8), (-7.6, -3.7, -7.6, 2.8), (6.0, -3.7, 6.0, 2.8), (6.0, -0.6, 9.4, -0.6), (-11.4, -1.6, -7.6, -1.6), (-10.6, -1.6, -10.6, 2.6), (9.4, 2.8, 9.4, 4.4), (1.0, -7.6, 1.0, -3.7))):
    road(i, *q)

# hill with a waterfall
HILL = (-10.6, 7.0)
hill = show(empty((*HILL, G - 0.05)), T_MAP - 0.25)
for i, (rx, ry, h, ox, oy) in enumerate(((3.9, 2.9, 0.95, 0, 0), (2.9, 2.1, 1.85, -0.2, 0.35), (1.8, 1.35, 2.85, -0.3, 0.6))):
    blob(rx, ry, h - 0.16, (ox, oy, 0), mat(("#b98a5e", "#a87a50", "#b98a5e")[i], 0.9), hill, i + 2, 0.08, 36, 2.4, 0.06)
    blob(rx + 0.05, ry + 0.05, 0.22, (ox, oy, h - 0.18), mat(("#6abf58", "#7ccb62", "#8bd56d")[i], 0.9), hill, i + 2, 0.08, 36, 2.4, 0.09)
for (x, y, z, d, h) in ((0.55, -0.86, 1.9, 0.12, 1.95), (0.7, -1.85, 0.98, 0.12, 1.0), (0.85, -2.98, 0.0, 0.12, 0.95)):
    box((0.85, d, h), (x, y, z + h / 2), mat("#59c3ff", 0.25), hill, 0.05)
for (y, z, l) in ((-1.35, 1.9, 1.1), (-2.4, 0.97, 1.25), (-3.5, 0.02, 1.3)):
    box((0.85, l, 0.1), (0.72, y, z), mat("#7ed3ff", 0.25), hill, 0.03)
for i, (x, y, z, k) in enumerate(((-1.4, 0.7, 2.85, 1.7), (0.4, 1.2, 2.85, 1.5), (-2.4, -0.4, 1.85, 1.6), (1.9, 0.5, 1.85, 1.7), (-3.1, -1.2, 0.95, 1.6), (2.8, -0.9, 0.95, 1.5), (-1.2, -1.95, 0.95, 1.5))):
    tree(hill, x, y, k, i, z)

# trees, stones, lamps
r2 = random.Random(3)
SPOTS = [(-13.2, 3.4), (-13.6, 0.2), (-13.0, -3.0), (-11.2, -4.9), (-8.9, -5.6), (-6.2, -6.4), (-3.6, -5.6), (-1.4, -6.9), (3.4, -6.7), (5.6, -5.6), (8.3, -6.2), (10.9, -4.9), (13.2, -2.6), (13.7, 0.9), (13.4, 4.2), (12.4, 8.2), (6.2, 9.7), (-6.6, 9.9), (-5.9, 4.9), (4.4, 4.5), (-9.0, 0.6), (-5.0, -5.1), (12.0, 2.2), (2.6, 10.2), (-1.8, 10.4)]
for i, (x, y) in enumerate(SPOTS):
    show(tree(None, x, y, 1.0, i, G), T_MAP - 0.1 + 0.022 * i + 0.1 * r2.random(), r2.uniform(1.7, 2.5))
for i, (x, y) in enumerate(((-12.2, -4.0), (4.6, -7.3), (12.6, -4.0), (-4.4, 9.0), (11.7, 6.7), (-14.0, 2.0))):
    g = show(empty((x, y, G)), T_MAP + 0.1 + 0.05 * i)
    box((0.7, 0.55, 0.42), (0, 0, 0.18), mat("#a9b0ba", 0.8), g, 0.12).rotation_euler = (0, 0, i)
    box((0.4, 0.36, 0.28), (0.45, -0.18, 0.12), mat("#bcc3cc", 0.8), g, 0.09)
for i, (x, y) in enumerate(((-8.4, -4.4), (-3.2, -4.5), (2.0, -4.5), (6.9, -2.4), (6.9, 1.5), (-8.4, 3.6), (-2.9, 3.6), (8.4, 3.7))):
    g = show(empty((x, y, G)), T_MAP + 0.25 + 0.04 * i)
    cyl(0.05, 1.3, (0, 0, 0.65), mat("#43464d", 0.6), g)
    box((0.3, 0.3, 0.3), (0, 0, 1.4), mat("#ffe08a", 0.4, 0.7), g, 0.05)

# houses and the spawn point on the left
for i, (x, y, c, rc) in enumerate(((-12.6, 1.9, "#fff3dc", "#ff7a5c"), (-10.5, 3.6, "#ffe3c2", "#4b9dff"), (-12.4, -2.0, "#fff3dc", "#a37bff"))):
    g = show(empty((x, y, G)), T_MAP + 0.05 + 0.12 * i)
    box((1.6, 1.3, 1.0), (0, 0, 0.5), mat(c, 0.6), g, 0.05)
    prism([(-1.0, 0), (1.0, 0), (0, 0.85)], 1.5, (0, 0, 1.0), mat(rc, 0.6), g)
    box((0.36, 0.06, 0.62), (0.3, -0.65, 0.31), mat("#7a4a34", 0.6), g, 0.02)
    box((0.36, 0.06, 0.32), (-0.36, -0.65, 0.56), mat("#8fd8ff", 0.3), g, 0.02)
spawn = show(empty((-9.4, -2.9, G)), T_MAP + 0.05)
box((1.7, 1.7, 0.14), (0, 0, 0.07), mat("#dfe3ea", 0.5), spawn, 0.05)
box((1.3, 1.3, 0.06), (0, 0, 0.16), mat("#4b9dff", 0.4, 0.3), spawn, 0.03)

# pier and boat
pier = show(empty((1.0, -9.0, 0.1)), T_MAP + 0.2)
for i in range(7):
    box((1.3, 0.42, 0.1), (0, 0.9 - 0.47 * i, 0.32), mat(("#c98a55", "#b87a48")[i % 2], 0.7), pier, 0.02)
for x in (-0.6, 0.6):
    for y in (0.4, -0.9, -2.0):
        cyl(0.08, 1.2, (x, y, 0.05), mat("#8a5a3a", 0.8), pier)
boat = show(empty((3.6, -10.8, -0.2)), T_MAP + 0.35)
prism([(-1.1, 0.5), (-0.8, 0), (0.7, 0), (1.25, 0.5)], 0.95, (0, 0, 0), mat("#ff7a5c", 0.5), boat)
cyl(0.05, 2.0, (0, 0, 1.3), mat("#8a5a3a", 0.7), boat)
prism([(0.1, 0), (1.0, 0), (0.1, 1.5)], 0.05, (0, 0, 0.7), mat("#ffffff", 0.6), boat)

# coin presses: small ones on the giant keys, big ones as the factory behind
COLS = ["#ff7a5c", "#4b9dff", "#ffc44d", "#a37bff", "#35c9ae"]
for i, k in enumerate(["e", "t", "o", "p"]):
    printer(k, T_SCR - 0.1 + 0.07 * i, COLS[i % 5])
for i, x in enumerate((-4.4, -1.0, 2.4)):
    printer("", T_SCR - 0.15 + 0.12 * i, COLS[(i * 2 + 1) % 5], at_=(x, 4.9, G), size=3.1)
printer("l", T_SCR + 0.25, "#9be84a", on=T_KEY + 0.12)

# the name of the game, built from giant keys
sign = empty((-1.0, 8.4, G))
for row, (word, z) in enumerate((("KEYBOARD", 3.35), ("EMPIRE", 1.55))):
    for i, c in enumerate(word):
        g = show(empty(((i - (len(word) - 1) / 2) * 1.72, 0, z), sign), T_SHOP + 0.2 + 0.05 * (i + 5 * row), 1.62)
        g.rotation_euler = (math.pi / 2 - 0.12, 0, 0)
        box((0.95, 0.95, 0.42), (0, 0, 0), mat("#f5f1e9" if row == 0 else "#ffc44d", 0.42), g, 0.085, 5, top=0.86)
        legend(c, 0.62, mat("#1f2024", 0.6), (0, 0.015, 0.2125), g)
for x in (-5.4, -1.8, 1.8, 5.4):
    show(cyl(0.12, 1.2, (x, 0.1, 0.4), mat("#8a5a3a", 0.8), sign), T_SHOP + 0.1)

# space bar: conveyor belt that carries coins into a vault
sp = KEYS[" "]["o"]
belt = show(empty((0, 0, TOP), sp), T_SCR - 0.05)
box((5.7, 0.62, 0.1), (0, 0, 0.05), mat("#33363d", 0.6), belt, 0.03)
for y in (-0.34, 0.34):
    box((5.8, 0.07, 0.17), (0, y, 0.08), mat("#ffc44d", 0.45), belt, 0.025)
SLATS = [box((0.09, 0.56, 0.02), (0, 0, 0.105), mat("#4d515a", 0.6), belt, 0.006) for _ in range(20)]
RIDE = [coin(belt, r=0.15) for _ in range(11)]
vault = show(empty((KEYS["cmd "]["p"].x + 0.1, -2, G)), T_SCR + 0.1, 1.15)
box((1.0, 0.82, 0.86), (0, 0, 0.43), mat("#4b9dff", 0.4), vault, 0.07, 4)
box((0.08, 0.5, 0.42), (-0.5, 0, 0.3), mat("#1f2937", 0.6), vault, 0.02)
cyl(0.24, 0.08, (0, -0.42, 0.45), mat("#dfe3ea", 0.3, 0, 0.7), vault, (math.pi / 2, 0, 0))
for a in range(3):
    box((0.42, 0.05, 0.05), (0, -0.47, 0.45), mat("#8e97a6", 0.35, 0, 0.7), vault, 0.015).rotation_euler = (0, a * math.pi / 3, 0)

# shop on the right of the number row
sh = show(empty((10.2, 0.75, G)), T_SHOP - 0.12, 1.9)
box((1.6, 0.6, 0.42), (0, 0.02, 0.21), mat("#fff3dc", 0.6), sh, 0.04)
box((1.7, 0.7, 0.07), (0, 0, 0.45), mat("#c98a55", 0.6), sh, 0.02)
for sx in (-1, 1):
    for y in (-0.28, 0.28):
        cyl(0.035, 0.75, (sx * 0.74, y, 0.8), mat("#fff3dc", 0.6), sh)
for i in range(7):
    b = box((0.26, 0.98, 0.07), (-0.78 + 0.26 * i, -0.03, 1.2), mat(("#ff5d55", "#ffffff")[i % 2], 0.55), sh, 0.025)
    b.rotation_euler = (0.32, 0, 0)
for i, c in enumerate(("#4b9dff", "#9be84a", "#a37bff", "#ffc44d")):
    box((0.2, 0.2, 0.2), (-0.54 + 0.36 * i, -0.02, 0.59), mat(c, 0.4), sh, 0.04).rotation_euler = (0, 0, 0.3 * i)

# headquarters on enter: the empire
hq = show(empty((9.6, 6.6, G)), T_MAP + 0.15, 2.5)
CR, RF = mat("#fff3dc", 0.6), mat("#3fae5a", 0.55)
box((1.55, 0.72, 0.6), (0, 0.02, 0.3), CR, hq, 0.05)
for sx in (-1, 1):
    box((0.42, 0.42, 1.0), (sx * 0.72, 0.0, 0.5), CR, hq, 0.04)
    prism([(-0.27, 0), (0.27, 0), (0, 0.34)], 0.5, (sx * 0.72, 0.0, 1.0), RF, hq)
box((0.66, 0.5, 1.35), (0, 0.06, 0.67), CR, hq, 0.05)
box((0.3, 0.05, 0.4), (0, -0.36, 0.2), mat("#7a4a34", 0.6), hq, 0.02)
for sx in (-0.42, 0.42):
    box((0.16, 0.05, 0.2), (sx, -0.35, 0.34), mat("#ffd97a", 0.4, 0.9), hq, 0.015)
crown = empty((0, 0.06, 1.42), hq)
cyl(0.3, 0.16, (0, 0, 0.08), GOLD, crown, seg=30)
for i in range(6):
    a = i * math.tau / 6
    cyl(0.085, 0.26, (0.235 * math.cos(a), 0.235 * math.sin(a), 0.26), GOLD, crown, r2=0.012, seg=12, bevel=0.004)

# ------------------------------------------------------------------ players
SHIRTS = ["#9be84a", "#ff7a5c", "#4b9dff", "#ffc44d", "#a37bff", "#ff7fb6"]
HAIR = ["#8a3f22", "#2b2430", "#d9a441", "#5a3524"]
SKIN = ["#ffd9b0", "#f0b98a", "#c98a5c", "#8f5a3c"]


def guy(i, S=0.2):
    g = empty()
    b = empty((0, 0, 0), g)
    b.scale = (S,) * 3
    SH, HA, SK, PA, EY = mat(SHIRTS[i % 6], 0.6), mat(HAIR[i % 4], 0.6), mat(SKIN[(i * 3) % 4], 0.6), mat(["#2a3350", "#3b2c4a"][i % 2], 0.6), mat("#17131a", 0.3)
    legs, arms = [], []
    for sx in (-1, 1):
        l_ = empty((sx * 0.27, 0, 0.95), b)
        box((0.5, 0.52, 0.95), (0, 0, -0.475), PA, l_, 0.06)
        legs.append(l_)
        a_ = empty((sx * 0.78, 0, 1.95), b)
        box((0.42, 0.5, 0.95), (0, 0, -0.42), SH, a_, 0.06)
        box((0.4, 0.48, 0.28), (0, 0, -0.96), SK, a_, 0.06)
        arms.append(a_)
    box((1.1, 0.56, 1.1), (0, 0, 1.5), SH, b, 0.07)
    h = empty((0, 0, 2.08), b)
    box((0.88, 0.8, 0.82), (0, 0, 0.42), SK, h, 0.16)
    box((1.0, 0.96, 0.34), (0, 0.03, 0.82), HA, h, 0.13)
    box((1.0, 0.34, 0.6), (0, 0.33, 0.52), HA, h, 0.1)
    for sx in (-1, 1):
        cyl(0.075, 0.03, (sx * 0.19, -0.41, 0.46), EY, h, (math.pi / 2, 0, 0), bevel=0.005, seg=16)
    for x_, z_, a_ in ((-0.12, 0.235, 0.6), (0, 0.2, 0), (0.12, 0.235, -0.6)):
        box((0.15, 0.03, 0.055), (x_, -0.41, z_), EY, h, 0.01).rotation_euler = (0, a_, 0)
    return {"g": g, "b": b, "legs": legs, "arms": arms, "h": h, "S": S}


def surface(x, y):
    """height of the ground below a point (giant keys sink under feet)"""
    r = int(round(2 - y))
    if 1 <= r < 4:
        for k, v in KEYS.items():
            if k in LETTERS and abs(v["p"].y - (2 - r)) < 0.1 and abs(x - v["p"].x) <= v["w"] / 2:
                return v["o"].location.z + TOP
    return G + 0.03


def pose(d, x, y, z, yaw, run, s=1.0, up=0.0, lean=0.0):
    d["g"].location, d["g"].rotation_euler, d["g"].scale = (x, y, z), (0, 0, yaw), (max(s, 1e-4),) * 3
    d["b"].rotation_euler = (lean, 0, 0)
    for k, sx in enumerate((-1, 1)):
        d["legs"][k].rotation_euler = (run * sx, 0, 0)
        d["arms"][k].rotation_euler = (-run * sx * 0.9, sx * -up, 0)


CROWD = [guy(1 + i % 5) for i in range(12)]
# walks there and back: (x, y) from, (x, y) to, seconds one way, phase
LOOPS = [((-5.6, 1.0), (-4.0, 1.0), 1.9, 0.0), ((0.6, 1.0), (1.5, 1.0), 1.3, 0.2), ((-4.9, -1.0), (-2.7, -1.0), 2.2, 0.9), ((3.2, -3.7), (-6.6, -3.7), 6.2, 0.5), ((-7.6, 2.2), (-7.6, -3.2), 3.6, 0.3), ((-5.8, 2.85), (5.4, 2.85), 7.0, 0.6),
         ((6.0, 2.4), (6.0, -3.0), 3.4, 0.8), ((7.0, -0.6), (9.6, -0.6), 2.0, 0.1), ((-11.2, -1.6), (-8.2, -1.6), 2.3, 0.4), ((9.4, 3.2), (9.4, 4.5), 1.3, 0.6), ((1.0, -4.4), (1.0, -7.4), 2.2, 0.2), ((8.6, 2.8), (6.6, 2.8), 1.6, 0.9)]
HERO = guy(0, 0.21)
hx0, hx1 = KEYS["a"]["p"].x, KEYS["k"]["p"].x


def hero(t):
    """runs along the home row, then hops onto K"""
    a, b, land = T_HERE - 0.25, T_STEP + 0.12, T_KEY + 0.05
    j = hx1 - 1.0
    if t < b:
        u = cl((t - a) / (b - a))
        return hx0 + (j - hx0) * u, 0.0, 0.055 * abs(math.sin(t * 13)) * glide(t, a - 0.05, a + 0.2), glide(t, a - 0.05, a + 0.2)
    u = cl((t - b) / (land - b))
    return j + 0.86 * u, -0.02 * u, 0.42 * 4 * u * (1 - u), 1 - u


STACK = [coin(None, r=0.105) for _ in range(26)]


# ------------------------------------------------------------------ camera
CAMK = [  # time, azimuth, elevation, distance, target x y z, lens, fstop
    (-0.6, -38, 15, 7.6, -3.2, 0.2, 0.85, 50, 1.0),
    (2.2, -26, 19, 8.6, -0.6, 0.2, 0.8, 50, 1.3),
    (4.3, -9, 33, 13.0, 0.4, 0.5, 1.5, 46, 4),
    (6.2, -2.5, 41, 17.6, 0.0, 1.35, 2.9, 44, 9),
    (9.9, 2.0, 41, 17.0, 0.3, 1.3, 2.8, 44, 9),
    (11.0, 12, 33, 12.2, 3.0, 0.5, 1.5, 46, 4),
    (T_ENTER, 21, 25, 7.0, 5.6, 0.1, 0.72, 50, 1.4),
    (T_ENTER + 0.45, 20, 26, 7.6, 5.2, 0.1, 0.72, 50, 1.8),
    (T_ENTER + 1.15, 15, 28, 17.0, 1.0, 0.2, 1.5, 46, 6),
    (T_MAP + 0.1, 6, 31, 39.0, 0.3, 0.8, 3.9, 44, 14),
    (T_SHOP + 0.2, -7, 31, 40.0, 0.0, 1.0, 4.5, 44, 14),
    (T_SHOP + 2.4, -19, 28, 36.5, 0.2, 1.0, 5.4, 44, 14),
    (at("starts") + 0.4, -10, 34, 37.0, 0.0, 1.6, 6.2, 44, 14),
    (at("what", 2) - 0.1, -18, 32, 35.5, -0.4, 1.4, 5.9, 44, 14),
    (T_HERE + 0.1, -33, 17, 6.0, -5.1, 0.0, 1.1, 46, 1.6),
    (T_HERE + 1.0, -26, 19, 5.6, -2.8, 0.0, 1.05, 46, 1.6),
    (T_STEP, -21, 20, 5.0, 0.6, 0.0, 1.05, 46, 1.6),
    (T_KEY + 0.5, -14, 20, 4.3, 2.2, 0.0, 1.15, 46, 2.0),
    (T_PRINT + 0.6, -7, 21, 4.5, 2.2, 0.0, 1.2, 46, 2.0),
    (at("then", 2) + 0.2, 6, 30, 38.0, 0.1, 1.0, 6.3, 44, 14),
    (at("now") + 0.1, -3, 31, 39.0, 0.0, 1.4, 6.9, 44, 14),
    (at("now") + 1.9, -9, 30, 38.0, 0.0, 1.4, 6.8, 44, 14),
]


def pchip(K, t):
    n = len(K)
    if t <= K[0][0]:
        return K[0][1:]
    if t >= K[-1][0]:
        return K[-1][1:]
    i = max(j for j in range(n - 1) if K[j][0] <= t)
    out = []
    for c in range(1, len(K[0])):
        def slope(j):
            if j == 0 or j == n - 1:
                return 0.0
            h0, h1 = K[j][0] - K[j - 1][0], K[j + 1][0] - K[j][0]
            d0, d1 = (K[j][c] - K[j - 1][c]) / h0, (K[j + 1][c] - K[j][c]) / h1
            if d0 * d1 <= 0:
                return 0.0
            w0, w1 = 2 * h1 + h0, h1 + 2 * h0
            return (w0 + w1) / (w0 / d0 + w1 / d1)
        h = K[i + 1][0] - K[i][0]
        u = (t - K[i][0]) / h
        m0, m1 = slope(i) * h, slope(i + 1) * h
        out.append((2 * u ** 3 - 3 * u ** 2 + 1) * K[i][c] + (u ** 3 - 2 * u ** 2 + u) * m0 + (3 * u ** 2 - 2 * u ** 3) * K[i + 1][c] + (u ** 3 - u ** 2) * m1)
    return out


def cam_at(t):
    """spline through the keys, blurred over time (sigma 0.16 s): no visible start or stop"""
    K = CAMK
    s, ws = [0.0] * 8, 0.0
    for j in range(-9, 10):
        w = math.exp(-((j * 0.045) ** 2) / (2 * 0.16 ** 2))
        v = pchip(K, t + j * 0.045)
        s = [a + b * w for a, b in zip(s, v)]
        ws += w
    s = [a / ws for a in s]
    s[0] += 1.4 * math.sin(t * 0.8)  # gentle sway left and right
    s[1] += 0.35 * math.sin(t * 0.6 + 1)
    return s


cam_d = bpy.data.cameras.new("cam")
cam = bpy.data.objects.new("cam", cam_d)
sc.collection.objects.link(cam)
sc.camera = cam
cam_d.dof.use_dof = True
cam_d.sensor_fit = "HORIZONTAL"


# ------------------------------------------------------------------ state at time t
def apply(t):
    act2 = t > T_HERE - 1.5
    hxp, hyp, hop, running = hero(t)
    wave_in = {k: T_ENTER + 0.05 + 0.055 * dist(k) for k in KEYS}
    for k, v in KEYS.items():
        z = 0.0
        for p in PRESS.get(k, ()):
            z -= 0.15 * dip(t, p) if k != "enter" else 0.2 * dip(t, p, 0.07, 0.1, 0.35)
        w = t - wave_in[k]
        if 0 < w < 0.9 and False:
            z += 0.16 * math.sin(w / 0.9 * math.pi * 2) * -1 * (1 - w / 0.9)
        if act2:
            near = max(0.0, 1 - abs(hxp - v["p"].x) / (v["w"] * 0.62)) if abs(v["p"].y - hyp) < 0.3 else 0.0
            if k == "k":
                z -= 0.11 * glide(t, T_KEY + 0.02, T_KEY + 0.14)
            elif k in "asdfghj" and t > T_HERE - 0.4:
                z -= 0.075 * min(1, near * 1.8) * (1 if t < T_KEY else 0)
        if k in LETTERS:  # jump out of the case, the island comes up below, then land in it
            a_ = T_RISE - 0.1 + 0.03 * (v["p"].x + 6) / 1.2
            u = cl((t - a_) / 1.75)
            z += 2.1 * (4 * u * (1 - u)) ** 1.2
            q = (0.5 if k != " " else 0.12) * math.sin(u * math.pi)
            v["o"].rotation_euler = (q * math.sin(v["p"].x * 1.7), q * math.sin(v["p"].x + v["p"].y * 2 + 1), 0)
        else:
            z -= 2.4 * glide(t, T_RISE, T_RISE + 1.3)
        v["o"].location.z = v["p"].z + z
    for o in CASE:
        o.location.z = o["z"] - 2.4 * glide(t, T_RISE, T_RISE + 1.3)
        o.rotation_euler = (0.42 * glide(t, T_RISE - 0.1, T_RISE + 0.9), -0.12 * glide(t, T_RISE - 0.1, T_RISE + 0.9), 0)  # tilted, so it dips into the sea bit by bit
    # the land spreads out from the middle (a flat top would break through the sea within one frame)
    k = glide(t, T_RISE - 0.05, T_RISE + 1.5)
    isle.scale = (max(k, 0.002), max(k, 0.002), 1)
    isle.location.z = -1.1 * (1 - glide(t, T_RISE - 0.1, T_RISE + 0.5))
    boat.rotation_euler = (0.05 * math.sin(t * 1.3), 0.04 * math.sin(t * 1.7), -0.35)
    for k, tw in WAVE:
        KEYS[k]["o"].location.z -= 0.13 * dip(t, tw, 0.16, 0.02, 0.4)
    for o, a, s in POPS:
        g = s * grow(t, a)
        o.scale = (max(g, 1e-4),) * 3
        o.hide_render = g < 1e-3
        for c in o.children_recursive:
            c.hide_render = g < 1e-3
    for m in MACH:
        on = t > m["t"]
        u = ((t + m["seed"]) % 1.1) / 1.1 if not m["hero"] else ((t - m["t"]) % 0.42) / 0.42
        st = glide(u, 0.0, 0.14) * (1 - glide(u, 0.2, 0.5)) if on else 0.0
        m["head"].location.z = 0.56 - 0.17 * st
        if not m["g"].hide_render:
            m["lamp"][0].hide_render, m["lamp"][1].hide_render = on, not on
        for j, c in enumerate(m["coins"]):
            if m["hero"]:
                hide = True
                q = 0
            else:
                per, off = 1.1, j * 1.1
                q = ((t + m["seed"]) - off) % 5.5 - 0.2
                hide = not on or not 0 < q < 0.95 or t - m["t"] < 0.5
            for cc in c.children:
                cc.hide_render = hide or m["g"].hide_render
            if not hide:
                c.location = (m["x"] * q, -0.28 - 0.12 * q, 0.35 + 1.75 * q - 1.85 * q * q)
                c.rotation_euler = (q * 5, 0, q * 7)
                e = 1 - glide(q, 0.75, 0.95)
                c.scale = (max(e, 1e-3),) * 3
    for i, s in enumerate(SLATS):
        s.location.x = -2.8 + ((i / 20 * 5.6) + max(0, t - T_SCR) * 0.9) % 5.6
    for i, c in enumerate(RIDE):
        x = -2.7 + ((i / 11 * 5.6) + max(0, t - T_SCR) * 0.9) % 5.6
        c.location = (x, 0.12 * math.sin(i * 2.4), 0.27)
        c.rotation_euler = (0, 0, 0.5 * math.sin(i * 1.7) + t * 1.2)
        k = grow(t, T_SCR + 0.25 + 0.05 * i, 0.4) * cl((2.78 - x) / 0.15) * cl((x + 2.75) / 0.12)
        c.scale = (max(k, 1e-3),) * 3
    crown.rotation_euler = (0, 0, t * 0.8)
    crown.location.z = 1.42 + 0.04 * math.sin(t * 2.2)
    for i, ((ax, ay), (bx, by), d, ph) in enumerate(LOOPS):
        t0 = T_SHOP + 0.15 + 0.07 * i
        u = ((t + ph * 2) / d) % 2
        fwd = u < 1
        q = u if fwd else 2 - u
        x, y = ax + (bx - ax) * q, ay + (by - ay) * q
        turn = glide(u % 1, 0.0, 0.14)
        yaw = math.atan2(bx - ax, -(by - ay)) + (0 if fwd else math.pi) + (1 - turn) * math.pi
        pose(CROWD[i], x, y - (0.22 if i < 3 else 0), surface(x, y) + 0.03 * abs(math.sin(t * 12 + i)), yaw, 0.75 * math.sin(t * 12 + i), grow(t, t0, 0.4) * (1 if i < 3 else 1.5))
    if act2:
        on = glide(t, T_KEY + 0.1, T_KEY + 0.4)
        cheer = glide(t, T_PRINT - 0.1, T_PRINT + 0.25)
        back_ = glide(t, T_KEY + 0.1, T_KEY + 0.45)
        x, y = hxp - 0.0 * back_, hyp - 0.0
        jump = 0.12 * abs(math.sin((t - T_PRINT) * 7)) * cheer
        pose(HERO, x, y - 0.28 * glide(t, T_STEP, T_KEY), surface(x, y) + hop + jump, math.pi / 2 - (math.pi / 2 + 0.25) * on, 0.95 * math.sin(t * 13) * running * (1 - on), grow(t, T_HERE - 1.4), 2.6 * cheer + 0.5 * (1 - running) * (1 - cheer) * on, 0.12 * running)
        HERO["h"].rotation_euler = (0, 0, 0)
    else:
        pose(HERO, 0, 0, -5, 0, 0, 0)
    # coins of the hero key: fly up, then pile up around the machine
    kp = KEYS["l"]["o"].location
    for i, c in enumerate(STACK):
        q = t - (T_KEY + 0.3 + 0.085 * i)
        if q < 0 or not act2:
            c.scale = (1e-4,) * 3
            continue
        a = i * 2.39996
        rr = 0.30 + 0.05 * (i % 4)
        tx, ty = -0.45 + 0.42 * math.cos(a), -0.28 + 0.13 * math.sin(a)
        tz = TOP + 0.03 + 0.036 * (i // 7) - (0.11 if tx < -0.5 else 0)
        u = cl(q / 0.62)
        z0 = TOP + 0.42
        c.location = (kp.x + tx * u, kp.y - 0.12 + ty * u, kp.z + z0 + (tz - z0) * u + 1.9 * 4 * 0.33 * u * (1 - u))
        fl = glide(u, 0.6, 1.0)
        c.rotation_euler = (math.pi / 2 * fl + (1 - fl) * q * 9, 0, a)
        c.scale = (min(1, q * 9),) * 3
    az, el, d, x, y, z, lens, fs = cam_at(t)
    az, el = math.radians(az), math.radians(el)
    tg = Vector((x, y, z))
    p = tg + Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * d
    cam.location = p
    cam.rotation_euler = (tg - p).to_track_quat("-Z", "Y").to_euler()
    cam_d.lens = lens
    cam_d.dof.focus_distance = d
    cam_d.dof.aperture_fstop = fs


# ------------------------------------------------------------------ light, ground, render
def light(loc, size, energy, target, color=(1, 1, 1)):
    l = bpy.data.lights.new("l", "AREA")
    l.size, l.energy, l.color = size, energy, color
    o = bpy.data.objects.new("l", l)
    sc.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


light((-9, 7, 13), 5, 1900, (0, 0, 0), (1, 0.955, 0.9))
light((10, -9, 9), 10, 700, (0, 0, 0), (0.92, 0.96, 1))
bm = bmesh.new()
bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=400)
put(("floor",), lambda: bm, mat("#74bdf0", 0.95, 0.16), (0, 0, -0.33), None)
w = bpy.data.worlds.new("w")
sc.world = w
w.use_nodes = True
bg = w.node_tree.nodes["Background"]
bg.inputs[0].default_value, bg.inputs[1].default_value = (0.96, 0.975, 1, 1), 0.64
r = sc.render
r.engine, r.film_transparent, r.use_persistent_data = "CYCLES", False, True
r.resolution_x, r.resolution_y, r.resolution_percentage = 1920, 1080, PCT
r.image_settings.file_format, r.image_settings.color_mode, r.image_settings.compression = "PNG", "RGB", 15
if os.environ.get("THREADS"):
    r.threads_mode, r.threads = "FIXED", int(os.environ["THREADS"])
sc.view_settings.view_transform = "Standard"
c = sc.cycles
c.samples, c.use_denoising, c.use_adaptive_sampling, c.adaptive_threshold = SMP, True, True, 0.03
c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 3, 2, 2, 0, 2
c.caustics_reflective = c.caustics_refractive = False
c.use_fast_gi = True
c.denoising_prefilter, c.denoising_quality = os.environ.get("PF", "ACCURATE"), os.environ.get("DQ", "BALANCED")
os.makedirs(OUT, exist_ok=True)
if __name__ == "__main__":
    import time
    for f in ([int(x) for x in os.environ['FRAMES'].split(',')] if os.environ.get('FRAMES') else range(F0, F1 + 1, STEP)):
        t0 = time.time()
        sc.frame_set(1)
        apply(f / 60)
        r.filepath = os.path.join(OUT, f"k_{f:04d}.png")
        if not os.path.exists(r.filepath):
            bpy.ops.render.render(write_still=True)
        print("FRAME", f, round(time.time() - t0, 1), flush=True)
