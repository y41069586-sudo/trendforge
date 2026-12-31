"""Cake Street: the example game of the video "How to make Roblox games with Claude" (Cycles).
python cake.py <out dir> <shard> <shards>      FRAMES=120,900 python cake.py <out dir>  (single pictures)
Frame f = video time f / 60. Everything is a pure function of the time, so shards can start anywhere.
Times come from src/cake/words.json (voice starts at VO). CLIPS lists the parts of the film that need pictures."""
import json, math, os, random, sys

H_ = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
SHARD, SHARDS = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (0, 1)
PCT, SMP = int(os.environ.get("PCT", 100)), int(os.environ.get("SMP", 12))
import bpy, bmesh
from mathutils import Vector

VO = 0.3
WORDS = json.load(open(os.path.join(H_, "../src/cake/words.json")))


_n = ["".join(c for c in w["w"].lower() if c.isalnum()) for w in WORDS]


def say(phrase, k=0, nth=1):
    """film time of the k-th word of a spoken phrase (same rule as say() in src/cake/kit.ts)"""
    p = phrase.lower().split()
    for i in range(len(_n) - len(p) + 1):
        if _n[i:i + len(p)] == p:
            nth -= 1
            if nth == 0:
                return WORDS[i + k]["s"] + VO
    raise SystemExit("not spoken: " + phrase)


# the helpers (materials, rounded boxes, easing, figures) are the ones of the keyboard film
_src = open(os.path.join(H_, "keyboard.py")).read()
_cut = lambda a, b: _src[_src.index(a):_src.index(b, _src.index(a))]
rnd = random.Random(7)
exec(_cut("bpy.ops.wm.read_factory", "# ------------------------------------------------------------------ keyboard"))
exec(_cut("def legend(", "for r, row in enumerate(ROWS)"))
exec(_cut("# ------------------------------------------------------------------ players", "def surface("))
exec(_cut("def pose(", "CROWD = "))
exec(_cut("def pchip(", "def cam_at("))
exec(_cut("def light(", "light((-9"))
exec(_cut("def vis(", "def part2("))
font = bpy.data.fonts.load(os.path.join(H_, "keyfont.ttf"))
GOLD, GOLD2 = mat("#ffbf2b", 0.28, 0.0, 0.55), mat("#f59a13", 0.35, 0.0, 0.3)
exec(_cut("def coin(", "def tree("))
exec(_cut("def blob(", "def printer("))

SPONGE, CREAM, PINK, CHOCO, CHOCO2, WHITE, RED, LEAF = (mat(c, r_) for c, r_ in (
    ("#f2c17a", 0.85), ("#fff3df", 0.55), ("#ff8fb8", 0.32), ("#6b3a26", 0.5), ("#4a2417", 0.28), ("#fffaf3", 0.45), ("#f23b4f", 0.3), ("#58b84e", 0.6)))
GLOW = mat("#ffd468", 0.4, 0.75)
DOOR = mat("#8a4b2d", 0.55)
FLAME = mat("#ffb52e", 0.4, 3.0)


# ------------------------------------------------------------------ cakes that are houses
def drips(p, w, d, z, m, seed, th=0.16, lens=(0.18, 0.28, 0.4, 0.52)):
    """icing plate with round drips over all four edges"""
    q = random.Random(seed)
    box((w + 0.12, d + 0.12, th), (0, 0, z), m, p, 0.075, 4)
    for (dx, dy, n, l) in ((1, 0, max(4, int(w / 0.36)), w), (0, 1, max(4, int(d / 0.36)), d)):
        for side in (-1, 1):
            for i in range(n):
                u = (i + 0.5) / n - 0.5
                h = round(q.choice(lens), 2)
                x, y = (u * l, side * (d / 2 + 0.035)) if dx else (side * (w / 2 + 0.035), u * l)
                sz = (0.27, 0.13, h) if dx else (0.13, 0.27, h)
                box(sz, (x, y, z - h / 2 + 0.02), m, p, 0.06, 4)


def berry(p, x, y, z, s=0.3):
    g = empty((x, y, z), p)
    g.scale = (s,) * 3
    cyl(0.28, 0.72, (0, 0, 0.36), RED, g, r2=0.6, bevel=0.2, seg=20)
    for i in range(5):
        b = box((0.2, 0.44, 0.07), (0.24 * math.cos(i * 1.257), 0.24 * math.sin(i * 1.257), 0.76), LEAF, g, 0.03)
        b.rotation_euler = (0.25, 0, i * 1.257 + math.pi / 2)
    return g


def candle(p, x, y, z, col="#7ec8ff", h=0.6):
    g = empty((x, y, z), p)
    cyl(0.085, h, (0, 0, h / 2), mat(col, 0.4), g, seg=20)
    cyl(0.088, h * 0.16, (0, 0, h * 0.45), WHITE, g, seg=20)
    f = cyl(0.07, 0.2, (0, 0, h + 0.13), FLAME, g, r2=0.012, bevel=0.02, seg=16)
    return f


def window(p, x, y, z, w=0.42, h=0.5, side=0):
    """frame and warm glass; side 0 = front, 1 = right, -1 = left"""
    g = empty((x, y, z), p)
    g.rotation_euler = (0, 0, side * math.pi / 2)
    box((w + 0.14, 0.1, h + 0.14), (0, 0, 0), WHITE, g, 0.035)
    box((w, 0.12, h), (0, -0.012, 0), GLOW, g, 0.02)
    box((0.05, 0.14, h), (0, -0.015, 0), WHITE, g, 0.01)
    box((w, 0.14, 0.05), (0, -0.015, 0), WHITE, g, 0.01)
    return g


def door(p, x, y, z, w=0.62, h=1.02, m=None):
    g = empty((x, y, z), p)
    box((w + 0.16, 0.12, h + 0.08), (0, 0, (h + 0.08) / 2), WHITE, g, 0.04)
    box((w, 0.16, h), (0, -0.02, h / 2), m or DOOR, g, 0.03)
    cyl(0.045, 0.06, (w * 0.3, -0.12, h * 0.48), GOLD, g, (math.pi / 2, 0, 0), seg=14)
    box((w + 0.5, 0.4, 0.1), (0, -0.26, 0.05), CREAM, g, 0.04)
    return g


