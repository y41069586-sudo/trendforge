"""Scene "kill" for props.py: small floating game islands for the short "5 mistakes that kill
your Roblox game". Frame f = video time (f - 1) / 30. SITE (env) picks one island:
hook, goal, shop, lag, phone, save, stay, vote. Times come from src/kill/words.json."""
SITE = os.environ.get("SITE", "hook")
_H = os.path.dirname(os.path.abspath(__file__))
_W = json.load(open(os.path.join(_H, "../src/%s/words.json" % ("stop" if SITE.startswith("stop_") else "kill"))))


def at(word, nth=1):
    n = 0
    for w in _W:
        if "".join(c for c in w["w"].lower() if c.isalnum()) == word:
            n += 1
            if n == nth:
                return w["s"] + 0.1
    raise SystemExit("no word " + word)


LIME_, RED_, CREAM_, CORAL_, BLUE_, GOLD_ = "#8fe03a", "#ff4438", "#ffeccb", "#ff7358", "#3d8bff", "#ffc21f"
SHIRTS = [LIME_, "#ff7358", "#3d8bff", "#ffc21f", "#b06bff", "#ff6fb0", "#2fc6b0", "#f4f4f6"]
HAIRS = ["#8a3f22", "#2b2430", "#d9a441", "#5a3524", "#c4512c"]
SKINS = ["#ffd9b0", "#f0b98a", "#c98a5c", "#8f5a3c"]


