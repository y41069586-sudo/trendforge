"""The player who stands on the empty plate in the dashboard (components/dashboard/stage).

    python3 scripts/art/player.py public/art/player.glb [--look picture.png]

Everything is modelled here from plain blocks, no asset of Roblox is in it. The empties keep their
names in the file, the page moves them: root, torso, head, armL, armR, legL, legR, eyes,
and for each hand handL, fingersL, tipsL, thumbL (R the same), so he can really take hold of things.
"""
import math
import random
import sys

import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def rgb(h):
    c = [int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c) + (1,)


def plastic(name, color, rough, glow=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = rgb(color)
    p.inputs["Roughness"].default_value = rough
    if glow:
        p.inputs["Emission Color"].default_value = rgb(color)
        p.inputs["Emission Strength"].default_value = glow
    return m


SKIN = plastic("skin", "#e8ab84", 0.5)
CLOTH = plastic("cloth", "#1d1f25", 0.62)
SEAM = plastic("seam", "#121317", 0.7)
PANTS = plastic("pants", "#15171c", 0.55)
WHITE = plastic("white", "#eef0f2", 0.35)
HAIR = plastic("hair", "#120f0e", 0.34)
INK = plastic("ink", "#0c0c0e", 0.3)
LIME = plastic("lime", "#a6ff4d", 0.4, 1)
parts = {}


def joint(name, at, parent=None):
    e = bpy.data.objects.new(name, None)
    sc.collection.objects.link(e)
    e.location, e.parent = at, parent
    parts[e] = []
    return e


def dress(o, m, parent, bevel=0, segments=3):
    o.data.materials.clear()
    o.data.materials.append(m)
    if bevel:
        b = o.modifiers.new("edge", "BEVEL")
        b.width, b.segments, b.limit_method = bevel, segments, "ANGLE"
        o.modifiers.new("flat", "WEIGHTED_NORMAL").keep_sharp = True
    for p in o.data.polygons:
        p.use_smooth = True
    parts[parent].append(o)
    return o


def block(size, at, m, parent, bevel=0.06, turn=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    o.location, o.rotation_euler = at, turn
    return dress(o, m, parent, bevel)


def tin(r, h, at, m, parent, bevel=0.1, turn=(0, 0, 0), sides=48):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=sides)
    o = bpy.context.object
    o.rotation_euler, o.location = turn, at
    return dress(o, m, parent, bevel, 4)


def ring(R, r, at, m, parent, scale=(1, 1, 1), turn=(0, 0, 0), sides=(40, 12)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=sides[0], minor_segments=sides[1])
    o = bpy.context.object
    o.scale, o.location, o.rotation_euler = scale, at, turn
    return dress(o, m, parent)


# Classic proportions, two by two by one. It looks at -y.
root = joint("root", (0, 0, 0))
torso = joint("torso", (0, 0, 2), root)
block((1.98, 1, 1.86), (0, 0, 1.07), CLOTH, torso, 0.1)
block((2.0, 1.03, 0.2), (0, 0, 0.12), SEAM, torso, 0.05)
block((1.2, 0.1, 0.54), (0, -0.5, 0.52), CLOTH, torso, 0.045)
block((1.22, 0.03, 0.03), (0, -0.55, 0.79), SEAM, torso, 0)
# The hood hangs on the back, two strings come out of its rim.
ring(0.6, 0.2, (0, 0.06, 2.02), CLOTH, torso, (1.1, 0.86, 0.85), (0.16, 0, 0))
block((1.2, 0.42, 0.8), (0, 0.62, 1.68), CLOTH, torso, 0.18)
for x, drop in ((-0.2, 0.1), (0.2, 0)):
    tin(0.032, 0.62 + drop, (x, -0.535, 1.57 - drop / 2), LIME, torso, 0.008, sides=12)
    tin(0.052, 0.13, (x, -0.535, 1.22 - drop), WHITE, torso, 0.015, sides=14)
# Own sign on the chest: the Risebrick mark, same measures as components/ui/mark.ts.
SIGN = 0.0029


def sign(x, y, w, h, m):
    block((w * SIGN, 0.03, h * SIGN), (0.6 + (x + w / 2 - 52) * SIGN, -0.505, 1.42 - (y + h / 2 - 24) * SIGN), m, torso, 0)


for y in range(-23, 93, 23):
    sign(1.3, y + 1.3, 37.4, 20.4, LIME)
for x, y, w, studs in ((40, 0, 60, (40, 60, 80)), (80, 23, 40, (100,)), (40, 46, 60, (40, 60)), (60, 69, 40, ()), (80, 92, 40, (100,))):
    sign(x + 1.3, y + 1.3, w - 2.6, 20.4, WHITE)
    for stud in studs:
        sign(stud + 4.4, y - 4.8, 11.2, 6.1, WHITE)
tip = [(0.6 + (x - 52) * SIGN, 1.42 - (y - 24) * SIGN) for x, y in ((20, -71), (-18, -22), (58, -22))]
arrow = bpy.data.meshes.new("arrow")
arrow.from_pydata([(x, y, z) for y in (-0.52, -0.49) for x, z in tip], [], [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)])
arrow = bpy.data.objects.new("arrow", arrow)
sc.collection.objects.link(arrow)
dress(arrow, LIME, torso)
for name, side in (("L", 1), ("R", -1)):
    leg = joint("leg" + name, (side * 0.5, 0, 2), root)
    block((0.97, 0.97, 1.5), (0, 0, -0.75), PANTS, leg, 0.07)
    block((0.99, 0.99, 0.12), (0, 0, -1.47), SEAM, leg, 0.04)
    block((0.96, 1.06, 0.34), (0, -0.04, -1.69), WHITE, leg, 0.1)
    block((0.985, 1.1, 0.13), (0, -0.045, -1.93), LIME, leg, 0.035)
