"""Dog film: the 3D shots of the video "How to Make Roblox Games With Claude (FREE SKILL)" (Cycles, transparent pictures).
python dog.py <out dir> <shard> <shards>            FRAMES=120,12.5 python dog.py <out dir>  (single pictures, 12.5 = seconds)
SPRITES=1 python dog.py <out dir>                   the walking dog as a loop and the single objects
Frame f = video time f / 60. Everything is a pure function of the time, so shards can start anywhere.
Times come from src/dog/words.json. The hero is the Risebrick character of build.py, here with legs."""
import json, math, os, random, sys, types

H_ = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
SHARD, SHARDS = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (0, 1)
PCT, SMP = int(os.environ.get("PCT", 100)), int(os.environ.get("SMP", 14))
sys.argv = [sys.argv[0]]
sys.path.insert(0, H_)
import bpy, bmesh
from mathutils import Vector
import rigpose
from face import face_png

WORDS = json.load(open(os.path.join(H_, "../src/dog/words.json")))
_n = ["".join(c for c in w["w"].lower() if c.isalnum()) for w in WORDS]


def say(phrase, k=0, nth=1):
    """film time of the k-th word of a spoken phrase (same rule as say() in src/dog/kit.tsx)"""
    p = phrase.lower().split()
    for i in range(len(_n) - len(p) + 1):
        if _n[i:i + len(p)] == p:
            nth -= 1
            if nth == 0:
                return WORDS[i + k]["s"]
    raise SystemExit("not spoken: " + phrase)


END = WORDS[-1]["e"]
# ------------------------------------------------------------------ the hero (build.py without its render setup) and the shared helpers
_b = open(os.path.join(H_, "build.py")).read()
HB = {"__file__": os.path.join(H_, "build.py"), "__name__": "build"}
exec(_b[:_b.index("# ------------------------------------------------------------------ render setup")], HB)
sc = bpy.context.scene
_src = open(os.path.join(H_, "keyboard.py")).read()
_cut = lambda a, b: _src[_src.index(a):_src.index(b, _src.index(a))]
rnd = random.Random(7)
# weighted normals are baked in a small scene of their own, so building the world stays quick
_ts = bpy.data.scenes.new("bake")
_h = _cut("def srgb(", "# ------------------------------------------------------------------ keyboard")
_h = _h.replace('sc.collection.objects.link(o_)', '_ts.collection.objects.link(o_)').replace('dg = bpy.context.evaluated_depsgraph_get()', 'with bpy.context.temp_override(scene=_ts, view_layer=_ts.view_layers[0]):\n                dg = bpy.context.evaluated_depsgraph_get()')
exec(_h)
exec(_cut("SHIRTS = [", "def surface("))
exec(_cut("def pose(", "CROWD = "))
exec(_cut("def pchip(", "def cam_at("))
exec(_cut("def light(", "light((-9"))
exec(_cut("def blob(", "def printer("))
exec(_cut("def vis(", "def part2("))
guy_pose = pose
font = bpy.data.fonts.load(os.path.join(H_, "dogfont.ttf"))
R = math.radians
lerp = lambda a, b, k: a + (b - a) * k

GRASS, GRASS2, ROAD, LINE, KERB, WALL, WALL2, DARK, LIME, LEAF, LEAF2, GLASS, WOOD, SOIL = (mat(c, r_) for c, r_ in (
    ("#8ed168", 0.9), ("#a3dc78", 0.9), ("#7d87ab", 0.85), ("#fff6e3", 0.6), ("#ffe9c7", 0.75), ("#fff3dd", 0.6), ("#ffd98a", 0.65), ("#33406b", 0.5),
    ("#a6ff4d", 0.38), ("#4fb45c", 0.75), ("#6cc763", 0.75), ("#4d6cab", 0.2), ("#c08a58", 0.7), ("#b98457", 0.9)))
CORAL, SKYB, BUTTER, MINT, PEACH, TERRA, TEAL, BLUE = (mat(c, r_) for c, r_ in (
    ("#ffa383", 0.6), ("#a4d6fb", 0.6), ("#ffd05c", 0.55), ("#a5e2c3", 0.6), ("#ffd3b0", 0.65), ("#ee9462", 0.65), ("#2fa79b", 0.6), ("#2f5bff", 0.4)))
HILL, HILL2, PETAL, SNOW = mat("#a9dd8b", 0.95), mat("#c3e8a4", 0.95), mat("#ff9d6b", 0.7), mat("#ffffff", 0.9, 0.25)
WALLS, ROOFS = [WALL, CORAL, SKYB, BUTTER, MINT, PEACH], [TERRA, DARK, TEAL, BLUE, TERRA, DARK]
FUR, FUR2, CREAM, NOSE, TONGUE, GOLD, WARM = (mat(c, r_) for c, r_ in (("#e0a05c", 0.72), ("#84502b", 0.72), ("#fff0d9", 0.7), ("#1c1e22", 0.25), ("#ff8fa0", 0.45), ("#ffc93d", 0.3), ("#ffe9a8", 0.5)))

HERO_ROOT = bpy.data.objects["root"]
HS = 0.31
hero_g = empty()
HERO_ROOT.parent = hero_g
HERO_ROOT.scale = (HS,) * 3
SHOE = mat("#f4f3ee", 0.5)
PANTS = mat("#2a2d33", 0.7)
hips, knees = [], []
for sx in (-1, 1):
    h_ = empty((sx * 0.48, 0, -0.45), HERO_ROOT)
    box((0.9, 0.94, 0.86), (0, 0, -0.36), PANTS, h_, 0.16, 5)
    k_ = empty((0, 0, -0.74), h_)
    box((0.86, 0.9, 0.8), (0, 0, -0.3), PANTS, k_, 0.15, 5)
    box((0.92, 1.12, 0.34), (0, -0.1, -0.76), SHOE, k_, 0.13, 5)
    box((0.94, 1.14, 0.1), (0, -0.1, -0.9), mat("#a6ff4d", 0.5), k_, 0.04, 3)
    hips.append(h_)
    knees.append(k_)
FOOT = 0.45 + 0.74 + 0.95  # distance pelvis pivot -> ground in hero units
face_img = bpy.data.objects["face"].data.materials[0].node_tree.nodes["faceimg"]
_faces = {}
FDIR = os.path.join(OUT, "_faces")


def look(open_=0.0, eyes="open", blink=0.0, lx=0.0, ly=0.0, wide=0.0, brow=None, smile=1.0):
    k = (round(cl(open_) * 8) * 2, eyes, round(blink * 2), round(lx * 3), round(ly * 3), round(wide * 2), brow, smile)
    if k not in _faces:
        os.makedirs(FDIR, exist_ok=True)
        p = os.path.join(FDIR, f"{SHARD}_{len(_faces)}.png")
        face_png(k, p)
        _faces[k] = bpy.data.images.load(p)
    face_img.image = _faces[k]


def hero(x, y, z, yaw, run=0.0, gait=0.0, arms=None, head=(0, 0, 0), torso=(0, 0, 0), bob=0.0, bend=(0, 0), s=1.0):
    """yaw 0 looks at the camera (-Y), 90 = to the right. gait = phase of the walk in turns, run = size of the steps"""
    a = gait * math.tau
    for i, sg in enumerate((1, -1)):
        sw = math.sin(a) * sg
        hips[i].rotation_euler = (-0.62 * run * sw - bend[0], 0, 0)
        knees[i].rotation_euler = (0.95 * run * max(0, -math.cos(a) * sg) ** 1.4 + bend[1], 0, 0)
    drop = 0.1 * run * abs(math.sin(a))
    hero_g.location, hero_g.rotation_euler, hero_g.scale = (x, y, z + (FOOT - 0.02 - drop) * HS * s + bob), (0, 0, yaw), (s,) * 3
    d = {"torso.fwd": torso[0] + 3 * run, "torso.side": torso[1] + 2.2 * run * math.sin(a), "torso.yaw": torso[2] + 5 * run * math.sin(a),
         "head.pitch": head[0] + 1.6 * run * math.cos(2 * a), "head.roll": head[1] - 1.6 * run * math.sin(a), "head.yaw": head[2] - 5 * run * math.sin(a)}
    base = {"flex": 5, "abd": 7, "tw": 0, "el": 16, "wr": 0, "pr": 75, "eabd": 0, "fi": 0.35, "fm": 0.4, "fr": 0.45, "fp": 0.5, "sp": 0.1, "th": 0.3}
    for i, S in enumerate("LR"):
        q = dict(base)
        q["flex"] += 34 * run * math.sin(a) * (-1 if S == "L" else 1)
        q["el"] += 14 * run
        for k, v in (arms or {}).get(S, {}).items():
            q[k] = v
        d.update({f"{S}.{k}": v for k, v in q.items()})
    rigpose.pose(rigpose.getter(d))


