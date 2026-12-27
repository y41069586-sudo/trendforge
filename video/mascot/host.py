"""Cinematic 3D shots of the "Host" film (video "How to Make Roblox Games With Claude (FREE SKILL)", second version).
One town in low evening sun, one room at night. Full pictures with sky, haze and glow, 30 a second.
python host.py <out dir> <shard> <shards>      FRAMES=4.0,12.5 python host.py <out dir>  (single pictures in film seconds)
ONLY=hookA,room1  shots by name   PCT=50 SMP=24 size and samples   CLAY=1 the same pictures without materials
Times come from src/host/words.json. Hero, dog, leash and small helpers come from dog.py."""
import json, math, os, random, sys

H_ = os.path.dirname(os.path.abspath(__file__))
_s = open(os.path.join(H_, "dog.py")).read()
_s = _s[:_s.index("# ------------------------------------------------------------------ set 1:")].replace("../src/dog/words.json", "../src/host/words.json").replace('("#2f5bff", 0.4)', '("#2f5d3a", 0.5)')  # collar and leash in deep green, nothing blue in this film
exec(compile(_s, "dog.py", "exec"))
CLAY = bool(os.environ.get("CLAY"))


# ------------------------------------------------------------------ materials with a surface: brick, plaster, asphalt, stone, grass, wood
def nodes(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = m.node_tree
    p = n.nodes["Principled BSDF"]
    tc = n.nodes.new("ShaderNodeTexCoord")
    return m, n, p, tc.outputs["Object"]


def flatmap(n, co, k=1.0):
    """(x + y, z): the same wall pattern on all four sides of a box"""
    s = n.nodes.new("ShaderNodeSeparateXYZ"); n.links.new(co, s.inputs[0])
    a = n.nodes.new("ShaderNodeMath"); n.links.new(s.outputs[0], a.inputs[0]); n.links.new(s.outputs[1], a.inputs[1])
    c = n.nodes.new("ShaderNodeCombineXYZ"); n.links.new(a.outputs[0], c.inputs[0]); n.links.new(s.outputs[2], c.inputs[1])
    return c.outputs[0]


def noise(n, co, scale, detail=4.0):
    t = n.nodes.new("ShaderNodeTexNoise")
    t.inputs["Scale"].default_value, t.inputs["Detail"].default_value = scale, detail
    n.links.new(co, t.inputs["Vector"])
    return t.outputs[0]


def ramp(n, fac, a, b, lo=0.35, hi=0.65):
    r_ = n.nodes.new("ShaderNodeValToRGB")
    r_.color_ramp.elements[0].position, r_.color_ramp.elements[1].position = lo, hi
    r_.color_ramp.elements[0].color, r_.color_ramp.elements[1].color = (*srgb(a), 1), (*srgb(b), 1)
    n.links.new(fac, r_.inputs[0])
    return r_.outputs[0]


def bump(n, p, h, s, dist=0.03):
    b = n.nodes.new("ShaderNodeBump")
    b.inputs["Strength"].default_value, b.inputs["Distance"].default_value = s, dist
    n.links.new(h, b.inputs["Height"]); n.links.new(b.outputs[0], p.inputs["Normal"])


def brick(name, a, b, mortar, w=0.42, h=0.15, rough=0.85, gap=0.012):
    m, n, p, co = nodes(name)
    t = n.nodes.new("ShaderNodeTexBrick")
    for k, v in (("Color1", a), ("Color2", b), ("Mortar", mortar)):
        t.inputs[k].default_value = (*srgb(v), 1)
    for k, v in (("Scale", 1.0), ("Mortar Size", gap), ("Mortar Smooth", 0.25), ("Bias", -0.1), ("Brick Width", w), ("Row Height", h)):
        t.inputs[k].default_value = v
    n.links.new(flatmap(n, co), t.inputs["Vector"])
    mx = n.nodes.new("ShaderNodeMix"); mx.data_type, mx.blend_type = "RGBA", "MULTIPLY"
    mx.inputs[0].default_value = 0.55
    n.links.new(t.outputs[0], mx.inputs[6]); n.links.new(ramp(n, noise(n, co, 0.9), "#8d8378", "#ffffff", 0.3, 0.6), mx.inputs[7])
    n.links.new(mx.outputs[2], p.inputs["Base Color"])
    inv = n.nodes.new("ShaderNodeMath"); inv.operation = "SUBTRACT"; inv.inputs[0].default_value = 1.0
    n.links.new(t.outputs[1], inv.inputs[1])
    bump(n, p, inv.outputs[0], 0.5, 0.02)
    p.inputs["Roughness"].default_value = rough
    return m


def rough(name, a, b, scale=6.0, r_=0.85, bs=0.25, dist=0.02):
    m, n, p, co = nodes(name)
    f = noise(n, co, scale, 8.0)
    n.links.new(ramp(n, f, a, b), p.inputs["Base Color"])
    bump(n, p, noise(n, co, scale * 7, 5.0), bs, dist)
    p.inputs["Roughness"].default_value = r_
    return m


def wood(name, a, b, along=0, scale=1.0, r_=0.5):
    m, n, p, co = nodes(name)
    mp = n.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = [(0.7, 9, 9), (9, 0.7, 9), (9, 9, 0.7)][along]
    n.links.new(co, mp.inputs[0])
    n.links.new(ramp(n, noise(n, mp.outputs[0], 1.4 * scale, 6.0), a, b, 0.3, 0.7), p.inputs["Base Color"])
    p.inputs["Roughness"].default_value = r_
    return m


def glow(name, col, e):
    m, n, p, _ = nodes(name)
    p.inputs["Base Color"].default_value = (*srgb(col), 1)
    p.inputs["Emission Color"].default_value = (*srgb(col), 1)
    p.inputs["Emission Strength"].default_value = e
    return m


BR = [brick("brRed", "#9a4a34", "#7e3a2a", "#c9b7a4"), brick("brSand", "#cfa878", "#b98f62", "#e6d6bd"), brick("brBrown", "#6e4736", "#59382b", "#a8937f"), brick("brCream", "#e3d3b4", "#d3bf9b", "#f1e8d6"), brick("brOchre", "#c0713c", "#a55d30", "#dcc4a4")]
PL = [rough("plWarm", "#d9b48a", "#e6c7a1", 1.2), rough("plRose", "#c9826a", "#d6957c", 1.2), rough("plPale", "#e4dccb", "#efe8da", 1.2)]
ASPH = rough("asphalt", "#3d3c40", "#56545a", 3.0, 0.72, 0.5, 0.02)
PAVE = brick("pave", "#b3a694", "#a19482", "#7d7264", 0.8, 0.8, 0.8, 0.02)
STONE = rough("stone", "#cbbfac", "#ddd2bf", 2.0)
PAINT = rough("paint", "#e9e4d6", "#f6f2e6", 6.0, 0.6, 0.1)
TURF = rough("turf", "#4c7a33", "#6d9c43", 2.2, 0.95, 0.9, 0.05)
BLADE = [rough("blade0", "#5d8f38", "#7bb04a", 3.0, 0.8, 0.0), rough("blade1", "#7a9c3e", "#9cbf55", 3.0, 0.8, 0.0)]
LEAFS = [rough("leaf0", "#4d8038", "#6fa347", 5.0, 0.85, 0.9, 0.08), rough("leaf1", "#73994a", "#93b455", 5.0, 0.85, 0.9, 0.08), rough("leaf2", "#b8672f", "#d98a3d", 5.0, 0.85, 0.9, 0.08)]
BARK, PLANK, DOORW = wood("bark", "#5a3d29", "#7a563a", 2, 1, 0.9), wood("plank", "#8a5e3a", "#a97a4d", 0), wood("doorw", "#3c4f4b", "#4d625d", 2)
IRON, SLATE = rough("iron", "#1d1f24", "#2a2d33", 5.0, 0.45, 0.1), rough("slate", "#4a4846", "#5d5a57", 3.0, 0.7, 0.4)
PANEW = rough("panew", "#2a2b2c", "#37383a", 0.6, 0.12, 0.0)
LIT = glow("lit", "#ffc06a", 3.2)
AWN = [rough("aw0", "#8e2f2a", "#9d3b33", 4.0), rough("aw1", "#2e5c56", "#38695f", 4.0), rough("aw2", "#c48a2c", "#d19a3c", 4.0), rough("aw3", "#6b5a45", "#7a6850", 4.0)]


# ------------------------------------------------------------------ the town
def building(p, x, y, w, h, wall, seed=0, d=5.0, shop=False, face=-1):
    """a house front with depth: windows sit in the wall, sills, cornice, door, sometimes a shop with an awning"""
    g = empty((x, y, 0), p)
    g.rotation_euler = (0, 0, 0 if face < 0 else math.pi)
    q = random.Random(seed)
    box((w, d, h), (0, d / 2, h / 2), wall, g, 0.05, 2)
    box((w + 0.3, 0.5, 0.26), (0, 0.05, h - 0.1), STONE, g, 0.05, 2)
    box((w + 0.12, 0.3, 0.14), (0, 0.02, h - 0.42), STONE, g, 0.04, 2)
    box((w + 0.1, 0.22, 0.5), (0, 0, 0.25), STONE, g, 0.04, 2)
    box((w * 0.7, d * 0.6, 0.5), (0, d * 0.55, h + 0.2), SLATE, g, 0.05, 2)
    if q.random() < 0.7:
        box((0.6, 0.6, 1.3), (w * 0.28, d * 0.4, h + 0.8), BR[0], g, 0.04, 2)
    n = max(2, int(w / 1.55))
    fl = 2.9
    rows = int((h - 3.3) / 2.1)
    for r_ in range(rows):
        z = 4.35 + r_ * 2.1
        for i in range(n):
            u = (i + 0.5) / n * (w - 0.5) - (w - 0.5) / 2
            on = q.random() < 0.2
            box((0.98, 0.16, 1.44), (u, -0.02, z), STONE, g, 0.03, 2)
            box((0.78, 0.18, 1.24), (u, -0.02, z), LIT if on else PANEW, g, 0.01, 1)
            box((0.05, 0.2, 1.24), (u, -0.03, z), PAINT, g, 0.01, 1)
            box((0.78, 0.2, 0.05), (u, -0.03, z + 0.12), PAINT, g, 0.01, 1)
            box((1.16, 0.34, 0.1), (u, -0.08, z - 0.76), STONE, g, 0.03, 2)
            if q.random() < 0.22:
                box((0.95, 0.24, 0.2), (u, -0.2, z - 0.62), PLANK, g, 0.03, 2)
                for j in range(4):
                    box((0.26, 0.26, 0.26), (u - 0.36 + j * 0.24, -0.22, z - 0.44), LEAFS[(j + seed) % 3], g, 0.09, 3)
    if shop:
        a = AWN[seed % 4]
        box((w - 0.7, 0.18, 2.1), (0, -0.02, 1.55), IRON, g, 0.04, 2)
        for i in range(3):
            u = (i - 1) * (w - 0.9) / 3
            box(((w - 0.9) / 3 - 0.14, 0.2, 1.7 if i else 1.7), (u, -0.03, 1.5), LIT if i != 1 or seed % 2 else PANEW, g, 0.02, 1)
        s = box((w - 0.4, 1.35, 0.08), (0, -0.66, 2.78), a, g, 0.03, 2)
        s.rotation_euler = (0.34, 0, 0)
        for i in range(int((w - 0.4) / 0.5)):
            box((0.44, 0.05, 0.24), (-(w - 0.4) / 2 + 0.25 + i * 0.5, -1.3, 2.44), a if i % 2 else PAINT, g, 0.05, 2)
    else:
        box((1.35, 0.3, 2.5), (-w * 0.25, -0.02, 1.25), STONE, g, 0.05, 2)
        box((1.05, 0.34, 2.2), (-w * 0.25, -0.04, 1.12), DOORW, g, 0.03, 2)
        box((1.5, 0.8, 0.18), (-w * 0.25, -0.35, 0.09), STONE, g, 0.04, 2)
        for i in range(max(1, n - 2)):
            u = w * 0.12 + i * 1.5
            if u < w / 2 - 0.6:
                box((1.1, 0.16, 1.5), (u, -0.02, 1.75), STONE, g, 0.03, 2)
                box((0.9, 0.18, 1.3), (u, -0.02, 1.75), PANEW, g, 0.01, 1)
                box((0.05, 0.2, 1.3), (u, -0.03, 1.75), PAINT, g, 0.01, 1)
    return g


def leafy(p, x, y, k=1.0, c=0, z=0.0):
    """tree made of many small blocks, so light falls through the edge"""
    g = empty((x, y, z), p)
    g["s"] = k
    q = random.Random(int(x * 13 + y * 7) + c)
    cyl(0.16, 2.0, (0, 0, 1.0), BARK, g, r2=0.12, seg=10)
    for i in range(26):
        a, r_, h = q.random() * math.tau, 1.0 * math.sqrt(q.random()), q.random()
        s = 0.62 + 0.5 * (1 - h)
        o = box((round(s, 1), round(s * 0.95, 1), round(s * 0.8, 1)), (r_ * math.cos(a) * (1.15 - 0.6 * h), r_ * math.sin(a) * (1.15 - 0.6 * h), 2.1 + 1.8 * h), LEAFS[c % 3 if q.random() < 0.8 else (c + 1) % 3], g, 0.12, 2)
        o.rotation_euler = (q.random(), q.random(), q.random() * 3)
    g.scale = (k,) * 3
    return g


def lantern(p, x, y, side=1):
    g = empty((x, y, 0), p)
    g["s"] = 1.0
    cyl(0.12, 0.4, (0, 0, 0.2), IRON, g, r2=0.08, seg=12)
    cyl(0.05, 3.3, (0, 0, 1.7), IRON, g, seg=10)
    box((0.05, 0.6, 0.05), (0, -0.28 * side, 3.3), IRON, g, 0.01, 1)
    box((0.26, 0.26, 0.36), (0, -0.55 * side, 3.05), LIT, g, 0.04, 2)
    box((0.36, 0.36, 0.08), (0, -0.55 * side, 3.27), IRON, g, 0.03, 2)
    return g


def grass(p, x0, x1, y0, y1, n, seed=3, z=0.0):
    """tufts, eight shared meshes"""
    q = random.Random(seed)
    for i in range(n):
        o = box((0.05, 0.03, 0.18 + 0.05 * (i % 4)), (x0 + (x1 - x0) * q.random(), y0 + (y1 - y0) * q.random(), z + 0.07), BLADE[i % 2], p, 0.01, 1)
        o.rotation_euler = (q.uniform(-0.4, 0.4), q.uniform(-0.4, 0.4), q.random() * 3)


def roadway(p, x0, x1, y=0.0, w=6.0):
    L, mx = x1 - x0, (x0 + x1) / 2
    box((L, w, 0.2), (mx, y, -0.1), ASPH, p, 0.01, 1)
    for s in (-1, 1):
        box((L, 0.22, 0.24), (mx, y + s * (w / 2 + 0.11), 0.02), STONE, p, 0.04, 2)
        box((L, 2.6, 0.2), (mx, y + s * (w / 2 + 1.5), 0.03), PAVE, p, 0.01, 1)
    for i in range(int(L / 2.6)):
        box((1.3, 0.14, 0.02), (x0 + 1.3 + i * 2.6, y, 0.005), PAINT, p, 0.005, 1)


TOWN = empty()
roadway(TOWN, -40, 80)
_q, x, i = random.Random(5), -34.0, 0
FRONTS = []
while x < 74:
    w = 5.2 + 2.6 * _q.random()
    if i % 5 == 3:  # a little green gap with trees
        w = 5.0
        box((w, 9, 0.2), (x + w / 2, 10.2, 0.04), TURF, TOWN, 0.02, 1)
        for j in range(3):
            leafy(TOWN, x + 0.9 + 1.6 * j, 7.4 + 1.3 * (j % 2), 1.1 + 0.25 * j, (i + j) % 3)
    else:
        h = 6.2 + 4.4 * _q.random()
        FRONTS.append(building(TOWN, x + w / 2, 6.1, w - 0.08, h, (BR + PL)[(i * 3 + 1) % 8], i, shop=i % 3 != 1))
    if i % 2 == 0:
        lantern(TOWN, x + 0.2, 3.7)
    x += w
    i += 1
for j in range(12):  # behind, in the haze
    building(TOWN, -38 + j * 9.5, 22 + 5 * (j % 2), 8.2, 13 + 8 * _q.random(), (BR + PL)[(j * 5) % 8], 40 + j, 6)
for j in range(9):
    leafy(TOWN, -30 + j * 11.5, 4.9, 0.92, j % 3)
bench_ = bench(TOWN, 3.4, 4.6)

# ------------------------------------------------------------------ the whole city, seen from above the roofs
CITY = empty()
box((420, 420, 0.4), (0, 0, -0.2), ASPH, CITY, 0.01, 1)
_q = random.Random(21)
CITYFEET = []
BIG = 13.5
for iy in range(-9, 13):
    for ix in range(-13, 14):
        x_, y_ = ix * 9.6 + 0.8 * (iy % 2), iy * 10.4
        if any(abs(x_ - fx) < 7.2 and abs(y_ - fy) < 6.6 for fx in (0.46 * BIG, -0.94 * BIG) for fy in (-0.31 * BIG, 0.31 * BIG)):
            continue
        if _q.random() < 0.13:
            box((8, 8, 0.3), (x_, y_, 0.1), TURF, CITY, 0.02, 1)
            for j in range(5):
                leafy(CITY, x_ + _q.uniform(-3, 3), y_ + _q.uniform(-3, 3), 1.0 + 0.5 * _q.random(), j % 3)
            continue
        far = max(0.0, y_ - 40) / 60
        building(CITY, x_, y_ - 3.4, 5.4 + 2.2 * _q.random(), 6.5 + (7 + 16 * far) * _q.random() ** 1.5, (BR + PL)[int(_q.random() * 8)], ix * 31 + iy, 6.5, _q.random() < 0.4)


# ------------------------------------------------------------------ his room, late in the evening
ROOM = empty()
FLOOR, WALLP, RUG = wood("floor", "#7a5236", "#94683f", 0, 0.8, 0.35), rough("wallp", "#434a40", "#4d554a", 0.8, 0.9, 0.12), rough("rug", "#c7b492", "#d8c7a8", 9.0, 0.95, 0.8)
DESK, SHEET = wood("desk", "#a87444", "#c08a55", 0, 1.0, 0.4), rough("sheet", "#d9d2c4", "#e7e1d5", 3.0, 0.9, 0.2)
box((16, 12, 0.2), (0, 0, -0.1), FLOOR, ROOM, 0.01, 1)
for i in range(20):
    box((0.02, 12, 0.012), (-7.6 + i * 0.8, 0, 0.001), IRON, ROOM, 0.002, 1)
box((16, 0.2, 7), (0, 4.4, 3.5), WALLP, ROOM, 0.01, 1)
box((0.2, 12, 7), (-6.6, 0, 3.5), WALLP, ROOM, 0.01, 1)
box((0.2, 12, 7), (7.4, 0, 3.5), WALLP, ROOM, 0.01, 1)
box((16, 0.1, 0.28), (0, 4.28, 0.14), PAINT, ROOM, 0.02, 2)
SCR = glow("scr", "#e9f2e4", 1.4)
WIN = empty((-3.55, 4.28, 3.35), ROOM)
box((2.7, 0.16, 2.9), (0, 0, 0), PAINT, WIN, 0.03, 2)
box((2.4, 0.18, 2.6), (0, 0, 0), glow("dusk", "#d9824a", 0.9), WIN, 0.01, 1)
box((0.08, 0.24, 2.6), (0, 0, 0), PAINT, WIN, 0.01, 1)
box((2.4, 0.24, 0.08), (0, 0, 0.25), PAINT, WIN, 0.01, 1)
box((3.0, 0.5, 0.12), (0, -0.16, -1.5), PAINT, WIN, 0.03, 2)
for k_, (w_, h_) in enumerate(((0.4, 0.9), (0.5, 1.3), (0.36, 0.7), (0.55, 1.05), (0.4, 1.5))):  # the town outside
    box((w_, 0.02, h_), (-0.98 + 0.48 * k_, -0.1, -1.3 + h_ / 2), rough("out", "#2b211c", "#352a23", 1.0), WIN, 0.01, 1)
    box((0.07, 0.03, 0.1), (-0.98 + 0.48 * k_, -0.105, -1.3 + h_ * 0.6), LIT, WIN, 0.01, 1)
# shelf
SHELF = empty((3.9, 4.1, 0), ROOM)
for z in (2.7, 4.0):
    box((3.4, 0.62, 0.1), (0, 0, z), DESK, SHELF, 0.02, 2)
_q = random.Random(8)
u = -1.55
for k_ in range(9):
    w_ = 0.12 + 0.09 * _q.random(); h_ = 0.6 + 0.3 * _q.random()
    box((w_, 0.42, h_), (u + w_ / 2, -0.02, 2.75 + h_ / 2), (AWN + PL)[k_ % 7], SHELF, 0.015, 2)
    u += w_ + 0.015
cyl(0.24, 0.36, (1.0, -0.02, 2.94), BR[1], SHELF, r2=0.29, seg=20)
for k_ in range(9):
    o = box((0.1, 0.36, 0.05), (1.0 + 0.12 * math.cos(k_ * 0.7), 0.1 * math.sin(k_ * 0.7), 3.25 + 0.03 * k_), LEAFS[k_ % 2], SHELF, 0.03, 2)
    o.rotation_euler = (0.9 * math.sin(k_ * 0.7), 0.7, k_ * 0.7)
RB = glow("rb", "#a6ff4d", 1.6)  # the block mark, his only neon
for k_, (c_x, n_) in enumerate(((-0.42, 1), (0, 2), (0.42, 3))):
    for j in range(n_):
        box((0.38, 0.2, 0.24), (-0.7 + c_x, 0, 4.2 + 0.26 * j), RB, SHELF, 0.05, 3)
# posters
for k_, (x_, z_, c1, c2) in enumerate(((-0.75, 3.9, AWN[2], IRON), (0.75, 4.15, AWN[1], PAINT))):
    box((1.05, 0.05, 1.45), (x_, 4.27, z_), IRON, ROOM, 0.02, 2)
    box((0.95, 0.06, 1.35), (x_, 4.265, z_), c1, ROOM, 0.01, 1)
    box((0.5, 0.07, 0.4), (x_, 4.26, z_ - 0.1), c2, ROOM, 0.05, 2)
# bed at the left, lamp at the right
box((2.6, 4.4, 0.5), (-5.1, 1.9, 0.35), DESK, ROOM, 0.05, 2)
box((2.5, 4.3, 0.4), (-5.1, 1.9, 0.75), SHEET, ROOM, 0.15, 4)
box((2.56, 2.8, 0.2), (-5.1, 1.2, 0.95), AWN[3], ROOM, 0.09, 4)
box((1.7, 0.8, 0.36), (-5.1, 3.55, 1.08), SHEET, ROOM, 0.15, 4)
LAMP = empty((6.2, 3.3, 0), ROOM)
cyl(0.34, 0.08, (0, 0, 0.04), IRON, LAMP, seg=24)
cyl(0.035, 3.0, (0, 0, 1.5), IRON, LAMP, seg=10)
cyl(0.5, 0.7, (0, 0, 3.1), glow("shade", "#ffcf8f", 2.4), LAMP, r2=0.36, seg=28)
cyl(2.7, 0.04, (0.4, 0.6, 0.02), RUG, ROOM, seg=64)
# desk in front of him, with laptop seen from behind
DK = empty((0, 0, 0), ROOM)
box((6.4, 1.5, 0.13), (0, -2.55, 1.5), DESK, DK, 0.03, 2)
box((1.5, 0.05, 1.0), (-1.75, -2.6, 2.06), rough("alu", "#aab0b8", "#b8bec6", 3.0, 0.35, 0.02), DK, 0.05, 3).rotation_euler = (-0.18, 0, 0.3)
box((1.5, 0.95, 0.05), (-1.62, -2.2, 1.6), rough("alu2", "#aab0b8", "#b8bec6", 3.0, 0.35, 0.02), DK, 0.02, 2).rotation_euler = (0, 0, 0.3)
cyl(0.16, 0.36, (2.2, -2.65, 1.75), AWN[0], DK, seg=24, bevel=0.03)
MIC = empty((1.35, -2.3, 1.56), DK)
cyl(0.24, 0.06, (0, 0, 0.03), IRON, MIC, seg=24)
cyl(0.03, 0.7, (0, 0, 0.35), IRON, MIC, seg=10)
cyl(0.13, 0.44, (-0.03, 0.06, 0.85), IRON, MIC, (-0.5, 0, 0), bevel=0.06, seg=24)


# ------------------------------------------------------------------ the shots
def steps_(t, a, n, s0, s1, d):
    s = s0
    for i in range(n):
        s += (s1 - s0) / n * grow(t, a + i * d, 0.3)
    return s


def cam_look(px, py, pz, x, y, z, lens, fs, fd=None):
    p, tg = Vector((px, py, pz)), Vector((x, y, z))
    cam.location, cam.rotation_euler = p, (tg - p).to_track_quat("-Z", "Y").to_euler()
    cam_d.lens, cam_d.dof.focus_distance, cam_d.dof.aperture_fstop = lens, fd or (tg - p).length, fs


HAND = lambda t, k=1.0: (k * 0.05 * math.sin(t * 1.1) + k * 0.02 * math.sin(t * 2.7 + 1), k * 0.04 * math.sin(t * 0.9 + 2), k * 0.035 * math.sin(t * 1.3 + 4))  # a hand-held camera, barely
T_BIG, T_CITY = say("he gets a little bigger") - 0.1, say("until hes bigger than") + 0.05
WALK, HERO_CAD = 1.45, 1.55


def walkers(t, x, s, sp=1.0, bump_=0.0, look_=(0.7, 0.3)):
    look(0.0, "open", 1 if t % 3.1 < 0.1 else 0, *look_)
    hero(x, 0, 0.0, R(72), 0.8 * sp, t * HERO_CAD, {"R": HOLD}, head=(4, 0, -10))
    dx = x + 1.1 + 1.95 * s
    dog(DOG, dx, -0.1, 0, -0.06, s, t * WALK / (STRIDE * s) * 0.72, sp, t, 1.0, (0, -4, -6 - 6 * math.sin(t * 1.3)), -0.12 * bump_)
    bpy.context.view_layer.update()
    leash(grip("R"), world(DOG["ring"], RING), 0.12 + 0.05 * s, 0.028, beside=DOG)
    return dx


def hookA(t):
    show(TOWN)
    x = -7 + WALK * t
    s = steps_(t, T_BIG, 3, 0.3, 0.62, 0.3)
    dx = walkers(t, x, s, 1.0, sum(math.sin(math.pi * cl((t - T_BIG - i * 0.3) / 0.22)) for i in range(3)))
    j = HAND(t)
    k = glide(t, T_BIG - 0.5, T_BIG + 0.9)
    cam_look(x + 2.5 + j[0] + 0.5 * k, -5.0 - 0.5 * k + j[1], 0.72 + 0.12 * k + j[2], x + 0.95 + 0.35 * k, 0, 1.02, 34, 2.8)


def hookB(t):
    show(TOWN)
    x = 14 + 2.1 * (t - T_BIG)
    a = T_BIG + 1.45
    s = steps_(t, a, 4, 1.5, 3.1, 0.3)
    look(0.55, "open", 0, 0.8, -0.8, -0.4, (1.0, 1.0, -8))
    hero(x, -0.3, 0, R(75), 1.0, t * 2.0, {"R": dict(flex=88, abd=10, tw=0, el=10, wr=0, pr=80, **GRIP), "L": dict(flex=50, abd=30, el=60, pr=40, fi=0.1, fm=0.1, fr=0.1, fp=0.1, sp=1, th=-0.3)}, head=(-14, 0, -8), torso=(-6, 0, 0))
    dx = x + 1.5 + 1.95 * s
    dog(DOG, dx, 0.3, 0, -0.1, s, t * 2.1 / (STRIDE * s) * 0.9, 1.0, t * 0.8, 1.0, (0, -4, -14), -0.06 * sum(math.sin(math.pi * cl((t - a - i * 0.3) / 0.22)) for i in range(4)))
    bpy.context.view_layer.update()
    leash(grip("R"), world(DOG["ring"], RING), 0.25, 0.03, beside=DOG)
    j = HAND(t, 1.6)
    cam_look(x + 9.5 + j[0], -8.4 + j[1], 0.65 + j[2], x + 4.0, 0, 2.95, 26, 5.6)


def hookC(t):
    show(CITY)
    vis(hero_g, False), vis(LEASH, False)
    u = t - T_CITY
    dog(DOG, 0, 0, 0.0, -0.95, BIG, 0, 0, t * 0.4, 0.8, (3 * math.sin(t * 0.6), -2 + 2.5 * math.sin(t * 0.5), 14 * math.sin(t * 0.32)), 0.008 * math.sin(t * 1.4))
    e = 1 - math.exp(-u * 0.5)
    cam_look(-10 + 9 * e, -82 - 8 * e, 13.5 + 9 * e, 3, 0, 17.5 + 1.0 * e, 35, 60)


HX = 0.15  # he stands behind the desk


def host(t, gest=None, eyes="open", lk=(0, 0), smile=1.0, brow=None, head=(0, 0, 0), arms=None, yaw=0.0, torso=(0, 0, 0)):
    m = mouth(t)
    look(m[0], eyes, blinks(t), lk[0], lk[1], m[1], brow, smile)
    st = m[2]
    tl = dict(flex=26 + 5 * st, abd=14 + 2 * math.sin(t * 1.1), tw=20, el=72 - 13 * st + 4 * math.sin(t * 1.7), wr=10 * st, pr=40, fi=0.14, fm=0.2, fr=0.26, fp=0.32, sp=0.4, th=0.2)
    tr = dict(tl, flex=22 + 6 * m[3], abd=16 + 2 * math.sin(t * 1.3 + 2), el=66 - 15 * m[3] + 4 * math.sin(t * 1.4 + 1), wr=12 * m[3])
    a = arms or {}
    hero(HX, -0.55, 0.0, yaw, 0, 0, {"L": a.get("L", tl), "R": a.get("R", tr)}, head=(head[0] + 4 * st + 1.6 * math.sin(t * 0.9), head[1] + 2.4 * math.sin(t * 0.7 + 1), head[2] + 3 * math.sin(t * 0.55)),
         torso=(torso[0] + 1.6 * st + 1.0 * math.sin(t * 1.75), torso[1] + 1.4 * math.sin(t * 0.6), torso[2] + 2.5 * math.sin(t * 0.43)), s=1.3)


import numpy as np
_v = os.path.join(H_, "../src/host/mouth.json")
MO = json.load(open(_v)) if os.path.exists(_v) else None


def mouth(t):
    """(open, wide, stress left, stress right) from the loudness of the voice, 60 a second (scripts/host-mouth.py)"""
    if not MO:
        return 0.0, 0.0, 0.0, 0.0
    i = min(len(MO["o"]) - 1, max(0, round(t * 60)))
    return MO["o"][i], MO["w"][i], MO["l"][i], MO["r"][i]


def blinks(t):
    for a in (17.1, 19.6, 110.1, 112.0, 114.9, 116.9, 301.9, 303.7, 305.9, 308.4, 311.2, 314.0):
        if abs(t - a) < 0.075:
            return 1.0 if abs(t - a) < 0.04 else 0.5
    return 0.0


UPW = dict(flex=12, abd=66, tw=88, el=104, wr=0, pr=140, fi=0.03, fm=0.03, fr=0.05, fp=0.08, sp=1.2, th=-0.4)
THUMB = dict(flex=48, abd=20, tw=0, el=62, wr=0, pr=88, fi=1, fm=1, fr=1, fp=1, sp=0, th=-0.9)


def roomdog(s, x, y, yaw, t, head=(0, 0, 0), z=0.0):
    dog(DOG, x, y, z, yaw, s, 0, 0, t, 0.9, (head[0] + 2 * math.sin(t * 1.1), head[1] - 3 + 2 * math.sin(t * 1.7), head[2] + 5 * math.sin(t * 0.8)), 0.01 * math.sin(t * 2.4))


def room1(t):
    """Hey! small dog on the desk"""
    show(ROOM)
    vis(hero_g, True), vis(LEASH, False)
    a = say("hey") - 0.05
    w = glide(t, a - 0.5, a) * (1 - glide(t, a + 0.95, a + 1.4))
    host(t, arms={"R": mix(dict(flex=22, abd=16, tw=20, el=66, wr=0, pr=40, fi=0.14, fm=0.2, fr=0.26, fp=0.32, sp=0.4, th=0.2), dict(UPW, eabd=18 * math.sin(t * 13)), w)} if w > 0.01 else None, eyes="open", head=(-3 * w, 5 * w, 0))
    roomdog(0.36, 1.75, -2.6, -1.25, t, (0, 0, 0), 1.565)
    j = HAND(t, 0.5)
    cam_look(-0.75 + j[0] + 0.1 * (t - a), -8.6 + 0.12 * (t - a) + j[1], 2.62 + j[2], 0.35, 0, 2.42, 42, 3.2, 8.1)


T_WAIT = say("wait was he always")


def room2(t):
    show(ROOM)
    vis(hero_g, True), vis(LEASH, False)
    k = glide(t, T_WAIT - 0.45, T_WAIT + 0.05) * (1 - glide(t, say("anyway step three") - 0.4, say("anyway step three") + 0.1))
    host(t, lk=(0.95 * k, -0.35 * k), head=(-8 * k, 0, 30 * k), torso=(0, -4 * k, 14 * k), brow=(1.0, 1.0, -8) if k > 0.5 else None, smile=lerp(1.0, 0.1, k))
    roomdog(1.75, 2.75, 1.7, -1.95, t, (0, 12, -6 + 6 * k))
    j = HAND(t, 0.5)
    cam_look(-0.6 + j[0], -8.9 + 0.05 * (t - 109) + j[1], 2.6 + j[2], 0.75, 0, 2.62, 40, 4.0, 8.4)


def room3(t):
    show(ROOM)
    vis(hero_g, True), vis(LEASH, False)
    a = say("okay i think i") + 0.2
    b = say("see you in the")
    k = glide(t, a, a + 0.6) * (1 - glide(t, a + 2.0, a + 2.5))
    w = glide(t, b - 0.1, b + 0.4) * (1 - glide(t, b + 2.4, b + 3.0))
    host(t, lk=(0.6 * k, -0.9 * k), head=(-12 * k, 0, 18 * k), arms={"R": mix(dict(flex=22, abd=16, tw=20, el=66, wr=0, pr=40, fi=0.14, fm=0.2, fr=0.26, fp=0.32, sp=0.4, th=0.2), dict(UPW, eabd=18 * math.sin(t * 13)), w)} if w > 0.01 else None, brow=(1.0, 1.0, -8) if k > 0.5 else None)
    roomdog(2.62, 1.55, 2.35, -1.72, t, (0, 16, 4 * k))
    j = HAND(t, 0.5)
    cam_look(-0.5 + j[0], -9.3 - 0.06 * (t - 301) + j[1], 2.75 + j[2], 0.6, 0, 2.9, 38, 4.5, 8.8)


ALLSETS = [TOWN, CITY, ROOM]


def show(*sets):
    for s in ALLSETS:
        vis(s, s in sets)
    vis(hero_g, True), vis(DOG["g"], True), vis(LEASH, True)
    for d in PALS:
        vis(d["g"], False)
    night = ROOM in sets
    vis(sun, not night), vis(LK, night), vis(LF, night), vis(LR, night)
    bgn.inputs[1].default_value = 0.0 if night else SKYP
    amb.inputs[1].default_value = 0.05 if night else 0.0
    sc.view_settings.exposure = 0.0 if night else EXPO
    for f in FOG:
        f.default_value = 0.0 if night else (0.0045 if CITY in sets else 0.011)


SHOTS = [("hookA", 0.0, T_BIG + 1.4, hookA), ("hookB", T_BIG + 1.4, T_CITY, hookB), ("hookC", T_CITY, say("but the steps are real"), hookC), ("room1", say("hey") - 0.4, say("so what you just saw") + 3.0, room1),
         ("room2", say("im going with the dog") - 0.4, say("in step three we") + 0.2, room2), ("room3", say("okay i think i") - 0.5, END + 3.2, room3)]
# ------------------------------------------------------------------ camera, light, render
cam_d = bpy.data.cameras.new("cam")
cam = bpy.data.objects.new("cam", cam_d)
sc.collection.objects.link(cam)
sc.camera = cam
cam_d.dof.use_dof, cam_d.sensor_fit, cam_d.clip_end = True, "HORIZONTAL", 1200
SKYP, EXPO = 0.32, 0.15
SUNV = Vector((0.80, 0.52, 0.30))  # low, behind them: long shadows toward the camera and a bright edge
sun_d = bpy.data.lights.new("sun", "SUN")
sun_d.energy, sun_d.angle, sun_d.color = 6.5, R(1.2), (1.0, 0.70, 0.42)
sun = bpy.data.objects.new("sun", sun_d)
sc.collection.objects.link(sun)
sun.rotation_euler = (-SUNV).to_track_quat("-Z", "Y").to_euler()


def lamp_(loc, tgt, size, e, col):
    d = bpy.data.lights.new("l", "AREA")
    d.size, d.energy, d.color = size, e, col
    o = bpy.data.objects.new("l", d)
    sc.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return o


LK = lamp_((-3.6, -5.2, 4.6), (0, 0, 2.2), 2.2, 330, (1.0, 0.86, 0.70))
LF = lamp_((6.4, 1.2, 3.4), (0.5, 0, 2.0), 1.4, 260, (1.0, 0.66, 0.36))
LR = lamp_((-5.6, 3.4, 4.2), (0.2, -0.5, 2.6), 1.6, 260, (0.82, 1.0, 0.80))
w = bpy.data.worlds.new("w")
sc.world = w
w.use_nodes = True
n = w.node_tree
bgn = n.nodes["Background"]
sky = n.nodes.new("ShaderNodeTexSky")
sky.sky_type = "MULTIPLE_SCATTERING" if "MULTIPLE_SCATTERING" in {e.identifier for e in sky.bl_rna.properties["sky_type"].enum_items} else sky.sky_type
sky.sun_disc = False
sky.sun_elevation, sky.sun_rotation = R(9), math.atan2(SUNV.x, SUNV.y)
n.links.new(sky.outputs[0], bgn.inputs[0])
amb = n.nodes.new("ShaderNodeBackground")
amb.inputs[0].default_value = (0.6, 0.62, 0.6, 1)
ad = n.nodes.new("ShaderNodeAddShader")
n.links.new(bgn.outputs[0], ad.inputs[0]); n.links.new(amb.outputs[0], ad.inputs[1]); n.links.new(ad.outputs[0], n.nodes["World Output"].inputs[0])
# haze: far things fade into warm air, only for what the camera sees directly
FOG = []
for m in bpy.data.materials:
    nt = m.node_tree
    if not nt:
        continue
    out = next((o for o in nt.nodes if o.type == "OUTPUT_MATERIAL"), None)
    if not out or not out.inputs[0].links:
        continue
    src = out.inputs[0].links[0].from_socket
    for q in nt.nodes:
        if q.type == "BSDF_PRINCIPLED":
            for k in ("Subsurface Weight", "Sheen Weight", "Coat Weight"):
                q.inputs[k].default_value = 0.0
            if CLAY:
                for k in ("Base Color", "Roughness"):
                    for l in list(q.inputs[k].links):
                        nt.links.remove(l)
                q.inputs["Base Color"].default_value, q.inputs["Roughness"].default_value, q.inputs["Emission Strength"].default_value = (0.42, 0.42, 0.44, 1), 0.8, 0.0
    cd, mu, ex, su, lp, m2 = (nt.nodes.new(x) for x in ("ShaderNodeCameraData", "ShaderNodeMath", "ShaderNodeMath", "ShaderNodeMath", "ShaderNodeLightPath", "ShaderNodeMath"))
    mu.operation, ex.operation, su.operation, m2.operation = "MULTIPLY", "EXPONENT", "SUBTRACT", "MULTIPLY"
    neg = nt.nodes.new("ShaderNodeMath"); neg.operation = "MULTIPLY"; neg.inputs[1].default_value = -1
    nt.links.new(cd.outputs["View Distance"], mu.inputs[0]); FOG.append(mu.inputs[1])
    nt.links.new(mu.outputs[0], neg.inputs[0]); nt.links.new(neg.outputs[0], ex.inputs[0])
    su.inputs[0].default_value = 1.0; nt.links.new(ex.outputs[0], su.inputs[1])
    nt.links.new(su.outputs[0], m2.inputs[0]); nt.links.new(lp.outputs["Is Camera Ray"], m2.inputs[1])
    em, mx = nt.nodes.new("ShaderNodeEmission"), nt.nodes.new("ShaderNodeMixShader")
    em.inputs[0].default_value, em.inputs[1].default_value = ((0.5, 0.5, 0.52, 1) if CLAY else (1.0, 0.63, 0.36, 1)), 0.72
    nt.links.new(m2.outputs[0], mx.inputs[0]); nt.links.new(src, mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0])