for name, side in (("L", 1), ("R", -1)):
    arm = joint("arm" + name, (side * 1.48, 0, 1.75), torso)
    block((0.94, 0.96, 1.42), (0, 0, -0.46), CLOTH, arm, 0.1)
    block((0.97, 0.99, 0.17), (0, 0, -1.2), SEAM, arm, 0.055)
    # Real hands: they hang with the palm to the body and the thumb in front, the fingers close to the inside.
    hand = joint("hand" + name, (0, 0, -1.22), arm)
    block((0.42, 0.84, 0.56), (0, 0, -0.2), SKIN, hand, 0.12)
    fingers = joint("fingers" + name, (0, 0, -0.42), hand)
    tips = joint("tips" + name, (0, 0, -0.27), fingers)
    for i, long in enumerate((0.36, 0.41, 0.38, 0.3)):
        y, w = -0.315 + i * 0.21, 0.2 if i < 3 else 0.185
        block((0.25, w, 0.42), (0, y, -0.13), SKIN, fingers, 0.075)
        block((0.235, w - 0.008, long + 0.1), (0, y, 0.05 - (long + 0.1) / 2 + 0.05), SKIN, tips, 0.085)
    thumb = joint("thumb" + name, (-side * 0.04, -0.36, -0.12), hand)
    block((0.26, 0.26, 0.46), (0, -0.07, -0.17), SKIN, thumb, 0.095, (-0.45, 0, 0))
head = joint("head", (0, 0, 2.02), torso)
tin(0.62, 1.18, (0, 0, 0.61), SKIN, head, 0.2, sides=64)
eyes = joint("eyes", (0, 0, 0.7), head)


def drawn(x, z, w, h, parent=head, tilt=0, base=0):
    """Paint on the round front of the head."""
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.5, segments=20 if h > 0.2 else 8, ring_count=10 if h > 0.2 else 5)
    o = bpy.context.object
    a = math.asin(x / 0.62)
    o.scale, o.rotation_euler = (w, 0.02, h), (0, tilt, a)
    o.location = (x, -0.62 * math.cos(a) - 0.002, z - base)
    return dress(o, INK, parent)


for x in (-0.2, 0.2):
    drawn(x, 0.66, 0.115, 0.24, eyes, base=0.7)
    # Brows: a little lower in the middle, he means it.
    for i in range(7):
        t = i / 6
        drawn(x * (0.62 + t * 0.85), 0.855 + 0.035 * t + (0.03 if x > 0 else 0), 0.07, 0.042)
# Half a smile, up on one side.
for i in range(21):
    t = i / 20
    drawn(-0.13 + 0.33 * t, 0.34 + 0.11 * t**2.4, 0.05, 0.046)

# Hair: flat locks from the crown over the edge of the head, each a bent ribbon that ends in a point.
bpy.ops.curve.primitive_bezier_circle_add(radius=1)
flat = bpy.context.object
flat.scale = (0.25, 0.085, 1)
bpy.ops.object.transform_apply(scale=True)
flat.data.resolution_u = 2
rng = random.Random(11)


def lock(points, width):
    c = bpy.data.curves.new("lock", "CURVE")
    c.dimensions, c.twist_mode, c.bevel_mode, c.bevel_object, c.use_fill_caps, c.resolution_u = "3D", "Z_UP", "OBJECT", flat, True, 5
    s = c.splines.new("BEZIER")
    s.bezier_points.add(len(points) - 1)
    for p, at, r in zip(s.bezier_points, points, (0.55, 1, 0.92, 0.04) if len(points) == 4 else (0.6, 1, 0.04)):
        p.co, p.radius, p.handle_left_type, p.handle_right_type = at, r * width, "AUTO", "AUTO"
    o = bpy.data.objects.new("lock", c)
    sc.collection.objects.link(o)
    bpy.context.view_layer.update()
    mesh = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    o = bpy.data.objects.new("lock", mesh)
    sc.collection.objects.link(o)
    return dress(o, HAIR, head)