def swirl(p, x, y, z, m, s=1.0):
    """whipped cream dot"""
    for i, r in enumerate((0.2, 0.15, 0.085)):
        cyl(r * s, 0.13 * s, (x, y, z + (0.05 + 0.1 * i) * s), m, p, r2=r * 0.72 * s, bevel=0.04 * s, seg=18)


def cake(kind, seed=1):
    """returns the parts: g (place on the map), body (grows), extras (windows and doors, pop in afterwards), flames"""
    g = empty()
    b = empty((0, 0, 0), g)
    X, F = [], []
    if kind in ("berry", "lemon", "mint", "blue"):
        top = {"berry": PINK, "lemon": mat("#ffd84a", 0.32), "mint": mat("#7fe0c0", 0.32), "blue": mat("#8fa8ff", 0.32)}[kind]
        w, d = 2.5, 2.2
        for i, (m, h) in enumerate(((SPONGE, 0.62), (CREAM, 0.16), (SPONGE, 0.62), (CREAM, 0.16), (SPONGE, 0.5))):
            z0 = (0, 0.62, 0.78, 1.4, 1.56)[i]
            o_ = 0.0 if m is SPONGE else 0.07
            box((w + o_, d + o_, h), (0, 0, z0 + h / 2), m, b, 0.07 if m is SPONGE else 0.06, 4)
        drips(b, w, d, 2.12, top, seed)
        for x, y in ((-0.85, -0.7), (0.0, -0.78), (0.85, -0.7), (-0.85, 0.7), (0.05, 0.75)):
            if kind == "berry":
                swirl(b, x, y, 2.16, WHITE, 1.15)
                berry(b, x, y, 2.4, 0.52)
            else:
                swirl(b, x, y, 2.16, WHITE, 1.5)
        F.append(candle(b, 0.78, 0.45, 2.16, h=0.78))
        X += [door(b, 0, -1.12, 0), window(b, -0.82, -1.12, 1.0), window(b, 0.82, -1.12, 1.0), window(b, 1.27, 0, 1.1, side=1), window(b, -1.27, 0, 1.1, side=-1)]
        H = 3.0
    elif kind == "choco":
        z, H = 0.0, 6.4
        for i, (w, h) in enumerate(((2.3, 1.55), (1.95, 1.4), (1.62, 1.3), (1.3, 1.1))):
            box((w, w, h), (0, 0, z + h / 2), CHOCO, b, 0.08, 4)
            box((w + 0.06, w + 0.06, 0.13), (0, 0, z + 0.12), CREAM, b, 0.05, 4)
            drips(b, w, w, z + h, CREAM if i % 2 else CHOCO2, seed + i, 0.15, (0.14, 0.2, 0.28))
            for sx in (-1, 1):
                for sy in (-1, 1):
                    if i < 3:
                        swirl(b, sx * (w / 2 - 0.12), sy * (w / 2 - 0.12), z + h + 0.06, WHITE, 0.7)
            if i:
                X.append(window(b, 0, -w / 2 - 0.01, z + h * 0.42, 0.4, 0.5))
                X.append(window(b, w / 2 + 0.01, 0, z + h * 0.42, 0.4, 0.5, 1))
            else:
                X += [door(b, 0, -w / 2 - 0.01, 0, m=mat("#d99a3d", 0.4)), window(b, w / 2 + 0.01, 0, 0.95, side=1)]
            z += h + 0.07
        swirl(b, 0, 0, z, WHITE, 2.4)
        cyl(0.27, 0.5, (0, 0, z + 0.88), RED, b, bevel=0.2, seg=24)
        cyl(0.025, 0.4, (0.05, 0, z + 1.25), LEAF, b, (0, 0.3, 0), seg=10)
        wafer = cyl(0.13, 1.5, (0.55, 0.3, z + 0.3), SPONGE, b, (0.1, 0.35, 0), seg=20)
    else:  # wedding cake = castle
        H = 5.6
        box((3.9, 2.9, 1.7), (0, 0, 0.85), WHITE, b, 0.1, 5)
        drips(b, 3.9, 2.9, 1.72, PINK, seed, 0.15)
        box((2.6, 2.0, 1.35), (0, 0.1, 2.4), WHITE, b, 0.1, 5)
        e = empty((0, 0.1, 0), b)
        drips(e, 2.6, 2.0, 3.08, PINK, seed + 2, 0.15)
        box((1.45, 1.3, 1.0), (0, 0.15, 3.6), WHITE, b, 0.1, 5)
        e = empty((0, 0.15, 0), b)
        drips(e, 1.45, 1.3, 4.1, PINK, seed + 4, 0.14)
        for x, y, r_, h in ((-1.95, -1.4, 0.46, 2.6), (1.95, -1.4, 0.46, 2.6), (-1.95, 1.4, 0.46, 2.9), (1.95, 1.4, 0.46, 2.9), (0, 0.15, 0.4, 5.0)):
            if x:
                cyl(r_, h, (x, y, h / 2), WHITE, b, bevel=0.05, seg=30)
                cyl(r_ + 0.04, 0.16, (x, y, h * 0.62), GOLD, b, bevel=0.05, seg=30)
                X.append(window(b, x, y - r_ + 0.03, h * 0.38, 0.26, 0.42))
            cyl(r_ + 0.13, 0.95, (x, y, (h if x else 4.15) + 0.46), PINK, b, r2=0.03, bevel=0.03, seg=30)
            zt = (h if x else 4.15) + 0.98
            cyl(0.02, 0.5, (x, y, zt + 0.1), GOLD, b, seg=8)
            box((0.34, 0.03, 0.2), (x + 0.18, y, zt + 0.24), mat("#ffd84a", 0.5), b, 0.01)
        for i in range(9):
            swirl(b, -1.5 + 0.375 * i, -1.32, 1.8, WHITE, 0.62)
        X += [door(b, 0, -1.47, 0, 0.95, 1.25, mat("#d99a3d", 0.4)), window(b, -1.0, -1.46, 1.02), window(b, 1.0, -1.46, 1.02), window(b, 0, -0.92, 2.45, 0.5, 0.6), window(b, -0.75, -0.92, 2.4, 0.32, 0.46), window(b, 0.75, -0.92, 2.4, 0.32, 0.46), window(b, 1.31, 0.1, 2.4, side=1)]
    return {"g": g, "b": b, "x": X, "f": F, "H": H, "kind": kind}


