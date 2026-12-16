"""
Builds a scene in Blender from an export-monster.mjs folder (blender/out for
MonsterTown, blender/out-howto for the how-to video): every mesh, material
and texture of the Three.js scene, its per-frame transforms and visibility,
point lights and the camera. Sun, sky and render settings are Blender's own.

  blender -b --python blender/build_scene.py -- [--out out-howto] [--save x.blend]
"""

import base64
import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
OUT = os.path.join(HERE, argv[argv.index("--out") + 1] if "--out" in argv else "out")
assets = json.load(open(os.path.join(OUT, "assets.json")))
PROFILE = assets.get("profile", "monster")
SAVE = argv[argv.index("--save") + 1] if "--save" in argv else os.path.join(OUT, f"{PROFILE}.blend")

FRAMES = assets["frames"]
FPS = assets["fps"]

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ------------------------------------------------------------------ helpers


def dec(s, dt):
    return np.frombuffer(base64.b64decode(s), dtype=dt) if s else None


# Own palette for Blender's daylight: the giant gets deeper, more saturated
# purples so it reads against the sky (Three.js colours were tuned for dusk).
REMAP_MONSTER = {
    "#2a2050": "#1e0630",  # body
    "#3b3168": "#2c0a40",  # skin
    "#120d22": "#0d0414",  # brow / dark
    "#9a93ad": "#7a6c60",  # plaza floor: warm stone
    "#343850": "#b8322f",  # stage top: red carpet
    "#2a2d3c": "#3a2a24",  # stage side
}
REMAP = REMAP_MONSTER if PROFILE == "monster" else {}
FUR_TINT = (0.75, 0.25, 0.62) if PROFILE == "monster" else (1, 1, 1)  # multiplies the fur's instance colours