def on(a, r, z):
    return Vector((math.sin(a) * r, -math.cos(a) * r, z))


# Under the locks a cap, so no skin shines through.
tin(0.645, 0.3, (0, 0.02, 1.1), HAIR, head, 0.12)
block((1.08, 0.5, 0.62), (0, 0.4, 0.82), HAIR, head, 0.2)
for layer, (n, lift, out) in enumerate(((17, 0.0, 0.0), (13, 0.1, 0.05), (8, 0.19, 0.02))):
    for i in range(n):
        a = 2 * math.pi * (i + layer * 0.45 + rng.uniform(-0.2, 0.2)) / n
        a = (a + math.pi) % (2 * math.pi) - math.pi  # 0 is the forehead
        side = abs(a) / math.pi
        swing = 0.34 + rng.uniform(-0.12, 0.16)  # all combed to one side
        end = (0.93 if side < 0.22 else 0.93 - (side - 0.22) * 1.5) if layer == 0 else 1.05 - side * 0.35 + lift
        end = max(end, 0.3) + rng.uniform(-0.05, 0.09)
        lock([on(a - 0.2, 0.05, 1.27 + lift), on(a - 0.05, 0.44, 1.33 + lift + rng.uniform(0, 0.06)), on(a + swing * 0.5, 0.71 + out, 1.13 + lift * 0.9), on(a + swing, 0.74 + out + rng.uniform(0, 0.12) + layer * 0.05, end)], rng.uniform(0.9, 1.15) * (1 - layer * 0.08))
for a, up in ((0.5, 0.36), (2.4, 0.42), (-1.6, 0.34), (-0.4, 0.3)):  # and a few that never lie down
    lock([on(a, 0.15, 1.36), on(a + 0.1, 0.34, 1.36 + up * 0.75), on(a + 0.45, 0.66, 1.36 + up)], 0.8)

# Headphones over all of it.
for side in (1, -1):
    tin(0.31, 0.2, (side * 0.76, 0.02, 0.62), SEAM, head, 0.06, (0, math.pi / 2, 0), 40)
    tin(0.25, 0.12, (side * 0.88, 0.02, 0.62), INK, head, 0.03, (0, math.pi / 2, 0), 40)
    ring(0.2, 0.018, (side * 0.945, 0.02, 0.62), LIME, head, turn=(0, math.pi / 2, 0), sides=(36, 8))
bpy.ops.mesh.primitive_torus_add(major_radius=0.86, minor_radius=0.06, major_segments=56, minor_segments=8)
band = bpy.context.object
band.rotation_euler = (math.pi / 2, 0, 0)
bpy.ops.object.transform_apply(rotation=True)
for v in band.data.vertices:
    v.co.y *= 1.7
    v.co.z = max(v.co.z, 0) * 1.16
band.location = (0, 0.04, 0.7)
dress(band, INK, head)

# One mesh per joint, everything in the place of its joint.
bpy.data.objects.remove(flat)
bpy.context.view_layer.update()
for e, objects in parts.items():
    if not objects:
        continue
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(objects) > 1:
        bpy.ops.object.join()
    o = bpy.context.object
    o.name, o.parent = e.name + "Skin", e
print("triangles", sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in sc.objects if o.type == "MESH"))
bpy.ops.export_scene.gltf(filepath=sys.argv[1], export_apply=True, export_yup=True, export_texcoords=False, export_animations=False)

if "--look" in sys.argv:
    def lamp(energy, color, at, size):
        o = bpy.data.objects.new("lamp", bpy.data.lights.new("lamp", "AREA"))
        o.data.energy, o.data.color, o.data.size, o.location = energy, color, size, at
        o.rotation_euler = (Vector((0, 0, 3)) - o.location).to_track_quat("-Z", "Y").to_euler()
        sc.collection.objects.link(o)

    lamp(700, (1, 0.95, 0.9), (-5, -9, 8), 4), lamp(1600, (0.6, 1, 0.3), (5, 7, 6), 3), lamp(900, (0.7, 0.8, 1), (-6, 6, 5), 3)
    sc.world = bpy.data.worlds.new("w")
    sc.world.color = (0.01, 0.01, 0.012)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    sc.collection.objects.link(cam)
    cam.location, cam.data.lens = (-3.2, -13, 3.4), 62
    cam.rotation_euler = (Vector((0, 0, 2.75)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.camera = cam
    sc.render.engine, sc.cycles.samples, sc.cycles.use_denoising = "CYCLES", 24, True
    sc.render.resolution_x, sc.render.resolution_y, sc.render.filepath = 760, 860, sys.argv[sys.argv.index("--look") + 1]
    bpy.ops.render.render(write_still=True)