def lolly(x, y, k=1.0, c=0):
    """lollipop tree"""
    g = empty((x, y, G), None)
    g.scale = (k,) * 3
    cyl(0.07, 1.5, (0, 0, 0.75), WHITE, g, seg=16)
    col = ("#ff8fb8", "#7fe0c0", "#ffd84a", "#8fa8ff", "#ff9d6b")[c % 5]
    for i, r_ in enumerate((0.62, 0.44, 0.25)):
        cyl(r_, 0.3 + 0.05 * i, (0, 0, 1.75), WHITE if i == 1 else mat(col, 0.3), g, (math.pi / 2, 0, 0), bevel=0.09, seg=34)
    g.rotation_euler = (0, 0, 0.25 * math.sin(c * 2.1))
    return g


def bush(x, y, k=1.0, c=0):
    g = empty((x, y, G), None)
    g.scale = (k,) * 3
    for dx, dy, s in ((0, 0, 0.62), (0.42, 0.1, 0.46), (-0.38, 0.14, 0.42)):
        box((s, s, s * 0.85), (dx, dy, s * 0.38), mat(("#6cc36b", "#59b45f")[c % 2], 0.8), g, 0.14, 4).rotation_euler = (0, 0, dx * 2 + c)
    return g


# ------------------------------------------------------------------ the island
G = 0.0
SKY = "#ffcfdc"
isle = empty()
blob(23.7, 11.9, 1.0, (1.5, 2.2, -1.3), CREAM, isle, 2, 0.045)
blob(22.6, 10.9, 0.9, (1.5, 2.2, -0.9), mat("#93d977", 0.85), isle, 2, 0.045)
ROAD = [box((2.02, 2.7, 0.1), (-17.0 + 2.0 * i, -1.2, -9), mat("#fbe6c4" if i % 2 else "#f8dcb0", 0.8), isle, 0.06) for i in range(19)]
CURB = [box((2.02, 0.24, 0.2), (-17.0 + 2.0 * i, -1.2 + s * 1.42, -9), WHITE if i % 2 else PINK, isle, 0.08, 4) for i in range(19) for s in (-1, 1)]
PLX = {"berry": -4.9, "choco": -0.55, "castle": 4.6}
PLY = 2.35
PADS = [box((w, 3.3, 0.1), (x, PLY, 0.02), mat("#fbe6c4", 0.8), isle, 0.12, 4) for x, w in ((PLX["berry"], 3.4), (PLX["choco"], 3.2), (PLX["castle"], 5.2))]
DECO = [lolly(*q) for q in ((-13.5, 3.6, 1.2, 0), (-7.4, 4.7, 1.3, 1), (-2.75, 4.7, 1.1, 2), (1.6, 4.9, 1.35, 3), (8.2, 4.8, 1.25, 4), (12.6, 4.4, 1.2, 0), (13.0, -4.4, 1.0, 3), (-17.6, -3.6, 1.05, 1), (16.4, 0.9, 1.25, 2), (-17.4, 2.0, 1.1, 4), (17.8, -3.4, 1.0, 0))]
DECO += [bush(*q) for q in ((-6.9, 3.7, 1.0, 0), (-2.7, 3.4, 0.9, 1), (1.4, 3.5, 0.95, 0), (7.9, 3.4, 1.0, 1), (-5.4, -4.2, 0.9, 0), (1.6, -4.3, 1.0, 1), (8.4, -4.1, 0.85, 0), (-12.4, -3.9, 0.95, 1), (14.4, -4.2, 1.0, 0), (-0.4, 7.7, 1.0, 0), (5.6, 7.8, 1.0, 1))]
PATHB = [box((2.02, 1.5, 0.08), (-17.0 + 2.0 * i, 6.35, 0.0), mat("#fbe6c4" if i % 2 else "#f8dcb0", 0.8), isle, 0.05) for i in range(19)]
# sprinkles in the grass
for i in range(150):
    a, q = rnd.random() * math.tau, rnd.random() ** 0.5
    x, y = 1.5 + 21.0 * q * math.cos(a), 2.2 + 9.6 * q * math.sin(a)
    if -3.0 < y < 0.8 or 5.4 < y < 7.3 or any(abs(x - px) < 2.9 and 0.4 < y < 4.4 for px in PLX.values()):
        continue
    box((0.24, 0.08, 0.06), (x, y, G + 0.02), mat(("#ff8fb8", "#ffd84a", "#8fa8ff", "#ffffff", "#ff9d6b")[i % 5], 0.4), isle, 0.028).rotation_euler = (0, 0, a * 5)

# bakery: one big oven with a roof
BX = -10.6
BAK = empty((BX, 2.2, 0))
box((4.3, 3.0, 2.5), (0, 0, 1.25), mat("#ff9fb8", 0.6), BAK, 0.12, 5)
box((4.5, 3.2, 0.3), (0, 0, 0.15), CREAM, BAK, 0.08, 4)
for i in range(9):
    box((0.52, 1.1, 0.14), (-2.08 + 0.52 * i, -1.85, 2.45), WHITE if i % 2 else RED, BAK, 0.05, 4).rotation_euler = (0.42, 0, 0)
