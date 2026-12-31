"""Scenes of the short "Stop scripting Roblox games by hand", run inside scene_kill() of
kill_scene.py (all helpers and the camera come from there). Frame f = video time (f - 1) / 30.
  stop_hook  a wall of code whose lines fly off and become a pirate island
  stop_isle  the same island, built piece by piece while the idea is spoken
  stop_link  Claude, the switch of the Studio MCP server, Studio
  stop_door  a door that falls over once, then works
  stop_end   the finished island"""
SAND, SAND2, WOOD, WOOD2 = "#f7dc94", "#eec878", "#a86a3d", "#c98a55"


def swim(t, k=1.0, p=0.0):
    return 0.07 * k * math.sin(t * 2.2 + p)


def palm(x, y, z, k, a, lean=0.5, seed=0):
    """a(t) -> scale of the whole tree"""
    g = empty("palm", (x, y, z))
    px_, pz = 0.0, 0.0
    for i in range(6):
        cyl(0.24 - 0.018 * i, 0.62, (px_, 0, pz + 0.3), mat((WOOD, "#935a33")[i % 2], 0.8), g, (0, 0.16 * i * lean, 0), bevel=0.05, seg=20)
        px_ += 0.085 * i * lean
        pz += 0.54
    top = empty("top", (px_ + 0.1, 0, pz + 0.12), g)
    for i in range(7):
        r_ = empty("leaf", (0, 0, 0), top)
        r_.rotation_euler = (0, 0, i * math.tau / 7 + seed)
        c = mat(("#3da64c", "#56bd58", "#2f8f45")[i % 3], 0.7)
        for j, (x_, z_, ry, l) in enumerate(((0.5, 0.08, 0.12, 1.05), (1.35, -0.2, 0.55, 0.95), (1.95, -0.78, 1.05, 0.7))):
            box((l, 0.62 - 0.12 * j, 0.13), (x_, 0, z_), c, r_, 0.05).rotation_euler = (0, ry, 0)
    for i in range(3):
        ball(0.17, (0.2 * math.cos(i * 2.1), 0.2 * math.sin(i * 2.1), -0.18), mat("#6d4327", 0.6), top)
    for f in fs:
        t = T(f)
        K(g, f, rot=(0, 0.03 * math.sin(t * 2 + seed), seed), s=k * a(t))
        K(top, f, rot=(0.05 * math.sin(t * 2.6 + seed), 0.06 * math.sin(t * 2.1 + seed), 0))
    return g


def chest():
    """treasure chest with legs; returns the parts that move"""
    g = empty("chest")
    b = empty("cb", (0, 0, 0.62), g)
    W_, G_ = mat("#9c5a30", 0.55), mat("#ffc21f", 0.28, 0.2)
    box((1.7, 1.15, 0.85), (0, 0, 0.42), W_, b, 0.08)
    for x in (-0.62, 0.62):
        box((0.2, 1.23, 0.92), (x, 0, 0.42), G_, b, 0.04)
    box((1.55, 1.0, 0.16), (0, 0, 0.86), mat("#ffd23d", 0.25, 0.5), b, 0.05)
    r = random.Random(3)
    for i in range(9):
        cyl(0.2, 0.09, (r.uniform(-0.6, 0.6), r.uniform(-0.35, 0.35), 0.96 + r.uniform(0, 0.12)), G_, b, (r.uniform(-0.8, 0.8), r.uniform(-0.8, 0.8), 0), bevel=0.02, seg=20)
    lid = empty("lid", (0, 0.55, 0.88), b)
    box((1.74, 1.2, 0.32), (0, -0.55, 0.16), W_, lid, 0.08)
    box((1.74, 0.86, 0.26), (0, -0.55, 0.4), W_, lid, 0.12)
    for x in (-0.62, 0.62):
        box((0.2, 1.26, 0.36), (x, -0.55, 0.17), G_, lid, 0.05)
        box((0.2, 0.92, 0.3), (x, -0.55, 0.42), G_, lid, 0.08)
    for x in (-0.3, 0.3):
        ball(0.26, (x, -1.12, 0.3), mat("#ffffff", 0.25), lid, (1, 0.6, 1.1))
        ball(0.12, (x + 0.03, -1.27, 0.28), mat("#17131a", 0.3), lid, (1, 0.6, 1.2))
    legs = []
    for sx in (-1, 1):
        l = empty("leg", (sx * 0.42, 0, 0.66), g)
        box((0.3, 0.32, 0.5), (0, 0, -0.24), mat("#2a3350", 0.6), l, 0.05)
        box((0.4, 0.62, 0.24), (0, -0.1, -0.54), mat(RED_, 0.45), l, 0.08)
        legs.append(l)
    return g, b, lid, legs