GRIP = dict(fi=0.95, fm=1, fr=1, fp=1, sp=0, th=0.9)
HOLD = dict(flex=34, abd=8, tw=4, el=52, wr=0, pr=70, **GRIP)
SHRUG = dict(flex=10, abd=30, tw=34, el=96, wr=-24, pr=0, eabd=26, fi=0.08, fm=0.08, fr=0.12, fp=0.16, sp=0.9, th=-0.4)
REST = dict(flex=5, abd=7, tw=0, el=16, wr=0, pr=75, eabd=0, fi=0.35, fm=0.4, fr=0.45, fp=0.5, sp=0.1, th=0.3)
mix = lambda a, b, k: {c: lerp(a.get(c, REST.get(c, 0)), b.get(c, REST.get(c, 0)), k) for c in {**a, **b}}


# ------------------------------------------------------------------ the dog, looks to +X, stands on z = 0, 2.5 high, 3.4 long at size 1
def make_dog(fur=FUR, ear=FUR2, collar=BLUE):
    g = empty()
    b = empty((0, 0, 0), g)
    box((1.95, 1.0, 0.95), (-0.25, 0, 1.24), fur, b, 0.27, 7)
    h = empty((0.72, 0, 1.78), b)
    box((1.04, 1.06, 0.96), (0.12, 0, 0.27), fur, h, 0.27, 7)
    box((0.52, 0.64, 0.44), (0.76, 0, 0.09), CREAM, h, 0.16, 6)
    box((0.17, 0.28, 0.19), (1.03, 0, 0.25), NOSE, h, 0.07, 5)
    lids = []
    for y in (-0.29, 0.29):
        e = empty((0.645, y, 0.44), h)
        cyl(0.115, 0.05, (0, 0, 0), NOSE, e, (0, math.pi / 2, 0), bevel=0.02, seg=24)
        cyl(0.036, 0.02, (0.028, -0.03, 0.045), CREAM, e, (0, math.pi / 2, 0), bevel=0.004, seg=14)
        lids.append(e)
    ears = []
    for y in (-1, 1):
        e = empty((0.02, y * 0.53, 0.62), h)
        box((0.44, 0.2, 0.78), (0, y * 0.08, -0.34), ear, e, 0.095, 5)
        ears.append(e)
    tg = empty((0.86, 0, -0.08), h)
    box((0.1, 0.24, 0.3), (0.06, 0, -0.12), TONGUE, tg, 0.045, 4)
    box((0.26, 1.09, 0.22), (0.5, 0, 1.5), collar, b, 0.08, 5)
    cyl(0.13, 0.08, (0.72, 0, 1.3), GOLD, b, (0, math.pi / 2, 0), seg=22)
    ring = empty((0.5, 0, 1.63), b)
    legs = []
    for x in (0.46, -0.94):
        for y in (-0.31, 0.31):
            l_ = empty((x, y, 0.92), b)
            box((0.36, 0.35, 0.9), (0, 0, -0.4), fur, l_, 0.12, 5)
            box((0.45, 0.38, 0.22), (0.05, 0, -0.81), CREAM, l_, 0.09, 5)
            legs.append(l_)
    t0 = empty((-1.15, 0, 1.55), b)
    t = box((0.25, 0.25, 0.9), (0, 0, 0.36), fur, t0, 0.115, 5)
    box((0.255, 0.255, 0.26), (0, 0, 0.7), CREAM, t0, 0.115, 5)
    return dict(g=g, b=b, h=h, ears=ears, tg=tg, legs=legs, tail=t0, lids=lids, ring=ring)


def dog(d, x, y, z, yaw, s, gait=0.0, run=0.0, t=0.0, wag=1.0, head=(0, 0, 0), sq=0.0, blink=None, paddle=0.0):
    a = gait * math.tau
    d["g"].location, d["g"].rotation_euler = (x, y, z), (0, 0, yaw)
    d["g"].scale = (max(1e-4, s * (1 + sq * 0.5)), max(1e-4, s * (1 + sq * 0.5)), max(1e-4, s * (1 - sq)))
    for i, l_ in enumerate(d["legs"]):
        ph = a + (0 if i in (0, 3) else math.pi)
        l_.rotation_euler = (0, -0.55 * run * math.sin(ph) - paddle * 0.7 * math.sin(t * 15 + i * 1.7), 0)
    d["b"].location = (0, 0, 0.055 * run * abs(math.cos(a)))
    d["b"].rotation_euler = (0.025 * run * math.sin(a), 0.028 * run * math.sin(2 * a), 0.03 * wag * math.sin(t * 11))
    d["h"].rotation_euler = (R(head[0]) + 0.03 * run * math.sin(a), R(head[1]) + 0.05 * run * math.sin(2 * a + 0.6), R(head[2]))
    for i, e in enumerate(d["ears"]):
        sg = -1 if i == 0 else 1
        e.rotation_euler = (sg * (0.1 + 0.16 * run * abs(math.sin(a - 0.7)) + 0.02 * math.sin(t * 2.3)), 0.1 * run * math.sin(2 * a - 0.6), 0)
    d["tg"].rotation_euler = (0, 0.16 * math.sin(t * 9) * (0.4 + run), 0)
    d["tail"].rotation_euler = (0.55 * wag * math.sin(t * 11), -0.62, 0)
    b_ = max(0, 1 - abs(((t + 1.3) % 3.1) - 0.08) / 0.08) if blink is None else blink
    for e in d["lids"]:
        e.scale = (1, 1, 1 - 0.88 * b_)


DOG = make_dog()
PALS = [make_dog(mat("#f3ead8", 0.72), mat("#b9a98c", 0.72)), make_dog(mat("#4a4f57", 0.72), mat("#2b2f35", 0.72)), make_dog(mat("#c97b45", 0.72), mat("#f3ead8", 0.72))]
RING = (0.02, -0.5, -0.14)
STRIDE = 1.75  # metres one full gait carries a dog of size 1

# ------------------------------------------------------------------ the leash
_lc = bpy.data.curves.new("leash", "CURVE")
_lc.dimensions, _lc.bevel_depth, _lc.bevel_resolution, _lc.resolution_u = "3D", 0.028, 3, 6
_ls = _lc.splines.new("NURBS")
_ls.points.add(11)
_ls.order_u, _ls.use_endpoint_u = 4, True
LEASH = bpy.data.objects.new("leash", _lc)
_lc.materials.append(BLUE)
sc.collection.objects.link(LEASH)


def leash(p0, p1, sag, r=0.028, sway=0.0, beside=None):
    """beside: a dog whose body the leash passes on the side the camera sees, never through it"""
    p0, p1 = Vector(p0), Vector(p1)
    for i, p in enumerate(_ls.points):
        u = i / 11
        q = p0.lerp(p1, u)
        q.z -= sag * 4 * u * (1 - u)
        q.y += sway * math.sin(math.pi * u)
        if beside:
            m = beside["b"].matrix_world
            l_ = m.inverted() @ q
            l_.y = min(l_.y, lerp(l_.y, -0.6, glide(l_.x, -1.75, -1.0)))
            q = m @ l_
        p.co = (*q, 1)
    _lc.bevel_depth = r


def world(o, off=(0, 0, 0)):
    return o.matrix_world @ Vector(off)


def grip(side="R"):
    return world(bpy.data.objects[f"palm_{side}"], (0, -0.2, -0.5))


# ------------------------------------------------------------------ things in the world
def slab(p, w, d, z=0.0, th=1.0, top=GRASS):
    """a rounded piece of land: grass plate on soil"""
    box((w, d, 0.36), (0, 0, z - 0.18), top, p, 0.15, 5)
    box((w - 0.14, d - 0.14, th), (0, 0, z - 0.3 - th / 2), SOIL, p, 0.25, 5)


def tree(p, x, y, k=1.0, c=0):
    g = empty((x, y, 0), p)
    g["s"] = k
    cyl(0.13, 0.95, (0, 0, 0.45), WOOD, g, seg=16)
    a, b = (PETAL, mat("#ffb98c", 0.7)) if c % 5 == 4 else ((LEAF, LEAF2), (LEAF2, LEAF))[c % 2]
    box((1.2, 1.15, 0.95), (0, 0, 1.3), a, g, 0.34, 6)
    box((0.8, 0.78, 0.66), (0.06, 0, 1.98), b, g, 0.27, 6)
    box((0.55, 0.5, 0.45), (-0.5, -0.28, 1.05), b, g, 0.19, 5)
    return g


def lamp(p, x, y):
    g = empty((x, y, 0), p)
    g["s"] = 1.0
    cyl(0.06, 2.2, (0, 0, 1.1), DARK, g, seg=14)
    box((0.12, 0.7, 0.1), (0, -0.28, 2.2), DARK, g, 0.03)
    box((0.22, 0.34, 0.1), (0, -0.5, 2.13), WARM, g, 0.04)
    return g