def srgb(hexstr):
    hexstr = REMAP.get(hexstr.lower(), hexstr)
    c = [int(hexstr[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


# ------------------------------------------------------------------- images

img_dir = os.path.join(OUT, "img")
os.makedirs(img_dir, exist_ok=True)
images = []
for i, url in enumerate(assets["images"]):
    p = os.path.join(img_dir, f"{i:03d}.png")
    with open(p, "wb") as f:
        f.write(base64.b64decode(url.split(",", 1)[1]))
    im = bpy.data.images.load(p)
    im.alpha_mode = "STRAIGHT"
    images.append(im)

# ---------------------------------------------------------------- materials

mat_cache = {}


def material(mid, img, icol):
    key = (mid, img, icol)
    if key in mat_cache:
        return mat_cache[key]
    d = assets["mats"][mid]
    m = bpy.data.materials.new(f"m_{len(mat_cache)}")
    m.use_nodes = True
    nt = m.node_tree
    nodes, links = nt.nodes, nt.links
    bsdf = nodes["Principled BSDF"]
    out = nodes["Material Output"]
    base = srgb(d["color"])
    bsdf.inputs["Roughness"].default_value = d["roughness"]
    bsdf.inputs["Metallic"].default_value = d["metalness"]
    color_socket = None
    if icol:
        attr = nodes.new("ShaderNodeVertexColor")
        attr.layer_name = "icol"
        mul = nodes.new("ShaderNodeMix")
        mul.data_type = "RGBA"
        mul.blend_type = "MULTIPLY"
        mul.inputs["Factor"].default_value = 1
        mul.inputs[6].default_value = (base[0] * FUR_TINT[0], base[1] * FUR_TINT[1], base[2] * FUR_TINT[2], 1)
        links.new(attr.outputs["Color"], mul.inputs[7])
        color_socket = mul.outputs[2]
    if img >= 0:
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = images[img]
        tex.interpolation = "Linear"
        rep = d.get("repeat", [1, 1])
        if rep != [1, 1]:
            uvn = nodes.new("ShaderNodeTexCoord")
            mp = nodes.new("ShaderNodeMapping")
            mp.inputs["Scale"].default_value = (rep[0], rep[1], 1)
            links.new(uvn.outputs["UV"], mp.inputs["Vector"])
            links.new(mp.outputs["Vector"], tex.inputs["Vector"])
        if color_socket is None and d["color"].lower() == "#ffffff":
            color_socket = tex.outputs["Color"]
        else:
            mul = nodes.new("ShaderNodeMix")
            mul.data_type = "RGBA"
            mul.blend_type = "MULTIPLY"
            mul.inputs["Factor"].default_value = 1
            mul.inputs[6].default_value = (*base, 1)
            links.new(tex.outputs["Color"], mul.inputs[7])
            color_socket = mul.outputs[2]
        if d["transparent"]:
            links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
    if color_socket is not None:
        links.new(color_socket, bsdf.inputs["Base Color"])
    else:
        bsdf.inputs["Base Color"].default_value = (*base, 1)
    if d["emissiveIntensity"] > 0 and d["emissive"] != "#000000":
        bsdf.inputs["Emission Color"].default_value = (*srgb(d["emissive"]), 1)
        bsdf.inputs["Emission Strength"].default_value = d["emissiveIntensity"] * (1 if PROFILE == "monster" else 1.3)
        if d.get("emissiveMap") and img >= 0:
            em_mul = nodes.new("ShaderNodeMix")
            em_mul.data_type = "RGBA"
            em_mul.blend_type = "MULTIPLY"
            em_mul.inputs["Factor"].default_value = 1
            em_mul.inputs[6].default_value = (*srgb(d["emissive"]), 1)
            links.new(tex.outputs["Color"], em_mul.inputs[7])
            links.new(em_mul.outputs[2], bsdf.inputs["Emission Color"])
            bsdf.inputs["Specular IOR Level"].default_value = 0.0  # lava: no sky sheen at grazing angles
    if d["type"] == "MeshBasicMaterial":
        # unlit: plain emission (the stage beam is additive and faint)
        em = nodes.new("ShaderNodeEmission")
        em.inputs["Color"].default_value = (*base, 1)
        em.inputs["Strength"].default_value = 1.0 if PROFILE == "monster" else 1.6
        if color_socket is not None:
            links.new(color_socket, em.inputs["Color"])  # e.g. the laptop screen
        if d["additive"]:
            # the stage light cone reads as a grey wedge under EEVEE: drop it
            tr = nodes.new("ShaderNodeBsdfTransparent")
            links.new(tr.outputs[0], out.inputs["Surface"])
            m.surface_render_method = "BLENDED"
            m.use_transparency_overlap = False
        elif d["side"] == 1:
            # inverted-hull outline (three.js BackSide): only back faces draw, flat ink
            geo = nodes.new("ShaderNodeNewGeometry")
            tr = nodes.new("ShaderNodeBsdfTransparent")
            ink = nodes.new("ShaderNodeEmission")
            ink.inputs["Color"].default_value = (*base, 1)
            ink.inputs["Strength"].default_value = 1.0
            # camera rays only: otherwise the hull shadows everything inside it
            lp = nodes.new("ShaderNodeLightPath")
            mul = nodes.new("ShaderNodeMath")
            mul.operation = "MULTIPLY"
            links.new(geo.outputs["Backfacing"], mul.inputs[0])
            links.new(lp.outputs["Is Camera Ray"], mul.inputs[1])
            mx = nodes.new("ShaderNodeMixShader")
            links.new(mul.outputs[0], mx.inputs[0])
            links.new(tr.outputs[0], mx.inputs[1])
            links.new(ink.outputs[0], mx.inputs[2])
            links.new(mx.outputs[0], out.inputs["Surface"])
            m.use_backface_culling = False
        else:
            links.new(em.outputs[0], out.inputs["Surface"])
    elif d["transparent"] and d["opacity"] < 1:
        bsdf.inputs["Alpha"].default_value = d["opacity"]
    if d["side"] == 0 and img < 0:
        m.use_backface_culling = False
    mat_cache[key] = m
    return m


# -------------------------------------------------------------------- meshes

mesh_cache = {}


def build_mesh(gid, inst=None, inst_col=None, count=0):
    key = (gid, id(inst) if inst is not None else None)
    if key in mesh_cache:
        return mesh_cache[key]
    g = assets["geos"][gid]
    pos = dec(g["position"], np.float32).reshape(-1, 3).astype(np.float64)
    nrm = dec(g["normal"], np.float32)
    nrm = nrm.reshape(-1, 3).astype(np.float64) if nrm is not None else None
    uv = dec(g["uv"], np.float32)
    uv = uv.reshape(-1, 2) if uv is not None else None
    idx = dec(g["index"], np.uint32)
    idx = idx.astype(np.int64) if idx is not None else np.arange(len(pos))
    tris = idx.reshape(-1, 3)
    cols = None
    if inst is not None:
        mats = inst.reshape(count, 4, 4).transpose(0, 2, 1)  # column-major -> row-major
        n = len(pos)
        P = np.concatenate([pos, np.ones((n, 1))], axis=1)
        allp, alln, allt, alluv, allc = [], [], [], [], []
        for k in range(count):
            M = mats[k]
            allp.append((P @ M.T)[:, :3])
            if nrm is not None:
                R = M[:3, :3]
                nn = nrm @ np.linalg.inv(R).T
                nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-12
                alln.append(nn)
            allt.append(tris + k * n)
            if uv is not None:
                alluv.append(uv)
            if inst_col is not None:
                allc.append(np.repeat(inst_col[k : k + 1], n, axis=0))
        pos = np.concatenate(allp)
        nrm = np.concatenate(alln) if alln else None
        tris = np.concatenate(allt)
        uv = np.concatenate(alluv) if alluv else None
        cols = np.concatenate(allc) if allc else None
    me = bpy.data.meshes.new(f"g_{len(mesh_cache)}")
    me.vertices.add(len(pos))
    me.vertices.foreach_set("co", pos.astype(np.float32).ravel())
    me.loops.add(tris.size)
    me.loops.foreach_set("vertex_index", tris.ravel().astype(np.int32))
    me.polygons.add(len(tris))
    me.polygons.foreach_set("loop_start", (np.arange(len(tris)) * 3).astype(np.int32))
    me.polygons.foreach_set("loop_total", np.full(len(tris), 3, dtype=np.int32))
    if g["groups"] and inst is None:
        mi = np.zeros(len(tris), dtype=np.int32)
        for start, cnt, m_i in g["groups"]:
            mi[start // 3 : (start + cnt) // 3] = m_i
        me.polygons.foreach_set("material_index", mi)
    if uv is not None:
        layer = me.uv_layers.new(name="UVMap")
        layer.data.foreach_set("uv", uv[tris.ravel()].astype(np.float32).ravel())
    if cols is not None:
        ca = me.color_attributes.new("icol", "FLOAT_COLOR", "CORNER")
        c4 = np.concatenate([cols, np.ones((len(cols), 1))], axis=1)
        ca.data.foreach_set("color", c4[tris.ravel()].astype(np.float32).ravel())
    me.update()
    me.validate(clean_customdata=False)
    if nrm is not None and len(me.loops) == tris.size:
        me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), dtype=bool))
        me.normals_split_custom_set(nrm[tris.ravel()].tolist())
    mesh_cache[key] = me
    return me


POINT_GAIN = float(os.environ.get("POINT_GAIN", "60"))

# ---------------------------------------------------------------- read frames

nodes = {}  # uuid -> info
events = {}  # uuid -> list of (frame, state, mat, img)
cam_track = []
created_at = {}
gone_at = {}

with open(os.path.join(OUT, "frames.jsonl")) as fh:
    for line in fh:
        r = json.loads(line)
        f = r["frame"]
        for c in r["created"]:
            if c["id"] in nodes:
                gone_at.pop(c["id"], None)
                continue
            nodes[c["id"]] = c
            created_at[c["id"]] = f
        for uid, st, mid, img in r["changed"]:
            events.setdefault(uid, []).append((f, st, mid, img))
        for uid in r["gone"]:
            gone_at[uid] = f
        cam_track.append(r["cam"])

# Inline three.js materials get a new id whenever React re-creates them, so the
# same look shows up under many ids (the town had 41 834 ids for 121 looks).
# Map every id to the first id with identical settings; otherwise each id
# becomes its own material and object variant.
_canon_by_key = {}
CANON = {}
for _mid, _d in assets["mats"].items():
    CANON[_mid] = _canon_by_key.setdefault(json.dumps(_d, sort_keys=True), _mid)
for _c in nodes.values():
    if "mats" in _c:
        _c["mats"] = [CANON.get(m, m) for m in _c["mats"]]
for _uid, _ev in events.items():
    events[_uid] = [(f, st, CANON.get(m, m), img) for f, st, m, img in _ev]

print("nodes", len(nodes), "frames", len(cam_track), "materials", len(assets["mats"]), "->", len(_canon_by_key))

# ---------------------------------------------------------------- objects

root = bpy.data.objects.new("three_root", None)
sc.collection.objects.link(root)
root.rotation_euler = (math.pi / 2, 0, 0)  # three Y-up -> Blender Z-up

objs = {}  # uuid -> {variantKey: obj}
order = list(nodes.keys())

for uid in order:
    c = nodes[uid]
    vars_ = sorted({(e[2], e[3]) for e in events.get(uid, [])}, key=lambda v: (str(v[0]), v[1]))
    if c["kind"] == "group" or not vars_:
        vars_ = [(None, -1)]
    built = {}
    for vi, (mid, img) in enumerate(vars_):
        data = None
        if c["kind"] == "point":
            L = c["light"]
            data = bpy.data.lights.new(f"pt{len(objs)}", "POINT")
            data.color = srgb(L["color"])
            # three.js candela -> Blender watts (as the glTF importer does), with a gain
            data.energy = L["intensity"] * 4 * math.pi / 683 * POINT_GAIN
            data.shadow_soft_size = 0.6
        elif c["kind"] in ("mesh", "instanced"):
            if c["kind"] == "instanced":
                inst = dec(c["instances"], np.float32).astype(np.float64)
                icol = dec(c.get("instanceColor"), np.float32)
                icol = icol.reshape(-1, 3) if icol is not None else None
                data = build_mesh(c["geo"], inst, icol, c["count"])
            else:
                data = build_mesh(c["geo"])
        o = bpy.data.objects.new(f"n{len(objs)}_{vi}", data)
        sc.collection.objects.link(o)
        o.rotation_mode = "QUATERNION"
        if data is not None and c["kind"] != "point":
            has_icol = c["kind"] == "instanced" and c.get("instanceColor")
            mids = c["mats"]
            if mid is not None:
                mids = [mid] + mids[1:]
            # meshes are shared, so materials sit on the object's slots
            while len(o.data.materials) < len(mids):
                o.data.materials.append(None)
            for k, m_id in enumerate(mids):
                mat = material(m_id, img if k == 0 else -1, bool(has_icol))
                o.material_slots[k].link = "OBJECT"
                o.material_slots[k].material = mat
            o.visible_shadow = True
        built[(mid, img)] = o
    objs[uid] = built

# parents (first variant of the parent carries the children)
for uid in order:
    c = nodes[uid]
    par = objs[c["parent"]][next(iter(objs[c["parent"]]))] if c["parent"] in objs else root
    for o in objs[uid].values():
        o.parent = par

# ------------------------------------------------------------- animation


for uid in order:
    ev = events.get(uid, [])
    if not ev:
        continue
    fr = np.array([e[0] for e in ev], dtype=np.float32) + 1  # Blender frames start at 1
    st = np.array([e[1] for e in ev], dtype=np.float64)
    for (mid, img), o in objs[uid].items():
        ad = o.animation_data_create()
        act = bpy.data.actions.new(o.name)
        ad.action = act
        chans = [("location", 0, 0), ("location", 1, 1), ("location", 2, 2), ("rotation_quaternion", 0, 6), ("rotation_quaternion", 1, 3), ("rotation_quaternion", 2, 4), ("rotation_quaternion", 3, 5), ("scale", 0, 7), ("scale", 1, 8), ("scale", 2, 9)]
        for path, i, col in chans:
            vals = st[:, col]
            if np.all(vals == vals[0]):
                setattr_vec = getattr(o, path)
                setattr_vec[i] = vals[0]
                continue
            fc = act.fcurve_ensure_for_datablock(o, path, index=i)
            fc.keyframe_points.add(len(fr))
            fc.keyframe_points.foreach_set("co", np.stack([fr, vals.astype(np.float32)], 1).ravel())
            fc.keyframe_points.foreach_set("interpolation", np.zeros(len(fr), dtype=np.int32))
            fc.update()

# effective visibility per object per frame
vis_state = {}  # uuid -> array over frames of own visible flag
for uid in order:
    v = np.zeros(FRAMES, dtype=bool)
    ev = events.get(uid, [])
    for k, e in enumerate(ev):
        end = ev[k + 1][0] if k + 1 < len(ev) else FRAMES
        v[e[0] : end] = e[1][10] > 0.5
    a = created_at[uid]
    v[:a] = False
    if uid in gone_at:
        v[gone_at[uid] :] = False
    vis_state[uid] = v

eff = {}


def effective(uid):
    if uid in eff:
        return eff[uid]
    p = nodes[uid]["parent"]
    e = vis_state[uid] & (effective(p) if p in nodes else True)
    eff[uid] = e
    return e


sys.setrecursionlimit(10000)
for uid in order:
    e = effective(uid)
    ev = events.get(uid, [])
    for (mid, img), o in objs[uid].items():
        if nodes[uid]["kind"] == "group":
            continue
        cur = np.zeros(FRAMES, dtype=bool)
        for k, x in enumerate(ev):
            end = ev[k + 1][0] if k + 1 < len(ev) else FRAMES
            if (x[2], x[3]) == (mid, img) or len(objs[uid]) == 1:
                cur[x[0] : end] = True
        show = e & cur
        if show.all():
            continue
        if not show.any():
            o.hide_render = True
            o.hide_viewport = True
            continue
        ch = np.flatnonzero(np.diff(show.astype(np.int8))) + 1
        kf = np.concatenate([[0], ch])
        ad = o.animation_data_create()
        if ad.action is None:
            ad.action = bpy.data.actions.new(o.name)
        for path in ("hide_render", "hide_viewport"):
            fc = ad.action.fcurve_ensure_for_datablock(o, path)
            fc.keyframe_points.add(len(kf))
            vals = (~show[kf]).astype(np.float32)
            fc.keyframe_points.foreach_set("co", np.stack([kf.astype(np.float32) + 1, vals], 1).ravel())
            fc.keyframe_points.foreach_set("interpolation", np.zeros(len(kf), dtype=np.int32))
            fc.update()

# ------------------------------------------------------------------ camera

cam_data = bpy.data.cameras.new("cam")
cam_data.sensor_fit = "VERTICAL"
cam_data.sensor_height = 36
cam_data.clip_start = 0.1
cam_data.clip_end = 12000 if PROFILE == "town2" else 1000
cam = bpy.data.objects.new("cam", cam_data)
sc.collection.objects.link(cam)
cam.parent = root
cam.rotation_mode = "QUATERNION"
sc.camera = cam
ct = np.array(cam_track, dtype=np.float64)
fr = np.arange(len(ct), dtype=np.float32) + 1
act = bpy.data.actions.new("cam")
cam.animation_data_create().action = act
for path, i, col in [("location", 0, 0), ("location", 1, 1), ("location", 2, 2), ("rotation_quaternion", 0, 6), ("rotation_quaternion", 1, 3), ("rotation_quaternion", 2, 4), ("rotation_quaternion", 3, 5)]:
    fc = act.fcurve_ensure_for_datablock(cam, path, index=i)
    fc.keyframe_points.add(len(fr))
    fc.keyframe_points.foreach_set("co", np.stack([fr, ct[:, col].astype(np.float32)], 1).ravel())
    fc.keyframe_points.foreach_set("interpolation", np.zeros(len(fr), dtype=np.int32))
    fc.update()
lens = 18.0 / np.tan(np.radians(ct[:, 7]) / 2)
dact = bpy.data.actions.new("camlens")
cam_data.animation_data_create().action = dact
fc = dact.fcurve_ensure_for_datablock(cam_data, "lens")
fc.keyframe_points.add(len(fr))
fc.keyframe_points.foreach_set("co", np.stack([fr, lens.astype(np.float32)], 1).ravel())
fc.keyframe_points.foreach_set("interpolation", np.zeros(len(fr), dtype=np.int32))
fc.update()
# per-shot exposure, when the stage exports one (99 = keep the profile's)
EXPOSURE_TRACK = ct[:, 10] if ct.shape[1] >= 11 and np.any(ct[:, 10] < 50) else None
# depth of field, when the stage exports focus distance and f-stop
if ct.shape[1] >= 10 and np.any(ct[:, 8] > 0):
    cam_data.dof.use_dof = True
    for path, col in [("dof.focus_distance", 8), ("dof.aperture_fstop", 9)]:
        vals = np.where(ct[:, col] > 0, ct[:, col], 1000.0 if col == 8 else 16.0).astype(np.float32)
        fc = dact.fcurve_ensure_for_datablock(cam_data, path)
        fc.keyframe_points.add(len(fr))
        fc.keyframe_points.foreach_set("co", np.stack([fr, vals], 1).ravel())
        fc.keyframe_points.foreach_set("interpolation", np.zeros(len(fr), dtype=np.int32))
        fc.update()

# ------------------------------------------------- city backdrop + clouds
# Blender-only set dressing (three.js coordinates under the root): tall
# buildings in a ring around the plaza and big clouds, for depth and scale.

import bmesh
import random

random.seed(7)
CITY = PROFILE == "monster"


def flat_mat(name, hexc, rough=0.8, emit=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*srgb(hexc), 1)
    b.inputs["Roughness"].default_value = rough
    if emit:
        b.inputs["Emission Color"].default_value = (*srgb(hexc), 1)
        b.inputs["Emission Strength"].default_value = emit
    return m


def building_mat(wall):
    m = bpy.data.materials.new("bld_" + wall)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    br = nt.nodes.new("ShaderNodeTexBrick")
    br.offset = 0
    br.squash = 1
    br.inputs["Scale"].default_value = 0.3
    br.inputs["Mortar Size"].default_value = 0.35
    br.inputs["Mortar Smooth"].default_value = 0.0
    br.inputs["Brick Width"].default_value = 1.0
    br.inputs["Row Height"].default_value = 1.0
    br.inputs["Color1"].default_value = (*srgb("#3d5a78"), 1)
    br.inputs["Color2"].default_value = (*srgb("#4f7396"), 1)
    br.inputs["Mortar"].default_value = (*srgb(wall), 1)
    # windows on the walls (x/y faces), not on the roof: rotate coords per axis
    nt.links.new(tc.outputs["Object"], br.inputs["Vector"])
    nt.links.new(br.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.6
    return m


def box_mesh(name, w, h, d):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co.x *= w
        v.co.y *= h
        v.co.z *= d
        v.co.y += h / 2
    bm.to_mesh(me)
    bm.free()
    return me


walls = [] if not CITY else ["#efe4cf", "#d98a5f", "#c9b79a", "#f4efe6", "#9fb4c8", "#e3c08d", "#7fa9a3", "#d6d0c4"]
bmats = [building_mat(w) for w in walls]
roof = flat_mat("roof", "#5b5550")
city = bpy.data.objects.new("city", None)
sc.collection.objects.link(city)
city.parent = root
k = 0
for ring, (r0, r1, hmin, hmax, n) in enumerate([] if not CITY else [(52, 68, 18, 40, 34), (74, 96, 30, 70, 40), (105, 135, 45, 95, 44)]):
    for i in range(n):
        a = (i + random.random() * 0.6) / n * 2 * math.pi
        r = random.uniform(r0, r1)
        x, z = math.sin(a) * r, -5 + math.cos(a) * r
        w, d, h = random.uniform(9, 17), random.uniform(9, 17), random.uniform(hmin, hmax)
        me = box_mesh(f"bld{k}", w, h, d)
        me.materials.append(random.choice(bmats))
        o = bpy.data.objects.new(f"bld{k}", me)
        sc.collection.objects.link(o)
        o.parent = city
        o.location = (x, 0, z)
        o.rotation_euler = (0, -a + random.uniform(-0.1, 0.1), 0)
        cap = bpy.data.objects.new(f"cap{k}", box_mesh(f"cap{k}", w * 0.9, 1.2, d * 0.9))
        cap.data.materials.append(roof)
        sc.collection.objects.link(cap)
        cap.parent = o
        cap.location = (0, h, 0)
        k += 1

cloud_m = flat_mat("cloud", "#ffffff", 1.0, 0.35)
for c in range(16 if CITY else 0):
    a = random.uniform(0, 2 * math.pi)
    r = random.uniform(150, 230)
    cx, cz, cy = math.sin(a) * r, -5 + math.cos(a) * r, random.uniform(55, 110)
    s0 = random.uniform(10, 20)
    for j in range(random.randint(6, 10)):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=s0 * random.uniform(0.55, 1.0))
        o = bpy.context.object
        o.data.materials.append(cloud_m)
        o.data.shade_smooth()
        o.parent = root
        o.location = (cx + random.uniform(-2.2, 2.2) * s0 * math.cos(a), cy + random.uniform(-0.2, 0.5) * s0, cz - random.uniform(-2.2, 2.2) * s0 * math.sin(a))
        o.scale = (1.0, 0.7, 1.0)
        o.visible_shadow = False

# ------------------------------------------------------- light, sky, render

world = bpy.data.worlds.new("world")
sc.world = world
world.use_nodes = True
wn = world.node_tree
sky = wn.nodes.new("ShaderNodeTexSky")
sky.sky_type = "MULTIPLE_SCATTERING"
sky.sun_elevation = math.radians(32 if CITY else 38)
sky.sun_rotation = math.radians(200)
wn.links.new(sky.outputs[0], wn.nodes["Background"].inputs[0])
wn.nodes["Background"].inputs[1].default_value = 0.22
if PROFILE == "town2":
    # bright saturated toy sky: a gradient on the view direction (Blender Z up), not a physical sky
    tc = wn.nodes.new("ShaderNodeTexCoord")
    sep = wn.nodes.new("ShaderNodeSeparateXYZ")
    ramp = wn.nodes.new("ShaderNodeValToRGB")
    wn.links.new(tc.outputs["Generated"], sep.inputs[0])
    wn.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
    els = ramp.color_ramp.elements
    els[0].position = 0.0
    els[0].color = (*srgb("#cfeaff"), 1)
    els[1].position = 0.55
    els[1].color = (*srgb("#1d63e0"), 1)
    mid = els.new(0.12)
    mid.color = (*srgb("#8cc7ff"), 1)
    wn.links.new(ramp.outputs["Color"], wn.nodes["Background"].inputs[0])
    wn.nodes["Background"].inputs[1].default_value = 1.0

sun_d = bpy.data.lights.new("sun", "SUN")
sun_d.energy = 2.4 if CITY else 4.2 if PROFILE == "town2" else 1.7
sun_d.angle = math.radians(2.5)
sun_d.color = (1.0, 0.96, 0.9)
sun = bpy.data.objects.new("sun", sun_d)
sc.collection.objects.link(sun)
sun.rotation_euler = (math.radians(40), 0, math.radians(205)) if PROFILE == "town2" else (math.radians(58), 0, math.radians(200))

sc.render.engine = "BLENDER_EEVEE"
sc.eevee.taa_render_samples = 2
sc.eevee.use_shadows = True
sc.eevee.shadow_ray_count = 1
sc.eevee.shadow_step_count = 4
sc.eevee.use_raytracing = False
sc.eevee.use_fast_gi = False
sc.render.resolution_x = 1080
sc.render.resolution_y = 1920
sc.render.fps = FPS
sc.frame_start = 1
sc.frame_end = FRAMES
if CITY:
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Punchy"
    sc.view_settings.exposure = -0.35
else:
    # toy colours and lava stay saturated (AgX / PBR Neutral bleach them to pastel)
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    sc.view_settings.exposure = -0.75
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGB"

if EXPOSURE_TRACK is not None:
    base_exp = sc.view_settings.exposure
    vals = np.where(EXPOSURE_TRACK < 50, EXPOSURE_TRACK, base_exp).astype(np.float32)
    sc.animation_data_create()
    sact = sc.animation_data.action or bpy.data.actions.new("scene")
    sc.animation_data.action = sact
    fc = sact.fcurve_ensure_for_datablock(sc, "view_settings.exposure")
    fc.keyframe_points.add(len(fr))
    fc.keyframe_points.foreach_set("co", np.stack([fr, vals], 1).ravel())
    fc.keyframe_points.foreach_set("interpolation", np.zeros(len(fr), dtype=np.int32))
    fc.update()
bpy.ops.wm.save_as_mainfile(filepath=SAVE)
print("saved", SAVE)
