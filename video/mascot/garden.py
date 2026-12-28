"""3D shots of the film "I Made Claude Opus 5.6 Build Me a Full Roblox Game". The map, the cat and the fish are the parts of the real place that Claude built
(src/cat/place.json, written by scripts/place-json.py), only light, surfaces and the boy are ours. Uses light, room and figure of host.py.
Times come from src/cat/words.json, the mouth from src/cat/mouth.json.
FRAMES=1.0,2.5 python garden.py <out dir>   ONLY=sneak   PCT=50 SMP=24   (single pictures in film seconds)   python garden.py <out dir> <shard> <shards>"""
import os, sys
H0 = os.path.dirname(os.path.abspath(__file__))
HOSTSRC = open(os.path.join(H0, "host.py")).read()
CAMSRC = "# ------------------------------------------------------------------ camera, light, render"
exec(compile(HOSTSRC[:HOSTSRC.index(CAMSRC)], os.path.join(H0, "host.py"), "exec"))
from mathutils import Matrix

U = 0.34  # one stud in metres: a Roblox figure is then as tall as the boy
AX = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))  # Roblox (x, y up, z) -> Blender (x, -z, y)
P = lambda x, y, z: Vector((x * U, -z * U, y * U))
GARD, NONE = empty(), empty()  # the garden, and the living room of the game that Claude made without the file
CATHEAD, CATBODY, GFISH = empty((0, 0, 0), GARD), empty((0, 0, 0), GARD), empty((0, 0, 0), GARD)
_gm = {}


def surface_(c, m):
    k = (tuple(round(v, 3) for v in c), m)
    if k not in _gm:
        hx = "#%02x%02x%02x" % tuple(round(v * 255) for v in c)
        dk = "#%02x%02x%02x" % tuple(round(v * 225) for v in c)
        lt = "#%02x%02x%02x" % tuple(min(255, round(v * 262)) for v in c)
        if m == "Neon":
            _gm[k] = mat(hx, 0.4, 0.55)
        elif m in ("Grass", "LeafyGrass"):
            _gm[k] = rough("g" + hx, dk, lt, 3.2, 0.95, 0.7, 0.06)
        elif m in ("Wood", "WoodPlanks"):
            _gm[k] = wood("w" + hx, dk, lt, 2 if m == "Wood" else 0, 1.0, 0.65)
        elif m in ("Sand", "Fabric", "Brick", "Slate", "Concrete"):
            _gm[k] = rough("r" + hx, dk, lt, 7.0, 0.92, 0.4, 0.02)
        else:
            _gm[k] = mat(hx, 0.5)
    return _gm[k]


def ball_(m):
    def make():
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=56, v_segments=28, radius=0.5)
        return bm
    return put(("ball",), make, m, (0, 0, 0), None)


def part(r_, m_):
    """one Roblox part as a mesh with soft edges, in place"""
    s_, big = [v * U for v in r_["s"]], max(r_["s"]) * U
    if r_["h"] == "Ball":
        o = ball_(m_); o.scale = s_
    elif r_["h"] == "Cylinder":  # its axis is x
        def _mk(s_=s_):
            bm = bmesh.new()
            bmesh.ops.create_cone(bm, cap_ends=True, segments=56, radius1=s_[1] / 2, radius2=s_[1] / 2, depth=s_[0])
            bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, "Y"), verts=bm.verts)
            _bev(bm, min(0.05, s_[0] * 0.3), 3)
            return bm
        o = put(("cyl", "x", tuple(round(v, 3) for v in s_)), _mk, m_, (0, 0, 0), None)
    elif r_["h"] == "Wedge":
        w_, h_, d_ = s_
        def _mk(w_=w_, h_=h_, d_=d_):
            bm = bmesh.new()
            v = [bm.verts.new(q) for q in ((-w_ / 2, -h_ / 2, -d_ / 2), (w_ / 2, -h_ / 2, -d_ / 2), (-w_ / 2, -h_ / 2, d_ / 2), (w_ / 2, -h_ / 2, d_ / 2), (-w_ / 2, h_ / 2, d_ / 2), (w_ / 2, h_ / 2, d_ / 2))]
            for f in ((0, 1, 3, 2), (2, 3, 5, 4), (0, 4, 5, 1), (0, 2, 4), (1, 5, 3)):
                bm.faces.new([v[i] for i in f])
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            _bev(bm, 0.03, 2)
            return bm
        o = put(("box", "wedge", w_, h_, d_), _mk, m_, (0, 0, 0), None)
    else:
        o = box(tuple(s_), (0, 0, 0), m_, None, min(0.09, 0.2 * min(s_)), 3 if big < 6 else 2)
    rot = AX @ Matrix([r_["r"][i * 3:i * 3 + 3] for i in range(3)])
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion, o.location = rot.to_quaternion(), P(*r_["p"])
    return o


def group(parent, c=(0, 0, 0)):
    """a baked group that can move and grow around the point c (studs)"""
    g = empty()
    h = empty(P(*c), parent)
    h["c"] = 1
    return g, h, c


def done(g):
    bpy.context.view_layer.update()
    o = place(bake(g[0], "g"), -P(*g[2]), g[1])
    return g[1]


EYEO, EYEC, MESHY = [], [], []
_G = {k: group(GARD, c) for k, c in (("base", (0, 0, 0)), ("path", (20, 0, 22)), ("fence", (0, 0, 0)), ("fenceF", (0, 0, 0)), ("fenceR", (0, 0, 0)), ("trees", (0, 0, 0)), ("home", (0, 0, 43)), ("house", (-11, 0, 55)), ("socks", (-10, 0, 42)), ("leaves", (0, 0, 0)), ("stand", (20, 0, -34)))}
KIND = (("CrunchyLeaves", "leaves"), ("/Path", "path"), ("/Post", "fence"), ("/Knob", "fence"), ("/Rail", "fence"), ("/Hill", "base"), ("Baseplate", "base"), ("/Garden/", "trees"), ("Sock", "socks"), ("/Table", "socks"), ("/HomeLawn", "home"), ("/HomeLine", "home"), ("/Doormat", "home"), ("/Home/", "house"), ("/FishStand/", "stand"))
for r_ in json.load(open(os.path.join(H0, "../src/cat/place.json"))):
    n_ = r_["n"]
    eye = "/Head/Eye" in n_ or "/Head/Pupil" in n_
    if r_["t"] > 0.9 and not eye:
        continue
    o = part(r_, surface_(r_["c"], r_["m"]))
    kd = next((k for q, k in KIND if q in n_), "")
    if kd == "fence":  # its own groups where a camera has to look through
        kd = "fenceF" if r_["p"][2] > 60 else "fenceR" if r_["p"][0] > 31 else kd
    o.parent = CATHEAD if "/Cat/Head/" in n_ else CATBODY if "/Cat/" in n_ else GFISH if "/FishStand/Fish/" in n_ else _G[kd][0]
    if eye:
        (EYEC if "Closed" in n_ else EYEO).append(o)
    if "/Cat/Body/Torso" in n_ or "/Cat/Body/Stripe" in n_:
        o["y"] = o.scale[1]
        MESHY.append(o)
