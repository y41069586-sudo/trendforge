"""3D shots of the film "I Made Claude Opus 5.6 Build Me a Full Roblox Game". The map, the cat and the fish are the parts of the real place that Claude built
(src/cat/place.json, written by scripts/place-json.py), only light, surfaces and the boy are ours. Uses light, room and figure of host.py.
FRAMES=1.0,2.5 python garden.py <out dir>   ONLY=sneak   PCT=50 SMP=24"""
import os, sys
H0 = os.path.dirname(os.path.abspath(__file__))
HOSTSRC = open(os.path.join(H0, "host.py")).read()
CAMSRC = "# ------------------------------------------------------------------ camera, light, render"
exec(compile(HOSTSRC[:HOSTSRC.index(CAMSRC)], os.path.join(H0, "host.py"), "exec"))
from mathutils import Matrix

U = 0.34  # one stud in metres: a Roblox figure is then as tall as the boy
AX = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))  # Roblox (x, y up, z) -> Blender (x, -z, y)
P = lambda x, y, z: Vector((x * U, -z * U, y * U))
ROWS = json.load(open(os.path.join(H0, "../src/cat/place.json")))
GARD = empty()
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


EYEO, EYEC, MESHY = [], [], []
STATIC = empty((0, 0, 0), GARD)
for r_ in ROWS:
    n_, s_, m_ = r_["n"], [v * U for v in r_["s"]], surface_(r_["c"], r_["m"])
    if n_ == "Baseplate" and r_["t"] >= 1:
        continue
    eye = "/Head/Eye" in n_ or "/Head/Pupil" in n_
    if r_["t"] > 0.9 and not eye:
        continue
    big = max(s_)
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
    o.parent = CATHEAD if "/Cat/Head/" in n_ else CATBODY if "/Cat/" in n_ else GFISH if "/FishStand/Fish/" in n_ else STATIC
    if eye:
        (EYEC if "Closed" in n_ else EYEO).append(o)
    if "/Cat/Body/Torso" in n_ or "/Cat/Body/Stripe" in n_:
        o["y"] = o.scale[1]
        MESHY.append(o)
print("PARTS", len(ROWS), "open eyes", len(EYEO), "closed", len(EYEC), flush=True)
STATICM = place(bake(STATIC, "garden"), (0, 0, 0), GARD)
HEADP, FISHP = P(4, 8, 2), P(20, 6.4, -34)
for g_, p_ in ((CATHEAD, HEADP), (GFISH, FISHP)):  # turn around their own middle
    for o in g_.children:
        o.location = o.location - p_
    g_.location = p_


def kitty(t, awake=0.0, twitch=0.0, look_=0.0):
    """the numbers are those of the game's own script: breath, twitch, and the head goes up 6 and forward 3 studs"""
    b = math.sin(t * 1.8)
    for o in MESHY:
        o.scale[1] = o["y"] * (1 + 0.025 * b)
    CATHEAD.location = HEADP + P(0, b * 0.25 * (1 - awake) + awake * 6, awake * 3)
    CATHEAD.rotation_euler = (-awake * 0.12 + 0.25 * 0, twitch * math.sin(t * 22), look_)
    for o in EYEO:
        vis(o, awake > 0.25)
    for o in EYEC:
        vis(o, awake <= 0.25)


ALLSETS.append(GARD)
SHOTS = []
exec(compile(HOSTSRC[HOSTSRC.index(CAMSRC):HOSTSRC.index('if __name__ == "__main__":')], os.path.join(H0, "host.py"), "exec"))
SMALL = ()
_show = show
DAYV = Vector((-0.55, -0.62, 0.62))


def show(*sets):
    _show(*sets)
    vis(DOG["g"], False), vis(LEASH, False)
    if GARD in sets:
        for f in FOG:
            f.default_value = 0.0022
        for g_ in (CATHEAD, CATBODY, GFISH):
            vis(g_, True)


TIPA = dict(flex=44, abd=26, tw=10, el=70, wr=-30, pr=20, fi=0.2, fm=0.2, fr=0.25, fp=0.3, sp=0.6, th=0.1)
CARRY = dict(flex=172, abd=14, tw=0, el=16, wr=-50, pr=90, fi=0.1, fm=0.1, fr=0.1, fp=0.1, sp=0.8, th=0.2)


def fish(p=None, yaw=0.0, k=1.0):
    GFISH.location, GFISH.rotation_euler, GFISH.scale = (p or FISHP), (0, 0, yaw), (k,) * 3


def sneak(t):
    show(GARD)
    y = lerp(P(0, 0, 18).y, P(0, 0, -10).y, cl(t / 6))
    x = P(17, 0, 0).x
    look(0.0, "open", 0, -0.7, 0.2)
    hero(x, y, 0.07, R(180), 0.55, t * 0.8, {"L": TIPA, "R": TIPA}, head=(4, 0, 14), torso=(12, 0, 0), bend=(0.2, 0.35), s=1.0)
    kitty(t)
    fish()
    j = HAND(t)
    cam_look(P(26, 0, 0).x + j[0], P(0, 0, 40).y + j[1], 2.6 + j[2], P(9, 0, 0).x, 0, 2.6, 30, 5.6)


def wake(t):
    show(GARD)
    a = grow(t, 1.0, 0.35)
    kitty(t, a)
    fish(P(18, 7.4, 8), 0.4, 0.8)
    look(0.9, "open", 0, 0, 0.5, 0.3, (1.0, 1.0, -8))
    hero(P(18, 0, 0).x, P(0, 0, 8).y, 0.07, 0, 1.0, t * 2, {"L": CARRY, "R": CARRY}, head=(-6, 0, 0))
    cam_look(P(24, 0, 0).x, P(0, 0, 34).y, 1.3, P(10, 0, 0).x, P(0, 0, 0).y, 3.4, 24, 5.6)


SHOTS = [("sneak", 0.0, 6.0, sneak), ("wake", 0.0, 3.0, wake)]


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
    print("SHOTS", [(n_, round(a, 2), round(b, 2)) for n_, a, b, _ in SHOTS], len(todo), "frames", flush=True)
    for n_, f, fn in todo[SHARD::SHARDS]:
        t0, p = time.time(), os.path.join(OUT, f"{'clay' if CLAY else n_}_{f:05d}.webp")
        if not os.path.exists(p):
            cur = n_
            r.resolution_percentage = round(PCT * (0.75 if fn in SMALL or CLAY else 1))
            fn(f / 30)
            shoot(p)
        print("FRAME", n_, f, round(time.time() - t0, 1), flush=True)