drips(BAK, 4.3, 3.0, 2.55, WHITE, 4, 0.18)
OV = empty((-0.45, -1.52, 0.35), BAK)
box((2.0, 0.22, 1.6), (0, 0, 0.8), mat("#4a4f5a", 0.4, 0, 0.4), OV, 0.08, 4)
FIRE = box((1.62, 0.1, 1.1), (0, -0.09, 0.78), mat("#ff7a1a", 0.5, 1.2), OV, 0.04)
ODOOR = empty((0, -0.17, 0.2), OV)
box((1.72, 0.1, 1.2), (0, 0, 0.6), mat("#353a44", 0.35, 0, 0.4), ODOOR, 0.05)
box((1.1, 0.12, 0.5), (0, -0.01, 0.62), mat("#ffc36b", 0.4, 1.2), ODOOR, 0.03)
cyl(0.05, 1.3, (0, -0.12, 1.06), mat("#c9ccd2", 0.3, 0, 0.8), ODOOR, (0, math.pi / 2, 0), seg=14)
window(BAK, 1.35, -1.5, 1.25, 0.62, 0.8)
STACK_ = [cyl(0.34, 1.2, (1.35, 0.5, 3.1), mat("#c9ccd2", 0.35, 0, 0.6), BAK, seg=24), cyl(0.44, 0.2, (1.35, 0.5, 3.72), RED, BAK, seg=24)]
SIGN = empty((-0.5, -0.9, 2.75), BAK)
for i, ch in enumerate("BAKERY"):
    c_ = empty((-1.4 + 0.56 * i, 0, 0.34), SIGN)
    box((0.52, 0.3, 0.62), (0, 0, 0), PINK if i % 2 else CREAM, c_, 0.09, 4)
    legend(ch, 0.4, mat("#5a2a3a", 0.5), (0, -0.155, 0), c_).rotation_euler = (math.pi / 2, 0, 0)
PUFF = [cyl(0.24, 0.3, (0, 0, 0), mat("#ffffff", 0.9), None, bevel=0.13, seg=16) for _ in range(6)]

HOUSES = {k: cake(k, s) for k, s in (("berry", 3), ("choco", 5), ("castle", 8))}
SECOND = cake("lemon", 6)  # the one that lands on the roof
BACK = [cake(k, 20 + i) for i, k in enumerate(("mint", "lemon", "blue", "berry", "mint", "blue"))]
BACKP = [(-6.6, 8.6), (-1.6, 9.2), (3.6, 9.4), (9.2, 8.6), (11.6, 2.3), (15.2, 3.0)]
CARRY = {k: cake(k, s) for k, s in (("berry", 3), ("choco", 5), ("castle", 8))}
PLATE = cyl(0.62, 0.07, (0, 0, 0), WHITE, None, bevel=0.03, seg=36)
TRAY = [cake("berry", 3), cake("choco", 5), cake("castle", 8)]

CHEF = guy(0, 0.4)
hat = empty((0, 0.02, 1.0), CHEF["h"])
cyl(0.5, 0.36, (0, 0, 0.1), WHITE, hat, bevel=0.06, seg=26)
for i in range(6):
    cyl(0.27, 0.42, (0.3 * math.cos(i * 1.047), 0.3 * math.sin(i * 1.047), 0.45), WHITE, hat, bevel=0.18, seg=18)
box((0.94, 0.08, 1.1), (0, -0.27, 1.33), WHITE, CHEF["b"], 0.04)
OWNER = guy(1, 0.4)
CROWD = [guy(1 + i % 5, 0.38) for i in range(14)]
COINS = [coin(None, r=0.3) for _ in range(24)]

# ------------------------------------------------------------------ times

A0, A1 = say("this is the one") - 0.7, say("you need three things") + 0.3
A_BAKE, A_PUT, A_STREET, A_GROW = say("you bake a cake", 1), say("you put it", 1), say("on the street and"), say("it grows into", 1)
B0, B1 = say("first just the street") - 0.8, say("after every step") + 1.2
B_ST, B_OV, B_CAKE, B_GROW, B_HOUSE, B_IN, B_COIN = say("just the street", 2), say("then the oven", 2), say("one single cake", 2), say("it grows its", 1), say("its a house", 2), say("somebody moves in", 1), say("your first coin", 2)
C0, C1 = say("something will still break", 3) - 0.2, say("and plays again", 2) + 1.4
C_LAND, C_FIX, C_PLAY = say("house landed on top", 1), say("fixes it"), say("and plays again", 1)
D0, D1 = say("and this is cake street") - 0.8, say("thats the game", 2) + 1.6
D_B, D_BH, D_C, D_CH, D_W, D_WH, D_RENT, D_OVEN = say("a strawberry cake", 1), say("becomes a small", 0), say("a chocolate cake", 1), say("becomes a tower"), say("and the wedding cake", 2), say("becomes a castle"), say("every house pays rent", 1), say("a bigger oven", 1)
E0, E1 = say("and tell me in", 0) - 0.8, WORDS[-1]["e"] + VO + 6.0
E_ASK = say("your cake turn into")
CLIPS = [(A0, A1), (B0, B1), (C0, C1), (D0, D1), (E0, E1)]
# time, azimuth, elevation, distance, target x y z, lens, fstop
CAMS = [
    [(A0, -26, 20, 15.5, -8.6, 0.4, 1.3, 45, 5.0), (A_PUT, -14, 18, 13.5, -7.0, 0.6, 1.3, 45, 5.0), (A_GROW, 4, 15, 12.0, -4.7, 1.8, 1.5, 45, 5.0), (A1, 16, 19, 19.0, -2.4, 2.0, 2.0, 45, 6.0)],
    [(B0, -10, 32, 48, 1.5, 1.6, -0.6, 45, 12.0), (B_ST + 0.6, -14, 27, 38, -1.0, 1.4, 0.0, 45, 9.0), (B_OV + 0.5, -20, 19, 16, -9.4, 1.2, 1.5, 45, 6.0), (B_CAKE + 0.5, -4, 17, 11.5, -5.6, 1.4, 1.0, 45, 5.0), (B_HOUSE + 0.3, 8, 15, 12.0, -4.8, 1.9, 1.5, 45, 5.0), (B_COIN + 0.3, 14, 14, 9.6, -4.8, 1.2, 1.35, 45, 5.0), (B1, 18, 16, 12.0, -4.4, 1.5, 1.5, 45, 5.0)],
    [(C0, -10, 16, 15.0, -4.9, 1.4, 1.7, 45, 6.0), (C_LAND + 0.5, -3, 14, 17.0, -4.8, 1.4, 2.5, 45, 6.0), (C_FIX - 0.6, 5, 15, 16.0, -4.2, 1.4, 2.35, 45, 6.0), (C1, 10, 17, 15.0, -2.6, 1.9, 1.6, 45, 6.0)],
    [(D0, -30, 27, 31, 0.0, 1.8, 0.8, 45, 9.0), (D_B - 0.5, -20, 22, 25, -1.5, 1.8, 1.0, 45, 9.0), (D_BH + 0.2, -7, 14, 11.2, -4.9, 1.9, 1.45, 45, 5.0), (D_C + 0.4, 4, 13, 12.5, -2.2, 1.9, 1.9, 45, 5.0), (D_CH + 0.7, 9, 13, 16.5, -0.5, 1.8, 2.9, 45, 6.0), (D_W + 0.5, 4, 12, 14.0, 3.6, 2.0, 2.0, 45, 6.0), (D_WH + 0.9, -9, 12, 16.5, 4.5, 2.0, 2.7, 45, 6.0), (D_RENT + 0.6, -14, 20, 25, 0.0, 1.8, 1.8, 45, 9.0), (D_OVEN + 0.6, -20, 18, 21, -5.4, 1.8, 1.9, 45, 9.0), (D1, 6, 24, 30, 0.6, 2.2, 1.2, 45, 9.0)],
    [(E0, -12, 17, 10.5, -4.9, 2.2, 1.1, 45, 5.0), (E1, 10, 15, 9.3, -4.9, 2.2, 1.0, 45, 5.0)],
]
SMALL = 0.3
SPRK = [box((0.26, 0.09, 0.07), (0, 0, -20), mat(("#ff8fb8", "#ffd84a", "#8fa8ff", "#ffffff", "#7fe0c0")[i % 5], 0.4), None, 0.03) for i in range(34)]


