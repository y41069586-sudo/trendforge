"""Renders an exported map with sun, shadows, studs and materials (Blender, on the processor).

  python3 scripts/look.py <geometry.json> <shots.json>

geometry.json comes from scripts/geometry.luau. shots.json:
  { "size": [w, h], "samples": 32, "extra": [parts in the same form],
    "shots": [{ "out": "a.png", "eye": [x, y, z], "at": [x, y, z], "fov": 60 }],
    "sky": "79c8ff", "sun": [0.5, 0.8, -0.4], "sunny": 3.2 }
It needs the free package `bpy`. The result is a Blender preview, never a Roblox screenshot.
"""
import json
import math
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

geometry = json.load(open(sys.argv[1]))
job = json.load(open(sys.argv[2]))
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
# Roblox is y up, Blender z up.
UP = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))


def linear(c):
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)


def hexed(text):
    return tuple(int(text[i:i + 2], 16) / 255 for i in (0, 2, 4))


def block():
    faces = []
    for axis in range(3):
        for side in (-1, 1):
            a, b = [k for k in range(3) if k != axis]
            q = []
            for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                p = [0, 0, 0]
                p[axis], p[a], p[b] = side, u, v
                q.append(p)
            faces.append(q)
    return faces, False


def wedge():
    # Roblox: the slope falls towards the front (-z).
    a, b, c = (-1, -1), (-1, 1), (1, 1)  # y, z
    ring = [a, b, c]
    faces = [[[s, *p] for p in ring] for s in (-1, 1)]
    for p, q in ((a, b), (b, c), (c, a)):
        faces.append([[-1, *p], [1, *p], [1, *q], [-1, *q]])
    return faces, False


def cylinder(n=24):
    ring = [(math.cos(2 * math.pi * i / n), math.sin(2 * math.pi * i / n)) for i in range(n)]
    faces = [[[s, *p] for p in ring] for s in (-1, 1)]
    for i in range(n):
        p, q = ring[i], ring[(i + 1) % n]
        faces.append([[-1, *p], [1, *p], [1, *q], [-1, *q]])
    return faces, True


def ball(n=16):
    at = lambda i, j: [math.sin(math.pi * i / n) * math.cos(2 * math.pi * j / n), math.cos(math.pi * i / n), math.sin(math.pi * i / n) * math.sin(2 * math.pi * j / n)]
    return [[at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)] for i in range(n) for j in range(n)], True


shapes = {None: block(), "Wedge": wedge(), "Cylinder": cylinder(), "Ball": ball(), "Egg": ball()}
groups = {}
for p in geometry["parts"] + job.get("extra", []):
    # Transparency in steps of a tenth, one surface for each. "lit" casts no shadow.
    groups.setdefault((p.get("material", "SmoothPlastic"), round(p.get("clear") or 0, 1), bool(p.get("lit"))), []).append(p)