box((9000, 9000, 0.4), (0, 0, -0.45), surface_((0.40, 0.62, 0.30), "Grass"), _G["base"][0], 0.01, 1)  # the lawn goes on to the horizon
GR = {k: done(g) for k, g in _G.items()}
HEADP, FISHP = P(4, 8, 2), P(20, 6.4, -34)
for g_, p_ in ((CATHEAD, HEADP), (GFISH, FISHP)):  # turn around their own middle
    for o in g_.children:
        o.location = o.location - p_
    g_.location = p_
FISHES = []  # the same fish in the sizes of the game (Config.FishScale)
for i in range(4):
    g_ = empty((0, 0, 0), GARD)
    for o in GFISH.children:
        q = o.copy(); sc.collection.objects.link(q); q.parent = g_
    FISHES.append(g_)
COINS = [coin3(GARD) for _ in range(5)]
FLY = [box((0.34, 0.26, 0.03), (0, 0, 0), mat(c, 0.8), GARD, 0.01, 1) for c in ("#b8562a", "#cf7434", "#a4482a", "#d98a3c") * 5]
BLUE_ = glow("beamblue", "#23c8f5", 1.7)
_bm = bpy.data.meshes.new("beam")
_bn = 90
_bm.from_pydata([(0, 0, 0)] * (2 * _bn), [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(_bn - 1)])
_bm.materials.append(BLUE_)
BEAM = place(_bm, (0, 0, 0), GARD)

# the other game
NHEAD, NEYES, NGR = empty((0, 0, 0), NONE), {}, group(NONE)
for r_ in json.load(open(os.path.join(H0, "../src/cat/none.json"))):
    n_ = r_["n"]
    eye = next((k for k in ("EyeOpenL", "PupilL", "EyeShutL", "EyeOpenR", "PupilR", "EyeShutR") if n_.endswith(k)), None)
    if (r_["t"] > 0.9 and not eye) or n_.startswith(("Fish/Golden", "Fish/Salmon", "SpawnLocation")):
        continue
    o = part(r_, surface_(r_["c"], r_["m"]))
    o.parent = NONE if eye else NGR[0]
    if eye:
        NEYES[eye] = o
NG = done(NGR)
SPECIAL = [*GR.values(), CATHEAD, CATBODY, GFISH, *FISHES, *COINS, *FLY, BEAM, *EYEO, *EYEC, *NEYES.values()]
print("PARTS open eyes", len(EYEO), "closed", len(EYEC), flush=True)


def kitty(t, awake=0.0, twitch=0.0, look_=0.0):
    """the numbers are those of the game's own script: breath, twitch, and the head goes up 6 and forward 3 studs"""
    b = math.sin(t * 1.8)
    for o in MESHY:
        o.scale[1] = o["y"] * (1 + 0.025 * b)
    CATHEAD.location = HEADP + P(0, b * 0.25 * (1 - awake) + awake * 6, awake * 3)
    CATHEAD.rotation_euler = (-awake * 0.12, twitch * math.sin(t * 22), look_)
    for o in EYEO:
        vis(o, awake > 0.25)
    for o in EYEC:
        vis(o, awake <= 0.25)


ALLSETS += [GARD, NONE]
SHOTS = []
exec(compile(HOSTSRC[HOSTSRC.index(CAMSRC):HOSTSRC.index('if __name__ == "__main__":')], os.path.join(H0, "host.py"), "exec"))
SMALL = ()
for m in bpy.data.materials:  # the air of a bright afternoon, as pale as the sky at the horizon
    for q in m.node_tree.nodes if m.node_tree else ():
        if q.type == "EMISSION":
            q.inputs[0].default_value, q.inputs[1].default_value = (1.0, 0.84, 0.72, 1), 0.86
# from here on the words of this film count (say, mouth)
WORDS = json.load(open(os.path.join(H0, "../src/cat/words.json")))
_n = ["".join(c for c in w["w"].lower() if c.isalnum()) for w in WORDS]
END = WORDS[-1]["e"]
MO = json.load(open(os.path.join(H0, "../src/cat/mouth.json")))
_show = show
MOON = [lamp_(P(0, 34, -94), P(0, 0, 10), 9.0, 11000, (0.42, 0.58, 1.0)), lamp_(P(50, 44, 78), P(0, 4, 0), 5.0, 1500, (1.0, 0.66, 0.34)), lamp_(P(-20, 70, 60), P(0, 6, -30), 16.0, 7000, (0.50, 0.63, 1.0))]


def show(*sets):
    for o in SPECIAL + [GARD, NONE]:
        _state.pop(o, None)
    _show(*sets)
    g, n_ = GARD in sets, NONE in sets
    vis(DOG["g"], False), vis(LEASH, False)
    for o in MOON:
        vis(o, n_)
    if n_:
        vis(sun, False)
        for f in FOG:
            f.default_value = 0.0
        bgn.inputs[1].default_value, amb.inputs[1].default_value, sc.view_settings.exposure = 0.0, 0.035, 0.35
    if g:
        for f in FOG:
            f.default_value = 0.0022
        for o in (*FISHES, *COINS, *FLY, BEAM):
            vis(o, False)
        for k, h in GR.items():
            h.scale = (1, 1, 1)
            h.location.z = 0
        GR["house"].location.x = P(-11, 0, 0).x
        GFISH.location, GFISH.rotation_euler, GFISH.scale = FISHP, (0, 0, 0), (1, 1, 1)


def boy(x, z, yaw, run=0.0, gait=0.0, arms=None, y=0.2, **k):
    q = P(x, y, z)
    hero(q.x, q.y, q.z, R(yaw), run, gait, arms, **k)