def pirate_guy(i):
    d = guy(0, None, (CREAM_, "#4aa3ff")[i % 2], "#2b2430", SKINS[i % 3])
    H_ = mat("#1d1f2b", 0.55)
    box((1.5, 0.5, 0.42), (0, 0.0, 1.06), H_, d["head"], 0.14)
    box((0.86, 0.62, 0.62), (0, 0.04, 1.2), H_, d["head"], 0.16)
    ball(0.13, (0, -0.32, 1.22), mat("#ffffff", 0.4), d["head"], (1, 0.5, 1))
    cyl(0.17, 0.1, (0.19, -0.43, 0.44), H_, d["head"], (math.pi / 2, 0, 0), bevel=0.02, seg=20)
    return d


def pirates(tm):
    """tm: base, dig (chest pops), run, palms, ship, crew, shop -> times of appearance; run speed keeps going"""
    w = empty("world")
    for c, sz, z, b_ in (("#2fb4ea", (14.4, 8.8, 0.9), -0.62, 0.22), ("#1f8fd0", (13.2, 7.8, 0.9), -1.45, 0.2), ("#1a74b4", (9.8, 5.6, 0.8), -2.2, 0.2), ("#165f97", (5.6, 3.2, 0.7), -2.85, 0.2)):
        box(sz, (0, 0, z), mat(c, 0.22), w, b_)
    foam = box((10.5, 6.5, 0.1), (0, -0.1, -0.15), mat("#e9fbff", 0.4), w, 0.05)
    sand = empty("sand", (0, 0, 0))
    box((9.8, 5.8, 0.8), (0, -0.1, -0.14), mat(SAND, 0.9), sand, 0.2)
    box((3.9, 1.7, 0.7), (0, 0.35, 0.5), mat(SAND2, 0.9), sand, 0.16)
    for f in fs:
        t = T(f)
        p = pop(t, tm["base"], 0.45, 1.3)
        K(w, f, (0, 0, -3 * (1 - p)), None, p)
        K(foam, f, s=(1 + 0.02 * math.sin(t * 2.4), 1 + 0.035 * math.sin(t * 2.4), 1))
        K(sand, f, s=pop(t, tm["base"] + 0.14, 0.42, 1.5))
    G0 = 0.26
    for i, (x, y, z, k, l, sd) in enumerate(((-0.9, 0.6, 0.8, 1.05, 0.6, 0.0), (1.0, 0.35, 0.8, 0.82, 0.9, 2.6), (3.9, 2.0, G0, 0.8, 0.7, 0.4))):
        palm(x, y, z, k, lambda t, i=i: pop(t, tm["palms"] + 0.1 * i, 0.42, 1.8), l, sd)
    for i, (x, y, k) in enumerate(((-3.6, 2.2, 0.8), (-4.2, 1.6, 0.5), (4.5, -2.0, 0.5))):
        o = box((1.1, 0.9, 0.9), (x, y, G0 + 0.2), mat(("#9aa3b2", "#b5bcc8", "#a7afbd")[i], 0.8), None, 0.2)
        for f in fs:
            K(o, f, s=k * pop(T(f), tm["palms"] + 0.2 + 0.07 * i, 0.35))
    # ship
    sh = empty("ship")
    prism([(-2.0, 1.25), (-1.4, 0), (1.3, 0), (2.2, 1.35)], 1.7, (0, 0, 0), mat("#7d4726", 0.6), sh, 0.12)
    prism([(-2.05, 1.25), (-1.86, 0.86), (1.93, 0.92), (2.24, 1.35)], 1.8, (0, 0, 0), mat(GOLD_, 0.4), sh, 0.05)
    cyl(0.1, 4.0, (0, 0, 2.6), mat(WOOD2, 0.7), sh)
    box((2.4, 0.12, 1.9), (0, -0.16, 3.1), mat("#ffffff", 0.7), sh, 0.06)
    ball(0.42, (0, -0.24, 3.25), mat("#1d1f2b", 0.6), sh, (1, 0.25, 0.95))
    for x in (-0.15, 0.15):
        ball(0.11, (x, -0.34, 3.28), mat("#ffffff", 0.6), sh, (1, 0.3, 1.2))
    box((0.36, 0.1, 0.24), (0, -0.26, 2.86), mat("#1d1f2b", 0.6), sh, 0.05)
    fl = empty("fl", (0, 0, 4.4), sh)
    box((0.95, 0.07, 0.55), (0.5, 0, 0), mat(RED_, 0.6), fl, 0.03)
    for f in fs:
        t = T(f)
        u = out3(min(1, max(0, (t - tm["ship"]) / 0.8)))
        K(sh, f, (4.9 + 2.6 * (1 - u), 3.3, -0.42 + 0.12 * math.sin(t * 2.2)), (0.03 * math.sin(t * 1.7), 0.05 * math.sin(t * 2.0), -0.22), 0.95 * pop(t, tm["ship"], 0.4, 1.2))
        K(fl, f, rot=(0, 0, 0.35 * math.sin(t * 6)))
    # shop on its own dock
    st = empty("stall", (-5.55, -2.35, 0))
    box((3.0, 2.3, 0.3), (0, 0, 0.0), mat(WOOD2, 0.8), st, 0.05)
    for k in range(1, 5):
        box((0.05, 2.32, 0.31), (-1.5 + 0.6 * k, 0, 0.01), mat("#8a5a33", 0.9), st, 0.005)
    box((2.3, 0.9, 0.95), (0, 0.1, 0.62), mat(WOOD, 0.7), st, 0.06)
    for sx in (-1, 1):
        box((0.15, 0.15, 2.7), (sx * 1.1, -0.2, 1.5), mat("#ffffff", 0.5), st, 0.03)
    for k in range(6):
        box((0.42, 1.7, 0.2), (-1.05 + 0.42 * k, 0.05, 2.85), mat((RED_, "#ffffff")[k % 2], 0.6), st, 0.05).rotation_euler = (0.28, 0, 0)
    box((2.3, 0.14, 0.62), (0, -0.42, 0.66), mat(LIME_, 0.45), st, 0.08)
    text3d("SHOP", 0.56, 0.05, mat("#0b1404", 0.5), st, (0, -0.52, 0.66))
    ball(0.24, (-0.6, 0, 1.33), mat("#b06bff", 0.3), st)
    prism([(0, 0), (0.3, 0.34), (0, 0.68), (-0.3, 0.34)], 0.22, (0.1, 0, 1.12), mat("#3d8bff", 0.25), st, 0.04)
    cyl(0.24, 0.12, (0.7, -0.05, 1.33), mat(GOLD_, 0.3), st, (math.pi / 2, 0, 0))
    for f in fs:
        t = T(f)
        K(st, f, (-5.55, -2.35, 0.1 + fall(t, tm["shop"], 9, 0.34)), None, 1 if t > tm["shop"] - 0.05 else 0)
    # the treasure runs away, the crew runs after it
    A_, B_, w0 = 4.05, 2.25, -math.pi / 2 - 0.15

    def track(t, lag=0.0):
        a = w0 + 2.05 * max(0, t - tm["run"]) - lag
        p = Vector((A_ * math.cos(a), -0.1 + B_ * math.sin(a), G0))
        v = Vector((-A_ * math.sin(a), B_ * math.cos(a), 0))
        return p, math.atan2(v.x, -v.y)

    g, b, lid, legs = chest()
    for f in fs:
        t = T(f)
        p, yaw = track(t)
        go = ez(t, tm["run"] - 0.05, tm["run"] + 0.2)
        up_ = pop(t, tm["dig"], 0.4, 2.2)
        hop = abs(math.sin(t * 13)) * 0.42 * go
        K(g, f, p + Vector((0, 0, hop - 0.9 * (1 - min(1, up_)))), (0.16 * go, 0, (yaw + math.tau) % math.tau * go if go < 1 else yaw), 1.12 * up_)
        K(b, f, rot=(0, 0.09 * math.sin(t * 13), 0))
        K(lid, f, rot=(-0.22 - 0.3 * abs(math.sin(t * 13)) * go - 0.75 * pulse_(t, tm["dig"] + 0.1), 0, 0))
        for k, sx in enumerate((-1, 1)):
            K(legs[k], f, rot=(1.05 * math.sin(t * 13) * sx * go, 0, 0))
    for i in range(2):
        d = pirate_guy(i)
        a = tm["crew"] + 0.12 * i
        for f in fs:
            t = T(f)
            p, yaw = track(t, 0.85 + 0.5 * i)
            pose(d, f, p + Vector((0, 0, fall(t, a, 9, 0.3) * (t < a + 0.3) + 0.22 * abs(math.sin(t * 10 + i)))), yaw, walk(t + i * 0.2, 18, 1.0), (0.2, 0.2), s=0.92 if t > a - 0.05 else 0, tilt=(0, 0), arm=(1.35 + 0.2 * math.sin(t * 12), 1.35 - 0.2 * math.sin(t * 12)), mouth=3)
    smoke((-0.6, -2.4, 0.4), tm["dig"], 9, SAND2, 0.32, 1.5)