def scene_kill():
    fs = range(int(argv[2]) - 1, int(argv[3]) + 2)
    T = lambda f: (f - 1) / 30.0
    rnd = random.Random(7)

    def ez(t, a, b):
        u = min(1, max(0, (t - a) / (b - a)))
        return u * u * (3 - 2 * u)

    def pop(t, a, d=0.36, s=1.9):
        u = min(1, max(0, (t - a) / d))
        return max(0.0, back(u, s)) if u > 0 else 0.0

    def fall(t, a, h=7.0, d=0.34):
        """height above the rest position: drops in and bounces twice"""
        if t < a:
            return h
        u = t - a
        if u < d:
            return h * (1 - (u / d) ** 2)
        u -= d
        for dur, hh in ((0.26, 0.5), (0.16, 0.14)):
            if u < dur:
                return 4 * hh * (u / dur) * (1 - u / dur)
            u -= dur
        return 0.0

    def K(o, f, loc=None, rot=None, s=None):
        if loc is not None:
            o.location = loc
            o.keyframe_insert("location", frame=f)
        if rot is not None:
            o.rotation_euler = rot
            o.keyframe_insert("rotation_euler", frame=f)
        if s is not None:
            s = max(0.0005, s) if not isinstance(s, tuple) else tuple(max(0.0005, q) for q in s)
            o.scale = (s, s, s) if not isinstance(s, tuple) else s
            o.keyframe_insert("scale", frame=f)

    # ---------------------------------------------------------------- pieces
    def grass(hexc="#5cc264"):
        m = bpy.data.materials.new("grass")
        m.use_nodes = True
        nt = m.node_tree
        b = nt.nodes["Principled BSDF"]
        b.inputs["Roughness"].default_value = 0.7
        chk, tc = nt.nodes.new("ShaderNodeTexChecker"), nt.nodes.new("ShaderNodeTexCoord")
        c1 = srgb(hexc)
        chk.inputs["Scale"].default_value = 1.0
        chk.inputs["Color1"].default_value = (*c1, 1)
        chk.inputs["Color2"].default_value = (*[q * 0.84 for q in c1], 1)
        nt.links.new(tc.outputs["Object"], chk.inputs["Vector"])
        nt.links.new(chk.outputs["Color"], b.inputs["Base Color"])
        return m

    def island(w, d, parent=None, top="#5cc264", seed=3):
        r = random.Random(seed)
        root = empty("isl", (0, 0, 0), parent)
        box((w, d, 0.6), (0, 0, -0.3), grass(top), root, 0.14)
        DIRT = [mat("#a8704a", 0.9), mat("#94603e", 0.9), mat("#b98058", 0.9)]
        n = 5
        for lv, (k, h) in enumerate(((0.96, 0.7), (0.78, 0.7), (0.52, 0.75), (0.25, 0.7))):
            z = -0.6 - sum((0.7, 0.7, 0.75, 0.7)[:lv]) - h / 2
            for i in range(n):
                x = (i - (n - 1) / 2) * w * k / n
                hh = h * r.uniform(0.75, 1.25)
                box((w * k / n, d * k * r.uniform(0.85, 1), hh), (x, 0, z + (h - hh) / 2), DIRT[(i + lv) % 3], root, 0.1)
        return root

    def guy(i=0, parent=None, shirt=None, hair=None, skin=None):
        g = empty("guy", (0, 0, 0), parent)
        SH, HA = mat(shirt or SHIRTS[i % 8], 0.6), mat(hair or HAIRS[(i * 3) % 5], 0.6)
        SK, PA, EY = mat(skin or SKINS[(i * 5 // 3) % 4], 0.6), mat(["#2a3350", "#3b2c4a", "#24423c"][i % 3], 0.6), mat("#17131a", 0.3)
        d = {"root": g, "legs": [], "arms": []}
        body = empty("body", (0, 0, 0), g)
        d["body"] = body
        for sx in (-1, 1):
            l_ = empty("leg", (sx * 0.27, 0, 0.95), body)
            box((0.5, 0.52, 0.95), (0, 0, -0.475), PA, l_, 0.05)
            d["legs"].append(l_)
            a_ = empty("arm", (sx * 0.6, 0, 1.9), body)
            box((0.46, 0.5, 0.95), (sx * 0.19, 0, -0.4), SH, a_, 0.05)
            box((0.44, 0.48, 0.28), (sx * 0.19, 0, -0.93), SK, a_, 0.05)
            d["arms"].append(a_)
        box((1.1, 0.56, 1.1), (0, 0, 1.5), SH, body, 0.06)
        h = empty("head", (0, 0, 2.08), body)
        d["head"] = h
        box((0.86, 0.8, 0.82), (0, 0, 0.42), SK, h, 0.14)
        box((0.98, 0.94, 0.34), (0, 0.03, 0.8), HA, h, 0.12)
        box((0.98, 0.34, 0.6), (0, 0.32, 0.52), HA, h, 0.1)
        for sx in (-1, 1):
            ball(0.08, (sx * 0.19, -0.41, 0.44), EY, h, (1, 0.5, 1.5))
        d["mouth"] = box((0.24, 0.05, 0.07), (0, -0.41, 0.2), mat("#7a2a28", 0.6), h, 0.02)
        return d

    def pose(d, f, loc, yaw=0.0, run=0.0, up=(0.0, 0.0), head=(0, 0, 0), s=1.0, tilt=(0, 0), arm=(0, 0), sit=0.0, mouth=1.0):
        """run: leg swing angle, up: arms out/up to the side (0 .. 2.8), arm: arms forward"""
        K(d["root"], f, loc, (tilt[0], tilt[1], yaw), s)
        for k, sx in enumerate((-1, 1)):
            K(d["legs"][k], f, rot=(run * sx - sit, 0, 0))
            K(d["arms"][k], f, rot=(-run * sx * 0.9 - arm[k], sx * -up[k], 0))
        K(d["head"], f, rot=head)
        K(d["mouth"], f, s=(1, 1, mouth))

    def walk(t, sp_=11.0, a=0.85):
        return a * math.sin(t * sp_)

    def tree(x, y, k, parent=None, seed=0):
        g = empty("tree", (x, y, 0), parent)
        g.scale = (k,) * 3
        cyl(0.26, 1.5, (0, 0, 0.75), mat("#8a5a3a", 0.8), g, r2=0.2, bevel=0.03)
        for j, (w, z) in enumerate(((2.3, 1.9), (1.8, 2.75), (1.15, 3.5))):
            box((w, w, 1.0), (0, 0, z), mat(("#3f9a4d", "#4fb05a", "#67c46b")[(seed + j) % 3], 0.75), g, 0.16).rotation_euler = (0, 0, 0.3 * j + seed)
        return g

    def coin(loc, parent=None, r=0.42):
        g = empty("coin", loc, parent)
        cyl(r, r * 0.32, (0, 0, 0), mat(GOLD_, 0.25, 0.25), g, (math.pi / 2, 0, 0), bevel=0.04)
        cyl(r * 0.62, r * 0.42, (0, 0, 0), mat("#f09a00", 0.3), g, (math.pi / 2, 0, 0), bevel=0.02)
        return g

    def house(x, y, k, parent, wall=CREAM_, roof=CORAL_):
        g = empty("house", (x, y, 0), parent)
        g.scale = (k,) * 3
        box((3.6, 3.0, 2.6), (0, 0, 1.3), mat(wall, 0.7), g, 0.08)
        prism([(-2.2, 0), (2.2, 0), (0, 1.8)], 3.5, (0, 0, 2.6), mat(roof, 0.6), g, 0.08)
        box((0.95, 0.2, 1.7), (0.7, -1.5, 0.85), mat("#7a4a34", 0.6), g, 0.04)
        box((1.0, 0.16, 0.9), (-0.85, -1.5, 1.5), mat("#ffd36b", 0.4, 1.4), g, 0.03)
        return g

    def flag(x, y, h, parent, c=CORAL_):
        cyl(0.07, h, (x, y, h / 2), mat("#ffffff", 0.4), parent)
        p = empty("fl", (x, y, h - 0.4), parent)
        box((1.2, 0.07, 0.75), (0.62, 0, 0), mat(c, 0.6), p, 0.03)
        for f in fs:
            K(p, f, rot=(0, 0, 0.3 * math.sin(T(f) * 6)))

    def smoke(loc, t0, n=9, c="#ffffff", r=0.35, spread=1.6):
        """small puff of cubes when something lands or disappears"""
        for i in range(n):
            a = i * math.tau / n + rnd.random()
            o = box((r, r, r), loc, mat(c, 0.9), None, r * 0.25)
            v = rnd.uniform(0.7, 1.2) * spread
            for f in fs:
                u = (T(f) - t0) / 0.55
                on = 0 < u < 1
                K(o, f, Vector(loc) + Vector((math.cos(a) * v * out3(min(1, max(0, u))), math.sin(a) * v * 0.6 * out3(min(1, max(0, u))), 0.6 * max(0, u))), (u * 3, u * 2, 0), (1 - u) * min(1, u * 6) if on else 0.0)

    def jump_off(d, f, t0, start, side, yaw_, i=0):
        """runs from start to the edge (side) and jumps; returns True when it handled the frame"""
        t = T(f)
        if t < t0:
            return False
        ax = Vector(side)
        p = Vector(start)
        dist = (ax - p).length
        run_t = max(0.12, dist / 9.0)
        u = (t - t0) / run_t
        if u < 1:
            pose(d, f, p.lerp(ax, u), yaw_, walk(t + i, 17, 1.0), (0.4, 0.4))
        else:
            v = t - t0 - run_t
            dr = (ax - p).normalized() if dist > 0.01 else Vector((1, 0, 0))
            pose(d, f, ax + dr * 4.2 * v + Vector((0, 0, 5.2 * v - 13 * v * v)), yaw_, walk(t + i, 20, 0.7), (2.5 + 0.3 * math.sin(t * 25), 2.5 - 0.3 * math.sin(t * 25)), s=1 if v < 1.1 else 0, tilt=(-v * 1.5, 0), mouth=3)
        return True

    # ---------------------------------------------------------------- camera
    CAM = dict(d=25.0, el=17.0, az=(-7, 6), tgt=(0, 0, 0.9), lens=50)
    span = [0.0, 5.0]

    def camera():
        for f in fs:
            u = min(1, max(0, (T(f) - span[0]) / (span[1] - span[0])))
            az, el = math.radians(CAM["az"][0] + (CAM["az"][1] - CAM["az"][0]) * u), math.radians(CAM["el"])
            tg = Vector(CAM["tgt"])
            p = tg + Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * CAM["d"]
            K(cam, f, p, (tg - p).to_track_quat("-Z", "Y").to_euler())
        cam_d.lens = CAM["lens"]
        cam_d.sensor_fit = "HORIZONTAL"

    FY = math.radians(12)  # guys look slightly past the camera

    # ================================================================ islands
    if SITE in ("hook", "stay"):
        stay = SITE == "stay"
        k0, sv = at("kill") - 0.05, at("save") - 0.1
        s0 = at("fix") - 0.15
        span[:] = [s0 - 0.3, s0 + 2.6] if stay else [0.0, 5.0]
        CAM.update(d=27.0, el=20.0, tgt=(0, 0, 0.7), az=(6, -4) if stay else (-7, 5))
        tilt = empty("tilt")
        island(14, 8.4, tilt)
        house(-4.6, 2.0, 1.0, tilt)
        tree(-1.2, 3.0, 0.9, tilt, 0)
        tree(5.9, 2.7, 1.05, tilt, 1)
        tree(3.9, 3.3, 0.8, tilt, 2)
        flag(1.6, 3.2, 4.6, tilt)
        for i, (x, y) in enumerate(((1.6, 0.9), (3.4, 1.1), (5.2, 0.6))):
            box((1.5, 1.3, 0.4 + 0.45 * i), (x, y, 0.2 + 0.22 * i), mat((CREAM_, CORAL_, CREAM_)[i], 0.6), tilt, 0.08)
        spots = [(-5.9, -1.4), (-4.4, -2.9), (-2.9, -1.3), (-1.5, -3.1), (-0.3, -1.2), (1.1, -2.7), (2.5, -1.2), (3.9, -3.0), (5.3, -1.6), (-6.2, -3.3), (-2.0, 0.6), (6.2, -3.2), (0.2, 0.9)]

        def ang(t):
            if stay:
                return 0.0
            if t < k0:
                return math.radians(2.0 * math.sin(t * 5))
            a = 31 * ez(t, k0, k0 + 0.42)
            a += 3.5 * math.exp(-(t - k0) * 2.2) * math.sin((t - k0) * 12)
            return math.radians(a * (1 - ez(t, sv, sv + 0.55)) - 3 * math.exp(-max(0, t - sv - 0.4) * 5) * math.sin(max(0, t - sv - 0.4) * 14))

        for f in fs:
            K(tilt, f, (0, 0, 0.12 * math.sin(T(f) * 2.4)), (0, ang(T(f)), 0))
        for i, (x, y) in enumerate(spots):
            d = guy(i)
            last = i == 4  # one holds on
            fr_ = 5.5 + rnd.random() * 9
            for f in fs:
                t = T(f)
                bob = abs(math.sin(t * 5.2 + i * 1.3)) * (0.5 if i % 3 else 0.15)
                if stay:
                    a_ = s0 + 0.12 + 0.05 * ((i * 5) % 13)
                    z = fall(t, a_, 14, 0.36)
                    chr_ = ez(t, a_ + 0.6, a_ + 0.8)
                    pose(d, f, (x, y, z + bob * 1.6 * chr_), FY * (1 if i % 2 else -0.4), 0.15 * math.sin(t * 9 + i) * chr_, (2.6 * chr_ + 0.3, 2.6 * chr_ + 0.3), s=1 if t > a_ - 0.02 else 0, mouth=3)
                    continue
                th = ang(t)
                if t < k0:
                    p = Vector((x, y, bob))
                    c, s_ = math.cos(th), math.sin(th)
                    pose(d, f, (p.x * c + p.z * s_, p.y, -p.x * s_ + p.z * c + 0.12 * math.sin(t * 2.4)), FY * (1 if i % 2 else -0.4), 0.12 * math.sin(t * 9 + i), (0.4 + (2.2 if i % 3 == 0 else 0), 0.4 + (2.2 if i % 3 == 0 else 0)), tilt=(0, th), mouth=2 if i % 3 == 0 else 1)
                elif last:
                    # hugs the ground while everything tilts, then stands alone
                    q = ez(t, sv + 0.2, sv + 0.6)
                    xx = x + 1.2 * ez(t, k0, k0 + 0.5) - 1.2 * q
                    c, s_ = math.cos(th), math.sin(th)
                    lk = 0.7 * math.sin((t - sv) * 3.4) * q
                    pose(d, f, (xx * c, y, -xx * s_ + 0.12 * math.sin(t * 2.4)), FY - (1 - q) * 1.2, 0.5 * (1 - q), (2.4 * (1 - q) + 0.15, 2.4 * (1 - q) + 0.15), head=(0, 0, lk), tilt=(0, th - 0.25 * (1 - q)), mouth=3 - 2 * q)
                else:
                    v = max(0, t - k0 - 0.10 - 0.012 * i)
                    s_x = x + 0.5 * 20 * v * v
                    edge = 7.0
                    if s_x < edge:
                        c, s_ = math.cos(th), math.sin(th)
                        pose(d, f, (s_x * c, y, -s_x * s_), FY, walk(t + i, 24, 0.8), (2.2 + 0.5 * math.sin(t * 30 + i), 2.2 - 0.5 * math.sin(t * 30 + i)), tilt=(0, th + 0.25 * min(1, v * 4)), mouth=3)
                    else:
                        ve = math.sqrt(max(0, (edge - x) / 10))
                        w = v - ve
                        sp0 = 20 * ve
                        pose(d, f, (edge * 0.88 + sp0 * 0.62 * w, y, -edge * 0.46 - sp0 * 0.35 * w - 12 * w * w), FY, walk(t + i, 26, 0.9), (2.5, 2.5), s=1 if w < 1 else 0, tilt=(w * 3 * (1 if i % 2 else -1), 0.6 + w * fr_ * 0.6), mouth=3)

    elif SITE == "goal":
        a0, q0, g0, ar, rn = at("mistake", 1), at("what"), at("gone") - 0.25, at("giant") - 0.12, at("they", 1) - 0.15
        span[:] = [a0 - 0.4, at("mistake", 2)]
        CAM.update(d=24, el=17, tgt=(0, 0, 1.5))
        island(13, 8)
        box((2.6, 2.6, 0.16), (-2.6, -0.8, 0.08), mat("#e8ecf1", 0.6), None, 0.05)
        me = guy(0)
        Q = empty("q")
        text3d("?", 2.3, 0.22, mat(RED_, 0.4), Q, (0, 0, 0))
        p0 = (-2.6, -0.8, 0.16)
        for f in fs:
            t = T(f)
            lost = ez(t, a0 + 0.6, a0 + 0.9)
            K(Q, f, (-2.6, -0.8, 5.0 + 0.12 * math.sin(t * 6)), (0, 0, 0.45 * math.sin(t * 3)), pop(t, at("no")) * (1 - ez(t, g0 - 0.1, g0 + 0.05)))
            if not jump_off(me, f, g0, p0, (-6.3, -2.4, 0), math.radians(-65)):
                sh = ez(t, q0, q0 + 0.2) * (1 - ez(t, q0 + 1.7, q0 + 1.9))
                pose(me, f, p0, FY + 0.5 * math.sin(t * 2.6) * lost, 0, (0.15 + 0.9 * sh, 0.15 + 0.9 * sh), head=(-0.1 * sh, 0.12 * math.sin(t * 7) * sh, 0.75 * math.sin(t * 4.2) * lost), arm=(0.7 * sh, 0.7 * sh), mouth=1 + 2 * abs(math.sin(t * 14)) * sh)
        # the goal: a gate with a glowing door, and one giant arrow
        gate = empty("gate", (3.6, 1.2, 0))
        for sx in (-1, 1):
            box((0.6, 0.8, 3.4), (sx * 1.5, 0, 1.7), mat(CREAM_, 0.6), gate, 0.08)
        box((4.2, 1.0, 0.7), (0, 0, 3.6), mat(CORAL_, 0.6), gate, 0.1)
        box((2.4, 0.2, 3.2), (0, 0.1, 1.65), mat("#9dff5a", 0.4, 1.7), gate, 0.03)
        AR = empty("arrow")
        prism([(-0.75, 1.5), (0.75, 1.5), (0.75, 3.6), (-0.75, 3.6)], 1.0, (0, 0, 0), mat(LIME_, 0.35), AR, 0.12)
        prism([(0, 0), (1.75, 1.75), (-1.75, 1.75)], 1.0, (0, 0, 0), mat(LIME_, 0.35), AR, 0.12)
        for f in fs:
            t = T(f)
            K(gate, f, s=pop(t, ar - 0.15, 0.4))
            K(AR, f, (3.6, 0.6, 4.35 + fall(t, ar, 13, 0.36) + 0.35 * abs(math.sin((t - ar) * 5)) * ez(t, ar + 0.8, ar + 1.0)), (0, 0, 0.35 * math.sin(t * 2.2)), 1 if t > ar - 0.1 else 0)
        smoke((3.6, 0.2, 0.3), ar + 0.36)
        for i in range(7):
            d = guy(i + 1)
            s_ = Vector((-5.3 - (i % 2) * 0.3, -2.9 + 0.75 * (i % 5), 0))
            t0 = rn - 0.5 + 0.17 * i
            for f in fs:
                t = T(f)
                e = Vector((3.6, 0.9, 0))
                dr = 1.0
                u = min(1, max(0, (t - t0) / dr))
                land = fall(t, t0 - 0.42, 14, 0.34) if t < t0 else 0
                p = s_.lerp(Vector((3.0, -0.8, 0)), min(1, u / 0.85)) if u < 0.85 else Vector((3.0, -0.8, 0)).lerp(e, (u - 0.85) / 0.15)
                pose(d, f, p + Vector((0, 0, land + 0.35 * abs(math.sin(t * 12 + i)) * (0 < u < 1))), math.radians(80 if u < 0.85 else 150), walk(t + i * 0.3, 19, 1.0) * (0 < u < 1), (0.3, 0.3), s=(1 if t > t0 - 0.45 else 0) * (1 - ez(u, 0.93, 1.0)), mouth=3)

    elif SITE == "shop":
        j0 = at("jumps") - 0.05
        jo, pl, se = at("joined"), at("play") - 0.35, at("sell") - 0.25
        span[:] = [at("mistake", 2) - 0.4, at("mistake", 3)]
        CAM.update(d=24, el=16, tgt=(0, 0, 1.6))
        island(13, 8)
        tree(-5.4, 2.7, 0.9, None, 1)
        tree(5.6, 2.9, 0.75, None, 2)
        me = guy(0)

        def panel(col, label, w, h, items):
            g = empty("panel")
            box((w, 0.4, h), (0, 0, h / 2), mat("#ffffff", 0.5), g, 0.14)
            box((w, 0.5, 1.15), (0, -0.02, h - 0.55), mat(col, 0.45), g, 0.12)
            text3d(label, 1.0, 0.06, mat("#ffffff", 0.4), g, (0, -0.3, h - 0.55))
            for k in range(items):
                x = (k - (items - 1) / 2) * (w - 0.5) / items
                iw = (w - 0.9) / items
                box((iw, 0.3, h - 2.1), (x, -0.12, (h - 1.5) / 2 + 0.15), mat("#e6ebf2", 0.6), g, 0.08)
                [lambda: ball(0.42, (x, -0.42, h * 0.46), mat("#b06bff", 0.3), g), lambda: prism([(0, 0), (0.55, 0.6), (0, 1.15), (-0.55, 0.6)], 0.3, (x, -0.4, h * 0.36), mat("#3d8bff", 0.25), g, 0.05),
                 lambda: cyl(0.45, 0.2, (x, -0.42, h * 0.46), mat(GOLD_, 0.3), g, (math.pi / 2, 0, 0))][k % 3]()
                box((iw - 0.2, 0.25, 0.55), (x, -0.3, 0.72), mat(LIME_, 0.4), g, 0.1)
                text3d("BUY", 0.44, 0.03, mat("#0b1404", 0.5), g, (x, -0.45, 0.72))
            return g

        ps = [(panel(RED_, "SHOP", 7.2, 4.6, 3), j0, (0, -1.9, 0), 0.02), (panel("#b06bff", "SALE", 4.6, 3.6, 2), j0 + 0.3, (-3.1, -2.9, 0), -0.14), (panel("#ff9d1f", "VIP", 4.6, 3.6, 2), j0 + 0.52, (3.2, -3.0, 0), 0.12)]
        for i, (g, a, l, r) in enumerate(ps):
            for f in fs:
                t = T(f)
                off = ez(t, pl - 0.1 + 0.05 * i, pl + 0.32 + 0.05 * i)
                shake = 0.05 * math.sin(t * 40) * math.exp(-max(0, t - a - 0.3) * 6) * (t > a)
                K(g, f, (l[0] + (i - 0.4) * 9 * off * (0 if i == 0 else 1), l[1], l[2] + 12 * off + fall(t, a, 14, 0.26)), (-0.06, shake + (i - 1) * off, r), 1 if t > a - 0.1 else 0)
        blocks = [(-1.7, 0.2, 0.9), (0.4, 0.6, 1.5), (2.4, 0.4, 1.0)]
        cs = []
        for i, (x, y, z) in enumerate(blocks):
            b_ = box((1.6, 1.5, z), (x, y, z / 2), mat((CREAM_, CORAL_, CREAM_)[i], 0.6), None, 0.08)
            c_ = coin((x, y, z + 0.95))
            cs.append((x, y, z))
            hit = pl + 0.35 + 0.24 * (i + 1)
            for f in fs:
                t = T(f)
                K(b_, f, s=pop(t, pl - 0.15 + 0.07 * i, 0.3))
                v = t - hit
                K(c_, f, (x, y, z + 0.95 + max(0, min(0.4, v)) * 3), (0, 0, t * 5 + max(0, v) * 14), pop(t, pl + 0.05 + 0.07 * i, 0.3) * (1 - ez(v, 0.12, 0.32)))
        stall = empty("stall", (4.7, -1.0, 0))
        box((2.4, 1.2, 1.1), (0, 0, 0.55), mat("#c98a5c", 0.7), stall, 0.06)
        for sx in (-1, 1):
            box((0.16, 0.16, 2.6), (sx * 1.1, -0.45, 1.3), mat("#ffffff", 0.5), stall, 0.03)
        for k in range(6):
            box((0.44, 1.8, 0.2), (-1.1 + 0.44 * k, -0.15, 2.7), mat((RED_, "#ffffff")[k % 2], 0.6), stall, 0.05).rotation_euler = (0.25, 0, 0)
        ball(0.28, (-0.6, -0.2, 1.4), mat("#b06bff", 0.3), stall)
        prism([(0, 0), (0.36, 0.4), (0, 0.8), (-0.36, 0.4)], 0.25, (0.5, -0.2, 1.15), mat("#3d8bff", 0.25), stall, 0.04)
        way = [Vector((-4.0, -0.6, 0))] + [Vector(q) for q in cs] + [Vector((3.3, -1.9, 0))]
        for f in fs:
            t = T(f)
            K(stall, f, s=pop(t, se - 0.25, 0.36))
            if t < pl:
                h_ = ez(t, j0 - 0.05, j0 + 0.12)
                hopz = 3.3 * abs(math.sin((t - jo) * 5.6)) * ez(t, jo - 0.1, jo) * (1 - ez(t, pl - 0.35, pl - 0.1))
                pose(me, f, (-4.0 * 0 - 0.2, 0.6 * h_ - 0.6, hopz), FY, walk(t, 12, 0.25), (0.2 + 2.2 * ez(t, jo - 0.1, jo), 0.2 + 2.2 * ez(t, jo - 0.1, jo)), head=(-0.2 * h_, 0, 0.3 * math.sin(t * 5) * (1 - h_)), mouth=1 + 2 * h_)
            else:
                k = (t - pl - 0.11) / 0.24
                i = int(max(0, min(3, math.floor(k))))
                u = min(1, max(0, k - i))
                a_ = Vector((-0.2, 0, 0)).lerp(way[0], ez(t, pl, pl + 0.16)) if k < 0 else way[i]
                b_ = way[i + 1]
                p = a_.lerp(b_, u) + Vector((0, 0, 1.3 * 4 * u * (1 - u)))
                end_ = ez(t, pl + 1.1, pl + 1.3)
                pose(me, f, p, math.radians(75) * (1 - end_) + math.radians(28) * end_, walk(t, 22, 0.9) * (1 - end_), (0.5 + 2 * end_ * abs(math.sin(t * 7)), 0.5 + 2 * end_ * abs(math.sin(t * 7))), mouth=3)

    elif SITE == "lag":
        l0, an, sm = at("lag") - 0.05, at("anchor") - 0.1, at("smooth") - 0.1
        span[:] = [at("mistake", 3) - 0.4, at("mistake", 4)]
        CAM.update(d=25, el=19, tgt=(0, 0, 1.7))
        island(13, 8.4)
        hit = an + 0.34
        Q_ = lambda t: t if (t < l0 or t > hit) else l0 + math.floor((t - l0) / 0.2) * 0.2
        # castle as target, a wobbling heap before
        tgt = []
        for lv in range(4):
            for k in range(6 if lv < 2 else 4 if lv == 2 else 2):
                tgt.append(((k - (5 if lv < 2 else 3 if lv == 2 else 1) / 2) * 1.05, 1.2, 0.5 + lv * 1.0))
        for sx in (-1, 1):
            for lv in range(5):
                tgt.append((sx * 3.7, 1.2, 0.5 + lv))
        cols = [CREAM_, "#f5d9a8", CORAL_, "#ffd9c9"]
        for i, p in enumerate(tgt):
            o = box((1.0, 1.0, 1.0), p, mat(cols[(i * 7) % 4], 0.65), None, 0.07)
            r = random.Random(i)
            h0 = Vector((r.uniform(-4.4, 4.4), r.uniform(-0.6, 2.6), r.uniform(0.5, 3.8)))
            ro = (r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-1.5, 1.5))
            for f in fs:
                t = T(f)
                q = Q_(t)
                r2 = random.Random(i * 1000 + int(q * 5))
                j = 0.38 * ez(t, l0 - 0.1, l0 + 0.1)
                lag = h0 + Vector((r2.uniform(-j, j), r2.uniform(-j, j), r2.uniform(-j, j)))
                u = back(min(1, max(0, (t - hit - 0.012 * (i % 12)) / 0.34)), 1.3) if t > hit else 0
                K(o, f, lag.lerp(Vector(p), u), tuple((a + r2.uniform(-j, j)) * (1 - u) for a in ro), min(1, pop(t, span[0] - 0.4 + 0.01 * i, 0.3)))
        A = empty("anchor", (0, 0, 0))
        AM = mat("#2f3a56", 0.35)
        cyl(0.2, 2.6, (0, 0, 1.7), AM, A, bevel=0.05)
        box((1.7, 0.34, 0.34), (0, 0, 2.55), AM, A, 0.08)
        for k in range(12):
            a = math.pi + math.pi * k / 11
            o = box((0.52, 0.4, 0.42), (1.45 * math.cos(a), 0, 1.55 + 1.35 * math.sin(a)), AM, A, 0.08)
            o.rotation_euler = (0, -a + math.pi / 2, 0)
        for sx in (-1, 1):
            prism([(-0.42, 0), (0.42, 0), (0, 0.75)], 0.4, (sx * 1.45, 0, 1.5), AM, A, 0.06)
        for k in range(10):
            a = math.tau * k / 10
            o = box((0.3, 0.3, 0.22), (0.4 * math.cos(a), 0, 3.35 + 0.4 * math.sin(a)), AM, A, 0.06)
            o.rotation_euler = (0, -a + math.pi / 2, 0)
        for f in fs:
            t = T(f)
            away = ez(t, sm - 0.35, sm)
            K(A, f, (0, -1.5, fall(t, an, 14, 0.34) + 9 * away * away), (0, 0.12 * math.sin((t - hit) * 18) * math.exp(-max(0, t - hit) * 5) * (t > hit), 0.3), 1.45 if t > an - 0.1 else 0)
        smoke((0, -1.5, 0.3), hit, 12, spread=3)
        for i in range(5):
            d = guy(i)
            for f in fs:
                t = T(f)
                q = Q_(t)
                sp_ = q * 1.6 if t < hit else Q_(hit - 0.01) * 1.6 + (t - hit) * 2.6
                a = sp_ + i * math.tau / 5
                p = Vector((4.9 * math.cos(a), -1.0 + 2.3 * math.sin(a) - 0.2, 0))
                smth = ez(t, sm - 0.1, sm + 0.1)
                pose(d, f, p + Vector((0, 0, (0.1 + 0.5 * smth) * abs(math.sin((q if t < hit else t) * 9 + i)))), a + math.pi, walk(q if t < hit else t, 15, 0.95), (0.3 + 2.2 * smth * (i % 2), 0.3 + 2.2 * smth * (i % 2)), tilt=(0, 0), mouth=1 + 2 * smth)

    elif SITE == "phone":
        pc, ph, th, mv, pr = at("tested") - 0.35, at("phone") - 0.3, at("thumb") - 0.15, at("simulator") - 0.05, at("move") - 0.02
        span[:] = [at("mistake", 4) - 0.4, at("mistake", 5)]
        CAM.update(d=24, el=11, tgt=(0, 0, 2.2), az=(-9, 7))
        island(13, 7)
        SCR = dict(sky="#8fd0ff", ground="#5cc264")

        def screen(w, h, parent, rad=0.0):
            """a small level behind glass: returns (figure, button)"""
            if rad:
                pts = rr(w, h, rad)
                prism(pts, 0.1, (0, -0.06, 0), mat(SCR["sky"], 0.5, 0.75), parent, 0.01)
                cut = -h * 0.26
                prism([(w / 2, cut), (-w / 2, cut)] + pts[18:36], 0.16, (0, -0.08, 0), mat(SCR["ground"], 0.6, 0.35), parent, 0.01)
            else:
                box((w, 0.1, h), (0, 0, 0), mat(SCR["sky"], 0.5, 0.75), parent, 0.02)
                box((w, 0.16, h * 0.24), (0, -0.02, -h * 0.38), mat(SCR["ground"], 0.6, 0.35), parent, 0.02)
            for x, z, k in ((-0.3, 0.3, 1.0), (0.18, 0.36, 0.8)):
                box((w * 0.16 * k, 0.12, h * 0.08), (w * x, -0.05, h * z), mat("#ffffff", 0.6, 0.8), parent, 0.05)
            ob = box((h * 0.17, 0.3, h * 0.26), (w * 0.05, -0.12, -h * 0.14), mat(CORAL_, 0.5, 0.2), parent, 0.04)
            g = guy(0, parent)
            return g, ob

        mon = empty("pc", (0, 0.6, 0))
        box((6.6, 0.45, 4.1), (0, 0, 3.4), mat("#252a36", 0.35), mon, 0.14)
        box((0.9, 0.4, 1.2), (0, 0.1, 0.9), mat("#3a4152", 0.4), mon, 0.05)
        box((3.0, 1.7, 0.2), (0, 0, 0.12), mat("#3a4152", 0.4), mon, 0.06)
        s1 = empty("s1", (0, -0.26, 3.4), mon)
        g1, _ = screen(6.1, 3.6, s1)
        box((3.4, 1.1, 0.22), (-0.6, -2.0, 0.12), mat("#e8ecf1", 0.5), mon, 0.06)
        for r_ in range(3):
            for k in range(9):
                box((0.28, 0.24, 0.12), (-2.0 + 0.35 * k, -2.32 + 0.32 * r_, 0.28), mat("#ffffff" if (r_, k) != (1, 3) else LIME_, 0.5), mon, 0.04)
        box((0.6, 0.9, 0.26), (1.9, -2.0, 0.14), mat("#e8ecf1", 0.5), mon, 0.12)
        W_, H_ = 9.6, 4.7
        P_ = empty("phone", (0, 0, 0))

        def rr(w, h, rad):
            """rounded rectangle outline"""
            o_ = []
            for cx, cz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
                for k in range(9):
                    a = math.radians(a0 + 90 * k / 8)
                    o_.append((cx * (w / 2 - rad) + rad * math.cos(a), cz * (h / 2 - rad) + rad * math.sin(a)))
            return o_

        prism(rr(W_, H_, 0.75), 0.55, (0, 0, 0), mat("#c9ced8", 0.25), P_, 0.1)
        prism(rr(W_ - 0.14, H_ - 0.14, 0.7), 0.2, (0, -0.22, 0), mat("#14171f", 0.2), P_, 0.03)
        for x_ in (-2.6, -1.6, 2.4):
            box((0.8, 0.22, 0.14), (x_, 0, H_ / 2 + 0.04), mat("#aab1bf", 0.3), P_, 0.04)
        prism(rr(0.36, 1.2, 0.17), 0.1, (-W_ / 2 + 0.72, -0.4, 0), mat("#14171f", 0.2), P_, 0.02)
        s2 = empty("s2", (0, -0.27, 0), P_)
        g2, ob = screen(W_ - 0.55, H_ - 0.5, s2, 0.52)
        btn = empty("btn", (0, 0, 0), s2)
        RB, LB = empty("rb", (0, 0, 0), btn), empty("lb", (0, 0, 0), btn)
        cyl(0.72, 0.3, (0, 0, 0), mat(RED_, 0.4), RB, (math.pi / 2, 0, 0), bevel=0.08)
        cyl(0.72, 0.3, (0, 0, 0), mat(LIME_, 0.4, 0.3), LB, (math.pi / 2, 0, 0), bevel=0.08)
        for q in (RB, LB):
            prism([(-0.36, -0.12), (0.36, -0.12), (0, 0.36)], 0.12, (0, -0.2, 0), mat("#ffffff", 0.4, 0.4), q, 0.03)
        # thumb: a big rounded finger with a nail
        TH = empty("thumb")
        SKN = mat("#f3bd92", 0.55)
        cyl(0.85, 4.6, (0, 0, -2.3), SKN, TH, bevel=0.1, r2=0.78)
        ball(0.8, (0, 0, 0), SKN, TH, (1, 0.9, 1.15))
        ball(0.5, (0, 0.62, 0.22), mat("#ffe3d2", 0.3), TH, (1, 0.4, 1.2))
        for f in fs:
            t = T(f)
            go = ez(t, ph, ph + 0.3)
            K(mon, f, (0, 0.6, 0), (0, 0, 2.4 * go), (1 - go) * pop(t, span[0] - 0.4, 0.3))
            k_ = pop(t, ph + 0.12, 0.42, 1.4)
            K(P_, f, (0, -0.2, 2.9 + 0.08 * math.sin(t * 3)), (-0.1, 0, -2.2 * (1 - ez(t, ph + 0.1, ph + 0.5))), k_)
            # button: under the thumb, then it glides to the free side
            u = ez(t, mv, mv + 0.36)
            hitp = math.exp(-abs(t - pr - 0.1) * 14)
            K(btn, f, (3.2 - 5.9 * u + 0.0, -0.16, -1.05 + 0.5 * 4 * u * (1 - u)), None, (1 + 0.25 * math.sin(u * math.pi)) * (1 - 0.18 * hitp))
            K(RB, f, s=1 if u < 0.5 else 0)
            K(LB, f, s=1 if u >= 0.5 else 0)
            tin = ez(t, th, th + 0.22)
            wig = 0.14 * math.sin(t * 16) * (t > th + 0.3) * (1 - ez(t, mv - 0.1, mv))
            K(TH, f, (3.9 + 3.2 * (1 - tin) + wig, -1.55, 1.75 - 2.6 * (1 - tin)), (0.12, 0.62, 0), 1 if t > th - 0.05 else 0)
            # player on both screens: jumps on the PC, stuck on the phone until the button is free
            j1 = max(0, math.sin(t * 5.5))
            pose(g1, f, (-1.2 + 0.0, -0.4, -0.95 + 0.9 * j1), FY, walk(t, 14, 0.7), (0.4, 0.4), s=0.44, mouth=2)
            v = (t - pr - 0.05) / 0.42
            ju = min(1, max(0, v))
            run_ = t < pr
            pose(g2, f, (-0.62 + 2.1 * ju + 0.06 * math.sin(t * 20) * run_, -0.45 - 0.5 * math.sin(ju * math.pi), -1.12 + 1.75 * 4 * ju * (1 - ju)), math.radians(70), walk(t, 17, 0.9), (0.4 + 2 * (0 < ju < 1), 0.4 + 2 * (0 < ju < 1)), s=0.56, mouth=3)

    elif SITE == "save":
        n0, w0, no, sv, ev = at("nothing") - 0.05, at("where"), at("coming") - 0.1, at("save", 2) - 0.1, at("every", 2) - 0.1
        span[:] = [at("mistake", 5) - 0.5, at("fix")]
        CAM.update(d=24, el=16, tgt=(0, 0, 1.6))
        island(13, 8)
        tree(-5.5, 2.8, 0.85, None, 2)
        me = guy(0)
        pile = []
        r = random.Random(5)
        for i in range(46):
            lv = 0 if i < 24 else 1 if i < 38 else 2
            R = (2.5, 1.7, 0.9)[lv]
            a, q = r.uniform(0, math.tau), math.sqrt(r.random()) * R
            pile.append((q * math.cos(a), 0.3 + q * 0.75 * math.sin(a), 0.14 + 0.32 * lv + r.uniform(0, 0.2)))
        for i, p in enumerate(pile):
            g = coin(p, None, 0.46)
            g0 = (r.uniform(1.1, 2.0), r.uniform(-0.3, 0.3), r.uniform(0, 3))
            t0 = n0 + 0.006 * i
            for f in fs:
                t = T(f)
                v = max(0, t - t0)
                K(g, f, (p[0] * (1 + 0.5 * v), p[1], p[2] + 1.6 * v), (g0[0] + v * 8, g0[1], g0[2]), pop(t, span[0] - 0.4, 0.3) * (1 - ez(v, 0.05, 0.3)))
        cr = empty("crown", (0, 0, 0))
        cyl(0.42, 0.3, (0, 0, 0), mat(GOLD_, 0.25, 0.2), cr, bevel=0.03)
        for k in range(5):
            a = math.tau * k / 5
            cyl(0.13, 0.34, (0.34 * math.cos(a), 0.34 * math.sin(a), 0.28), mat(GOLD_, 0.25, 0.2), cr, r2=0.01, bevel=0.0)
        for f in fs:
            t = T(f)
            gone = ez(t, n0, n0 + 0.25)
            z = 1.1 - 1.1 * ez(t, n0 + 0.1, n0 + 0.3)
            K(cr, f, (0, 0.3, z + 3.05 + 1.2 * gone + 0.1 * abs(math.sin(t * 6))), (0, 0, t), 1 - gone)
            if not jump_off(me, f, no, (0, 0.3, 0), (-6.3, -2.2, 0), math.radians(-68)):
                sad = ez(t, n0 + 0.3, n0 + 0.6)
                ang_ = ez(t, w0 - 0.35, w0 - 0.2) * (1 - ez(t, no - 0.5, no - 0.3))
                pose(me, f, (0, 0.3, z + 0.1 * abs(math.sin(t * 6)) * (1 - gone) + 0.7 * abs(math.sin(t * 9)) * ang_), FY, 0, (2.4 * (1 - gone) + 0.12 + 1.3 * ang_, 2.4 * (1 - gone) + 0.12 + 1.3 * ang_), head=(0.45 * sad * (1 - ang_), 0, 0.5 * math.sin(t * 6) * ang_), arm=(0.6 * ang_, 0.6 * ang_), mouth=3 if ang_ > 0.3 or gone < 0.5 else 1)
        # safe: the save
        V = empty("safe", (2.6, 0.9, 0))
        box((4.2, 2.4, 4.0), (0, 0, 2.15), mat("#6f7c96", 0.4), V, 0.2)
        for sx in (-1, 1):
            box((0.7, 1.6, 0.3), (sx * 1.4, 0, 0.12), mat("#3a4152", 0.5), V, 0.06)
        box((3.4, 0.3, 3.2), (0, -1.2, 2.15), mat("#8b99b5", 0.35), V, 0.14)
        dial = empty("dial", (0, -1.45, 2.15), V)
        cyl(1.12, 0.26, (0, 0, 0), mat(LIME_, 0.35, 0.15), dial, (math.pi / 2, 0, 0), bevel=0.06)
        cyl(0.92, 0.3, (0, 0, 0), mat("#ffffff", 0.4), dial, (math.pi / 2, 0, 0), bevel=0.04)
        hand = empty("hand", (0, -0.2, 0), dial)
        box((0.14, 0.1, 0.75), (0, 0, 0.32), mat("#0b1404", 0.4), hand, 0.04)
        box((0.14, 0.1, 0.5), (0.18, 0, 0), mat("#0b1404", 0.4), dial, 0.04).rotation_euler = (0, math.pi / 2, 0)
        for f in fs:
            t = T(f)
            sq = 0.06 * max(0, math.sin((t - sv - 0.5) * 21)) * ez(t, sv + 0.5, sv + 0.6)
            K(V, f, (2.6, 0.9, fall(t, sv, 14, 0.32)), None, (1 + sq, 1 + sq, 1 - sq) if t > sv - 0.1 else 0.0)
            K(hand, f, rot=(0, (t - sv) * 5 * ez(t, ev - 0.2, ev + 0.1) + 0.6, 0))
        smoke((2.6, -0.5, 0.3), sv + 0.32, 11, spread=2.6)
        two = guy(2)
        for f in fs:
            t = T(f)
            a = sv + 0.3
            u = ez(t, a, a + 0.4)
            cheer = ez(t, ev + 0.4, ev + 0.6)
            pose(two, f, (-3.4, -0.9, fall(t, a - 0.1, 14, 0.34) + 0.9 * abs(math.sin(t * 7)) * cheer), FY + 0.9 * (1 - cheer), 0, (0.2 + 2.4 * cheer, 0.5 + 2.4 * cheer), arm=(0, 1.3 * u * (1 - cheer)), s=1 if t > a - 0.15 else 0, mouth=1 + 2 * cheer)
        for i in range(13):  # coins fly from the player into the safe
            g = coin((0, 0, 0), None, 0.46)
            t0 = sv + 0.62 + 0.13 * i
            for f in fs:
                t = T(f)
                u = (t - t0) / 0.5
                on = 0 < u < 1
                uu = min(1, max(0, u))
                p = Vector((-2.8, -1.4, 1.8)).lerp(Vector((2.4, 0.3, 4.2)), uu) + Vector((0, 0, 2.0 * 4 * uu * (1 - uu)))
                K(g, f, p, (0, 0, t * 9 + i), (min(1, u * 5) * (1 - ez(u, 0.86, 1))) if on else 0.0)

    elif SITE == "vote":
        v0 = at("how", 2) - 0.2
        z0 = at("zero") - 0.05
        z5 = at("five", 4) + 0.1
        span[:] = [v0 - 0.2, v0 + 3.2]
        CAM.update(d=25.5, el=13, tgt=(0, 0, 1.75), az=(-5, 5))
        island(14.6, 6.4, None, "#5cc264")
        COLS = [LIME_, "#c6e03a", "#ffd02e", "#ff9d1f", "#ff6a2e", RED_]
        for i in range(6):
            x = (i - 2.5) * 2.25
            h = 4.3 - i * 0.5
            pod = empty("pod", (x, 0.2, 0))
            box((2.05, 2.2, h), (0, 0, h / 2), mat(COLS[i], 0.45), pod, 0.14)
            nn = empty("nn", (0, -1.15, h * 0.5), pod)
            text3d(str(i), min(1.7, h * 0.72), 0.1, mat("#0b1404", 0.5), nn, (0, 0, 0))
            d = guy([0, 6, 3, 7, 1, 5][i])
            s0 = z0 + (z5 - z0) * i / 5
            for f in fs:
                t = T(f)
                a = v0 + 0.06 * i
                p_ = pop(t, a, 0.4, 1.4)
                bump = math.exp(-((t - s0) / 0.09) ** 2)
                K(pod, f, (x, 0.2, 0.55 * bump), None, (1, 1, max(0.001, p_)))
                K(nn, f, s=1 + 0.5 * bump)
                sad = i / 5
                hop = abs(math.sin(t * 6.5 + i)) * (0.75 * (1 - sad))
                pose(d, f, (x, 0.2, h * p_ + 0.55 * bump + fall(t, a + 0.2, 13, 0.34) + hop), FY * 0.3, 0, ((2.6 * (1 - sad) + 0.12) * (1 if i < 3 else 0.3), (2.6 * (1 - sad) + 0.12) * (1 if i < 3 else 0.3)), head=(0.5 * max(0, sad - 0.4), 0, 0.35 * math.sin(t * 5 + i) * (i > 2)), s=1 if t > a + 0.15 else 0, mouth=3 if i < 2 else 1)

    elif SITE.startswith("stop_"):  # sites of the short "Stop scripting" live in their own file
        exec(compile(open(os.path.join(_H, "stop_scene.py")).read(), "stop_scene.py", "exec"), {**globals(), **locals()})

    camera()
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy, sun.angle, sun.color = 3.4, 0.09, (1, 0.95, 0.86)
    so = bpy.data.objects.new("sun", sun)
    sc.collection.objects.link(so)
    so.rotation_euler = Vector((-0.55, -0.75, 1.0)).to_track_quat("Z", "Y").to_euler()
    light("rim", (6, 10, 8), 6, 900, (0, 0, 1))
    global WORLD_KEYS
    WORLD_KEYS = [(1, (0.82, 0.9, 1.0, 1), 0.85)]
    sc.render.resolution_x, sc.render.resolution_y = 1080, 1600 if SITE == "stop_hook" else 1200
    cam_d.shift_y = 180 / 1080  # room above the island for things that drop in
    return [], {}
