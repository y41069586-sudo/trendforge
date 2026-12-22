"""Risebrick mascot, built from scratch (own geometry, no Roblox assets).
Run inside Blender: blender -b -P build.py -- out.blend
Hierarchy (Z up, faces -Y): root > torso > head_pivot > head, face, hair...
arms: shoulder_L / shoulder_R > arm > wrist > palm > finger pivots.
L/R = side of the screen (viewer), not the character's own side."""
import bpy, bmesh, math, sys, os
from mathutils import Vector, Matrix, Euler

HERE = os.path.dirname(os.path.abspath(__file__))
FACE0 = os.environ.get("FACE0", "")
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = argv[0] if argv else os.path.join(HERE, "mascot.blend")

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def mat(name, color, rough=0.5, sss=0.0, sheen=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Roughness"].default_value = rough
    if sss:
        p.inputs["Subsurface Weight"].default_value = sss
        p.inputs["Subsurface Radius"].default_value = (0.9, 0.45, 0.3)
        p.inputs["Subsurface Scale"].default_value = 0.05
    if sheen:
        p.inputs["Sheen Weight"].default_value = sheen
    if coat:
        p.inputs["Coat Weight"].default_value = coat
        p.inputs["Coat Roughness"].default_value = 0.25
    return m


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


M = {
    "skin": mat("skin", srgb("#f1b98a"), 0.42, sss=0.15, coat=0.15),
    "hood": mat("hood", srgb("#8fe01c"), 0.6, sheen=0.25),
    "hood_dk": mat("hood_dk", srgb("#2f7d1e"), 0.6, sheen=0.4),
    "hair": mat("hair", srgb("#93491f"), 0.35, coat=0.4),
    "black": mat("black", srgb("#1b1c1f"), 0.35, coat=0.3),
    "lime": mat("lime", srgb("#a6ff4d"), 0.35, coat=0.3),
    "white": mat("white", srgb("#f4f4f2"), 0.5),
    "pants": mat("pants", srgb("#2a2d33"), 0.7, sheen=0.3),
}


def empty(name, loc=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None)
    sc.collection.objects.link(e)
    e.empty_display_size = 0.2
    if parent:
        e.parent = parent
    e.location = loc
    return e


def finish(o, m, parent=None, smooth=True):
    if m:
        o.data.materials.append(m)
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
    if parent:
        o.parent = parent
    return o


def rbox(name, size, loc, m, parent=None, bevel=0.2, seg=5):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0))
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    b = o.modifiers.new("bevel", "BEVEL")
    b.width = bevel
    b.segments = seg
    b.limit_method = "NONE"
    b.harden_normals = False
    finish(o, m, parent)
    o.location = loc
    return o


def cyl(name, r, depth, loc, m, parent=None, rot=(0, 0, 0), verts=40, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, vertices=verts, location=(0, 0, 0))
    o = bpy.context.object
    o.name = name
    if bevel:
        b = o.modifiers.new("bevel", "BEVEL")
        b.width = bevel
        b.segments = 4
    finish(o, m, parent)
    o.location = loc
    o.rotation_euler = rot
    return o


def sphere(name, r, loc, m, parent=None, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=32, ring_count=16, location=(0, 0, 0))
    o = bpy.context.object
    o.name = name
    o.scale = scale
    finish(o, m, parent)
    o.location = loc
    return o


def torus(name, R, r, loc, m, parent=None, rot=(0, 0, 0), scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=48, minor_segments=16, location=(0, 0, 0))
    o = bpy.context.object
    o.name = name
    o.scale = scale
    finish(o, m, parent)
    o.location = loc
    o.rotation_euler = rot
    return o


def capsule(name, r, length, m, parent=None):
    """capsule along +Z from origin (pivot at the base)"""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=r)
    for v in bm.verts:
        if v.co.z > 0:
            v.co.z += length - 2 * r
        v.co.z += r
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o)
    return finish(o, m, parent)