def cams(cx, cy, cz, x, y, z, lens, fs, fd=None, t=0.0, k=1.0):
    j = HAND(t, k)
    a, b = P(cx, cy, cz), P(x, y, z)
    cam_look(a.x + j[0], a.y + j[1], a.z + j[2], b.x, b.y, b.z, lens, fs, fd)


def blink(t):
    u = (t * 0.37 + 0.3 * math.sin(t * 0.21)) % 1
    return 1.0 if u < 0.025 else 0.5 if u < 0.05 else 0.0


TIPA = dict(flex=44, abd=26, tw=10, el=70, wr=-30, pr=20, fi=0.2, fm=0.2, fr=0.25, fp=0.3, sp=0.6, th=0.1)
CARRY = dict(flex=172, abd=14, tw=0, el=16, wr=-50, pr=90, fi=0.1, fm=0.1, fr=0.1, fp=0.1, sp=0.8, th=0.2)
OPEN_ = dict(flex=24, abd=16, tw=20, el=70, wr=0, pr=40, fi=0.14, fm=0.2, fr=0.26, fp=0.32, sp=0.4, th=0.2)


def fish(x, y, z, yaw=0.0, k=1.0):
    GFISH.location, GFISH.rotation_euler, GFISH.scale = P(x, y, z), (0, 0, yaw), (k,) * 3


def over(x, z, t, k=1.0, run=1.0, yaw=0.0):
    """the fish over his head, it bounces with the steps"""
    fish(x, 5.75 + 1.95 * k + 0.16 * run * math.sin(t * 15), z, yaw + 0.05 * math.sin(t * 7), k)


def talk(t, x, z, yaw=0.0, lk=(0, 0), head=(0, 0, 0), torso=(0, 0, 0), brow=None, smile=1.0, arms=None, eyes="open", y=0.2):
    m = mouth(t)
    look(m[0], eyes, blink(t), lk[0], lk[1], m[1], brow, smile)
    st = m[2]
    tl = dict(OPEN_, flex=26 + 5 * st, abd=14 + 2 * math.sin(t * 1.1), el=72 - 13 * st + 4 * math.sin(t * 1.7), wr=10 * st)
    tr = dict(OPEN_, flex=22 + 6 * m[3], abd=16 + 2 * math.sin(t * 1.3 + 2), el=66 - 15 * m[3] + 4 * math.sin(t * 1.4 + 1), wr=12 * m[3])
    a = arms or {}
    boy(x, z, yaw, 0, 0, {"L": a.get("L", tl), "R": a.get("R", tr)}, y=y, head=(head[0] + 4 * st + 1.6 * math.sin(t * 0.9), head[1] + 2.4 * math.sin(t * 0.7 + 1), head[2] + 3 * math.sin(t * 0.55)),
        torso=(torso[0] + 1.6 * st + 1.0 * math.sin(t * 1.75), torso[1] + 1.4 * math.sin(t * 0.6), torso[2] + 2.5 * math.sin(t * 0.43)))


def clear(*names):
    """parts that would stand between the camera and the picture"""
    for k in names:
        vis(GR[k], False)


def rise(k, t, a, d=0.6, h=2.0):
    """a group comes out of the ground"""
    u = 1 - (1 - cl((t - a) / d)) ** 3
    vis(GR[k], t > a)
    GR[k].location.z = -h * (1 - u) - 0.0 + 0.10 * math.sin(math.pi * cl((t - a - d * 0.7) / 0.35)) * (t > a)


def leafs(t, a, x, z, n=20):
    """dry leaves fly up under his foot"""
    u = t - a
    for i, o in enumerate(FLY[:n]):
        on = 0 <= u < 0.9
        vis(o, on)
        if on:
            q = random.Random(i * 7 + int(a * 10))
            vx, vz, vy = q.uniform(-7, 7), q.uniform(-6, 7), q.uniform(9, 19)
            o.location = P(x + q.uniform(-1.5, 1.5) + vx * u, max(0.3, 0.6 + vy * u - 24 * u * u), z + q.uniform(-1.5, 1.5) + vz * u)
            o.rotation_euler = (q.uniform(-3, 3) + 9 * u, q.uniform(-3, 3) + 7 * u, q.uniform(-3, 3))


STRAIGHT = [(19, 34), (19, 28), (19, 18), (19, 5), (19, -6), (19, -16), (19, -23), (19.6, -28)]
SAFE = [(20, 34), (21.5, 26), (23, 18), (22.3, 5), (23.5, -6), (22.5, -16), (22.5, -23), (20, -28)]  # both from Claude's own script


def way(k, u):
    """point u (0..1) of the light beam, k = 0 straight, 1 around the leaves"""
    f = cl(u) * 7
    i = min(6, int(f))
    v = f - i
    q = [lerp(STRAIGHT[j][0], SAFE[j][0] + (0.9 if 1 < j < 7 else 0), k) for j in range(8)]
    g = lambda j: q[min(7, max(0, j))]
    x = 0.5 * (2 * g(i) + (g(i + 1) - g(i - 1)) * v + (2 * g(i - 1) - 5 * g(i) + 4 * g(i + 1) - g(i + 2)) * v * v + (3 * g(i) - g(i - 1) - 3 * g(i + 1) + g(i + 2)) * v ** 3)
    return x, lerp(STRAIGHT[i][1], STRAIGHT[i + 1][1], v)


def beam(k, grow_=1.0, w_=0.55):
    pts = [way(k, i / (_bn - 1) * grow_) for i in range(_bn)]
    v = []
    for i, (x, z) in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(_bn - 1, i + 1)]
        dx, dz = b[0] - a[0], b[1] - a[1]
        L = math.hypot(dx, dz) or 1
        for sg in (-1, 1):
            q = P(x - sg * dz / L * w_, 1.25, z + sg * dx / L * w_)
            v += [q.x, q.y, q.z]
    _bm.vertices.foreach_set("co", v)
    _bm.update()
    vis(BEAM, True)


# ------------------------------------------------------------------ the shots
T_SUP, T_STOLE, T_OPUS, T_THREE = say("supposed to be asleep") - 0.12, say("i just stole its fish", 1), say("claude opus") - 0.12, say("it took three") - 0.1


