"""Pictures and films of sculpted models (Blender, on the processor), never a Roblox screenshot.

  python3 scripts/show.py <models.json> <scene.json>

scene.json: { "size": [w, h], "samples": 32, "sky": "3fa9ff", "horizon": "c9ecff", "ground": "4fd63a",
  "things": [{ "model": "Chick", "at": [x, y, z], "turn": 0, "scale": 1, "pose": { "Head": [x,y,z, tx,ty,tz, sx,sy,sz] } }],
  "lamp": { "at": [x, y, z], "watts": 200 },
  "shots": [{ "out": "a.png", "eye": [], "at": [], "fov": 40 }] }
"""

import json
import math
import sys

import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

UP = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0))).to_4x4()


def linear(c):
    c = np.asarray(c, dtype=np.float32)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def hexed(t):
    return [int(t[i : i + 2], 16) / 255 for i in (0, 2, 4)]


def surface(material, clear=0):
    key = f"{material} {clear}"
    if key in bpy.data.materials:
        return bpy.data.materials[key]
    m = bpy.data.materials.new(key)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    body = n["Principled BSDF"]
    tone = n.new("ShaderNodeVertexColor")
    tone.layer_name = "Col"
    l.new(tone.outputs[0], body.inputs["Base Color"])
    rough = {"SmoothPlastic": 0.42, "Metal": 0.28, "Glass": 0.08, "Fabric": 0.95, "Plastic": 0.5, "Rubber": 0.85, "Leather": 0.5, "Concrete": 0.9, "Plaster": 0.9}.get(material, 0.6)
    body.inputs["Roughness"].default_value = rough
    if material in ("Metal", "DiamondPlate"):
        body.inputs["Metallic"].default_value = 0.55
    if material == "Neon":
        l.new(tone.outputs[0], body.inputs["Emission Color"])
        body.inputs["Emission Strength"].default_value = 1.35
    if clear:
        body.inputs["Alpha"].default_value = 1 - clear
    return m


def mesh_of(name, d):
    if name in bpy.data.meshes:
        return bpy.data.meshes[name]
    at = np.array(d["at"], dtype=np.float32).reshape(-1, 3)
    faces = np.array(d["faces"]).reshape(-1, 3)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(at.tolist(), [], faces.tolist())
    tone = mesh.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    c = linear(np.array(d["color"], dtype=np.float32).reshape(-1, 3) / 255)
    tone.data.foreach_set("color", np.hstack([c, np.ones((len(c), 1), dtype=np.float32)]).ravel())
    mesh.polygons.foreach_set("use_smooth", np.ones(len(faces), dtype=bool))
    mesh.normals_split_custom_set_from_vertices(np.array(d["normal"]).reshape(-1, 3).tolist())
    mesh.materials.append(surface(d["material"], d.get("clear", 0)))
    return mesh


def frame_of(v):
    """x,y,z, degrees x,y,z (YXZ), scale x,y,z."""
    v = list(v) + [0, 0, 0, 0, 0, 0, 1, 1, 1][len(v) :]
    r = Matrix.Rotation(math.radians(v[4]), 4, "Y") @ Matrix.Rotation(math.radians(v[3]), 4, "X") @ Matrix.Rotation(math.radians(v[5]), 4, "Z")
    return Matrix.Translation(v[:3]) @ r @ Matrix.Diagonal((*v[6:9], 1))


def world_of(model, pose):
    """Where every bone is, a child follows its parent."""
    done = {}

    def of(name):
        if name not in done:
            b = model["bones"][name]
            parent = b.get("parent")
            rest = Matrix.Translation(b["at"])
            own = rest @ frame_of(pose.get(name, []))
            done[name] = of(parent) @ Matrix.Translation(model["bones"][parent]["at"]).inverted() @ own if parent else own
        return done[name]

    return {k: of(k) for k in model["bones"]}


def place(book, thing, scene):
    model = book[thing["model"]]
    k = thing.get("scale", 1)
    root = Matrix.Translation(thing.get("at", [0, 0, 0])) @ Matrix.Rotation(math.radians(thing.get("turn", 0)), 4, "Y") @ Matrix.Scale(k, 4)
    bones = world_of(model, thing.get("pose", {}))
    for i, d in enumerate(model["meshes"]):
        o = bpy.data.objects.new("T", mesh_of(f"{thing['model']} {i}", d))
        o.matrix_world = UP @ root @ bones[d["bone"]]
        scene.collection.objects.link(o)


def stage(job):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
    sun.data.energy, sun.data.angle, sun.data.color = job.get("sunny", 3.2), 0.05, (1, 0.95, 0.86)
    sun.rotation_euler = (UP.to_3x3() @ Vector(job.get("sun", [-0.5, 0.8, -0.6]))).to_track_quat("Z", "Y").to_euler()
    scene.collection.objects.link(sun)
    sky = bpy.data.worlds.new("Sky")
    sky.use_nodes = True
    n, l = sky.node_tree.nodes, sky.node_tree.links
    back = n["Background"]
    back.inputs[1].default_value = job.get("ambient", 0.8)
    coord, split, ramp = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeValToRGB")
    l.new(coord.outputs["Generated"], split.inputs[0])
    l.new(split.outputs[2], ramp.inputs[0])
    ramp.color_ramp.elements[0].color = (*linear(hexed(job.get("horizon", "c9ecff"))), 1)
    ramp.color_ramp.elements[1].color = (*linear(hexed(job.get("sky", "3fa9ff"))), 1)
    ramp.color_ramp.elements[1].position = 0.45
    l.new(ramp.outputs[0], back.inputs[0])
    scene.world = sky
    if job.get("ground"):
        g = bpy.data.meshes.new("Ground")
        g.from_pydata([(-300, -300, 0), (300, -300, 0), (300, 300, 0), (-300, 300, 0)], [], [(0, 1, 2, 3)])
        m = bpy.data.materials.new("Ground")
        m.use_nodes = True
        m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*linear(hexed(job["ground"])), 1)
        m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.7
        g.materials.append(m)
        scene.collection.objects.link(bpy.data.objects.new("Ground", g))
    if job.get("lamp"):
        # Soft light behind the eyes, so that an inside is not a black hole.
        lamp = bpy.data.objects.new("Lamp", bpy.data.lights.new("Lamp", "POINT"))
        lamp.data.energy, lamp.data.shadow_soft_size = job["lamp"]["watts"], 1.5
        lamp.location = UP @ Vector(job["lamp"]["at"])
        scene.collection.objects.link(lamp)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = job.get("samples", 32)
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 4
    scene.view_settings.view_transform = "Standard"
    scene.render.resolution_x, scene.render.resolution_y = job.get("size", [1280, 720])
    camera = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
    camera.data.clip_end = 6000
    scene.collection.objects.link(camera)
    scene.camera = camera
    return scene


def look(scene, shot):
    eye, at = UP @ Vector(shot["eye"]), UP @ Vector(shot["at"])
    camera = scene.camera
    camera.location = eye
    camera.rotation_euler = (at - eye).to_track_quat("-Z", "Y").to_euler()
    camera.data.sensor_fit = "VERTICAL"
    camera.data.angle = math.radians(shot.get("fov", 40))


if __name__ == "__main__":
    book, job = json.load(open(sys.argv[1])), json.load(open(sys.argv[2]))
    scene = stage(job)
    for thing in job["things"]:
        place(book, thing, scene)
    for shot in job["shots"]:
        look(scene, shot)
        scene.render.filepath = shot["out"]
        bpy.ops.render.render(write_still=True)