def surface(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.clear()
    out = n.new("ShaderNodeOutputMaterial")
    color = n.new("ShaderNodeVertexColor")
    color.layer_name = "Col"
    if name == "Neon":
        glow = n.new("ShaderNodeEmission")
        glow.inputs[1].default_value = 1.5
        l.new(color.outputs[0], glow.inputs[0])
        l.new(glow.outputs[0], out.inputs[0])
        return m
    body = n.new("ShaderNodeBsdfPrincipled")
    body.inputs["Roughness"].default_value = 0.2 if name in ("Glass", "Metal", "Ice") else 0.55 if "Plastic" in name else 0.9
    l.new(body.outputs[0], out.inputs[0])
    last = color.outputs[0]

    def math_(op, a, b=None):
        k = n.new("ShaderNodeMath")
        k.operation = op
        for i, v in enumerate((a, b)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                k.inputs[i].default_value = v
            else:
                l.new(v, k.inputs[i])
        return k.outputs[0]

    def times(fac):
        nonlocal last
        k = n.new("ShaderNodeVectorMath")
        k.operation = "SCALE"
        l.new(last, k.inputs[0])
        l.new(fac, k.inputs["Scale"])
        last = k.outputs[0]

    uv = n.new("ShaderNodeUVMap")
    uv.uv_map = "UV"
    split = n.new("ShaderNodeSeparateXYZ")
    l.new(uv.outputs[0], split.inputs[0])
    if name == "Plastic":
        # The same stud the game draws in library/world/studs, two studs wide.
        u = math_("SUBTRACT", math_("FRACT", math_("DIVIDE", split.outputs[0], 2)), 0.5)
        v = math_("SUBTRACT", math_("FRACT", math_("DIVIDE", split.outputs[1], 2)), 0.5)
        r = math_("SQRT", math_("ADD", math_("MULTIPLY", u, u), math_("MULTIPLY", v, v)))
        rim = math_("LESS_THAN", math_("ABSOLUTE", math_("SUBTRACT", r, 0.315)), 0.04)
        side = math_("DIVIDE", math_("SUBTRACT", v, u), 0.45)
        inside = math_("LESS_THAN", r, 0.28)
        fac = math_("ADD", math_("ADD", 0.97, math_("MULTIPLY", rim, math_("MULTIPLY", side, 0.3))), math_("MULTIPLY", inside, 0.07))
        times(fac)
    elif name in ("Grass", "Sand", "Fabric", "Concrete", "Slate", "Cobblestone", "Wood", "WoodPlanks", "Brick", "Plaster", "ClayRoofTiles"):
        noise = n.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 1.6
        l.new(uv.outputs[0], noise.inputs["Vector"])
        times(math_("ADD", 0.82, math_("MULTIPLY", noise.outputs[0], 0.36)))
        if name in ("WoodPlanks", "Brick", "ClayRoofTiles"):
            line = math_("GREATER_THAN", math_("FRACT", split.outputs[1]), 0.12)
            times(math_("ADD", 0.72, math_("MULTIPLY", line, 0.28)))
    l.new(last, body.inputs["Base Color"])
    return m


def veiled(m, clear):
    if clear <= 0:
        return m
    n, l = m.node_tree.nodes, m.node_tree.links
    out = next(k for k in n if k.type == "OUTPUT_MATERIAL")
    last = out.inputs[0].links[0].from_socket
    mix, through = n.new("ShaderNodeMixShader"), n.new("ShaderNodeBsdfTransparent")
    mix.inputs[0].default_value = clear
    l.new(last, mix.inputs[1])
    l.new(through.outputs[0], mix.inputs[2])
    l.new(mix.outputs[0], out.inputs[0])
    return m


for (name, clear, lit), parts in groups.items():
    if clear >= 1:
        continue
    verts, sizes, cols, uvs, smooth = [], [], [], [], []
    for p in parts:
        faces, soft = shapes[p.get("shape")]
        half = [v / 2 for v in p["size"]]
        c = p["cframe"]
        turn = UP @ Matrix((c[3:6], c[6:9], c[9:12]))
        at = UP @ Vector(c[:3])
        tone = (*linear(p["color"]), 1)
        for f in faces:
            local = [Vector((q[0] * half[0], q[1] * half[1], q[2] * half[2])) for q in f]
            world = [turn @ q + at for q in local]
            normal = (local[1] - local[0]).cross(local[2] - local[0])
            if normal.length < 1e-9:
                normal = (local[2] - local[0]).cross(local[3] - local[0]) if len(local) > 3 else normal
            out = sum(local, Vector((0, 0, 0)))
            if p.get("shape") == "Wedge":
                out = sum(local, Vector((0, 0, 0))) / len(local) - Vector((0, -half[1] / 3, half[2] / 3))
            if normal.dot(out) < 0:
                world.reverse()
                local.reverse()
            axis = max(range(3), key=lambda k: abs(normal[k]))
            a, b = [(2, 1), (0, 2), (0, 1)][axis]
            verts += world
            sizes.append(len(world))
            cols += [tone] * len(world)
            uvs += [(q[a] + half[a], q[b] + half[b]) for q in local]
            smooth.append(soft and len(world) == 4)
    mesh = bpy.data.meshes.new(name)
    start = np.concatenate([[0], np.cumsum(sizes)[:-1]])
    mesh.from_pydata([tuple(v) for v in verts], [], [range(int(s), int(s + k)) for s, k in zip(start, sizes)])
    layer = mesh.color_attributes.new("Col", "FLOAT_COLOR", "CORNER")
    layer.data.foreach_set("color", np.array(cols, dtype=np.float32).ravel())
    mesh.uv_layers.new(name="UV").data.foreach_set("uv", np.array(uvs, dtype=np.float32).ravel())
    if any(smooth):
        import bmesh

        bm = bmesh.new()
        bm.from_mesh(mesh)
        for f, s in zip(bm.faces, smooth):
            f.smooth = s
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        bm.to_mesh(mesh)
    thing = bpy.data.objects.new(name, mesh)
    thing.visible_shadow = not lit
    mesh.materials.append(veiled(surface(name), clear))
    scene.collection.objects.link(thing)

ink = bpy.data.materials.new("Ink")
ink.use_nodes = True
ink.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (1, 1, 1, 1)
inks = {}
def inked(color):
    if not color or color.lower() == "ffffff":
        return ink
    if color not in inks:
        m = ink.copy()
        m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*linear(hexed(color)), 1)
        inks[color] = m
    return inks[color]
for p in geometry["parts"]:
    # Names on boards, written on the front like the game does.
    if not p.get("sign") or p["sign"] == "Label":
        continue
    c, (w, h, d) = p["cframe"], p["size"]
    text = bpy.data.curves.new("Sign", "FONT")
    text.body = p["sign"]
    text.align_x, text.align_y = "CENTER", "CENTER"
    text.materials.append(inked(p.get("ink")))
    turn = UP @ Matrix((c[3:6], c[6:9], c[9:12]))
    thing = bpy.data.objects.new("Sign", text)
    face = turn @ Matrix(((-1, 0, 0), (0, 1, 0), (0, 0, -1)))
    thing.matrix_world = Matrix.Translation(UP @ Vector(c[:3]) + turn @ Vector((0, 0, -d / 2 - 0.05))) @ face.to_4x4()
    scene.collection.objects.link(thing)
    bpy.context.view_layer.update()
    k = min(w * 0.86 / max(0.1, thing.dimensions.x), h * 0.6 / max(0.1, thing.dimensions.y))
    text.size *= k

sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
sun.data.energy = job.get("sunny", 3.4)
sun.data.angle = 0.02
sun.data.color = (1, 0.95, 0.86)
way = UP @ Vector(job.get("sun", [0.5, 0.8, -0.45]))
sun.rotation_euler = way.to_track_quat("Z", "Y").to_euler()
scene.collection.objects.link(sun)
sky = bpy.data.worlds.new("Sky")
sky.use_nodes = True
n, l = sky.node_tree.nodes, sky.node_tree.links
back = n["Background"]
back.inputs[1].default_value = job.get("ambient", 0.85)
coord, split, ramp = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeValToRGB")
l.new(coord.outputs["Generated"], split.inputs[0])
l.new(split.outputs[2], ramp.inputs[0])
top = linear(hexed(job.get("sky", "3fa9ff")))
low = linear(hexed(job.get("horizon", "c9ecff")))
ramp.color_ramp.elements[0].color = (*low, 1)
ramp.color_ramp.elements[1].color = (*top, 1)
ramp.color_ramp.elements[1].position = 0.45
l.new(ramp.outputs[0], back.inputs[0])
scene.world = sky
scene.render.engine = "CYCLES"
scene.cycles.samples = job.get("samples", 32)
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4
scene.view_settings.view_transform = "Standard"
scene.render.resolution_x, scene.render.resolution_y = job.get("size", [1280, 720])
scene.render.image_settings.file_format = "PNG"
camera = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
camera.data.clip_end = 6000
scene.collection.objects.link(camera)
scene.camera = camera
for shot in job["shots"]:
    eye, at = UP @ Vector(shot["eye"]), UP @ Vector(shot["at"])
    camera.location = eye
    camera.rotation_euler = (at - eye).to_track_quat("-Z", "Y").to_euler()
    camera.data.sensor_fit = "VERTICAL"
    camera.data.angle = math.radians(shot.get("fov", 60))
    scene.render.filepath = shot["out"]
    bpy.ops.render.render(write_still=True)