def hook1(t):
    """he has the fish, the cat opens its eyes"""
    show(GARD)
    a = grow(t, T_SUP, 0.4)
    kitty(t, a, 0.0, 0.16 * a)
    go = T_STOLE + 0.15
    u = max(0, t - go)
    s = cl(u * 3)
    z = 12.5 + 0.9 * min(t, T_SUP) + 11 * u
    k = glide(t, T_SUP - 0.05, T_SUP + 0.3) * (1 - glide(t, go - 0.35, go))
    m = mouth(t)
    look(max(m[0], 0.55 * s), "open", 0, -0.95 * k, 0.55 * k, 0.4 if t > T_SUP else m[1], (1.0, 1.0, -8) if t > T_SUP else None, 0.2 if t > T_SUP else 0.6)
    boy(18.6, z, -4, max(0.42 * (t < T_SUP), 1.15 * s), t * (0.9 if t < go else 2.5), {"L": CARRY, "R": CARRY}, head=(-9 * k, 0, -26 * k), torso=(4 * s, 0, 0), bend=(0.12, 0.2) if u <= 0 else (0, 0))
    over(18.6, z, t if t > go else 0, 1.0, s)
    e = glide(t, T_SUP - 0.1, T_SUP + 0.8)
    f = 3.4 * u
    cams(24.5, 3.6 - 0.8 * e, 29.5 + 0.8 * f, lerp(14.0, 12.2, e) + 0.35 * f, lerp(6.8, 9.2, e), 8, lerp(29, 24.5, e), 5.6, 7.0, t)


def hook2(t):
    """the whole garden from above, he runs"""
    show(GARD)
    u = t - T_OPUS
    kitty(t, 1, 0, 0.12)
    z = -20 + 9.5 * u
    boy(20, z, 0, 1.15, t * 2.5, {"L": CARRY, "R": CARRY})
    over(20, z, t)
    look(0.7, "open", 0, 0, 0.3, 0.3)
    e = glide(t, T_OPUS - 0.6, T_THREE + 0.6)
    cams(lerp(19, 20, e), lerp(14, 25, e), lerp(52, 74, e), lerp(9, 6, e), lerp(5.5, 5.5, e), -4, 26, 11, None, t)


def hook3(t):
    """home: over the blue line, he is happy"""
    show(GARD)
    clear("fenceF")
    kitty(t, 1, 0, 0.18)
    b = T_THREE + 1.9
    u = min(t, b)
    z = 41 + 9 * (u - b)
    mv = 1 - glide(t, b - 0.2, b + 0.15)
    h = cl((t - b - 0.1) * 4)
    hp = abs(math.sin((t - b - 0.1) * 5.2)) * h * (1 - glide(t, b + 2.0, b + 2.6))
    look(0.75, "happy" if t > b else "open", 0, 0, 0.2, 0.3)
    boy(22, z, 0, 1.1 * mv, u * 2.5, {"L": CARRY, "R": CARRY}, head=(-4 * h, 5 * math.sin(t * 5) * h, 0), bob=0.32 * hp)
    fish(22, 7.7 + 0.32 * hp / U + 0.16 * mv * math.sin(t * 15), z, 0.1 * math.sin(t * 4), 1.0)
    cams(15, 5.4, 63 - 0.35 * (t - T_THREE), 11.5, 7.4, 20, 27, 5.6, 8.0, t)


G_SNEAK, G_GRAB, G_RUN, G_GROW, G_FREE = say("you sneak past a") - 0.1, say("you grab the fish") - 0.05, say("and you run home before") - 0.02, say("and every time you make it") - 0.05, say("and just so nobody") - 0.35


def sneaking(t, a, z0, x=18.0, v=2.9):
    z = z0 - v * (t - a)
    look(0.0, "open", 0, -0.7, 0.2)
    boy(x, z, 180, 0.6, t * 0.95, {"L": TIPA, "R": TIPA}, head=(4, 0, 14), torso=(12, 0, 0), bend=(0.2, 0.35))
    return z


def sneak(t):
    show(GARD)
    kitty(t)
    sneaking(t, G_SNEAK, 11)
    cams(26, 7.6, 40 - 0.9 * (t - G_SNEAK), 9.5, 7.2, 0, 30, 5.6, None, t)


def grab(t):
    show(GARD)
    clear("fenceR")
    kitty(t)
    k = glide(t, G_GRAB + 0.15, G_GRAB + 0.62)
    look(0.35 * k, "happy" if k > 0.6 else "open", 0, 0.2, 0.5, 0.3)
    up = mix(dict(REST, flex=95, abd=10, el=10), CARRY, k)
    boy(25.5, -27.5, lerp(215, 35, glide(t, G_GRAB + 0.25, G_GRAB + 0.7)), 0, 0, {"L": up, "R": up}, bob=0.1 * math.sin(math.pi * k))
    e = glide(t, G_GRAB + 0.1, G_GRAB + 0.7)
    fish(lerp(20, 25.5, e), lerp(6.4, 7.7, e) + 1.6 * math.sin(math.pi * e), lerp(-34, -27.5, e), 0.5 * e, 1.0)
    cams(38, 6.4, -13, 22.5, 5.4, -31, 33, 4.0, None, t)


def flee(t):
    show(GARD)
    a = say("before it wakes up", 2) - 0.05
    kitty(t, grow(t, a, 0.4), 0, 0.12)
    z = -10 + 9.5 * (t - G_RUN)
    look(0.8, "open", 0, 0, 0.4, 0.3, (1.0, 1.0, -8))
    boy(19, z, 0, 1.15, t * 2.5, {"L": CARRY, "R": CARRY}, head=(-5, 0, 0))
    over(19, z, t)
    u = t - G_RUN
    cams(26, 3.4, 27 + 3.0 * u, 12.5, 7.4, 2 + 2 * u, 27, 5.6, None, t)


def bigger(t):
    """on the lawn: every time the fish is bigger"""
    show(GARD)
    clear("fenceF")
    kitty(t)
    b = say("the next fish gets bigger", 4) - 0.35
    ks = [0.75, 1.35, 2.0, 2.9]
    k = ks[0]
    kick = 0
    for i, s in enumerate(ks[1:]):
        k = lerp(k, s, grow(t, b + i * 0.42, 0.34)) if t > b + i * 0.42 else k
        kick += math.sin(math.pi * cl((t - b - i * 0.42) / 0.3))
    h = cl((k - 1) / 1.9)
    look(0.5 * cl(kick) + 0.35 * h, "open", blink(t), 0.0, 0.75, 0.4 * h, (1.0, 1.0, -8) if h > 0.6 else None, 1.0)
    boy(16, 40, 6, 0, 0, {"L": dict(CARRY, abd=14 + 10 * h), "R": dict(CARRY, abd=14 + 10 * h)}, head=(-12, 0, 3 * math.sin(t * 9) * h), torso=(-2, 2.5 * math.sin(t * 8) * h, 0), bend=(0.24 * h + 0.12 * kick, 0.45 * h + 0.2 * kick))
    fish(16, 5.75 + 1.95 * k - 0.1 * h - 0.4 * kick, 40, 0.05 * math.sin(t * 8) * h, k)
    e = glide(t, b - 0.2, b + 1.5)
    cams(11, lerp(5.2, 4.6, e), lerp(58, 65, e), lerp(12.5, 12, e), lerp(6.0, 8.3, e), 30, 31, 5.0, lerp(6.4, 8.6, e), t)