def spike(name, p0, p1, p2, w, flat, m, parent, up=Vector((0, 0, 1))):
    """curved teardrop lock of hair along a quadratic bezier p0 -> p2"""
    p0, p1, p2 = Vector(p0), Vector(p1), Vector(p2)
    rings, seg = 14, 12
    bm = bmesh.new()
    prev = None
    first = None
    verts_rings = []
    for i in range(rings + 1):
        t = i / rings
        c = (1 - t) ** 2 * p0 + 2 * (1 - t) * t * p1 + t * t * p2
        d = (2 * (1 - t) * (p1 - p0) + 2 * t * (p2 - p1)).normalized()
        side = d.cross(up)
        if side.length < 1e-4:
            side = d.cross(Vector((1, 0, 0)))
        side.normalize()
        nrm = side.cross(d).normalized()
        r = w * (1 - t) ** 0.55 * min(1, (t + 0.02) * 4) ** 0.5
        ring = []
        for j in range(seg):
            a = 2 * math.pi * j / seg
            pos = c + side * math.cos(a) * r + nrm * math.sin(a) * r * flat
            ring.append(bm.verts.new(pos))
        verts_rings.append(ring)
    for i in range(rings):
        for j in range(seg):
            a, b = verts_rings[i][j], verts_rings[i][(j + 1) % seg]
            c2, d2 = verts_rings[i + 1][(j + 1) % seg], verts_rings[i + 1][j]
            bm.faces.new((a, b, c2, d2))
    bm.faces.new(list(reversed(verts_rings[0])))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o)
    s = o.modifiers.new("sub", "SUBSURF")
    s.levels = 1
    s.render_levels = 2
    return finish(o, m, parent)


# ------------------------------------------------------------------ body
root = empty("root")
torso = empty("torso", (0, 0, 0), root)
rbox("hoodie", (2.05, 1.12, 2.1), (0, 0, 1.0), M["hood"], torso, bevel=0.3)
rbox("pocket", (1.25, 0.06, 0.55), (0, -0.565, 0.42), M["hood"], torso, bevel=0.05, seg=3)
rbox("pants", (1.95, 1.0, 0.7), (0, 0, -0.25), M["pants"], torso, bevel=0.15)
# hood around the neck
torus("hood_roll", 0.62, 0.24, (0, 0.08, 2.08), M["hood"], torso, scale=(1.18, 0.95, 0.75))
rbox("hood_back", (1.45, 0.45, 0.75), (0, 0.42, 2.12), M["hood"], torso, bevel=0.2)
cyl("neck", 0.34, 0.6, (0, 0.02, 2.2), M["skin"], torso)
rbox("collar_in", (0.9, 0.3, 0.12), (0, -0.4, 2.02), M["hood_dk"], torso, bevel=0.05, seg=3)
# drawstrings with tips
for x in (-0.28, 0.28):
    cyl(f"string{x}", 0.045, 0.62, (x, -0.6, 1.62), M["white"], torso)
    capsule(f"aglet{x}", 0.07, 0.24, M["white"], torso).location = (x, -0.6, 1.1)
    torus(f"eyelet{x}", 0.07, 0.022, (x, -0.565, 1.94), M["white"], torso, rot=(math.pi / 2, 0, 0))
# brick patch (Risebrick 1x3)
patch = rbox("patch", (0.62, 0.08, 0.22), (0, -0.585, 0.95), M["black"], torso, bevel=0.03, seg=3)
for k in (-1, 0, 1):
    cyl(f"stud{k}", 0.075, 0.07, (k * 0.19, -0.64, 0.95), M["black"], torso, rot=(math.pi / 2, 0, 0), bevel=0.012)
# headphones resting on the hood
for sx in (-1, 1):
    g = empty(f"cup_{sx}", (sx * 0.72, -0.42, 2.12), torso)
    g.rotation_euler = (0, sx * 0.25, sx * -0.55)
    cyl(f"cup{sx}", 0.36, 0.28, (0, 0, 0), M["black"], g, rot=(0, math.pi / 2, 0), bevel=0.06)
    torus(f"ring{sx}", 0.28, 0.034, (sx * 0.145, 0, 0), M["lime"], g, rot=(0, math.pi / 2, 0))
    cyl(f"cap{sx}", 0.2, 0.04, (sx * 0.15, 0, 0), M["black"], g, rot=(0, math.pi / 2, 0), bevel=0.015)
    cyl(f"pad{sx}", 0.32, 0.12, (-sx * 0.17, 0, 0), M["black"], g, rot=(0, math.pi / 2, 0), bevel=0.05)
torus("band", 0.78, 0.075, (0, 0.05, 2.28), M["black"], torso, rot=(math.radians(78), 0, 0), scale=(1, 1, 1))