def pulse_(t, a, w=0.16):
    return math.exp(-((t - a) / w) ** 2)


FULL = dict(base=-9, dig=-9, run=-9, palms=-9, ship=-9, crew=-9, shop=-9)



# ---------------------------------------------------------------- title in the look of a game logo
NAVY = "#141a33"


def grad(c0, c1):
    """glossy material, c0 at the foot and c1 at the top of every letter"""
    m = bpy.data.materials.new("grad")
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Roughness"].default_value = 0.28
    tc, sep, rmp = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeSeparateXYZ"), nt.nodes.new("ShaderNodeValToRGB")
    rmp.color_ramp.elements[0].position, rmp.color_ramp.elements[1].position = 0.18, 0.85
    rmp.color_ramp.elements[0].color, rmp.color_ramp.elements[1].color = (*srgb(c0), 1), (*srgb(c1), 1)
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    nt.links.new(sep.outputs["Y"], rmp.inputs[0])
    nt.links.new(rmp.outputs[0], p.inputs["Base Color"])
    nt.links.new(rmp.outputs[0], p.inputs["Emission Color"])
    p.inputs["Emission Strength"].default_value = 0.22
    return m


def glyph(txt, size, depth, m, parent, z, offset=0.0, bev=0.02):
    c = bpy.data.curves.new(txt, "FONT")
    c.font = bpy.data.fonts.load(os.path.join(_H, "toy.ttf"), check_existing=True)
    c.body, c.size, c.extrude, c.bevel_depth, c.offset, c.bevel_resolution = txt, size, depth, size * bev, size * offset, 3
    c.align_x, c.align_y = "CENTER", "BOTTOM_BASELINE"
    c.materials.append(m)
    o = bpy.data.objects.new(txt, c)
    sc.collection.objects.link(o)
    o.parent, o.location = parent, (0, 0, z)
    return o