r = sc.render
r.engine, r.film_transparent, r.use_persistent_data = "CYCLES", False, True
r.resolution_x, r.resolution_y, r.resolution_percentage = 1920, 1080, PCT
r.image_settings.file_format, r.image_settings.color_mode, r.image_settings.compression = "PNG", "RGB", 5
if os.environ.get("THREADS"):
    r.threads_mode, r.threads = "FIXED", int(os.environ["THREADS"])
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
c_ = sc.cycles
c_.device = "CPU"
c_.samples, c_.use_denoising, c_.use_adaptive_sampling, c_.adaptive_threshold = SMP, True, True, 0.03
c_.max_bounces, c_.diffuse_bounces, c_.glossy_bounces, c_.transmission_bounces, c_.transparent_max_bounces = 4, 3, 2, 0, 4
c_.caustics_reflective = c_.caustics_refractive = False
c_.sample_clamp_indirect = 4
c_.denoising_prefilter, c_.denoising_quality = "ACCURATE", "BALANCED"
r.use_motion_blur = False


def shoot(path, q=88):
    from PIL import Image, ImageFilter
    tmp = path + f".{SHARD}.png"
    r.filepath = tmp
    bpy.ops.render.render(write_still=True)
    a = np.asarray(Image.open(tmp).convert("RGB")).astype(np.float32) / 255
    if not CLAY:  # glow around the bright parts, as a lens would do
        k = a.shape[1] / 1920
        hi = np.clip(a - 0.72, 0, 1) * 1.6
        im = Image.fromarray((np.clip(hi, 0, 1) * 255).astype(np.uint8))
        g = sum(np.asarray(im.filter(ImageFilter.GaussianBlur(s * k))).astype(np.float32) / 255 * v for s, v in ((10, 0.35), (45, 0.4), (120, 0.35)))
        a = 1 - (1 - a) * (1 - np.clip(g, 0, 1) * 0.55)
    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(path, "WEBP", quality=q, method=4)
    os.remove(tmp)


if __name__ == "__main__":
    import time
    os.makedirs(OUT, exist_ok=True)
    only = os.environ.get("ONLY", "").split(",") if os.environ.get("ONLY") else None
    todo = [(n_, f, fn) for n_, a, b, fn in SHOTS if not only or n_ in only for f in range(math.ceil(a * 30 - 1e-6), math.floor(b * 30) + 1)]
    if os.environ.get("FRAMES"):
        want = [round(float(x) * 30) for x in os.environ["FRAMES"].split(",")]
        todo = [q for q in todo if q[1] in want]
    print("SHOTS", [(n_, round(a, 2), round(b, 2)) for n_, a, b, _ in SHOTS], len(todo), "frames", flush=True)
    for n_, f, fn in todo[SHARD::SHARDS]:
        t0, p = time.time(), os.path.join(OUT, f"{n_}_{f:05d}.webp")
        if not os.path.exists(p):
            fn(f / 30)
            shoot(p)
        print("FRAME", n_, f, round(time.time() - t0, 1), flush=True)