def bench(p, x, y, yaw=0.0):
    g = empty((x, y, 0), p)
    g["s"] = 1.0
    g.rotation_euler = (0, 0, yaw)
    for i in range(3):
        box((1.7, 0.17, 0.09), (0, -0.22 + 0.21 * i, 0.5), WOOD, g, 0.03)
    for i in range(2):
        box((1.7, 0.08, 0.17), (0, 0.29, 0.72 + 0.23 * i), WOOD, g, 0.03)
    for sx in (-0.66, 0.66):
        box((0.1, 0.55, 0.5), (sx, 0, 0.25), DARK, g, 0.03)
    return g


def bush(p, x, y, k=1.0, c=0):
    g = empty((x, y, 0), p)
    g["s"] = k
    box((0.9, 0.7, 0.55), (0, 0, 0.25), (LEAF, LEAF2)[c % 2], g, 0.24, 5)
    box((0.55, 0.5, 0.42), (0.42, -0.1, 0.18), (LEAF2, LEAF)[c % 2], g, 0.18, 5)
    return g


def flowers(p, pts, z=0.0):
    """little daisies in the grass, one mesh each and always the same three colours"""
    for i, (x, y) in enumerate(pts):
        cyl(0.02, 0.2, (x, y, z + 0.1), LEAF, p, seg=6)
        cyl(0.085, 0.04, (x, y, z + 0.21), (SNOW, BUTTER, CORAL)[i % 3], p, seg=10)
        cyl(0.035, 0.03, (x, y, z + 0.24), (GOLD, CORAL, GOLD)[i % 3], p, seg=8)


def fence(p, x, y, n=5):
    g = empty((x, y, 0), p)
    g["s"] = 1.0
    for i in range(n):
        box((0.16, 0.07, 0.62), (i * 0.32, 0, 0.32), LINE, g, 0.03, 2)
    for z in (0.2, 0.46):
        box((n * 0.32 + 0.05, 0.05, 0.08), ((n - 1) * 0.16, 0.04, z), LINE, g, 0.02, 2)
    return g


def hydrant(p, x, y, k=1.0):
    g = empty((x, y, 0), p)
    g["s"] = k
    cyl(0.16, 0.5, (0, 0, 0.27), CORAL, g, bevel=0.03, seg=20)
    cyl(0.2, 0.08, (0, 0, 0.06), CORAL, g, bevel=0.02, seg=20)
    cyl(0.17, 0.16, (0, 0, 0.58), CORAL, g, r2=0.07, bevel=0.03, seg=20)
    cyl(0.07, 0.46, (0, 0, 0.38), LINE, g, (0, math.pi / 2, 0), seg=14)
    return g


def pane(p, x, y, z, w=0.62, h=0.72, m=GLASS):
    box((w + 0.16, 0.08, h + 0.16), (x, y, z), LINE, p, 0.03)
    box((w, 0.1, h), (x, y - 0.012, z), m, p, 0.02)


def house(p, x, y, w=3.0, d=2.4, h=2.3, roof=DARK, wall=WALL, k=1.0):
    g = empty((x, y, 0), p)
    g["s"] = k
    box((w, d, h), (0, 0, h / 2), wall, g, 0.09, 4)
    prism([(-d / 2 - 0.24, 0), (d / 2 + 0.24, 0), (0, 1.25)], w + 0.36, (0, 0, h - 0.02), roof, g).rotation_euler = (0, 0, math.pi / 2)
    fy = -d / 2 - 0.03
    door = {id(TERRA): TEAL, id(DARK): CORAL, id(TEAL): BUTTER, id(BLUE): BUTTER}.get(id(roof), BLUE)
    box((0.72, 0.1, 1.3), (-w * 0.27, fy, 0.66), door if door is not wall else BLUE, g, 0.04)
    box((0.98, 0.3, 0.12), (-w * 0.27, fy - 0.12, 0.05), LINE, g, 0.03)
    box((1.05, 0.2, 0.16), (w * 0.2, fy - 0.08, 0.66), TERRA, g, 0.04)
    for i in range(4):
        box((0.2, 0.17, 0.17), (w * 0.2 - 0.38 + 0.25 * i, fy - 0.1, 0.8), (LEAF, PETAL, LEAF2, BUTTER)[i], g, 0.06, 3)
    cyl(0.05, 0.06, (-w * 0.27 + 0.22, fy - 0.07, 0.66), GOLD, g, (math.pi / 2, 0, 0), seg=12)
    pane(g, w * 0.2, fy, 1.15, 0.95, 0.8)
    box((0.42, 0.42, 0.95), (w * 0.27, d * 0.16, h + 0.75), wall, g, 0.05)
    return g


def tower(p, x, y, w, h, wall=WALL, seed=0, cap=DARK, fy=-1):
    """building with rows of windows on the two sides the camera sees"""
    g = empty((x, y, 0), p)
    g["s"] = 1.0
    box((w, w, h), (0, 0, h / 2), wall, g, 0.07, 3)
    box((w * 1.05, w * 1.05, 0.16), (0, 0, h + 0.04), LINE if cap is not LINE else KERB, g, 0.05, 3)
    box((w * 0.5, w * 0.5, 0.42), (w * 0.1, w * 0.08, h + 0.28), cap, g, 0.06, 3)
    n, rows, q = max(2, round(w / 0.62)), int((h - 0.3) / 0.72), random.Random(seed)
    for r_ in range(rows):
        for i in range(n):
            u, z = (i + 0.5) / n * (w - 0.2) - (w - 0.2) / 2, 0.6 + r_ * 0.72
            for (sz, lc) in (((0.3, 0.06, 0.4), (u, -w / 2 - 0.005, z)), ((0.06, 0.3, 0.4), (w / 2 + 0.005, u, z)), ((0.06, 0.3, 0.4), (-w / 2 - 0.005, u, z))):
                box(sz, lc, WARM if q.random() < 0.24 else GLASS, g, 0.02, 2)
    return g


def coin3(p, s=1.0):
    g = empty((0, 0, 0), p)
    cyl(0.36, 0.13, (0, 0, 0), GOLD, g, (math.pi / 2, 0, 0), bevel=0.035, seg=36)
    cyl(0.25, 0.16, (0, 0, 0), mat("#ffb31f", 0.35), g, (math.pi / 2, 0, 0), bevel=0.02, seg=36)
    box((0.12, 0.2, 0.3), (0, 0, 0), GOLD, g, 0.03)
    return g


def street(p, x0, x1, y, w=3.0):
    """road, kerbs and centre line; returns the parts in a group that can grow along X from x0"""
    g = empty((x0, y, 0), p)
    L = x1 - x0
    box((L, w, 0.08), (L / 2, 0, 0.0), ROAD, g, 0.02, 2)
    for sy in (-1, 1):
        box((L, 0.62, 0.2), (L / 2, sy * (w / 2 + 0.3), 0.02), KERB, g, 0.06, 3)
    n = int(L / 1.7)
    for i in range(n):
        box((0.85, 0.12, 0.02), ((i + 0.5) * L / n, 0, 0.045), LINE, g, 0.005, 1)
    return g


def pop(g, t, a, d=0.5, drop=0.0):
    k = grow(t, a, d)
    g.scale = (max(1e-4, k * g.get("s", 1.0)),) * 3
    if drop:
        g.location.z = drop * (1 - cl((t - a) / d)) ** 2
    vis(g, k > 0.001)


