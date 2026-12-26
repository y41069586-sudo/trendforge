"""Offline geometry review of an engine-built Place. Run only in fresh background Blender."""
import json
import math
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError("Run in a fresh background session")
folder = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
config = json.loads((folder / "src/shared/Config.json").read_text())
points = config["systems"].get("camera/sequence", {}).get("points", [])
rooms = config["world"]["rooms"]
outdoor = config["world"].get("outdoor")
spacing = outdoor["spacing"] if outdoor else 32
plans = "--plans" in sys.argv
study = plans or "--study" in sys.argv or "--interiors" in sys.argv
if "--rooms" in sys.argv:
    requested = sys.argv[sys.argv.index("--rooms")+1:]
    points = []
    for r in rooms:
        if requested and r["id"] not in requested:
            continue
        x, y, z = spacing*r["x"], 16*r.get("floor",0), spacing*r["z"]
        if outdoor:
            for link in config["world"]["links"]:
                if r["id"] not in (link["from"], link["to"]):
                    continue
                other = link["to"] if link["from"] == r["id"] else link["from"]
                dest = next(t for t in rooms if t["id"] == other)
                if r.get("building"):
                    dx, dz = dest["x"]-r["x"], dest["z"]-r["z"]
                    if plans:
                        points.append(dict(position=[x,y+100,z],lookAt=[x,y,z],
                                           label=r["id"]+"-plan",up=(-dx,dz),scale=r["pad"]*1.1))
                        continue
                    if r.get("activity") and "--interiors" in sys.argv:
                        depth = r["pad"]/2-10
                        for side in (-1, 1):
                            offset = side*(r["pad"]/2-11)*.51
                            points.append(dict(position=[x-dx*2,y+5.5,z-dz*2],
                                               lookAt=[x-dx*depth*.85-dz*offset,y+3.3,z-dz*depth*.85+dx*offset],
                                               label=r["id"]+("-left" if side<0 else "-right")))
                        continue
                    dist = r["pad"]*.78
                    points.append(dict(position=[x+dist*dx+dz*dist*.45,y+22,z+dist*dz-dx*dist*.45],
                                       lookAt=[x-dx*10,y+8,z-dz*10],label=r["id"]+"-front"))
                    continue
                points.append(dict(position=[x, y+7, z], lookAt=[
                    spacing*dest["x"], 16*dest.get("floor",0)+3, spacing*dest["z"]],
                    label=r["id"]+"-"+other))
            continue
        for side in (1, -1):
            points.append(dict(position=[x, y+5, z+side*2], lookAt=[x+side*9, y+3, z-side*8],
                               label=r["id"]+("-west" if side<0 else "-east")))
    if not points:
        raise ValueError("No matching rooms")
if "--views" in sys.argv:
    # Viewpoints planned by the world review for this exact export.
    points = json.loads(Path(sys.argv[sys.argv.index("--views")+1]).read_text())
named = "--rooms" in sys.argv or "--views" in sys.argv
tree = ET.parse(folder / "game.rbxlx")
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 8 if "--rooms" in sys.argv else 20
scene.cycles.use_denoising = False
scene.render.resolution_x, scene.render.resolution_y = 960, 540
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.view_settings.exposure = 0.6
materials = {}
overview = outdoor and not named
if outdoor:
    scene.world = bpy.data.worlds.new("Sky")
    scene.world.color = (.55, .74, .94)
    bpy.ops.object.light_add(type="SUN", rotation=(.5, -.45, -.25))
    bpy.context.object.data.energy = 3.2
    bpy.context.object.data.angle = .12
    scene.render.resolution_x, scene.render.resolution_y = 1200, 900
    scene.cycles.samples = 5
    if study:
        scene.render.resolution_percentage = 60
        scene.cycles.max_bounces = 2
        scene.cycles.samples = 5
    scene.view_settings.exposure = .1
if overview:
    xs = [spacing*r["x"] for r in rooms]
    zs = [spacing*r["z"] for r in rooms]
    cx, cz = (min(xs)+max(xs))/2, (min(zs)+max(zs))/2
    cy = sum(r.get("floor", 0)*16 for r in rooms)/len(rooms)
    extent = max(max(xs)-min(xs), max(zs)-min(zs))+110
    points = [dict(position=[cx+extent*.54,cy+extent,cz+extent*.8],lookAt=[cx,cy,cz])]
basis = Matrix(((1,0,0),(0,0,-1),(0,1,0)))


def position(x, y, z):
    return Vector((x, -z, y))