T_YOU = say("so lets make you") - 0.1
TK1A, TK1B, TK1C, TK1D = say("and just so nobody") - 0.35, say("the map the cat and") + 0.1, say("and i put my own character") - 0.35, say("you need three things") - 0.1


def me1(t):
    show(GARD)
    kitty(t)
    p = glide(t, TK1C + 0.35, TK1C + 0.8) * (1 - glide(t, T_YOU - 0.5, T_YOU))
    talk(t, 19.8, 40, -6, arms={"L": mix(OPEN_, dict(flex=52, abd=34, tw=66, el=126, wr=0, pr=120, fi=0.05, fm=0.9, fr=0.95, fp=1, sp=0, th=0.6), p), "R": mix(OPEN_, dict(flex=52, abd=34, tw=66, el=126, wr=0, pr=120, fi=0.05, fm=0.9, fr=0.95, fp=1, sp=0, th=0.6), p)} if p > 0.01 else None)
    cams(15.5, 5.6, 55 - 0.12 * (t - TK1A), 15.6, 5.3, 36, 38, 4.0, 5.2, t, 0.6)


B0, B_FENCE, B_HOUSE, B_PATH, B_CAT, B_END = say("first it built the map") - 0.25, say("with a fence") + 0.05, say("a little house where") + 0.1, say("and this path that") + 0.15, say("right past the cat") - 0.1, say("the cat even breathes") - 0.12


def build(t):
    """the map comes together, group by group"""
    show(GARD)
    vis(hero_g, False), vis(GFISH, False)
    rise("home", t, B0 + 0.55, 0.5, 0.25)
    rise("trees", t, B0 + 1.5, 0.75, 6.5)
    for k in ("fence", "fenceF", "fenceR"):
        rise(k, t, B_FENCE, 0.7, 3.2)
    rise("house", t, B_HOUSE, 0.75, 8.5)
    rise("socks", t, B_HOUSE + 0.35, 0.5, 3.0)
    p = glide(t, B_PATH - 0.1, B_PATH + 0.7)
    vis(GR["path"], p > 0)
    GR["path"].scale = (1, max(1e-3, p), 1)
    rise("leaves", t, B_PATH + 0.55, 0.45, 0.8)
    rise("stand", t, B_PATH + 0.7, 0.5, 2.0)
    q = grow(t, B_PATH + 0.95, 0.4)
    vis(GFISH, q > 0.01)
    GFISH.scale = (max(1e-3, q),) * 3
    on = t > B_CAT
    kitty(t)
    for o in (CATHEAD, CATBODY):
        if not on:
            vis(o, False)
    if on:
        d = 13 * (1 - cl((t - B_CAT) / 0.42)) ** 2 * U
        CATBODY.location.z = d
        CATHEAD.location.z += d
    else:
        for o in EYEO + EYEC:
            vis(o, False)
    if t > B_CAT + 1:
        CATBODY.location.z = 0
    w_ = (t - B0) / (B_END - B0)
    cams(lerp(30, 16, w_), lerp(33, 27, w_), lerp(92, 84, w_), lerp(2, 2, w_), 5, lerp(6, 6, w_), lerp(27, 29, w_), 16, None, t)


B_RULES = say("then came the rules") - 0.12


def breathe(t):
    show(GARD)
    vis(hero_g, False)
    CATBODY.location.z = 0
    kitty(t)
    e = (t - B_END) / (B_RULES - B_END)
    cams(lerp(25, 16, e), 4.2, lerp(27, 31, e), lerp(-3, -7, e), lerp(7.6, 7.2, e), 0, lerp(33, 36, e), 5.6, None, t)


R_FULL, R_LEAF, R_LINE, R_FAV = say("when the bar is full") - 0.12, say("there are also dry leaves") - 0.15, say("and once you have the") - 0.12, say("but this is my favorite") - 0.15


def noise(t):
    """he runs, that is loud"""
    show(GARD)
    clear("fenceR")
    s = cl((t - say("when you run you") + 0.25) * 2.5)
    u = max(0, t - say("when you run you") + 0.15)
    z = 37 - 27 * u / (R_FULL - say("when you run you") + 0.15)
    kitty(t, 0, 0.012 * cl(u / 3) * (u > 1.2))
    look(0.0, "open", blink(t), -0.5, 0.1)
    boy(21.5, z, 180, 1.1 * s, t * 2.4, None, head=(0, 0, 10))
    cams(31 + 3.5 * s, 6.8, z + 12, 13.5, 5.8, z - 9, 27, 5.0, None, t)


def awake(t):
    show(GARD)
    a = say("the cat wakes up", 2) - 0.1
    k = grow(t, a, 0.4)
    kitty(t, k, 0.02 * cl((t - R_FULL) * 1.2) * (1 - k), 0.35 * k)
    z = 1.5
    look(0.5 * k, "open", 0, -0.9 * k, 0.8 * k, 0.4 * k, (1.0, 1.0, -8), 0.2)
    boy(18.5, 7, 180 + 28 * k, 0, 0, {"L": TIPA, "R": TIPA}, head=(-14 * k, 0, 20), bend=(0.1, 0.2))
    e = glide(t, a - 0.2, a + 0.9)
    cams(24, lerp(5.5, 3.2, e), 30, lerp(8.5, 9, e), lerp(7.5, 11.0, e), 6, lerp(36, 28, e), 5.6, None, t)


T_CRUNCH = say("and they crunch even", 2) - 0.02