# ------------------------------------------------------------------ set 1: the endless street of the hook
SET1 = empty()
slab(SET1, 90, 8.6, 0.0, 1.1)
SET1.location = (26, 1.2, 0)
S1 = empty()
street(S1, -19, 71, 0.0, 2.7)
T_CAN, T_WATCH, T_GROW, T_RIGHT = say("and claude can build it", 1) - 0.1, say("watch the dog") - 0.12, say("he grows with every step"), say("right now")
POPS = []
_q = random.Random(4)
for i in range(22):
    x = -8 + i * 3.3
    kind = i % 4
    g = house(S1, x, 3.9, 2.9, 2.0, 2.2, ROOFS[(i // 4) % 6], WALLS[(i // 4 + 1) % 6]) if kind == 1 else tree(S1, x, 3.3 + _q.random() * 1.2, 0.95 + 0.4 * _q.random(), i) if kind != 3 else lamp(S1, x, 2.35)
    POPS.append(g)
    if kind == 0:
        POPS.append(tree(S1, x + 1.5, 4.7, 1.15, i + 1))
        POPS.append(hydrant(S1, x + 1.7, 2.3))
    if kind == 1:
        POPS.append(fence(S1, x + 1.75, 2.75, 5))
        POPS.append(bush(S1, x - 1.9, 2.8, 1.0, i))
_q = random.Random(9)
flowers(SET1, [(-40 + 84 * _q.random(), 1.0 + 2.4 * _q.random()) for _ in range(150)])


def dome(p, x, y, z, rx, ry, rz, m):
    def make():
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=1)
        return bm
    o = put(("dome",), make, m, (x, y, z), p)
    o.scale = (rx, ry, rz)
    return o


def cloud(p, x, y, z, k=1.0):
    g = empty((x, y, z), p)
    for dx, dz, r_ in ((-1.15, -0.1, 0.62), (-0.35, 0.25, 0.9), (0.6, 0.1, 0.78), (1.35, -0.16, 0.52)):
        dome(g, dx * k, 0, dz * k, r_ * k, r_ * k * 0.7, r_ * k * 0.82, SNOW)
    return g


box((150, 40, 0.3), (26, 25, -0.45), HILL, SET1, 0.1, 2)
for i in range(22):  # far hills, paler with the distance, with small trees on them
    x, far = -66 + i * 6.6, i % 2
    rx, rz, y = 6.5 + 3.0 * _q.random(), 1.0 + 0.8 * _q.random() + 0.7 * far, 13 + 8 * far
    dome(SET1, x, y, -0.4, rx, 5.0, rz, (HILL, HILL2)[far])
    for j in range(2):
        u = (-0.35, 0.3)[j]
        g = tree(SET1, x + rx * u, y - 1.0, 0.7, i + j)
        g.scale, g.location.z = (0.62,) * 3, -0.5 + rz * math.sqrt(1 - u * u - 0.04) * 0.97
    if i % 2:
        cloud(SET1, x + 2, 34, 6.6 + 2.4 * _q.random(), 1.1 + 0.7 * _q.random())

# ------------------------------------------------------------------ set 2: the example map of steps 4 and bug
SET2 = empty()
M_BASE = empty((0, 0, 0), SET2)
slab(M_BASE, 25, 15, 0.0, 1.7)
M_ROAD = street(SET2, -12.2, 12.2, -2.4, 3.4)
M_PARK = empty((0, 0, 0), SET2)
PATH = empty((-6.5, 3.4, 0), SET2)
box((8.6, 5.6, 0.1), (0, 0, 0.02), GRASS2, PATH, 0.04, 3)
box((8.6, 0.9, 0.04), (0, -0.4, 0.075), KERB, PATH, 0.015, 2)
box((0.9, 3.4, 0.045), (0, -2.2, 0.075), KERB, PATH, 0.015, 2)
cyl(1.15, 0.12, (2.5, 1.35, 0.06), mat("#8fd0ee", 0.12), PATH, seg=48, bevel=0.03)
cyl(1.32, 0.1, (2.5, 1.35, 0.045), KERB, PATH, seg=48, bevel=0.03)
PARK = [tree(SET2, -10.0, 5.3, 1.15, 0), tree(SET2, -8.3, 5.7, 0.95, 1), tree(SET2, -6.3, 5.5, 1.25, 0), tree(SET2, -9.9, 1.6, 1.0, 1), bench(SET2, -7.9, 3.75), bench(SET2, -5.0, 3.75), tree(SET2, -2.6, 1.5, 0.9, 1), lamp(SET2, -6.6, 1.0)]
PARK += [bush(SET2, -10.9, 3.6, 0.9, 0), bush(SET2, -3.4, 5.6, 1.1, 1), hydrant(SET2, -1.5, 0.0, 0.8)]
_q = random.Random(3)
flowers(PATH, [(-4 + 8 * _q.random(), 0.6 + 2.0 * _q.random()) for _ in range(26)] + [(-4 + 8 * _q.random(), -2.2 + 1.2 * _q.random()) for _ in range(12)], 0.05)
CITY = [tower(SET2, 0.6, 4.4, 2.1, 4.2, CORAL, 1, DARK), tower(SET2, 3.3, 5.0, 2.3, 6.6, SKYB, 2, TERRA), tower(SET2, 6.1, 4.3, 2.2, 3.4, BUTTER, 3, TEAL), tower(SET2, 8.7, 4.9, 2.3, 5.4, WALL, 4, CORAL), tower(SET2, 11.0, 4.0, 1.7, 2.6, MINT, 5, TERRA),
        tower(SET2, 2.4, 1.7, 1.5, 2.0, PEACH, 6, BLUE), tower(SET2, 7.4, 1.6, 1.6, 2.4, MINT, 7, DARK), tower(SET2, 10.6, 1.5, 1.5, 1.7, CORAL, 8, TEAL)]
FRONT = [tree(SET2, x, -6.2, 0.8, i) for i, x in enumerate((-10.4, -7.0, 9.6, 11.2))]
COIN = coin3(SET2)
PLAYER = guy(0, 0.56, [("#ff8a6b", 0), ("#4a2f22", 0), ("#f0c39a", 0), ("#33406b", 0), ("#17131a", 0)])

# ------------------------------------------------------------------ set 3: the restart button
SET3 = empty()
box((9.4, 5.6, 0.9), (0, 0, 0.45), LINE, SET3, 0.4, 7)
CAP = empty((0, 0, 0.9), SET3)
box((8.4, 4.6, 1.1), (0, 0, 0.45), BLUE, CAP, 0.38, 7)


def label(txt, size, m, loc, parent, rot=(0, 0, 0), depth=0.02):
    cu = bpy.data.curves.new("t", "FONT")
    cu.body, cu.font, cu.size, cu.align_x, cu.align_y, cu.extrude = txt, font, size, "CENTER", "CENTER", depth
    o = bpy.data.objects.new("t", cu)
    sc.collection.objects.link(o)
    cu.materials.append(m)
    o.parent, o.location, o.rotation_euler = parent, loc, rot
    return o


label("Restart", 2.0, SNOW, (0, -1.0, 1.0), CAP)

# ------------------------------------------------------------------ set 4: the city under the dog
SET4 = empty()
slab(SET4, 62, 40, 0.0, 2.4)
for y in (-13.5, -5.6, 2.5, 10.5):
    street(SET4, -30.6, 30.6, y, 1.9)
BIG = 11.0
_q = random.Random(11)
feet = [(x * BIG, y * BIG) for x in (0.46, -0.94) for y in (-0.31, 0.31)]
for iy, y in enumerate((-16.6, -9.6, -1.6, 6.5, 14.2)):
    x = -28.6
    while x < 29:
        w = 1.7 + _q.random() * 1.0
        if all(abs(x - fx - 0.6) > 4.3 or abs(y - fy) > 3.7 for fx, fy in feet):
            for dy in (-1.35, 1.35):
                if _q.random() < 0.16:
                    tree(SET4, x, y + dy, 0.9, iy)
                else:
                    tower(SET4, x, y + dy, w, 1.6 + 3.6 * _q.random() ** 1.6 + (1.4 if abs(x) < 12 else 0), WALLS[int(_q.random() * 6)], int(x * 10 + y), ROOFS[int(_q.random() * 6)])
        x += w + 0.75
BIGLEASH = None

# ------------------------------------------------------------------ single objects (sprites)
SPR = {}


def sprite(name):
    g = empty()
    SPR[name] = g
    return g


if os.environ.get("SPRITES"):
    g = sprite("chair")
    box((1.5, 1.4, 0.2), (0, 0, 1.0), CORAL, g, 0.08, 5)
    box((1.5, 0.2, 1.5), (0, 0.62, 1.8), CORAL, g, 0.09, 5)
    for sx in (-0.6, 0.6):
        for sy in (-0.55, 0.55):
            box((0.18, 0.18, 0.95), (sx, sy, 0.48), WOOD, g, 0.05, 4)
    box((1.3, 1.15, 0.16), (0, -0.03, 1.16), LINE, g, 0.07, 5)
    g = sprite("car")
    box((4.2, 1.9, 0.85), (0, 0, 0.85), CORAL, g, 0.24, 6)
    box((2.3, 1.66, 0.85), (-0.15, 0, 1.55), WALL, g, 0.26, 6)
    box((2.0, 1.7, 0.5), (-0.15, 0, 1.58), GLASS, g, 0.1, 4)
    box((2.34, 1.3, 0.5), (-0.15, 0, 1.58), GLASS, g, 0.1, 4)
    for sx in (-1.3, 1.3):
        for sy in (-0.86, 0.86):
            cyl(0.46, 0.34, (sx, sy, 0.46), DARK, g, (math.pi / 2, 0, 0), bevel=0.08, seg=32)
            cyl(0.22, 0.37, (sx, sy, 0.46), WALL, g, (math.pi / 2, 0, 0), bevel=0.03, seg=24)
    for sy in (-0.6, 0.6):
        box((0.1, 0.4, 0.22), (2.08, sy, 0.95), WARM, g, 0.05, 4)
    g = sprite("bus")
    box((6.2, 2.0, 2.2), (0, 0, 1.65), BUTTER, g, 0.28, 6)
    box((6.22, 2.04, 0.22), (0, 0, 1.0), DARK, g, 0.08)
    for i in range(6):
        box((0.76, 2.06, 0.8), (-2.35 + 0.92 * i, 0, 2.02), GLASS, g, 0.1, 4)
    box((6.24, 1.6, 0.95), (0, 0, 1.98), GLASS, g, 0.1, 4)
    for sx in (-2.0, 1.95):
        for sy in (-0.94, 0.94):
            cyl(0.5, 0.3, (sx, sy, 0.5), DARK, g, (math.pi / 2, 0, 0), bevel=0.08, seg=32)
            cyl(0.24, 0.33, (sx, sy, 0.5), WALL, g, (math.pi / 2, 0, 0), bevel=0.03, seg=24)
    g = sprite("house")
    house(g, 0, 0, 3.4, 2.6, 2.4, TERRA, SKYB)
    g = sprite("pot")
    cyl(0.62, 1.0, (0, 0, 0.5), TERRA, g, r2=0.82, bevel=0.06, seg=40)
    cyl(0.92, 0.26, (0, 0, 1.03), CORAL, g, bevel=0.07, seg=40)
    cyl(0.76, 0.05, (0, 0, 1.16), SOIL, g, seg=40)
    g = sprite("coin")
    coin3(g)
    g = sprite("tree")
    tree(g, 0, 0, 1.0, 0).scale = (1, 1, 1)
    g = sprite("tower")
    tower(g, 0, 0, 2.2, 5.4, SKYB, 3, TERRA)
    g = sprite("plant")
    cyl(0.62, 1.0, (0, 0, 0.5), TERRA, g, r2=0.82, bevel=0.06, seg=40)
    cyl(0.92, 0.26, (0, 0, 1.03), CORAL, g, bevel=0.07, seg=40)
    cyl(0.76, 0.05, (0, 0, 1.16), SOIL, g, seg=40)
    cyl(0.055, 0.75, (0, 0, 1.5), LEAF, g, seg=14)
    for sx, z in ((-1, 1.72), (1, 1.9)):
        o = dome(g, sx * 0.36, 0, z, 0.4, 0.2, 0.09, (LEAF, LEAF2)[sx > 0])
        o.rotation_euler = (0, -0.5 * sx, 0)
    g = sprite("can")
    cyl(0.62, 1.05, (0, 0, 0.55), BLUE, g, r2=0.54, bevel=0.06, seg=40)
    cyl(0.56, 0.06, (0, 0, 1.08), DARK, g, bevel=0.02, seg=40)
    o = cyl(0.1, 1.5, (0.95, 0, 0.85), BLUE, g, (0, math.radians(48), 0), bevel=0.02, seg=20)
    cyl(0.3, 0.14, (1.53, 0, 1.38), BUTTER, g, (0, math.radians(48), 0), r2=0.36, bevel=0.03, seg=28)
    for x, z, a, L in ((-0.72, 0.95, 0.9, 0.6), (-0.98, 0.55, 0.0, 0.55), (-0.74, 0.22, -0.9, 0.55)):
        box((0.14, 0.2, L), (x, 0, z), BUTTER, g, 0.06, 4).rotation_euler = (0, a, 0)
    g = sprite("hand")
    box((1.0, 0.5, 0.95), (0, 0, 0.55), LINE, g, 0.22, 6)
    for i, (h_, x) in enumerate(((0.72, -0.38), (0.86, -0.13), (0.84, 0.13), (0.66, 0.38))):
        box((0.235, 0.36, h_ + 0.3), (x, 0, 0.9 + h_ / 2), LINE, g, 0.115, 6)
    box((0.26, 0.36, 0.8), (-0.62, -0.05, 0.78), LINE, g, 0.125, 6).rotation_euler = (0, -0.75, 0)
    box((1.12, 0.62, 0.3), (0, 0, 0.04), BLUE, g, 0.12, 5)
    g = sprite("gift")
    box((1.7, 1.7, 1.25), (0, 0, 0.62), BUTTER, g, 0.08, 4)
    box((0.34, 1.73, 1.27), (0, 0, 0.62), BLUE, g, 0.03, 3)
    box((1.73, 0.34, 1.27), (0, 0, 0.62), BLUE, g, 0.03, 3)
    g = sprite("lid")
    box((1.9, 1.9, 0.36), (0, 0, 0.2), BUTTER, g, 0.09, 4)
    box((0.34, 1.93, 0.38), (0, 0, 0.2), BLUE, g, 0.03, 3)
    box((1.93, 0.34, 0.38), (0, 0, 0.2), BLUE, g, 0.03, 3)
    for sx in (-1, 1):
        o = box((0.75, 0.3, 0.42), (sx * 0.4, 0, 0.6), BLUE, g, 0.15, 5)
        o.rotation_euler = (0, -0.35 * sx, 0)
    box((0.26, 0.34, 0.28), (0, 0, 0.5), BLUE, g, 0.1, 4)
    g = sprite("whale")
    WH, BE = mat("#3f63c9", 0.45), mat("#eef4ff", 0.6)
    box((3.0, 1.5, 1.35), (0, 0, 0), WH, g, 0.6, 8)
    box((2.3, 1.36, 0.7), (0.32, 0, -0.42), BE, g, 0.33, 6)
    box((1.3, 0.7, 0.62), (-1.75, 0, 0.18), WH, g, 0.28, 6).rotation_euler = (0, 0.3, 0)
    for sy in (-1, 1):
        box((0.62, 0.95, 0.2), (-2.4, sy * 0.42, 0.52), WH, g, 0.09, 5).rotation_euler = (0, 0.3, sy * 0.45)
        o = box((0.62, 0.9, 0.17), (0.35, sy * 0.95, -0.35), WH, g, 0.08, 5)
        o.rotation_euler = (sy * -0.5, 0, sy * -0.4)
        cyl(0.1, 0.06, (1.08, sy * 0.74, 0.1), NOSE, g, (math.pi / 2, 0, 0), bevel=0.02, seg=20)
    g = sprite("globe")
    dome(g, 0, 0, 0, 1.5, 1.5, 1.5, mat("#6fb9ee", 0.5))
    for a, b, r_ in ((-0.5, 0.35, 0.72), (0.55, 0.1, 0.6), (-0.1, -0.6, 0.55), (0.35, 0.85, 0.4)):
        n_ = Vector((math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), math.sin(b)))
        o = dome(g, *(n_ * 1.42), r_, r_ * 0.8, 0.16, (LEAF2, LEAF)[r_ < 0.6])
        o.rotation_mode, o.rotation_quaternion = "QUATERNION", n_.to_track_quat("Z", "Y")
    g = sprite("arrow")
    prism([(-1.5, -0.32), (0.45, -0.32), (0.45, -0.85), (1.6, 0), (0.45, 0.85), (0.45, 0.32), (-1.5, 0.32)], 0.5, (0, 0, 0), BLUE, g)
    g = sprite("cloud")
    cloud(g, 0, 0, 0)
    FC = [("#5f86f2", 0), ("#3a2a24", 0), ("#f0c39a", 0), ("#33406b", 0), ("#17131a", 0)]
    for nm in ("friend", "friendsad", "friendyay"):
        g = sprite(nm)
        d = guy(0, 0.9, FC)
        d["g"].parent = g
        if nm == "friendsad":
            for o in list(d["h"].children)[-3:]:
                o.location.z = 0.42 - o.location.z + 0.0
                o.rotation_euler = (0, -o.rotation_euler[1], 0)
        guy_pose(d, 0, 0, 0, R(12), 0.0, 1.0, 2.5 if nm == "friendyay" else 0.12)
        d["h"].rotation_euler = (0.28 if nm == "friendsad" else -0.06, 0, 0)
    g = sprite("land")
    slab(g, 12, 8, 0, 1.0)
    street(g, -5.8, 5.8, -1.6, 2.2)
    for x, y, k in ((-4, 2, 1.0), (-1.9, 2.8, 1.2), (4.6, 2.3, 0.9)):
        tree(g, x, y, k, int(x)).scale = (k,) * 3
    house(g, 1.7, 2.1, 2.6, 2.0, 1.9, TERRA, WALL)


# ------------------------------------------------------------------ the shots
def cam_to(az, el, d, x, y, z, lens, fs=9.0, focus=None):
    az, el = R(az), R(el)
    tg = Vector((x, y, z))
    p = tg + Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * d
    cam.location = p
    cam.rotation_euler = (tg - p).to_track_quat("-Z", "Y").to_euler()
    cam_d.lens, cam_d.dof.focus_distance, cam_d.dof.aperture_fstop = lens, focus or d, fs


def cam_path(K, t):
    """smoothed key list (t, az, el, d, x, y, z, lens, f-stop)"""
    s, ws = [0.0] * 8, 0.0
    for j in range(-9, 10):
        w = math.exp(-((j * 0.04) ** 2) / (2 * 0.16 ** 2))
        s = [a + b * w for a, b in zip(s, pchip(K, t + j * 0.04))]
        ws += w
    return [a / ws for a in s]


V = 1.5  # walking speed in the hook
CAD = 1.62  # hero gaits per second


def steps(t, a, n, s0, s1, d=0.5):
    """size that jumps up a little with every step"""
    s = s0
    for i in range(n):
        s += (s1 - s0) / n * grow(t, a + i * d, 0.34)
    return s


def talk(t):
    """mouth from the word times: open while a word is spoken"""
    for w in WORDS:
        if w["s"] - 0.03 <= t <= w["e"] + 0.03:
            return 0.35 + 0.3 * abs(math.sin((t - w["s"]) * 13))
    return 0.0


def shot_hook(t):
    show(SET1, S1)
    x = V * t
    for i, g in enumerate(POPS):
        gx = g.location.x
        pop(g, t, T_CAN + 0.05 + 0.075 * max(0, (gx - V * T_CAN) + 4) if gx > V * T_CAN - 5 else T_CAN + 0.1, 0.55, 0.0)
    g1 = say("and every walk makes him bigger", 3) - 0.1
    s = steps(t, g1, 3, 0.2, 0.3, 0.32)
    s += steps(t, T_GROW - 0.15, 5, 0, 0.16, 1 / CAD / 2 * 1.45)
    pulse = sum(math.sin(math.pi * cl((t - a) / 0.22)) for a in [g1 + 0.32 * i for i in range(3)] + [T_GROW - 0.15 + i / CAD / 2 * 1.45 for i in range(5)])
    down = glide(t, T_WATCH - 0.1, T_WATCH + 0.4)
    look(0.0 if t > T_WATCH else 0.5 * (0.5 + 0.5 * math.sin(t * 2)), "happy" if t % 4 < 1.4 else "open", 0, 0.8 * (1 - down) + 0.6 * down, 0.6 * down)
    hero(x, 0, 0.04, R(58), 0.82, t * CAD, {"R": mix(HOLD, HOLD, 0), }, head=(4 + 12 * down, 0, -14 + 14 * down))
    dx = x + 1.35 + 1.9 * s
    dog(DOG, dx, -0.15, 0.04, -0.12, s, t * V / (STRIDE * s) * 0.72, 1.0, t, 1.0, (0, -6, -10 - 8 * math.sin(t * 1.3)), -0.16 * pulse)
    bpy.context.view_layer.update()
    leash(grip("R"), world(DOG["ring"], RING), 0.16, 0.026, beside=DOG)
    a, b = T_CAN, T_WATCH
    K = [(0, -4, 7, 9.6, 1.05, 0, 1.75, 50, 6), (say("thats a whole roblox game"), 8, 6, 8.7, 1.0, 0, 1.7, 50, 6), (a, 14, 9, 9.6, 1.1, 0, 1.75, 50, 7), (a + 1.2, 6, 14, 13.4, 1.2, 0.6, 2.05, 50, 9),
         (b - 0.25, 2, 13, 13.4, 1.4, 0.6, 2.05, 50, 9), (b + 0.45, 24, 5, 4.7, 1.9, 0, 0.72, 50, 4), (T_RIGHT, 30, 6, 5.4, 2.1, 0, 0.92, 50, 4)]
    k = cam_path(K, t)
    cam_to(k[0], k[1], k[2], x + k[3], k[4], k[5], k[6], k[7])


# step 4: three rounds on one map
R1, R1_S, R1_P, R1_PLAY, R1_WALK = say("round one") - 0.1, say("one street one park"), say("one street one park", 2), say("press play"), say("can you walk around")
R2, R2_W, R2_G, R2_C, R2_P = say("round two the dog", 2) - 0.1, say("you walk he grows"), say("you walk he grows", 2), say("you get a coin", 3), say("press play again")
R3, R3_N, R3_L, R3_B, R3_S = say("round three a reason"), say("new dogs"), say("longer walks"), say("a bigger city"), say("because hes running out", 1)
BUG, SPOT, SINK, TOUCH, FIXES = say("and then this happens"), say("can you spot it"), say("hes sinking into"), say("dont touch the code"), say("claude fixes it", 1)
ROADY, RZ = -2.4, 0.05


def person(x, y, yaw, run, t, s=1.0, up=0.0):
    guy_pose(PLAYER, x, y, RZ, yaw, run, s, up)


def shot_map(t):
    show(SET2)
    vis(PLAYER["g"], True)
    M_BASE.scale = (max(1e-4, grow(t, R1 - 0.05, 0.6)),) * 3
    M_ROAD.scale = (max(1e-4, glide(t, R1_S - 0.15, R1_S + 0.75)), 1, 1)
    vis(M_ROAD, t > R1_S - 0.14)
    pop(PATH, t, R1_P - 0.15, 0.6)
    for i, g in enumerate(PARK):
        pop(g, t, R1_P + 0.05 + 0.08 * i, 0.5)
    for i, g in enumerate(FRONT):
        pop(g, t, R3_L + 0.2 + 0.1 * i, 0.5)
    for i, g in enumerate(CITY):
        a = R3_B + 0.05 + 0.13 * i
        g.scale = (1, 1, max(1e-4, grow(t, a, 0.7)))
        vis(g, t > a)
    # the player walks from left to right in every round
    if t < R2 - 0.05:
        a = R1_PLAY + 0.35
        k = grow(t, a, 0.4)
        x = -9.5 + 1.9 * max(0, t - a - 0.45)
        person(x, ROADY, R(82), 0.7 * math.sin(t * 10) * (t > a + 0.45), t, k)
        for d in [DOG] + PALS:
            vis(d["g"], False)
        vis(LEASH, False)
        vis(COIN, False)
    else:
        x = -8.5 + 1.5 * max(0, t - R2_W + 0.1) - (0 if t < R3 else 1.5 * (t - R3) * 0.45)
        if t > R3:
            x0 = -8.5 + 1.5 * (R3 - R2_W + 0.1)
            x = -5.5 + 1.15 * (t - R3)
        mv = t > R2_W - 0.1
        s0 = grow(t, R2 + 0.1, 0.5) * 0.34
        s = s0 + (steps(t, R2_G - 0.1, 3, 0, 0.5, 0.2) if t < R3 else 0.5) + (glide(t, R3_S, R3_S + 1.6) * 1.25 if t > R3 else 0)
        person(x, ROADY - 0.1, R(82), 0.7 * math.sin(t * 9.4) * mv, t)
        dx = x + 1.25 + 1.6 * s
        dog(DOG, dx, ROADY, RZ, -0.1, s, (t * 1.5) / (STRIDE * max(0.3, s)) * 0.8, 1.0 * mv, t, 1.0, (0, -4, -14 * (t > R3)))
        bpy.context.view_layer.update()
        leash(world(PLAYER["arms"][1], (0, 0, -0.95)), world(DOG["ring"], RING), 0.14, 0.045)
        k = grow(t, R2_C - 0.1, 0.4) * (1 - glide(t, R2_C + 1.3, R2_C + 1.6))
        COIN.scale = (max(1e-4, 1.9 * k),) * 3
        COIN.location, COIN.rotation_euler = (x + 0.2, ROADY, 3.1 + 0.9 * glide(t, R2_C - 0.1, R2_C + 0.5)), (0, 0, t * 5)
        vis(COIN, k > 0.01)
        for i, d in enumerate(PALS):
            a = R3_N - 0.05 + 0.24 * i
            k = grow(t, a, 0.45)
            vis(d["g"], k > 0.001)
            if k > 0.001:
                px = (-9.0, -4.2, 0.5)[i] + 0.9 * (t - a)
                dog(d, px, (3.0, 3.05, 0.25)[i], 0.08, 0.05, k * (0.62, 0.5, 0.7)[i], t * 1.25 + i * 0.3, 0.8, t + i, 1.0)
    K = [(R1 - 1, -10, 28, 42, 0.3, 0, 2.0, 48, 40), (R2 - 0.1, -10, 28, 41, 0.3, 0, 2.0, 48, 40), (R2 + 1.0, -9, 22, 27, -4.0, -0.8, 2.2, 48, 26),
         (R2_P + 1.2, -9, 22, 26, -2.6, -0.8, 2.2, 48, 26), (R3 - 0.3, -9, 23, 28, -2.4, -0.6, 2.2, 48, 26), (R3_N + 0.6, -10, 28, 41, 0.3, 0, 2.2, 48, 40), (BUG, -11, 26, 40, 0.3, 0, 2.7, 48, 40)]
    cam_to(*cam_path(K, t))


FREEZE = SINK - 0.05
SHRUG_T = TOUCH - 0.12
S_FIX = FIXES + 0.25


def shot_bug(t):
    show(SET2)
    vis(PLAYER["g"], False)
    vis(hero_g, True)
    vis(COIN, False)
    for d in PALS:
        vis(d["g"], False)
    for g in PARK + FRONT:
        g.scale = (g["s"],) * 3
    for g in CITY:
        g.scale = (1, 1, 1)
    M_BASE.scale = M_ROAD.scale = PATH.scale = (1, 1, 1)
    size = 0.92
    stop = SPOT - 0.2  # he keeps walking on the spot while he goes down
    x0 = -2.4
    if t < TOUCH + 0.0 or t < SHRUG_T:
        u = min(t, FREEZE)
        x = x0 + 1.35 * (min(u, stop) - stop)
        mv = 1 - glide(u, stop - 0.25, stop + 0.1)
        dn = 1.62 * size * glide(u, SPOT - 0.35, FREEZE + 0.25) ** 0.9
        look(0.0, "open", 0, 0.7, 0.7 * glide(u, stop, stop + 0.4), 0, None, 1.0 if u < stop + 0.6 else 0.2)
        hero(x, ROADY - 0.15, RZ, R(50), 0.8 * mv, u * 1.55, {"R": HOLD}, head=(3 + 15 * glide(u, stop, stop + 0.4), 0, 6))
        dog(DOG, x + 2.85, ROADY, RZ - dn, -0.16, size, u * 1.35 / (STRIDE * size) * 0.8, mv, u, 0.7, (0, -4 - 16 * glide(u, stop + 0.4, FREEZE), -16), 0, None, 0.7 * (1 - mv))
        K = [(BUG - 1, -4, 15, 13.5, -1.4, -2.2, 1.5, 50, 9), (stop, -2, 13, 12, -1.1, -2.2, 1.4, 50, 8), (FREEZE, 2, 12, 10.6, -0.7, -2.2, 1.25, 50, 7), (FREEZE + 9, 2, 12, 10.6, -0.7, -2.2, 1.25, 50, 7)]
        cam_to(*cam_path(K, u))
    elif t < FIXES - 0.6:
        # shrug next to the half dog
        a = SHRUG_T + 0.2
        k = grow(t, a, 0.4) * (1 - 0.0 * t)
        k *= 1 - 0.35 * glide(t, a + 1.5, a + 1.9) + 0.35 * glide(t, a + 2.4, a + 2.7)
        look(0.0 if int(t * 3) % 5 else 0.2, "open", 1 if 1.0 < t - a < 1.12 else 0, 0.3, 0, -0.5, (1.0, 1.0, -8), 0.15)
        hero(x0, ROADY - 0.15, RZ, R(8), 0, 0, {"R": mix(REST, SHRUG, k), "L": mix(REST, SHRUG, k)}, head=(-3, 9 * k * math.sin(1.1 + (t - a) * 1.1), 4), torso=(-2 * k, 0, 0), bob=0.05 * k)
        dog(DOG, x0 + 2.5, ROADY, RZ - 1.5 * size, -0.5, size, 0, 0, t, 0.8, (8 * math.sin(t * 1.6), -8, -22 + 6 * math.sin(t * 1.1)), 0, None, 0.25)
        cam_to(4 + 1.2 * math.sin(t * 0.5), 9, 8.4 - 0.12 * (t - a), x0 + 1.15, -2.2, 1.28, 50, 5)
    else:
        a = S_FIX
        k = cl((t - a) / 0.42)
        up = 1 - (1 - k) ** 2
        land = a + 0.42
        z = RZ - 1.5 * size * (1 - up) + 1.15 * math.sin(math.pi * cl((t - a) / 0.62)) * (t > a)
        go = glide(t, a + 1.0, a + 1.5)
        x = x0 + 1.4 * max(0, t - a - 1.2) * go
        sq = 0.2 * math.sin(math.pi * cl((t - a - 0.62) / 0.24)) * math.exp(-max(0, t - a - 0.62) * 2)
        look(0.75 * cl((t - a) * 4) * (1 - 0.6 * go), "happy" if t > a else "open", 0, 0.7, 0, 0.6)
        cheer_ = grow(t, a + 0.1, 0.3) * (1 - glide(t, a + 0.85, a + 1.2))
        hero(x, ROADY - 0.15, RZ, R(8 + 44 * go), 0.8 * go, t * 1.55, {"R": mix(HOLD, dict(flex=-5, abd=150, tw=0, el=12, wr=0, pr=90, **GRIP), 0), "L": mix(REST, dict(flex=-5, abd=150, tw=0, el=12, wr=0, pr=90, **GRIP), cheer_)}, head=(-4 * cheer_, 0, 6), bob=0.16 * abs(math.sin((t - a) * 8)) * cheer_)
        dog(DOG, x + 2.75, ROADY, z, -0.2, size, t * 1.4 / (STRIDE * size) * 0.8, go, t, 1.4, (0, -4, -20), sq)
        cam_to(3, 10, 9.6 + 1.6 * go, x + 1.35, -2.2, 1.5, 50, 7)
    bpy.context.view_layer.update()
    vis(LEASH, True)
    leash(grip("R"), world(DOG["ring"], RING), 0.22, 0.03)


# step 3: jump on the button
RST = say("and restart claude", 1)
PRESS = say("dont skip the restart", 3) - 0.02


def shot_restart(t):
    show(SET3)
    vis(hero_g, True)
    a = PRESS - 0.62  # leaves the edge
    u = cl((t - a) / 0.62)
    hit = max(0.0, t - PRESS)
    down = 0.62 * (cl(hit / 0.07) if hit < 0.42 else 1 - grow(t, PRESS + 0.42, 0.4) * 0.72)
    CAP.location.z = 0.9 - down if t > PRESS else 0.9
    crouch = glide(t, a - 0.42, a - 0.1) * (1 - cl((t - a) / 0.1)) + math.sin(math.pi * cl((t - PRESS) / 0.36)) * (t > PRESS)
    z0, z1 = 0.0, CAP.location.z + 1.0
    x = lerp(-5.9, 0.0, u) if t > a else lerp(-8.2, -5.9, glide(t, a - 1.5, a - 0.45))
    y = 0.85
    z = lerp(0.0, 1.95, u) + 2.5 * 4 * u * (1 - u) if t < PRESS else z1
    wk = 0.9 * (glide(t, a - 1.5, a - 1.2) * (1 - glide(t, a - 0.7, a - 0.45)))
    air = math.sin(math.pi * u)
    hands = dict(flex=6, abd=20 + 130 * air, tw=0, el=16, wr=0, pr=90, fi=0.1, fm=0.1, fr=0.1, fp=0.1, sp=0.8, th=-0.3)
    done = grow(t, PRESS + 0.55, 0.4)
    look(0.7 * air + 0.5 * done, "happy" if done > 0.3 or air > 0.2 else "open", 0, 0.6 * (1 - done), 0.3, 0.5)
    yaw = R(lerp(62, 6, glide(t, a + 0.1, PRESS)))
    arms = {"L": mix(REST, hands, max(air, 0.0)), "R": mix(mix(REST, hands, air), dict(flex=48, abd=20, tw=0, el=62, wr=0, pr=88, **{**GRIP, "th": -0.9, "fi": 1}), done)}
    if wk > 0.02:
        arms = None
    hero(x, y, z - 0.34 * crouch * 0.62, yaw, wk, t * 1.9, arms, head=(4 - 8 * air, -5 * done, 4), bend=(0.75 * crouch + 0.7 * air, 1.25 * crouch + 1.0 * air), torso=(10 * crouch, 0, 0), s=1.25)
    vis(LEASH, False)
    shake = 0.05 * math.sin(hit * 60) * math.exp(-hit * 9) if t > PRESS else 0
    cam_to(-7 + 1.5 * (t - a), 25, 21.5 - 0.25 * (t - a), -0.7 * (1 - u), 0, 2.55 + shake, 50, 14)


# the end: hangs from the leash of a dog bigger than the city
DOGQ, YEAH, FIVE = say("and the dog", 0, 1), say("yeah hes fine"), say("five steps today")
ZOOM = DOGQ + 1.0


def shot_end(t):
    show(SET4)
    vis(hero_g, True)
    breathe = 0.012 * math.sin(t * 1.5)
    dog(DOG, 0, 0, 0.06, -0.42, BIG, 0, 0, t * 0.55, 1.0, (4 * math.sin(t * 0.8), -3 + 2 * math.sin(t * 0.6), -16 + 5 * math.sin(t * 0.45)), breathe)
    bpy.context.view_layer.update()
    top = world(DOG["ring"], (0.05, -0.5, 0.02))
    sw = 0.2 * math.sin(t * 1.9)
    L = 4.6
    hz = 3.3  # a big hero, otherwise nobody sees him from far away
    hx, hy = top.x + 2.4 + L * math.sin(sw) * 0.5, top.y - 2.3
    hand_z = top.z - L * math.cos(sw * 0.5)
    k = math.sin(t * 7)
    look(0.75 if t < YEAH + 0.2 else 0.3, "open" if t < FIVE else "happy", 0, 0, -0.6 if t < YEAH else 0.3, -0.3, (1.0, 1.0, -8) if t < YEAH else None, 1.0)
    up = dict(flex=4, abd=158, tw=0, el=6, wr=0, pr=90, **GRIP)
    wave = glide(t, FIVE - 0.3, FIVE + 0.2)
    left = mix(up, dict(flex=10, abd=128 + 14 * math.sin(t * 6), tw=0, el=24, wr=0, pr=90, fi=0, fm=0, fr=0, fp=0, sp=1, th=-0.3), wave)
    hero(hx, hy, hand_z - 2.0 * hz, R(12) + 0.25 * math.sin(t * 1.3), 0.38, t * 0.95, {"R": up, "L": left}, head=(-12 * (t < YEAH) + 2, 0, 0), torso=(0, -15 + 6 * math.sin(t * 1.9 - 0.6), 0), s=hz)
    bpy.context.view_layer.update()
    vis(LEASH, True)
    g_ = grip("R")
    leash(top, g_ + (g_ - top).normalized() * 0.45, -0.0, 0.16, 0.0)
    e = glide(t, ZOOM, YEAH + 0.15)
    e2 = glide(t, FIVE - 0.6, FIVE + 1.0)
    d = math.exp(lerp(math.log(17.0), math.log(100.0), e)) + 6 * e2 + 0.25 * max(0, t - FIVE)
    cam_to(lerp(-8, 15, e) + 1.0 * math.sin(t * 0.35), lerp(2, 13, e), d, lerp(hx, 1.5, e), lerp(hy, 0, e), lerp(hand_z - 2.6, 11.2, e), 50, 60)


ALLSETS = [SET1, S1, SET2, SET3, SET4]


def show(*sets):
    for s in ALLSETS:
        vis(s, s in sets)
    vis(PLAYER["g"], False)
    vis(hero_g, SET1 in sets)
    vis(DOG["g"], SET3 not in sets)
    vis(LEASH, True)
    for d in PALS:
        vis(d["g"], False)
    for g in SPR.values():
        vis(g, False)


SHOTS = [("hook", 0.0, T_RIGHT + 0.5, shot_hook), ("restart", RST - 1.1, say("now it can build") + 0.5, shot_restart), ("map", R1 - 0.35, BUG - 0.05, shot_map), ("bug", BUG - 0.05, SHRUG_T + 3.4, shot_bug),
         ("fix", FIXES - 0.3, S_FIX + 3.4, shot_bug), ("end", DOGQ - 0.6, END + 10.7, shot_end)]

# ------------------------------------------------------------------ camera, light, render
cam_d = bpy.data.cameras.new("cam")
cam = bpy.data.objects.new("cam", cam_d)
sc.collection.objects.link(cam)
sc.camera = cam
cam_d.dof.use_dof, cam_d.sensor_fit, cam_d.clip_end = True, "HORIZONTAL", 600
sun_d = bpy.data.lights.new("sun", "SUN")
sun_d.energy, sun_d.angle, sun_d.color = 3.1, R(9), (1, 0.965, 0.91)
sun = bpy.data.objects.new("sun", sun_d)
sc.collection.objects.link(sun)


def sun_from(x, y, z):
    sun.rotation_euler = Vector((-x, -y, -z)).to_track_quat("-Z", "Y").to_euler()


sun_from(-0.55, -0.75, 1.15)
rim_d = bpy.data.lights.new("rim", "SUN")
rim_d.energy, rim_d.angle, rim_d.color = 0.9, R(20), (0.9, 0.96, 1)
rim = bpy.data.objects.new("rim", rim_d)
sc.collection.objects.link(rim)
rim.rotation_euler = (Vector((-0.8, -0.5, -0.5))).to_track_quat("-Z", "Y").to_euler()
w = bpy.data.worlds.new("w")
sc.world = w
w.use_nodes = True
bg = w.node_tree.nodes["Background"]
bg.inputs[0].default_value, bg.inputs[1].default_value = (0.97, 0.985, 1.0, 1), 0.72
r = sc.render
r.engine, r.film_transparent, r.use_persistent_data = "CYCLES", True, True
r.resolution_x, r.resolution_y, r.resolution_percentage = 1920, 1080, PCT
r.image_settings.file_format, r.image_settings.color_mode, r.image_settings.compression = "PNG", "RGBA", 5
if os.environ.get("THREADS"):
    r.threads_mode, r.threads = "FIXED", int(os.environ["THREADS"])
sc.view_settings.view_transform, sc.view_settings.look, sc.view_settings.exposure = "Standard", "None", 0.0
c_ = sc.cycles
c_.device = "CPU"
c_.samples, c_.use_denoising, c_.use_adaptive_sampling, c_.adaptive_threshold = SMP, True, True, 0.03
c_.max_bounces, c_.diffuse_bounces, c_.glossy_bounces, c_.transmission_bounces, c_.transparent_max_bounces = 3, 2, 2, 0, 4
c_.caustics_reflective = c_.caustics_refractive = False
c_.use_fast_gi = True
c_.denoising_prefilter, c_.denoising_quality = "ACCURATE", "BALANCED"


def shoot(path, q=90):
    from PIL import Image
    tmp = path + f".{SHARD}.png"
    r.filepath = tmp
    bpy.ops.render.render(write_still=True)
    Image.open(tmp).save(path, "WEBP", quality=q, method=4, alpha_quality=90)
    os.remove(tmp)


ALL = sorted({f for _, a, b, _f in SHOTS for f in range(max(0, round(a * 60)), round(b * 60) + 1)})
if os.environ.get("HALF"):  # 0 = even pictures first (30 a second, enough to judge), 1 = the odd ones for true 60
    ALL = [f for f in ALL if f % 2 == int(os.environ["HALF"])]
if os.environ.get("ONLY"):
    ALL = [f for f in ALL if any(n in os.environ["ONLY"].split(",") and a - 1e-6 <= f / 60 <= b + 0.02 for n, a, b, _f in SHOTS)]
if __name__ == "__main__":
    import time
    os.makedirs(OUT, exist_ok=True)
    if os.environ.get("SPRITES"):
        # the walking dog (48 pictures = one loop) and the objects, all seen from the same side
        r.resolution_x = r.resolution_y = 720
        cam_d.dof.use_dof = False
        only = os.environ["SPRITES"].split(",")
        show()
        vis(hero_g, False), vis(LEASH, False)
        for name, g in SPR.items():
            if only != ["1"] and name not in only:
                continue
            for h in SPR.values():
                vis(h, h is g)
            vis(DOG["g"], False)
            size, z = {"chair": (2.9, 1.25), "car": (4.9, 1.0), "bus": (7.0, 1.4), "house": (5.6, 1.85), "pot": (2.2, 0.62), "coin": (1.1, 0.0), "tree": (2.7, 1.15), "tower": (6.6, 2.8), "land": (14.5, 0.5),
                       "plant": (2.7, 1.05), "can": (3.3, 0.75), "hand": (2.4, 0.9), "gift": (2.9, 0.65), "lid": (2.9, 0.45), "whale": (5.2, 0.05), "globe": (3.5, 0.0), "arrow": (3.8, 0.0), "cloud": (4.4, 0.1), "friend": (3.6, 1.4), "friendsad": (3.6, 1.4), "friendyay": (3.6, 1.55)}[name]
            cam_to({"coin": 8, "land": -28, "can": 6, "hand": 10, "globe": 8, "arrow": 14, "cloud": 0, "friend": 14, "friendsad": 14, "friendyay": 8, "whale": 22}.get(name, 30), {"coin": 4, "land": 30, "hand": 6, "arrow": 16, "cloud": 2, "globe": 10, "gift": 18, "lid": 18}.get(name, 13), size * 2.6, 0, 0, z, 80)
            shoot(os.path.join(OUT, f"{name}.webp"), 94)
        if only == ["1"] or "dog" in only:
            for g in SPR.values():
                vis(g, False)
            vis(DOG["g"], True)
            for i in range(48):
                u = i / 48
                dog(DOG, 0, 0, 0, 0, 1.0, u, 1.0, u * math.tau * 2 / 11, 1.0, (0, -3, -12), 0, 0)
                cam_to(30, 10, 9.6, 0.02, 0, 1.24, 80)
                shoot(os.path.join(OUT, f"dog_{i:02d}.webp"), 92)
        sys.exit(0)
    todo = [int(float(x) * 60) if "." in x else int(x) for x in os.environ["FRAMES"].split(",")][SHARD::SHARDS] if os.environ.get("FRAMES") else ALL[SHARD::SHARDS]
    print("SHOTS", [(n, round(a, 2), round(b, 2)) for n, a, b, _ in SHOTS], len(ALL), "frames", flush=True)
    for f in todo:
        t, t0 = f / 60, time.time()
        fn = next(fn for _, a, b, fn in SHOTS if a - 0.01 <= t <= b + 0.02)  # the first picture of a shot is rounded, it can lie just before a
        p = os.path.join(OUT, f"d_{f:05d}.webp")
        if not os.path.exists(p):
            sun_from(*((0.42, -0.95, 1.05) if fn in (shot_hook, shot_bug) else (0.3, -0.95, 1.1) if fn is shot_end else (-0.45, -0.85, 1.15)))
            fn(t)
            shoot(p)
        print("FRAME", f, round(time.time() - t0, 1), flush=True)