def advance(txt, size):
    o = glyph(txt, size, 0, mat(NAVY), None, 0, 0, 0)
    bpy.context.view_layer.update()
    w = o.dimensions.x
    bpy.data.objects.remove(o)
    return w


def logo(line, py, cap, colors, beats, rots, arc=0.0, track=0.03, D_=15.0, line_=0.062, lift=1.0):
    """one line of letters fixed to the camera. py: baseline in picture pixels, cap: letter height in pixels,
    beats: time each letter hops (its word is spoken), arc: pixels the outer letters sit lower"""
    U = 0.72 * D_ / 1080  # units per pixel at distance D_
    size = cap * U / 0.70
    face, dark = grad(*colors), mat(NAVY, 0.35)
    hh = advance("HH", size)
    xs, x = [], 0.0
    for ch in line:
        w = size * 0.24 if ch == " " else advance("H" + ch + "H", size) - hh + size * track
        xs.append(x + w / 2)
        x += w
    ys = (RY / 2 - py) / 1080 + 180 / 1080
    for i, ch in enumerate(line):
        if ch == " ":
            continue
        k = (xs[i] - x / 2) / (x / 2)
        home = Vector((xs[i] - x / 2, ys * 0.72 * D_ - arc * U * k * k, -D_))
        g = empty("lt", home, cam)
        glyph(ch, size, 0.30 * size, dark, g, -0.32 * size, line_, 0.03)
        glyph(ch, size, 0.06 * size, face, g, 0.10 * size, 0.0, 0.028)
        rz = math.radians(rots[i % len(rots)] - 5 * k * (arc > 0))
        for f in fs:
            t = T(f)
            v = t - beats[i]
            h = max(0.0, math.sin(min(1, max(0, v / 0.34)) * math.pi))
            sq = 0.10 * math.exp(-max(0, v - 0.34) * 13) * math.cos((v - 0.34) * 26) * (v > 0.34)
            K(g, f, home + Vector((0, 0.15 * size * h * lift, 0.25 * size * h * lift + 0.02 * math.sin(t * 2.4 + i))), (0.28 * h * lift + 0.02 * math.sin(t * 2 + i), 0.05 * math.sin(t * 1.7 + i * 0.7), rz * (1 + 0.6 * h)), (1 + sq + 0.05 * h, 1 - sq + 0.05 * h, 1))