def leaf(t):
    """his foot in the leaves, close"""
    show(GARD)
    st = T_CRUNCH
    v = 3.2
    z = 12.5 - v * (t - st) if t < st + 0.15 else 12.5 - v * 0.15 - v * 0.8 * max(0, t - st - 1.4)
    mv = 1 if t < st else 1 - glide(t, st, st + 0.15) + glide(t, st + 1.3, st + 1.6)
    kitty(t, 0, 0.03 * math.sin(math.pi * cl((t - st) / 0.7)))
    look(0.3 * (0 < t - st < 1.0), "open", 0, -0.8, 0.1, 0, (1.0, 1.0, -8) if t > st else None, 0.3)
    boy(17.4, z, 180 - 30 * glide(t, st + 0.1, st + 0.4) * (1 - glide(t, st + 1.2, st + 1.5)), 0.6 * mv, min(t, st + 0.1) * 0.95 + 0.95 * max(0, t - st - 1.35), {"L": TIPA, "R": TIPA}, head=(4, 0, 16), torso=(12, 0, 0), bend=(0.2, 0.35))
    leafs(t, st, 17.4, 12)
    e = glide(t, R_LEAF, st)
    cams(lerp(29, 25.5, e), lerp(4.6, 2.7, e), lerp(27, 24, e), lerp(18, 14.5, e), lerp(2.6, 4.2, e), lerp(10, 8, e), lerp(30, 32, e), 3.4, lerp(6.0, 4.9, e), t)


L_GO, L_LINE = R_LINE + 0.35, say("over the blue line", 2) + 0.35


def line(t):
    """back over the blue line before the time is up"""
    show(GARD)
    z = lerp(-24, 27, cl((t - L_GO) / (L_LINE - L_GO))) + 9 * max(0, t - L_LINE) * (1 - 0.6 * glide(t, L_LINE, L_LINE + 0.9)) - 0.0
    a = cl((t - L_GO) / (L_LINE - L_GO))
    kitty(t, 1.0 * grow(t, L_LINE - 0.75, 0.4), 0.02 * a * (t < L_LINE - 0.75), 0.1)
    d = cl((t - L_LINE + 0.35) / 0.7)
    j = math.sin(math.pi * d)
    look(0.8, "happy" if t > L_LINE + 0.3 else "open", 0, 0, 0.3, 0.3, None if t > L_LINE + 0.3 else (1.0, 1.0, -8))
    boy(20.5, z, 0, 1.15 if t < L_LINE + 0.5 else 0.5, t * 2.5, {"L": CARRY, "R": CARRY}, head=(-5, 0, 0), bob=0.55 * j)
    over(20.5, z, t)
    GFISH.location.z += 0.55 * j
    cams(lerp(25, 14, glide(a, 0.0, 1.0)), lerp(6.8, 3.6, a), z + lerp(19, 17, a) + 1.5 * d, lerp(14, 14.5, a), lerp(5.5, 6.6, a), z - 6, lerp(28, 25, a), 4.5, None, t)


V_ROW, V_MON, V_COIN, V_WHO, V_PERF = say("every fish you bring") - 0.15, say("and in the end youre") + 0.15, say("you also earn coins") - 0.12, say("i mean who comes") - 0.12, say("step 5 something will") - 0.1
SIZES = (1.0, 1.35, 1.8, 2.5)
ROWX = (24.5, 15.0, 3.0, -13.0)


def row(t):
    """all the fish side by side, each one bigger"""
    show(GARD)
    clear("fenceF", "house", "socks")
    vis(GFISH, False)
    for i, g in enumerate(FISHES):
        k = grow(t, V_ROW + 0.2 + 0.42 * i, 0.4)
        vis(g, k > 0.01)
        g.scale, g.location = (max(1e-3, SIZES[i] * k),) * 3, P(ROWX[i], 0.4 + 2.05 * SIZES[i] + 0.25 * math.sin(t * 2 + i), 32)
        g.rotation_euler = (0, 0, 0.0)
    kitty(t)
    look(0.4, "happy" if t > V_ROW + 1.2 else "open", 0, -0.6, 0.3, 0.3)
    boy(30.2, 34, -14, 0, 0, {"R": dict(OPEN_, flex=70, abd=30, el=20), "L": REST}, head=(-4, 0, -14))
    e = glide(t, V_ROW + 0.35, V_ROW + 3.1)
    cams(lerp(24, 8, e), lerp(5, 7.5, e), lerp(53, 72, e), lerp(23, 6, e), lerp(4.4, 6.0, e), 30, lerp(32, 29, e), 9, None, t)


def monster(t):
    """the last one is as big as the head of the cat"""
    show(GARD)
    clear("fenceF")
    kitty(t)
    z = 11 + 1.5 * (t - V_MON)
    sw = math.sin(t * 5.6)
    look(0.45, "open", blink(t), -0.2, 0.7, 0.2, (1.0, 1.0, -8), 0.6)
    boy(23.5, z, 0, 0.55, t * 0.9, {"L": dict(CARRY, abd=22), "R": dict(CARRY, abd=22)}, head=(-10, 0, 0), torso=(-2, 3 * sw, 0), bend=(0.24, 0.45))
    fish(23.5, 5.7 + 1.95 * 3.8 + 0.2 * abs(sw), z, 0.38 + 0.04 * sw, 3.8)
    cams(8.5, 5.0, 55 - 0.5 * (t - V_MON), 15.0, 9.8, 6, 26, 5.6, None, t)


def socks(t):
    """coins, then the soft socks at the blue circle"""
    show(GARD)
    vis(GFISH, False)
    buy = say("you can buy soft socks", 2) + 0.25
    a = V_COIN + 0.35
    h = cl((t - buy) * 4) * (1 - glide(t, buy + 1.3, buy + 1.9))
    hp = abs(math.sin((t - buy) * 5.0)) * h
    look(0.6 * h, "happy" if h > 0.4 else "open", blink(t), 0.1, 0.2 + 0.5 * (t < buy), 0.2)
    ch = mix(OPEN_, dict(REST, flex=-5, abd=150, el=12, **{k: v for k, v in GRIP.items()}), h)
    boy(-3.6, 36.2, 176, 0, 0, {"L": ch, "R": ch}, head=(-8 * (t < buy), 0, 0), bob=0.3 * hp)
    kitty(t)
    for i, c in enumerate(COINS):
        k = grow(t, a + 0.17 * i, 0.35) * (1 - glide(t, buy - 0.55 + 0.07 * i, buy - 0.1 + 0.07 * i))
        vis(c, k > 0.01)
        c.scale = (max(1e-3, 1.5 * k),) * 3
        f = glide(t, buy - 0.55 + 0.07 * i, buy - 0.1 + 0.07 * i)
        q = P(lerp(-3.6 + (i - 2) * 2.0, -10, f), lerp(8.6 + 0.9 * (1 - ((i - 2) / 2) ** 2), 5.5, f), lerp(36, 41, f))
        c.location, c.rotation_euler = q, (0, 0, t * 4 + i * 0.5)
    s = 1 + 0.16 * math.sin(math.pi * cl((t - buy + 0.05) / 0.3))
    GR["socks"].scale = (s, s, s)
    e = glide(t, buy - 0.9, buy + 0.3)
    cams(lerp(-1, -4.5, e), lerp(6.2, 5.2, e), lerp(17.5, 21, e), lerp(-4.5, -7.4, e), lerp(6.4, 5.0, e), 42, lerp(29, 33, e), 4.0, lerp(6.4, 5.4, e), t)