def vector(node):
    return [float(node.findtext(axis)) for axis in "XYZ"]


def material(rgb, kind):
    key = (rgb, kind)
    if key not in materials:
        mat = bpy.data.materials.new(str(key))
        mat.use_nodes = True
        shader = mat.node_tree.nodes.get("Principled BSDF").inputs
        color = [(((rgb >> shift) & 255) / 255) ** 2.2 for shift in (16, 8, 0)] + [1]
        shader["Base Color"].default_value = color
        shader["Roughness"].default_value = 0.46
        if kind == 1088:
            shader["Metallic"].default_value = 0.35
        if kind == 288:
            shader["Emission Color"].default_value = color
            shader["Emission Strength"].default_value = 3
        # A diagnostic studio shader keeps all surfaces legible even in enclosed rooms.
        if outdoor and study:
            nodes, links = mat.node_tree.nodes, mat.node_tree.links
            ao = nodes.new("ShaderNodeAmbientOcclusion")
            ao.samples = 5
            ao.inputs["Distance"].default_value = 3.5
            normal = nodes.new("ShaderNodeNewGeometry")
            dot = nodes.new("ShaderNodeVectorMath")
            dot.operation = "DOT_PRODUCT"
            dot.inputs[1].default_value = (.20, -.24, .38)
            links.new(normal.outputs["Normal"], dot.inputs[0])
            light = nodes.new("ShaderNodeMath")
            light.operation = "ADD"
            light.inputs[1].default_value = .95 if kind != 288 else 2
            links.new(dot.outputs["Value"], light.inputs[0])
            emission = nodes.new("ShaderNodeEmission")
            ao.inputs["Color"].default_value = color
            links.new(ao.outputs["Color"], emission.inputs["Color"])
            links.new(light.outputs[0], emission.inputs[1])
            links.new(emission.outputs[0], nodes.get("Material Output").inputs["Surface"])
        materials[key] = mat
    return materials[key]


def lamp(location, color, watts, radius):
    bpy.ops.object.light_add(type="POINT", location=location)
    light = bpy.context.object.data
    light.energy, light.color, light.shadow_soft_size = watts, color, radius


# Import exported map geometry and its rotation. No script or external asset loading.
world = next(item for item in tree.findall('.//Item[@class="Folder"]')
             if item.findtext('./Properties/string[@name="Name"]') == "Map")
focus = next(r for r in rooms if r["id"] == sys.argv[sys.argv.index("--pickup")+1]) if "--pickup" in sys.argv else None
card = None
levels = {room["id"]: room["light"] for room in config["world"]["rooms"]}
bpy.ops.mesh.primitive_cube_add(size=1)
cube = bpy.context.object.data.copy()
bpy.data.objects.remove(bpy.context.object, do_unlink=True)
def solid(add, turn=None):
    add()
    mesh = bpy.context.object.data.copy()
    bpy.data.objects.remove(bpy.context.object, do_unlink=True)
    if turn:
        mesh.transform(turn)
    return mesh
wedge = bpy.data.meshes.new("Wedge")
# Blender axes. The tall side of a Roblox wedge is its back.
wedge.from_pydata([(-.5, -.5, -.5), (.5, -.5, -.5), (-.5, .5, -.5), (.5, .5, -.5), (-.5, -.5, .5), (.5, -.5, .5)], [],
    [(0, 2, 3, 1), (0, 1, 5, 4), (0, 4, 2), (1, 3, 5), (2, 4, 5, 3)])