if SITE == "stop_hook":
    RY = 1600
    r0 = at("roblox") - 0.1
    span[:] = [0.0, 4.2]
    CAM.update(d=25, el=24, tgt=(0, 0, 1.5), az=(-6, 5))
    hop = lambda word, n, d=0.035: [at(word) - 0.1 + d * i for i in range(n)]
    logo("STOP", 285, 196, ("#ff2a2a", "#ff8a3d"), hop("stop", 4, 0.045), (-7, 4, -4, 7), track=0.05, lift=0.4)
    logo("SCRIPTING", 456, 130, ("#ffa800", "#ffe94d"), hop("scripting", 9), (-3, 2, -2, 3), arc=12)
    logo("ROBLOX GAMES BY HAND", 556, 56, ("#cfe0ff", "#ffffff"), hop("roblox", 6) + [0] + hop("games", 5) + [0] + hop("by", 2) + [0] + hop("hand", 4), (0,), track=0.06, line_=0.1)
    pirates(dict(base=r0 + 0.16, dig=r0 + 0.72, run=r0 + 0.95, palms=r0 + 0.5, ship=r0 + 0.56, crew=r0 + 1.05, shop=r0 + 0.8))
    # a keyboard as big as a level; a player hammers on it by hand (well, by foot)
    kb = empty("kb", (0, 0, 0))
    kb.rotation_euler = (0.16, 0, 0)
    box((13.6, 6.1, 0.9), (0, 0.1, -0.35), mat("#2a3150", 0.4), kb, 0.35, seg=6)
    box((13.0, 5.5, 0.2), (0, 0.1, 0.1), mat("#1b2138", 0.6), kb, 0.1)
    rows = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"]
    CAPS_ = ["#ffffff", "#ffffff", "#eef2fb", "#ffffff"]
    HOT = {"R": RED_, "O": GOLD_, "W": LIME_, "S": LIME_, "D": LIME_, "A": LIME_, "P": BLUE_, "K": CORAL_, "M": "#b06bff"}
    r = random.Random(4)
    path = [(0, 2), (1, 6), (0, 6), (2, 3), (1, 1), (0, 4), (1, 5), (2, 5)]  # keys he jumps on
    TJ = 0.2
    keys_ = []
    for ri, row in enumerate(rows + [" "]):
        for ci, ch in enumerate(row):
            w_ = 6.4 if ch == " " else 1.14
            x = 0 if ch == " " else (ci - (len(row) - 1) / 2) * 1.27
            y = 2.05 - 1.36 * ri
            keys_.append((ri, ci, ch, x, y, w_))
    for k, (ri, ci, ch, x, y, w_) in enumerate(keys_):
        g = empty("key", (0, 0, 0))
        hot = HOT.get(ch)
        box((w_, 1.2, 0.5), (0, 0, 0.1), mat(hot or "#c9d2e6", 0.4), g, 0.12, seg=4)
        box((w_ - 0.2, 0.98, 0.46), (0, 0.03, 0.26), mat(hot or CAPS_[k % 4], 0.35), g, 0.14, seg=5)
        if ch != " ":
            o = glyph(ch, 0.72, 0.02, mat("#ffffff" if hot else NAVY, 0.4), g, 0.5, 0, 0.005)
            o.location = (0, -0.24, 0.49)
        to = Vector((r.uniform(-4.4, 4.4), r.uniform(-2.0, 2.0), 0.4))
        a = r0 + 0.02 * abs(ci - 4) + 0.03 * ri
        top = r.uniform(3.0, 5.2)
        sp_ = (r.uniform(-4, 4), r.uniform(-5, 5), r.uniform(-3, 3))
        for f in fs:
            t = T(f)
            press = 0.0
            for j, q in enumerate(path):
                if q == (ri, ci):
                    v = t - TJ * j
                    press = max(press, math.exp(-(v / 0.05) ** 2) if v < 0 else math.exp(-v * 14))
            u = min(1, max(0, (t - a) / 0.72))
            q = u * u * (3 - 2 * u)
            home = Vector((x, y * math.cos(0.16), 0.32 + y * math.sin(0.16) - 0.22 * press))
            K(g, f, home.lerp(to, q) + Vector((0, 0, top * 4 * u * (1 - u) * 0.8)), (0.16 * (1 - q) + sp_[0] * q, sp_[1] * q, sp_[2] * q), ((1 - 0.35 * q) * (1 - (0.85 * ez(u, 0, 0.45) if ch == " " else 0)) * (1 - ez(u, 0.84, 1)), (1 - 0.35 * q) * (1 - ez(u, 0.84, 1)), (1 - 0.35 * q) * (1 - ez(u, 0.84, 1))))
    for f in fs:
        t = T(f)
        u = ez(t, r0 + 0.12, r0 + 0.5)
        K(kb, f, (0, 0, -2.0 * u), None, 1 - 0.98 * u)
    me = guy(0, None, "#3d8bff", "#8a3f22")
    pos = {(ri, ci): Vector((x, y, 0.86 + y * 0.16)) for ri, ci, ch, x, y, w_ in keys_}
    land_ = Vector((0.1, -0.15, 0.86))
    for f in fs:
        t = T(f)
        j = int(max(0, t / TJ))
        if t < r0 and j + 1 < len(path):
            u = t / TJ - j
            p0_, p1_ = pos[path[j]], pos[path[j + 1]]
            p = p0_.lerp(p1_, u) + Vector((0, 0, 1.5 * 4 * u * (1 - u)))
            pose(me, f, p, FY + 0.7 * math.copysign(1, p1_.x - p0_.x) * math.sin(u * math.pi), 0.9 * math.sin(u * math.pi) * (1 if j % 2 else -1), (1.2 + 1.2 * math.sin(u * math.pi),) * 2, s=1.05, mouth=3)
        else:
            u = min(1, max(0, (t - r0) / 0.95))
            st_ = pos[path[min(len(path) - 1, int(r0 / TJ))]]
            p = st_.lerp(land_, u) + Vector((0, 0, 4.2 * 4 * u * (1 - u)))
            joy = ez(t, r0 + 1.0, r0 + 1.15)
            pose(me, f, p + Vector((0, 0, 0.6 * abs(math.sin(t * 8)) * joy)), FY, walk(t, 20, 0.8) * (0 < u < 1), (2.5 + 0.25 * math.sin(t * 22),) * 2, s=1.05, mouth=3, tilt=(-math.tau * ez(u, 0.05, 0.9), 0))