# ------------------------------------------------------------------ head
head = empty("head_pivot", (0, 0, 2.42), torso)
HEAD = (1.56, 1.38, 1.46)
rbox("head", HEAD, (0, 0, 0.74), M["skin"], head, bevel=0.34, seg=7)
bpy.ops.mesh.primitive_grid_add(x_subdivisions=40, y_subdivisions=40, size=1, location=(0, 0, 0))
face = bpy.context.object
face.name = "face"
face.scale = (1.32, 1.32, 1)
face.rotation_euler = (math.pi / 2, 0, 0)
face.parent = head
face.location = (0, -HEAD[1] / 2 - 0.02, 0.66)
bpy.context.view_layer.update()
sw = face.modifiers.new("wrap", "SHRINKWRAP")
sw.target = bpy.data.objects["head"]
sw.wrap_method = "NEAREST_SURFACEPOINT"
sw.offset = 0.004
fm = bpy.data.materials.new("face")
fm.use_nodes = True
nt = fm.node_tree
bsdf = nt.nodes["Principled BSDF"]
bsdf.inputs["Roughness"].default_value = 0.45
img = nt.nodes.new("ShaderNodeTexImage")
img.name = "faceimg"
img.interpolation = "Cubic"
seq = FACE0
if os.path.exists(seq):
    im = bpy.data.images.load(seq)
    im.source = "SEQUENCE"
    img.image = im
    img.image_user.use_auto_refresh = True
    img.image_user.frame_duration = 100000
    img.image_user.frame_start = 1
nt.links.new(img.outputs["Color"], bsdf.inputs["Base Color"])
mix = nt.nodes.new("ShaderNodeMixShader")
tr = nt.nodes.new("ShaderNodeBsdfTransparent")
out = nt.nodes["Material Output"]
nt.links.new(img.outputs["Alpha"], mix.inputs[0])
nt.links.new(tr.outputs[0], mix.inputs[1])
nt.links.new(bsdf.outputs[0], mix.inputs[2])
nt.links.new(mix.outputs[0], out.inputs["Surface"])
fm.blend_method = "HASHED" if hasattr(fm, "blend_method") else None
face.data.materials.append(fm)

# hair: cap + locks
hz = 0.74 + HEAD[2] / 2  # top of head (local)
cap = rbox("hair_cap", (HEAD[0] + 0.1, HEAD[1] + 0.1, 0.55), (0, 0.03, hz - 0.12), M["hair"], head, bevel=0.26, seg=6)
rbox("hair_back", (HEAD[0] + 0.1, 0.4, 1.0), (0, HEAD[1] / 2 - 0.12, 0.95), M["hair"], head, bevel=0.2, seg=5)
import random
random.seed(7)
locks = []
# fringe: front locks that fall over the forehead, swept to screen-left
for i, x in enumerate((-0.62, -0.36, -0.1, 0.16, 0.42, 0.64)):
    dx = -0.18 - 0.05 * i
    drop = 0.36 + 0.06 * math.sin(i * 2.1)
    locks.append(((x * 0.8, -0.15, hz + 0.12), (x + dx * 0.4, -0.85, hz + 0.18), (x + dx, -0.84, hz - drop), 0.34))
# sides, falling down over the temples
for sx in (-1, 1):
    for j, y in enumerate((-0.45, -0.05, 0.35)):
        locks.append(((sx * 0.45, y, hz), (sx * 1.0, y - 0.15, hz + 0.05), (sx * 0.95, y - 0.25, hz - 0.55 + j * 0.05), 0.32))
# back
for x in (-0.5, 0.0, 0.5):
    locks.append(((x * 0.7, 0.3, hz), (x, 0.95, hz + 0.05), (x * 1.1, 0.9, hz - 0.6), 0.36))
# top spikes, sticking up and back
for x, y, h, lean in ((-0.45, -0.25, 0.55, -0.35), (-0.12, -0.3, 0.72, -0.1), (0.22, -0.22, 0.62, 0.2), (0.5, -0.05, 0.48, 0.45),
                      (-0.3, 0.2, 0.6, -0.4), (0.08, 0.15, 0.78, 0.05), (0.4, 0.35, 0.55, 0.4), (-0.05, 0.5, 0.5, -0.1)):
    locks.append(((x, y, hz - 0.1), (x + lean * 0.2, y - 0.1, hz + h * 0.75), (x + lean, y + 0.15, hz + h), 0.33))
for i, (a, b, c, w) in enumerate(locks):
    spike(f"lock{i}", a, b, c, w * 1.3, 0.55, M["hair"], head)

# ------------------------------------------------------------------ arms + hands
FING = {}