def hop(t, a, b, h):
    u = cl((t - a) / (b - a))
    return 4 * h * u * (1 - u)


def place(h, x, y, z, s, win=1.0, sq=0.0, rot=(0, 0, 0)):
    """s = size, win = windows and doors, sq > 0 = pressed flat"""
    h["g"].location, h["g"].rotation_euler = (x, y, z), rot
    h["b"].scale = (max(1e-4, s * (1 + 0.5 * sq)), max(1e-4, s * (1 + 0.5 * sq)), max(1e-4, s * (1 - sq)))
    for i, o in enumerate(h["x"]):
        k = max(1e-3, cl(win * (len(h["x"]) + 2) / 3 - i / 3)) if win < 1 else 1.0
        o.scale = (k, k, k)
    for i, f in enumerate(h["f"]):
        f.scale = (1 + 0.1 * math.sin(T * 17 + i), 1, 1 + 0.16 * math.sin(T * 13 + i * 2))


def growing(h, t, t0, x, y, d=1.0):
    """small cake until t0, then: duck, shoot up, settle; the windows open one after another"""
    u = cl((t - t0) / d)
    duck = 0.22 * math.sin(math.pi * cl((t - t0 + 0.24) / 0.3)) if t < t0 + 0.06 else 0
    e = 1 - math.exp(-6.5 * u) * math.cos(9.5 * u) if u < 1 else 1.0
    s = SMALL + (1 - SMALL) * (e if t > t0 else 0)
    sq = duck - 0.16 * math.sin(math.pi * cl((t - t0) / 0.32)) + 0.05 * math.sin(math.pi * cl((t - t0 - 0.3) / 0.25))
    place(h, x, y, 0.07, s, glide(t, t0 + 0.42, t0 + 1.05), sq, (0, 0, 0.035 * math.sin(t * 9) * glide(t, t0 - 1.2, t0 - 0.3) * (t < t0)))
    if t0 - 0.02 < t < t0 + 1.7:
        burst(t - t0, x, y, 1.0 + h["H"] * 0.3)


def burst(q, x, y, z):
    for i, o in enumerate(SPRK):
        a, v = i * 2.4, 2.4 + 1.7 * ((i * 37) % 10) / 10
        o.location = (x + math.cos(a) * v * q * 0.85, y - 0.5 + math.sin(a) * v * q * 0.85, z + (4.6 + 1.6 * ((i * 13) % 7) / 7) * q - 5.4 * q * q)
        o.rotation_euler = (q * 9 + i, q * 5, a)
        k = min(1, q * 12) * (1 - glide(q, 1.1, 1.6))
        o.scale = (max(k, 1e-4),) * 3


def carry(d, h, x, y, yaw, run, s=1.0, bob=0.0):
    """figure with a small cake on a plate in front of it"""
    pose(d, x, y, 0.06 + bob, yaw, run, s, 0, 0.0)
    for a_ in d["arms"]:
        a_.rotation_euler = (-1.35, 0, 0)
    fx, fy = math.sin(yaw), -math.cos(yaw)
    place(h, x + fx * 0.86, y + fy * 0.86, 0.72 + bob, SMALL, 0, 0, (0, 0, yaw))
    PLATE.location = (x + fx * 0.86, y + fy * 0.86, 0.69 + bob)