def me2(t):
    """who comes up with that?"""
    show(GARD)
    kitty(t)
    k = grow(t, V_WHO + 0.75, 0.4) * (1 - glide(t, V_PERF - 0.75, V_PERF - 0.3))
    talk(t, 19.3, 40, -6, lk=(-0.3 * k, 0.5 * k), head=(-4 * k, 9 * k, 0), arms={"L": mix(OPEN_, SHRUG, k), "R": mix(OPEN_, SHRUG, k)} if k > 0.01 else None, brow=(1.0, 1.0, -8) if k > 0.4 else None)
    cams(15.5, 5.6, 54, 15.6, 5.8, 36, 38, 4.0, 4.8, t, 0.6)


T_MOVE, T_THEN = say("so claude moved the house") - 0.1, say("and theres a beam of light") - 0.15


def moved(t):
    """the house slides out of the way (13 studs, as in Claude's own change)"""
    show(GARD)
    clear("fenceF")
    vis(hero_g, False)
    kitty(t)
    a = say("moved the house") - 0.05
    k = glide(t, a, a + 0.95)
    hop = math.sin(math.pi * cl((t - a) / 0.95))
    GR["house"].location.x = P(lerp(2, -14, k), 0, 0).x
    GR["house"].location.z = 0.55 * hop
    vis(GR["socks"], False)
    cams(17, 11, 90, 4, 8.0, 20, 31, 9, None, t)


M_BEAM, M_FOLLOW, M_C, M_NOW, M_END = T_THEN, say("claude followed it like"), say("crunch crunch crunch"), say("so now it goes around") - 0.1, say("it only found that") - 0.12
CR = [say("crunch crunch crunch", i) + 0.02 for i in range(3)]
HITZ = (12.0, -6.0, -22.0)


def shine(t):
    """the beam of light goes through the leaves, later around them"""
    show(GARD)
    kitty(t)
    g = glide(t, M_BEAM + 0.25, M_BEAM + 1.6)
    k = glide(t, M_NOW + 0.55, M_NOW + 1.5)
    beam(k, max(0.02, g))
    keys = [(M_FOLLOW, 35.0), (CR[0], 12.0), (CR[1], -6.0), (CR[2], -22.0), (CR[2] + 0.5, -25.0)]
    z = keys[0][1]
    for (a, za), (b, zb) in zip(keys, keys[1:]):
        if t > a:
            z = lerp(za, zb, cl((t - a) / (b - a)))
    slow = (12 - 35) / (CR[0] - M_FOLLOW)
    if t > CR[2] + 0.5:
        z = -25
    mv = 1 if M_FOLLOW < t < CR[2] + 0.4 else 0
    hit = next((c for c in CR if 0 <= t - c < 0.4), None)
    look(0.5 if hit else 0, "open", 0, 0, 0, 0, (1.0, 1.0, -8) if hit else None, 0.3 if hit else 1)
    ph = 0.95 * (min(t, CR[0]) - M_FOLLOW) + 2.6 * max(0, min(t, CR[2] + 0.4) - CR[0])
    # after the change he walks the new way once more
    n_ = M_NOW + 1.5
    if t > n_:
        x, z = way(1, cl(0.17 + 0.62 * (t - n_) / (M_END - n_)))
        mv, ph = 1, t * 2.0
    else:
        x = 19.0
    boy(x, z, 180, (0.95 if t > CR[0] else 0.6) * mv, ph, {"L": TIPA, "R": TIPA} if t < CR[0] else None, bob=0.35 * math.sin(math.pi * cl((t - hit) / 0.35)) if hit else 0)
    for i in range(3):
        if 0 <= t - CR[i] < 0.9 and (i == 2 or t < CR[i + 1]):
            leafs(t, CR[i], 19, HITZ[i])
    e = glide(t, M_FOLLOW - 0.3, CR[0]) * 0.55 + 0.45 * glide(t, CR[0], CR[2])
    b = glide(t, M_NOW - 0.1, M_NOW + 0.9)
    zc = lerp(lerp(56, 14, e), 46, b)
    cams(lerp(lerp(30, 29, e), 26, b), lerp(lerp(30, 17, e), 36, b), zc, lerp(17, 18.5, b), 0, lerp(zc - 38, 0, b) if b else zc - lerp(42, 25, e), lerp(29, 31, b), 11, None, t)


N0, N_EYE, N_END = say("youre a mouse in") - 0.25, say("the cat opens one eye", 2) + 0.05, say("but there was nothing to") - 0.12


def dark(t):
    """the game without the file: small in a big dark living room, the cat opens one eye"""
    show(NONE)
    k = glide(t, N_EYE, N_EYE + 0.3)
    vis(NEYES["EyeOpenR"], k > 0.5), vis(NEYES["PupilR"], k > 0.5), vis(NEYES["EyeShutR"], k <= 0.5)
    vis(NEYES["EyeOpenL"], False), vis(NEYES["PupilL"], False), vis(NEYES["EyeShutL"], True)
    lk_ = 0.5 * math.sin((t - N_EYE) * 2.4)
    NEYES["PupilR"].location = P(-4.1 + 0.8 * lk_, 12.0, -20.1)
    st = N_EYE + 0.05
    mv = 1 - glide(t, st, st + 0.12)
    z = 27 - 2.6 * (min(t, st) - N0)
    look(0.0, "open", 0, 0.2, 0.2)
    boy(19.6, z, 180, 0.6 * mv, min(t, st) * 0.95, {"L": TIPA, "R": TIPA}, y=0.0, head=(4, 0, 6), torso=(12, 0, 0), bend=(0.2, 0.35))
    e = glide(t, N0, N_EYE + 0.2)
    cams(lerp(25, 22.6, e), lerp(9, 5.0, e), lerp(52, 38, e), lerp(5, 5.0, e), lerp(9, 8.4, e), -24, lerp(27, 33, e), 5.6, None, t)