ROLES = ("index", "middle", "ring", "pinky")
# segment lengths and radius per finger (index longest after middle, pinky shortest)
FDIM = {"index": ((0.18, 0.125, 0.09), 0.08), "middle": ((0.19, 0.13, 0.09), 0.08), "ring": ((0.175, 0.12, 0.085), 0.077), "pinky": ((0.135, 0.095, 0.07), 0.07)}


def hand(side, wrist):
    """palm + 4 fingers (3 joints each) + thumb (2 joints), anatomically placed:
    the palm faces the camera side (-Y) when the arm hangs, so the thumb sits on
    the outer side, then index, middle, ring, pinky towards the body.
    pivots: f_<side>_<role>_<j>, thumb_<side>_<j>; tip_<side> marks the index tip."""
    lat = -1 if side == "L" else 1  # outer side of this arm in X
    palm = empty(f"palm_{side}", (0, 0, -0.06), wrist)
    rbox(f"palmbox_{side}", (0.6, 0.3, 0.56), (0, 0.01, -0.29), M["skin"], palm, bevel=0.14, seg=5)
    for n, role in enumerate(ROLES):
        lens, r = FDIM[role]
        x = lat * (0.205 - n * 0.137)
        z0 = -0.55 + (0.02 if role in ("index", "ring") else 0.04 if role == "middle" else -0.03)
        par = palm
        loc = (x, 0, z0)
        for j, L in enumerate(lens):
            piv = empty(f"f_{side}_{role}_{j}", loc, par)
            # the capsule's round end sits on the joint, so neighbouring parts blend into one smooth finger
            rj = r * (1 - 0.05 * j)
            cp = capsule(f"fp_{side}_{role}_{j}", rj, L + 2 * rj, M["skin"], piv)
            cp.rotation_euler, cp.location = (math.pi, 0, 0), (0, 0, rj)
            par, loc = piv, (0, 0, -L)
        if role == "index":
            empty(f"tip_{side}", (0, 0, -lens[-1] - 0.02), par)
    t0 = empty(f"thumb_{side}_0", (lat * 0.27, -0.07, -0.18), palm)
    c0 = capsule(f"tp_{side}_0", 0.092, 0.17 + 0.184, M["skin"], t0)
    c0.rotation_euler, c0.location = (math.pi, 0, 0), (0, 0, 0.092)
    t1 = empty(f"thumb_{side}_1", (0, 0, -0.17), t0)
    c1 = capsule(f"tp_{side}_1", 0.088, 0.11 + 0.176, M["skin"], t1)
    c1.rotation_euler, c1.location = (math.pi, 0, 0), (0, 0, 0.088)
    return palm


# rig: shoulder -> elbow -> wrist -> hand per side, sleeves skinned with a soft elbow
rig_d = bpy.data.armatures.new("rig")
rig = bpy.data.objects.new("rig", rig_d)
sc.collection.objects.link(rig)
rig.parent = torso
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")
J = {}
for side, sx in (("L", -1), ("R", 1)):
    sh, el, wr = Vector((sx * 1.3, 0, 1.82)), Vector((sx * 1.34, 0, 1.0)), Vector((sx * 1.36, 0, 0.22))
    J[side] = (sh, el, wr)
    b1 = rig_d.edit_bones.new(f"up_{side}"); b1.head, b1.tail = sh, el
    b2 = rig_d.edit_bones.new(f"lo_{side}"); b2.head, b2.tail = el, wr; b2.parent = b1; b2.use_connect = True
    b3 = rig_d.edit_bones.new(f"hand_{side}"); b3.head, b3.tail = wr, wr + Vector((0, 0, -0.45)); b3.parent = b2; b3.use_connect = True
    for b in (b1, b2, b3):
        b.roll = 0
bpy.ops.object.mode_set(mode="OBJECT")
for pb in rig.pose.bones:
    pb.rotation_mode = "XYZ"