elif SITE == "stop_isle":
    i0 = at("island") - 0.12
    span[:] = [i0, at("until") + 0.6]
    CAM.update(d=25, el=22, tgt=(0, 0, 1.5), az=(-6, 6))
    pirates(dict(base=i0, dig=at("treasure") - 0.05, run=at("runs") - 0.02, palms=at("map") - 0.12, ship=at("map") + 0.02, crew=at("scripts") - 0.08, shop=at("shop") - 0.3))

elif SITE == "stop_end":
    span[:] = [at("risebrick") - 0.4, 35.0]
    CAM.update(d=25, el=22, tgt=(0, 0, 1.5), az=(7, -6))
    pirates(FULL)

elif SITE == "stop_link":
    c0, s0, a0, m0, k0 = at("if") - 0.08, at("roblox", 2) - 0.1, at("assistant") - 0.1, at("turn") - 0.12, at("connect") - 0.02
    sw, pl = at("on", 2) + 0.12, at("claude", 2) - 0.02
    span[:] = [c0 - 0.3, at("then", 2)]
    CAM.update(d=24.5, el=7, tgt=(0, 0, 2.6), az=(-4, 4))
    X = 6.15
    # Claude
    cl = empty("cl")
    box((4.2, 0.9, 4.2), (0, 0, 0), mat("#efeae0", 0.5), cl, 0.4, seg=7)
    box((4.2, 0.35, 4.2), (0, 0.42, 0), mat("#d9d1c2", 0.5), cl, 0.17, seg=5)
    CC = mat("#d97757", 0.4)
    for i, l in enumerate((1.38, 1.22, 1.42, 1.25, 1.36, 1.2, 1.4, 1.28, 1.22, 1.4, 1.26)):
        a = i / 11 * math.tau + 0.12
        box((0.27, 0.42, l), (math.sin(a) * (l / 2 + 0.05), -0.52, math.cos(a) * (l / 2 + 0.05)), CC, cl, 0.125, seg=5).rotation_euler = (0, a, 0)
    cyl(0.4, 0.44, (0, -0.53, 0), CC, cl, (math.pi / 2, 0, 0), bevel=0.06, seg=64)
    # Studio: a dark tile with a tiny level on it
    su = empty("su")
    box((4.2, 0.9, 4.2), (0, 0, 0), mat("#2b3345", 0.45), su, 0.4, seg=7)
    box((4.2, 0.35, 4.2), (0, 0.42, 0), mat("#1d2332", 0.5), su, 0.17, seg=5)
    lv = empty("lv", (0, -0.55, -0.85), su)
    lv.rotation_euler = (0.42, 0, 0)
    lv.scale = (0.62,) * 3
    box((5.2, 2.6, 0.5), (0, 0, 0), mat("#5cc264", 0.7), lv, 0.12)
    house(-1.1, 0.35, 0.62, lv).location.z = 0.25
    tree(1.7, 0.6, 0.55, lv, 1).location.z = 0.25
    mini = guy(3, lv)
    # Assistant: speech bubble with a spark
    asb = empty("as")
    prism([(1.25 * math.copysign(abs(math.cos(q)) ** 0.5, math.cos(q)), 0.85 * math.copysign(abs(math.sin(q)) ** 0.5, math.sin(q))) for q in [math.tau * i / 40 for i in range(40)]], 0.4, (0, 0, 0), mat("#ffffff", 0.4), asb, 0.1)
    prism([(-0.75, -0.6), (-0.1, -0.7), (-0.85, -1.35)], 0.36, (0, 0, 0), mat("#ffffff", 0.4), asb, 0.06)
    sp4 = [(0.62 * (1 if i % 2 == 0 else 0.3) * math.cos(math.tau * i / 8), 0.62 * (1 if i % 2 == 0 else 0.3) * math.sin(math.tau * i / 8)) for i in range(8)]
    spark = empty("spark", (0, -0.26, 0), asb)
    prism(sp4, 0.16, (0, 0, 0), mat("#7a5cff", 0.35, 0.2), spark, 0.03)
    # the switch
    tg = empty("tg")
    OFFM, ONM = mat("#c9ced8", 0.4), mat(LIME_, 0.35, 0.15)

    def pill(w_, h_, d_, m, par, loc=(0, 0, 0)):
        pts = []
        for cx, a_ in ((w_ / 2 - h_ / 2, -90), (-(w_ / 2 - h_ / 2), 90)):
            pts += [(cx + h_ / 2 * math.cos(math.radians(a_ + 180 * i / 16)), h_ / 2 * math.sin(math.radians(a_ + 180 * i / 16))) for i in range(17)]
        return prism(pts, d_, loc, m, par, 0.1)

    pill(4.3, 2.3, 0.7, mat("#ffffff", 0.35), tg, (0, 0.2, 0))
    off_, on_ = empty("off", (0, 0, 0), tg), empty("onn", (0, 0, 0), tg)
    pill(3.9, 1.9, 0.7, OFFM, off_)
    pill(3.9, 1.9, 0.7, ONM, on_)
    kn = empty("kn", (0, -0.42, 0), tg)
    cyl(0.78, 0.5, (0, 0, 0), mat("#ffffff", 0.25), kn, (math.pi / 2, 0, 0), bevel=0.1, seg=64)
    # cables: Claude -> switch -> Studio
    CB = mat("#262b38", 0.5)
    cab = []
    for sx in (-1, 1):
        g = empty("cab")
        cyl(0.17, 3.2, (0, 0.35, 0), CB, g, (0, math.pi / 2, 0), bevel=0.02, seg=20)
        box((0.7, 0.62, 0.7), (-sx * 1.1, 0.35, 0), mat("#3a4152", 0.4), g, 0.14)
        cab.append(g)
    dots = []
    for i in range(6):
        dots.append(ball(0.2, (0, 0, 0), mat(LIME_, 0.3, 1.6)))
    ZC = 2.9
    for f in fs:
        t = T(f)
        mv = ez(t, s0, s0 + 0.5)
        hit = math.exp(-max(0, t - pl - 0.12) * 7) * (t > pl + 0.12)
        K(cl, f, (-X * mv, 0, ZC + 0.08 * math.sin(t * 2.1)), (0.06, 0, 0.32 * math.sin(t * 1.7) * (1 - 0.5 * mv) + 0.12 * mv), (1.5 - 0.5 * mv) * pop(t, c0, 0.42, 1.8) * (1 + 0.1 * hit))
        K(su, f, (X, 0, ZC + 0.08 * math.sin(t * 2.1 + 1)), (0.06, 0, -0.14 + 0.05 * math.sin(t * 1.9)), 1.0 * pop(t, s0 + 0.08, 0.42, 1.8) * (1 + 0.1 * hit))
        pose(mini, f, (0.55, -0.45, 0.25 + 0.5 * abs(math.sin(t * 7)) * ez(t, pl + 0.1, pl + 0.3)), FY, 0, (0.3 + 2.2 * ez(t, pl + 0.1, pl + 0.3),) * 2, s=0.62, mouth=2)
        K(asb, f, (X - 1.0, -1.2, ZC + 3.5 + 0.1 * math.sin(t * 3)), (0, 0, 0.1), 1.25 * pop(t, a0, 0.36, 2.0) * (1 - ez(t, m0 - 0.05, m0 + 0.2)))
        K(spark, f, rot=(0, 0.8 * math.sin(t * 3), 0), s=1 + 0.12 * math.sin(t * 9))
        o_ = back(min(1, max(0, (t - sw) / 0.28)), 1.4)
        K(tg, f, (0, -0.4, ZC + 0.06 * math.sin(t * 2.4)), (0.05, 0, 0.1 * math.sin(t * 1.5)), 1.22 * pop(t, m0 - 0.05, 0.4, 1.7) * (1 - 0.22 * ez(t, k0 - 0.2, k0 + 0.1)) * (1 + 0.07 * pulse_(t, sw + 0.2)))
        K(kn, f, (-0.98 + 1.96 * o_, -0.42, 0))
        K(off_, f, s=1 if t < sw + 0.1 else 0)
        K(on_, f, s=1 if t >= sw + 0.1 else 0)
        for i, sx in enumerate((-1, 1)):
            a = (pl - 0.12) if sx < 0 else k0
            u = ez(t, a, a + 0.24)
            K(cab[i], f, (sx * (3.2 + 1.6 * (1 - u)), 0.1, ZC), None, 1 if t > a else 0)
        for i, d_ in enumerate(dots):
            u = ((t - pl) * 0.95 + i / 6) % 1
            K(d_, f, (-4.0 + 8.0 * u, -0.05 if abs(-4.0 + 8.0 * u) > 2.35 else 0.9, ZC), None, ez(t, pl + 0.1, pl + 0.3))