K0, K1 = say("now what i cant promise") - 0.2, say("so before you publish it") - 0.1


def me3(t):
    show(GARD)
    kitty(t)
    talk(t, 19.6, 40, -8)
    cams(15.0, 5.6, 55 - 0.1 * (t - K0), 14.6, 5.4, 36, 36, 4.0, 5.2, t, 0.6)


Z0, Z_WAIT, Z_RIGHT = say("because i think im done") - 0.3, say("wait its right behind"), say("its right behind me isnt")


def last(t):
    """he does not see that the cat is awake"""
    show(GARD)
    a = Z_WAIT - 0.75
    k = grow(t, a, 0.55)
    kitty(t, k, 0, 0.45 * k)
    CATHEAD.location += P(3.5 * k, 0, 9.0 * k)
    w = glide(t, Z_WAIT - 0.1, Z_WAIT + 0.2)
    r_ = glide(t, Z_RIGHT + 0.15, Z_RIGHT + 0.6)
    e_ = glide(t, END + 0.25, END + 0.6)
    talk(t, 20.5, 40, -6, lk=(-0.95 * w * (1 - e_), 0.3 * w * (1 - e_)), head=(-3 * w, 0, -24 * r_ * (1 - e_)), brow=(1.0, 1.0, -8) if w > 0.5 else None, smile=lerp(1.0, 0.05, w),
         arms={"L": mix(OPEN_, dict(REST, abd=16, flex=8, el=34), w), "R": mix(OPEN_, dict(REST, abd=16, flex=8, el=34), w)} if w > 0.01 else None)
    v = glide(t, a - 0.55, a + 0.55)
    cams(lerp(15.5, 16.2, v), lerp(5.6, 4.6, v), 55, lerp(15.6, 14.4, v), lerp(5.4, 7.2, v), 36, lerp(38, 30, v), 5.6, lerp(5.2, 5.6, v), t, 0.6)


def lit(t):
    """the same picture twice: first without our light, then with it"""
    show(GARD)
    flat = t < 37.5
    kitty(0)
    boy(20, 16, 180, 0.6, 0.2, {"L": TIPA, "R": TIPA}, head=(4, 0, 14), torso=(12, 0, 0), bend=(0.2, 0.35))
    look(0.0, "open", 0, -0.7, 0.2)
    cams(26, 9, 46, 8, 6.5, 0, 28, 16)
    if flat:
        vis(sun, False)
        bgn.inputs[1].default_value, amb.inputs[1].default_value = 0.0, 1.0
        amb.inputs[0].default_value = (0.62, 0.66, 0.72, 1)
    else:
        amb.inputs[0].default_value = (0.35, 0.45, 0.8, 1)


def photo(t):
    """what Claude saw in its own picture: the house stands in front of the cat"""
    show(GARD)
    clear("fenceF")
    vis(hero_g, False), vis(GR["socks"], False)
    kitty(0)
    GR["house"].location.x = P(2, 0, 0).x
    cams(17, 11, 90, 4, 8.0, 20, 31, 9)


SHOTS = [("hook1", 0.0, T_OPUS, hook1), ("hook2", T_OPUS, T_THREE, hook2), ("hook3", T_THREE, G_SNEAK, hook3), ("sneak", G_SNEAK, G_GRAB, sneak), ("grab", G_GRAB, G_RUN, grab), ("flee", G_RUN, G_GROW, flee), ("bigger", G_GROW, G_FREE + 0.4, bigger),
         ("me1", TK1A, TK1B + 0.4, me1), ("me1b", TK1C, TK1D + 0.4, me1), ("lit", 37.0, 37.0, lit), ("lit", 38.0, 38.0, lit), ("photo", 165.0, 165.0, photo), ("build", B0, B_END, build), ("breathe", B_END, B_RULES, breathe), ("noise", B_RULES, R_FULL, noise), ("awake", R_FULL, R_LEAF, awake), ("leaf", R_LEAF, R_LINE, leaf), ("line", R_LINE, R_FAV + 0.4, line),
         ("row", V_ROW, V_MON, row), ("monster", V_MON, V_COIN, monster), ("socks", V_COIN, V_WHO, socks), ("me2", V_WHO, V_PERF + 0.4, me2), ("moved", T_MOVE, T_THEN + 0.4, moved), ("shine", M_BEAM, M_END + 0.4, shine), ("dark", N0, N_END + 0.4, dark), ("me3", K0, K1 + 0.4, me3), ("last", Z0, END + 2.6, last)]


if os.environ.get("LIST"):  # src/cat/shots.json: first and last picture of every shot, for the film
    json.dump({n_: [math.ceil(a * 30 - 1e-6), math.floor(b * 30)] for n_, a, b, _ in SHOTS}, open(os.path.join(H0, "../src/cat/shots.json"), "w"), separators=(",", ":"))
    sys.exit()
if __name__ == "__main__":
    import time
    os.makedirs(OUT, exist_ok=True)
    only = os.environ.get("ONLY", "").split(",") if os.environ.get("ONLY") else None
    todo = [(n_, f, fn) for n_, a, b, fn in SHOTS if not only or n_ in only for f in range(math.ceil(a * 30 - 1e-6), math.floor(b * 30) + 1)]
    if os.environ.get("RANGE"):
        lo, hi = map(float, os.environ["RANGE"].split(","))
        todo = [q for q in todo if lo <= q[1] / 30 <= hi]
    if os.environ.get("FRAMES"):
        want = [round(float(x) * 30) for x in os.environ["FRAMES"].split(",")]
        todo = [q for q in todo if q[1] in want]
    todo = todo[::int(os.environ.get("STEP", 1))]
    print("SHOTS", [(n_, round(a, 2), round(b, 2)) for n_, a, b, _ in SHOTS], len(todo), "frames", flush=True)
    for n_, f, fn in todo[SHARD::SHARDS]:
        t0, p = time.time(), os.path.join(OUT, f"{'clay' if CLAY else n_}_{f:05d}.webp")
        if not os.path.exists(p):
            cur = n_
            r.resolution_percentage = round(PCT * (0.75 if fn in SMALL or CLAY else 1))
            cam_d.dof.use_dof = True
            fn(f / 30)
            shoot(p)
        print("FRAME", n_, f, round(time.time() - t0, 1), flush=True)