def sleeve(side, sx):
    sh, el, wr = J[side]
    top, bot = sh.z + 0.36, wr.z + 0.08
    rings, seg = 34, 28
    bm = bmesh.new()
    R = []
    for i in range(rings + 1):
        t = i / rings
        z = top + (bot - top) * t
        x0 = sh.x + (wr.x - sh.x) * t
        # rounded-square section, a little narrower at the wrist; dome at the top
        hw, hd = 0.42 - 0.05 * t, 0.46 - 0.06 * t
        cap = min(1, (top - z) / 0.36) if z > sh.z else 1
        sh_s = math.sqrt(max(0.02, 1 - (1 - cap) ** 2))
        ring = []
        for j in range(seg):
            a = 2 * math.pi * j / seg
            c, s_ = math.cos(a), math.sin(a)
            n = 4.0
            rx = abs(c) ** (2 / n) * (1 if c >= 0 else -1)
            ry = abs(s_) ** (2 / n) * (1 if s_ >= 0 else -1)
            ring.append(bm.verts.new((x0 + rx * hw * sh_s, ry * hd * sh_s, z)))
        R.append(ring)
    for i in range(rings):
        for j in range(seg):
            bm.faces.new((R[i][j], R[i][(j + 1) % seg], R[i + 1][(j + 1) % seg], R[i + 1][j]))
    bm.faces.new(R[0])
    bm.faces.new(list(reversed(R[-1])))
    me = bpy.data.meshes.new(f"sleeve_{side}")
    bm.to_mesh(me)
    o = bpy.data.objects.new(f"sleeve_{side}", me)
    sc.collection.objects.link(o)
    finish(o, M["hood"], None)
    o.parent = rig
    gu, gl = o.vertex_groups.new(name=f"up_{side}"), o.vertex_groups.new(name=f"lo_{side}")
    for v in me.vertices:
        u = min(1, max(0, (v.co.z - (el.z - 0.22)) / 0.44))
        u = u * u * (3 - 2 * u)
        gu.add([v.index], u, "REPLACE")
        gl.add([v.index], 1 - u, "REPLACE")
    m = o.modifiers.new("arm", "ARMATURE")
    m.object = rig
    s2 = o.modifiers.new("sub", "SUBSURF")
    s2.levels = 1
    s2.render_levels = 2
    return o


def to_bone(o, bone):
    bpy.context.view_layer.update()
    mw = o.matrix_world.copy()
    o.parent = rig
    o.parent_type = "BONE"
    o.parent_bone = bone
    bpy.context.view_layer.update()
    o.matrix_world = mw


for side, sx in (("L", -1), ("R", 1)):
    sh, el, wr = J[side]
    sleeve(side, sx)
    cuff = rbox(f"cuff_{side}", (0.76, 0.84, 0.26), (wr.x, 0, wr.z + 0.12), M["hood_dk"], None, bevel=0.12)
    to_bone(cuff, f"lo_{side}")
    wre = empty(f"wrist_{side}", (wr.x, 0, wr.z))
    cyl(f"wristcyl_{side}", 0.24, 0.25, (0, 0, -0.03), M["skin"], wre)
    hand(side, wre)
    wre.scale = (1.25, 1.25, 1.25)
    to_bone(wre, f"hand_{side}")

# ------------------------------------------------------------------ render setup
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = 24
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 4
sc.render.film_transparent = True
sc.view_settings.view_transform = "Standard"
sc.view_settings.look = "None"
sc.view_settings.exposure = -0.35
world = bpy.data.worlds.new("w")
sc.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.9, 0.93, 0.95, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.55


def area(name, loc, size, energy, color=(1, 1, 1)):
    l = bpy.data.lights.new(name, "AREA")
    l.size = size
    l.energy = energy
    l.color = color
    o = bpy.data.objects.new(name, l)
    sc.collection.objects.link(o)
    o.location = loc
    d = Vector((0, 0, 2.2)) - Vector(loc)
    o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return o


area("key", (-4.5, -6.5, 6.5), 5, 1600)
area("fill", (5.5, -5, 3), 6, 500)
area("rim", (3.5, 5, 6), 3, 1500, (0.85, 1.0, 0.6))
area("rim2", (-4, 4.5, 4), 3, 700, (0.85, 1.0, 0.6))

cam_d = bpy.data.cameras.new("cam")
cam_d.lens = 58
cam_d.sensor_fit = "VERTICAL"
cam_d.sensor_height = 36
cam = bpy.data.objects.new("cam", cam_d)
sc.collection.objects.link(cam)
sc.camera = cam
# frame from the waist up with room for raised arms (4:5); slight 3/4 like the key art
cam.location = (-2.4, -15.0, 2.85)
t = Vector((0.15, 0, 2.75)) - cam.location
cam.rotation_euler = t.to_track_quat("-Z", "Y").to_euler()
sc.render.resolution_x = 960
sc.render.resolution_y = 1200

bpy.ops.wm.save_as_mainfile(filepath=OUT)
print("BUILT", OUT)