# Part.Shape tokens: 0 ball, 1 block, 2 cylinder along X, 3 wedge.
meshes = {
    0: solid(lambda: bpy.ops.mesh.primitive_uv_sphere_add(radius=.5, segments=24, ring_count=12)),
    1: cube,
    2: solid(lambda: bpy.ops.mesh.primitive_cylinder_add(radius=.5, depth=1, vertices=28), Matrix.Rotation(1.5707963, 4, "Y")),
    3: wedge,
}
cuts = {r["id"]: 16*r.get("floor",0)+6.5 for r in rooms}
for room in world.findall('./Item[@class="Model"]'):
    level = levels[room.findtext('./Properties/string[@name="Name"]')]
    for item in room.findall('./Item[@class="Part"]'):
        part = item.find("Properties")
        if float(part.findtext('float[@name="Transparency"]', "0")) >= 1:
            continue
        name = part.findtext('string[@name="Name"]')
        x, y, z = vector(part.find('Vector3[@name="size"]'))
        pose = position(*vector(part.find('CoordinateFrame[@name="CFrame"]')))
        if plans:
            # Section the building at 6.5 studs above its own floor. Keep the export untouched.
            plane = cuts[room.findtext('./Properties/string[@name="Name"]')]
            bottom = pose.z-y/2
            if bottom >= plane:
                continue
            y = min(y, plane-bottom)
            pose.z = bottom+y/2
        # A sphere mesh stretches with its block, unlike a ball part.
        shape = 0 if item.find('./Item[@class="SpecialMesh"]') is not None else int(part.findtext('token[@name="shape"]', "1"))
        obj = bpy.data.objects.new(name, meshes[shape].copy())
        scene.collection.objects.link(obj)
        if focus:
            obj["part"] = name
            if name == "Card" and room.findtext('./Properties/string[@name="Name"]') == focus["id"]:
                card = obj
        obj.location = pose
        obj.scale = (x, z, y)
        frame = part.find('CoordinateFrame[@name="CFrame"]')
        rot = Matrix([[float(frame.findtext(f"R{i}{j}")) for j in range(3)] for i in range(3)])
        obj.rotation_euler = (basis @ rot @ basis.transposed()).to_euler()
        obj.data.materials.append(material(int(part.findtext('Color3uint8')), int(part.findtext('token[@name="Material"]'))))
        if name.startswith("House_Fixture"):
            lamp(pose + Vector((0, 0, -.7)), (1, .84, .64), 3200, 2)
        if name == "Lamp":
            lamp(pose + Vector((0, 0, -1.5)), (1, .77, .49), 1800 * level, 1)
            lamp(pose + Vector((-6, 4, -5)), (.22, .68, 1), 900, 2)

if focus:
    if card is None or outdoor:
        raise ValueError("Expected an indoor pickup")
    # Sample the actual exported card, not a reconstruction from the room plan.
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    origin = position(32*focus["x"], 16*focus.get("floor", 0)+5, 32*focus["z"])
    points = []
    measurements = []
    for label, offset in (("center", Vector()), ("across", Vector((0, card.location.y-origin.y, 0))),
                          ("along", Vector((card.location.x-origin.x, 0, 0)))):
        eye = origin + offset
        hits = 0
        blockers = {}
        for u in (-.4, 0, .4):
            for v in (-.4, 0, .4):
                aim = card.matrix_world @ Vector((u, v, 0))
                ray = aim - eye
                hit, _, _, _, obj, _ = scene.ray_cast(deps, eye, ray.normalized(), distance=ray.length+.01)
                if not hit:
                    raise RuntimeError("Incomplete visibility measurement")
                if obj == card:
                    hits += 1
                else:
                    name = obj["part"]
                    blockers[name] = blockers.get(name, 0) + 1
        points.append(dict(label=label, position=[eye.x, eye.z, -eye.y],
                           lookAt=[card.location.x, card.location.z, -card.location.y]))
        measurements.append(dict(view=label, visible=hits, blockers=blockers))
    (folder / "visibility.json").write_text(json.dumps(measurements, indent=2))
    scene.render.resolution_x, scene.render.resolution_y = 640, 360
    scene.cycles.seed = 7
    scene.cycles.samples = 12
    scene.cycles.max_bounces = 1

bpy.ops.object.camera_add()
cam = scene.camera = bpy.context.object
cam.data.lens = 24
if overview:
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = extent*1.52
    cam.data.clip_end = extent*4
if "--views" in sys.argv:
    cam.data.sensor_fit = "VERTICAL"
    cam.data.angle = math.radians(70)
    cam.data.clip_end = 4096
    scene.render.resolution_x, scene.render.resolution_y = 640, 360
    scene.render.resolution_percentage = 100
    scene.cycles.samples = 16
    scene.cycles.max_bounces = 2
    scene.cycles.use_denoising = True
for index, point in enumerate(points):
    cam.location = position(*point["position"])
    aim = position(*point["lookAt"]) - cam.location
    cam.rotation_euler = aim.to_track_quat("-Z", "Y").to_euler()
    if "up" in point:
        ux, uy = point["up"]
        cam.data.type = "ORTHO"
        cam.data.ortho_scale = point["scale"]
        cam.rotation_euler = Matrix(((uy,ux,0),(-ux,uy,0),(0,0,1))).to_euler()
    label = point.get("label", f"camera-{index:02}") if focus or named else f"camera-{index:02}"
    if not label.replace("-", "").replace("_", "").isalnum():
        raise ValueError("Invalid camera name")
    scene.render.filepath = str(folder / "preview" / (label+".png"))
    bpy.ops.render.render(write_still=True)