elif SITE == "stop_door":
    w0, d0, wk, q0, no, br, go = at("ask") - 0.2, at("door") - 0.36, at("walk") - 0.35, at("wait"), at("nope") - 0.02, at("broke") - 0.12, at("there") - 0.02
    span[:] = [w0 - 0.3, at("risebrick", 1) + 0.2]
    CAM.update(d=21, el=14, tgt=(0, 0, 1.9), az=(-9, 5))
    island(12.4, 7.0)
    tree(-5.0, 2.2, 0.85, None, 1)
    tree(5.1, 2.3, 0.75, None, 2)
    H0 = empty("house", (1.0, 1.0, 0))
    H0.rotation_euler = (0, 0, -0.16)
    WA, RO = mat(CREAM_, 0.7), mat(CORAL_, 0.6)
    for sx in (-1, 1):
        box((1.7, 2.6, 3.7), (sx * 2.1, 1.2, 1.85), WA, H0, 0.08)
        box((0.95, 0.2, 0.95), (sx * 2.15, -0.12, 2.1), mat("#9ad8ff", 0.3, 0.3), H0, 0.04)
        box((1.15, 0.16, 0.16), (sx * 2.15, -0.14, 1.55), mat("#ffffff", 0.5), H0, 0.03)
    box((5.9, 2.6, 0.5), (0, 1.2, 3.6), WA, H0, 0.08)
    prism([(-3.5, 0), (3.5, 0), (0, 2.1)], 3.3, (0, 1.2, 3.8), RO, H0, 0.1)
    box((2.5, 0.2, 3.3), (0, 2.4, 1.65), mat("#ffe08a", 0.5, 0.9), H0, 0.03)
    FA = empty("fa", (0, -0.12, 0.04), H0)
    SW = empty("sw", (-1.2, 0, 0), FA)
    DM = mat("#c0632f", 0.5)
    box((2.4, 0.26, 3.3), (1.2, 0, 1.65), DM, SW, 0.06)
    for zz in (0.85, 2.35):
        box((1.75, 0.34, 1.15), (1.2, 0, zz), mat("#a85226", 0.55), SW, 0.06)
    ball(0.17, (2.12, -0.24, 1.55), mat(GOLD_, 0.25, 0.2), SW)
    hg = []
    for zz in (0.55, 2.75):
        h_ = empty("hg", (0.05, -0.16, zz), SW)
        box((0.75, 0.16, 0.3), (0.2, 0, 0), mat(LIME_, 0.35, 0.1), h_, 0.06)
        hg.append(h_)
    me = guy(0, None, "#3d8bff", "#8a3f22")
    P0, P1 = Vector((-3.6, -1.7, 0)), Vector((0.75, -1.35, 0))
    P2 = Vector((1.0, 1.0, 0))
    for f in fs:
        t = T(f)
        K(H0, f, s=pop(t, w0, 0.42, 1.4))
        fl_ = min(1, max(0, (t - no) / 0.34)) ** 2
        bounce = 0.09 * abs(math.sin((t - no - 0.34) * 15)) * math.exp(-(t - no - 0.34) * 6) if t > no + 0.34 else 0
        wob = 0.05 * math.sin((t - q0) * 22) * ez(t, no - 0.45, no - 0.1) * (t < no)
        rise = back(min(1, max(0, (t - br) / 0.42)), 1.2)
        ang = (math.radians(86) * (fl_ - bounce)) * (1 - rise)
        op = ez(t, go - 0.02, go + 0.38)
        K(FA, f, (0, -0.12, 0.04 + fall(t, d0, 11, 0.32) + 0.2 * fl_ * (1 - rise)), (ang, wob, 0), 1 if t > d0 - 0.05 else 0)
        K(SW, f, rot=(0, 0, 1.75 * op + 0.08 * math.sin((t - go) * 9) * math.exp(-max(0, t - go) * 4) * (t > go)))
        for i, h_ in enumerate(hg):
            K(h_, f, s=pop(t, br + 0.36 + 0.1 * i, 0.26, 2.4))
        # the player walks up, waits, gets flattened, tries again
        u = ez(t, wk, wk + 0.75)
        talk = abs(math.sin(t * 15)) * (q0 < t < no - 0.15)
        flat = ez(t, no + 0.27, no + 0.34) * (1 - ez(t, br + 0.12, br + 0.24))
        thru = ez(t, go + 0.3, go + 0.8)
        joy = ez(t, go + 0.8, go + 1.0)
        z = fall(t, w0 + 0.2, 12, 0.34)
        p = P0.lerp(P1, u).lerp(P2, thru)
        yaw = FY + (math.radians(100) - FY) * (0 < u < 1) + (math.radians(28) - FY) * (u >= 1) * (1 - thru)
        if br + 0.2 < t < go + 0.8:
            yaw = math.radians(28) + math.radians(150) * ez(t, go, go + 0.2) * (1 - ez(t, go + 0.72, go + 0.9))
        if t >= go + 0.8:
            yaw = math.radians(178) * (1 - ez(t, go + 0.72, go + 0.95)) - 0.1
        run_ = walk(t, 17, 0.9) if (0 < u < 1 or 0 < thru < 1) else 0
        cel = ez(t, br + 0.2, br + 0.3) * (1 - ez(t, br + 0.4, br + 0.55))
        pose(me, f, p + Vector((0, 0, z + 0.9 * cel + 0.45 * abs(math.sin(t * 9)) * joy + 0.03 * flat)), yaw, run_, (0.15 + 0.9 * talk * 0.5 + 1.35 * flat + 2.3 * joy, 0.15 + 0.7 * (q0 < t < no) + 1.35 * flat + 2.3 * joy), head=(0, 0.1 * talk, 0.35 * math.sin(t * 4) * (q0 < t < no)), s=(1 + 0.45 * flat, 1 + 0.45 * flat, max(0.06, 1 - 0.94 * flat)) if t > w0 + 0.15 else 0, mouth=1 + 2 * max(talk, joy))
    smoke((0.8, -1.8, 0.3), no + 0.32, 12, spread=2.6)