def put_down(d, h, t, t0, x, y, side=1.35):
    """0.45 s: cake goes from the hands to the plot, then the figure steps aside"""
    u = glide(t, t0, t0 + 0.4)
    px, py = x, y - 2.75
    sx = side * 1.45 * glide(t, t0 + 0.36, t0 + 0.9)
    pose(d, px + sx * 1.35, py + 0.3 * abs(sx) / 1.35, 0.06, math.pi - 0.0 - (math.pi - 0.45) * glide(t, t0 + 0.45, t0 + 1.0), 0.7 * math.sin(t * 13) * swing_(t, t0 + 0.42, t0 + 0.95), 1.0, 0, 0)
    for a_ in d["arms"]:
        a_.rotation_euler = (-1.35 * (1 - glide(t, t0 + 0.32, t0 + 0.55)), 0, 0)
    place(h, px, py + 0.86 + (y - py - 0.86) * u, 0.72 + (0.07 - 0.72) * u + 0.5 * math.sin(math.pi * u), SMALL, 0)
    PLATE.location = (px, py + 0.86, 0.69 - 9 * (u > 0.05))


swing_ = lambda t, a, b: glide(t, a, a + 0.15) * (1 - glide(t, b - 0.15, b))
gone = lambda h: place(h, 0, 0, -30, 0.01)


def cheer(d, t, a, b=1e9):
    k = glide(t, a, a + 0.25) * (1 - glide(t, b, b + 0.3))
    for i, sx in enumerate((-1, 1)):
        e = d["arms"][i].rotation_euler
        d["arms"][i].rotation_euler = (e[0] * (1 - k), sx * -2.5 * k, 0)
    d["g"].location.z += 0.16 * abs(math.sin((t - a) * 7)) * k


def street_in(t, t0):
    for i, o in enumerate(ROAD):
        k = grow(t, t0 + 0.045 * i, 0.5)
        o.location.z, o.scale = -0.0 - 0.6 * (1 - min(1, k)), (max(k, 1e-3),) * 3
    for i, o in enumerate(CURB):
        k = grow(t, t0 + 0.15 + 0.045 * (i // 2), 0.5)
        o.location.z, o.scale = 0.06, (max(k, 1e-3),) * 3


def apply(t):
    global T
    T = t
    c = next((i for i, (a, b) in enumerate(CLIPS) if a - 0.05 <= t <= b + 0.05), 0)
    for h in list(HOUSES.values()) + list(CARRY.values()) + TRAY:
        gone(h)
    gone(SECOND)
    PLATE.location = (0, 0, -30)
    for o in SPRK + COINS + PUFF:
        o.location = (0, 0, -30)
    for d in [OWNER] + CROWD:
        pose(d, 0, 0, -30, 0, 0, 0.01)
    full = c in (0, 3, 4)
    for i, b in enumerate(BACK):
        place(b, *BACKP[i], 0.0, 0.95) if full else gone(b)
    street_in(t, B_ST - 0.15 if c == 1 else -99)
    for i, o in enumerate(PATHB):
        o.scale = (max(grow(t, B_ST + 0.3 + 0.045 * i, 0.5), 1e-3) if c == 1 else 1.0,) * 3
    for i, o in enumerate(PADS):
        k = grow(t, B_ST + 0.65 + 0.12 * i) if c == 1 else 1.0
        o.scale = (max(k, 1e-3),) * 3
    for i, o in enumerate(DECO):
        k0 = o.get("k") or o.scale[0]
        o["k"] = k0
        k = grow(t, B_ST + 0.35 + 0.04 * ((i * 7) % 25)) if c == 1 else 1.0
        o.scale = (max(k0 * k, 1e-3),) * 3
    big = 1.0
    bake = {0: A_BAKE, 1: B_OV + 0.55}.get(c, -99)
    if c == 1:
        big = grow(t, B_OV - 0.12, 0.7)
    if c == 3:
        big = 1 + 0.26 * grow(t, D_OVEN + 0.25, 0.8)
    if c == 4:
        big = 1.26
    BAK.scale = (max(big, 1e-3),) * 3
    ODOOR.rotation_euler = (1.5 * glide(t, bake - 0.35, bake) * (1 - glide(t, bake + 0.75, bake + 1.1)), 0, 0)
    for i, o in enumerate(PUFF):
        q = ((t * 0.45 + i / 6) % 1.0)
        o.location = (BX + (1.35 + 0.25 * math.sin(i * 2 + q * 4)) * big, 2.2 + 0.5 * big, (3.85 + 2.3 * q) * big)
        k = math.sin(math.pi * min(1, q * 1.02)) * (0.7 + q) * cl(big * 4 - 3)
        o.scale = (max(k, 1e-3),) * 3
    bx, cx, wx = PLX["berry"], PLX["choco"], PLX["castle"]
    ovx, ovy = BX - 0.45, 0.1
    pose(CHEF, 0, 0, -30, 0, 0, 0.01)
    walkers = {0: 9, 2: 0, 3: 14, 4: 9}.get(c, 0)
    for i in range(walkers):
        d, v = CROWD[i], (1.25 + 0.5 * ((i * 7) % 5) / 5) * (1 if i % 2 else -1)
        x = -16 + ((i * 5.3 + v * (t - CLIPS[c][0]) + 64) % 32)
        y = 5.95 + 0.27 * (i % 4)
        if c == 3 and i >= 7:  # comes in from the side, after the close shots
            q = (t - D_RENT + 1.2 - 0.42 * (i - 7)) * 2.3
            v, y, x = (1, -2.2 + 0.2 * (i % 3), -16.5 + q) if i % 2 else (-1, -0.75 - 0.2 * (i % 3), 16.5 - q)
            v = v if q > 0 else 0.0
        s = cl((16 - abs(x)) / 1.0) * (v != 0)
        pose(d, x, y, 0.06 + 0.05 * abs(math.sin(t * 9 + i)), math.pi / 2 if v > 0 else -math.pi / 2, 0.75 * math.sin(t * 9 + i), max(s, 0.01))
    if c in (0, 1):
        t_put = A_STREET - 0.1 if c == 0 else B_CAKE + 0.35
        t_grow = A_GROW + 0.05 if c == 0 else B_GROW + 0.05
        h = HOUSES["berry"]
        if c == 0:
            place(HOUSES["choco"], cx, PLY, 0.07, 1)
            place(HOUSES["castle"], wx, PLY, 0.07, 1)
        go = bake + 0.35
        if t < go:  # in front of the oven
            u = glide(t, bake - 0.1, bake + 0.3)
            pose(CHEF, ovx, ovy - 0.75, 0.06, math.pi, 0, grow(t, B_OV + 0.1) if c == 1 else 1.0)
            for a_ in CHEF["arms"]:
                a_.rotation_euler = (-1.35 * glide(t, bake - 0.5, bake - 0.15), 0, 0)
            if t > bake - 0.12:
                place(h, ovx, 0.95 + (ovy - 0.75 + 0.86 - 0.95) * u, 0.8 - 0.08 * u, SMALL * glide(t, bake - 0.12, bake + 0.1), 0)
                PLATE.location = (ovx, h["g"].location.y, h["g"].location.z - 0.03)
        elif t < t_put:
            u = cl((t - go) / (t_put - go))
            e = u * u * (3 - 2 * u) * 0.35 + u * 0.65
            x = ovx + (bx - ovx) * e
            y = (ovy - 0.75) + (PLY - 2.75 - ovy + 0.75) * e
            yaw = math.pi + (math.pi / 2 - math.pi) * glide(t, go, go + 0.22) + (math.pi / 2) * glide(t, t_put - 0.24, t_put)
            r_ = swing_(t, go, t_put)
            carry(CHEF, h, x, y, yaw, 0.85 * math.sin(t * 14) * r_, 1.0, 0.05 * abs(math.sin(t * 14)) * r_)
        else:
            put_down(CHEF, h, t, t_put, bx, PLY)
            if t > t_put + 0.42:
                growing(h, t, t_grow, bx, PLY)
            cheer(CHEF, t, t_grow + 0.25, t_grow + 2.2)
        if c == 1:  # somebody moves in and pays the first coin
            u = cl((t - (B_IN - 0.55)) / 1.25)
            if 0 < u < 1:
                x, y = bx + 4.6 * (1 - cl(u / 0.62)), -0.55 + (PLY - 1.35 + 0.55) * cl((u - 0.62) / 0.38)
                yaw = -math.pi / 2 - math.pi / 2 * glide(u, 0.56, 0.68)
                pose(OWNER, x, y, 0.06 + 0.05 * abs(math.sin(t * 13)), yaw, 0.85 * math.sin(t * 13), min(1, u * 8) * (1 - glide(u, 0.93, 1.0)))
            q = (t - B_COIN) / 0.9
            if q > -0.1:
                u = cl(q)
                COINS[0].location = (bx - 1.15 * u, PLY - 1.3 - 0.85 * u, 0.9 + 2.2 * u * (1 - u) + 0.42 * u + 0.09 * math.sin(t * 4) * (u >= 1))
                COINS[0].rotation_euler = (0, 0, t * 5.5)
                COINS[0].scale = (1.7 * grow(t, B_COIN - 0.05, 0.4) + 1e-3,) * 3
    elif c == 2:
        hit = C_LAND + 0.32
        q = t - hit
        wob = math.exp(-3.2 * q) * math.sin(q * 15) if q > 0 else 0
        drop = cl((t - hit + 0.55) / 0.55)
        place(HOUSES["berry"], bx, PLY, 0.07, 1, 1, 0.17 * max(0, wob) if q > 0 else 0)
        roof = 2.62 - 0.45 * max(0, wob) * (q > 0)
        fly = glide(t, C_FIX - 0.05, C_FIX + 0.75)
        tilt = 0.13 * glide(t, hit, hit + 0.3) * (1 - fly) + 0.09 * wob + 0.018 * math.sin(t * 2.2) * (1 - fly) * (q > 0)
        x = bx + 0.25 + (cx - bx - 0.25) * fly
        z = roof + 13 * (1 - drop) ** 1.3 if q <= 0 else roof + (0.07 - roof) * fly + 3.2 * 4 * fly * (1 - fly) * 0.6
        land = t - (C_FIX + 0.75)
        s2 = 0.16 * math.exp(-5 * land) * math.cos(land * 16) if land > 0 else 0.1 * max(0, wob)
        place(SECOND, x, PLY + 0.1 * (1 - fly), z, 1 if drop > 0 else 0.001, 1, s2, (0, tilt, 0))
        if 0 < q < 1.7:
            burst(q, bx, PLY, 3.0)
        elif 0 < land < 1.7:
            burst(land, cx, PLY, 0.4)
        # the baker cannot believe it, later a small victory dance
        shock = glide(t, hit, hit + 0.2) * (1 - glide(t, C_FIX - 0.3, C_FIX))
        pose(CHEF, bx - 2.0, PLY - 2.9, 0.06 + hop(t, hit, hit + 0.4, 0.5), math.pi * 0.86 - 1.9 * glide(t, hit + 0.8, hit + 1.2), 0, 1.0)
        for i, sx in enumerate((-1, 1)):
            CHEF["arms"][i].rotation_euler = (0, sx * -2.75 * shock, 0)
        cheer(CHEF, t, C_FIX + 0.7)
    elif c == 3:
        for k, t0, x in (("berry", D_BH + 0.15, bx), ("choco", D_CH + 0.15, cx), ("castle", D_WH + 0.15, wx)):
            growing(HOUSES[k], t, t0, x, PLY, 1.15 if k == "castle" else 1.0)
        # rent: every house throws coins, they fly to the bakery
        src = [(bx, PLY, 3.0), (cx, PLY, 6.2), (wx, PLY, 5.2)] + [(x, y, 3.0) for x, y in BACKP[:5]]
        for i, o in enumerate(COINS):
            t0 = D_RENT - 0.1 + 0.115 * i
            u = cl((t - t0) / 1.25)
            if 0 < u < 1:
                x, y, z = src[i % 8]
                e = u * u * (3 - 2 * u)
                o.location = (x + (BX - x) * e, y + (1.2 - y) * e, z + (2.6 - z) * e + 4 * 2.2 * u * (1 - u))
                o.rotation_euler = (0, 0, t * 9 + i)
                o.scale = (1.5 * min(1, u * 9) * (1 - glide(u, 0.93, 1)) + 1e-3,) * 3
        pose(CHEF, ovx + 1.4, -0.4, 0.06, 0.35 + 0.2 * math.sin(t), 0, 1.0)
        cheer(CHEF, t, D_OVEN + 0.3)
    else:
        place(HOUSES["choco"], cx, PLY, 0.07, 1)
        place(HOUSES["castle"], wx, PLY, 0.07, 1)
        # one cake that cannot decide: it shakes and swells, but stays a cake until you answer
        w = (t - E_ASK) % 2.2
        amp = math.sin(math.pi * cl(w / 1.1)) if t > E_ASK - 0.2 else 0.25
        place(HOUSES["berry"], bx, PLY, 0.07 + 0.1 * abs(math.sin(t * 14)) * amp, 0.62 + 0.1 * amp, 0, 0.1 * math.sin(t * 28) * amp, (0, 0.05 * math.sin(t * 24) * amp, 0.1 * math.sin(t * 1.1)))
        pose(CHEF, bx - 1.9, PLY - 1.2, 0.06, 0.55 + 0.1 * math.sin(t * 1.4), 0, 1.0)
        CHEF["arms"][0].rotation_euler = (0, -2.0 - 0.3 * math.sin(t * 7), 0)
    K = CAMS[c]
    s, ws = [0.0] * 8, 0.0
    for j in range(-9, 10):
        w = math.exp(-((j * 0.045) ** 2) / (2 * 0.18 ** 2))
        s = [a + b * w for a, b in zip(s, pchip(K, t + j * 0.045))]
        ws += w
    az, el, d, x, y, z, lens, fs = [a / ws for a in s]
    az, el = math.radians(az + 1.2 * math.sin(t * 0.7)), math.radians(el + 0.3 * math.sin(t * 0.5 + 1))
    tg = Vector((x, y, z))
    p = tg + Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * d
    cam.location = p
    cam.rotation_euler = (tg - p).to_track_quat("-Z", "Y").to_euler()
    cam_d.lens, cam_d.dof.focus_distance, cam_d.dof.aperture_fstop = lens, d, fs


# ------------------------------------------------------------------ camera, light, render
cam_d = bpy.data.cameras.new("cam")
cam = bpy.data.objects.new("cam", cam_d)
sc.collection.objects.link(cam)
sc.camera = cam
cam_d.dof.use_dof, cam_d.sensor_fit = True, "HORIZONTAL"
light((-15, -11, 21), 9, 5200, (0, 1, 0), (1, 0.955, 0.9))
light((17, -13, 13), 14, 1500, (0, 1, 0), (0.93, 0.95, 1))
bm = bmesh.new()
bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=600)
put(("floor",), lambda: bm, mat(SKY, 0.95, 0.2), (0, 0, -1.3), None)
w = bpy.data.worlds.new("w")
sc.world = w
w.use_nodes = True
bg = w.node_tree.nodes["Background"]
bg.inputs[0].default_value, bg.inputs[1].default_value = (1.0, 0.965, 0.975, 1), 0.72
_nt = w.node_tree  # the camera sees the sky colour, the light stays neutral
_b2, _mx, _lp = _nt.nodes.new("ShaderNodeBackground"), _nt.nodes.new("ShaderNodeMixShader"), _nt.nodes.new("ShaderNodeLightPath")
_b2.inputs[0].default_value = (*srgb("#fbc9d6"), 1)
_nt.links.new(_lp.outputs["Is Camera Ray"], _mx.inputs[0])
_nt.links.new(bg.outputs[0], _mx.inputs[1])
_nt.links.new(_b2.outputs[0], _mx.inputs[2])
_nt.links.new(_mx.outputs[0], next(n for n in _nt.nodes if n.type == "OUTPUT_WORLD").inputs[0])
r = sc.render
r.engine, r.film_transparent, r.use_persistent_data = "CYCLES", False, True
r.resolution_x, r.resolution_y, r.resolution_percentage = 1600, 900, PCT
r.image_settings.file_format, r.image_settings.color_mode, r.image_settings.quality = "JPEG", "RGB", 95
if os.environ.get("THREADS"):
    r.threads_mode, r.threads = "FIXED", int(os.environ["THREADS"])
sc.view_settings.view_transform = "Standard"
c_ = sc.cycles
c_.samples, c_.use_denoising, c_.use_adaptive_sampling, c_.adaptive_threshold = SMP, True, True, 0.03
c_.max_bounces, c_.diffuse_bounces, c_.glossy_bounces, c_.transmission_bounces, c_.transparent_max_bounces = 3, 2, 2, 0, 2
c_.caustics_reflective = c_.caustics_refractive = False
c_.use_fast_gi = True
c_.denoising_prefilter, c_.denoising_quality = "ACCURATE", "BALANCED"
# the long stretch between the two bug moments is told by a chat window, nobody sees the world there
CUT = (say("dont open the code") + 0.6, C_FIX - 0.9)
ALL = [f for a, b in CLIPS for f in range(round(a * 60), round(b * 60) + 1) if not CUT[0] < f / 60 < CUT[1]]
if __name__ == "__main__":
    import time
    os.makedirs(OUT, exist_ok=True)
    todo = [int(float(x) * 60) if "." in x else int(x) for x in os.environ["FRAMES"].split(",")] if os.environ.get("FRAMES") else ALL[SHARD::SHARDS]
    print("CLIPS", [(round(a, 2), round(b, 2)) for a, b in CLIPS], len(ALL), "frames", flush=True)
    for f in todo:
        t0 = time.time()
        sc.frame_set(1)
        apply(f / 60)
        r.filepath = os.path.join(OUT, f"c_{f:05d}.jpg")
        if not os.path.exists(r.filepath):
            bpy.ops.render.render(write_still=True)
        print("FRAME", f, round(time.time() - t0, 1), flush=True)
