"""Apply anim.json to the mascot and render (inside Blender):
blender -b mascot.blend -P anim.py -- <anim dir> <out dir> [start end] [pct] [samples]
Frames are written as <out>/m_####.png with alpha.
With <out dir> = --tips it renders nothing and writes <anim dir>/tips.json: the
index fingertip, palm and head centre per frame, in image coordinates (0..1, y down)."""
import bpy, json, math, os, sys
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rigpose import pose  # noqa: E402
from bpy_extras.object_utils import world_to_camera_view  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:]
D, OUT = argv[0], argv[1]
A = json.load(open(os.path.join(D, "anim.json")))
start = int(argv[2]) if len(argv) > 2 else 1
end = int(argv[3]) if len(argv) > 3 else A["frames"]
pct = int(argv[4]) if len(argv) > 4 else 100
smp = int(argv[5]) if len(argv) > 5 else 6

sc = bpy.context.scene
sc.render.fps = A["fps"]
sc.frame_start, sc.frame_end = 1, A["frames"]
C = A["ch"]

# face sequence from this episode
img = bpy.data.materials["face"].node_tree.nodes["faceimg"]
im = bpy.data.images.load(os.path.join(D, "faces", "f0001.png"))
im.source = "SEQUENCE"
img.image = im
img.image_user.frame_duration = A["frames"]
img.image_user.frame_start = 1
img.image_user.frame_offset = 0
img.image_user.use_auto_refresh = True

sc.render.resolution_x = int(os.environ.get("WIDTH", sc.render.resolution_x))  # wider frame for stretched arms
CAM, PIV = sc.camera, Vector((0.15, 0, 2.75))
D0 = CAM.location - PIV


def apply(scene, *_):
    """pose the rig for the current frame (no keyframes: 2400 frames start in a second)"""
    i = max(0, min(A["frames"] - 1, scene.frame_current - 1))
    pose(lambda c: C[c][i])
    if "cam.az" in C:  # orbit around the chest, on top of the camera from build.py
        d = Matrix.Rotation(math.radians(C["cam.az"][i]), 3, "Z") @ D0
        side = d.cross(Vector((0, 0, 1))).normalized()
        d = Matrix.Rotation(math.radians(-C["cam.el"][i]), 3, side) @ d
        CAM.location = PIV + d
        CAM.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()


bpy.app.handlers.frame_change_pre.append(apply)

if OUT == "--tips":
    cam, ob = sc.camera, bpy.data.objects
    tips = {"L": [], "R": [], "palmL": [], "palmR": [], "head": []}
    for f in range(1, A["frames"] + 1):
        sc.frame_set(f)
        for s in "LR":
            p = world_to_camera_view(sc, cam, ob[f"tip_{s}"].matrix_world.translation)
            tips[s].append([round(p.x, 4), round(1 - p.y, 4)])
            q = world_to_camera_view(sc, cam, ob[f"palm_{s}"].matrix_world @ Vector((0, -0.1, -0.35)))
            tips[f"palm{s}"].append([round(q.x, 4), round(1 - q.y, 4)])
        h = world_to_camera_view(sc, cam, ob["head_pivot"].matrix_world @ Vector((0, 0, 0.74)))
        tips["head"].append([round(h.x, 4), round(1 - h.y, 4)])
    json.dump(tips, open(os.path.join(D, "tips.json"), "w"))
    print("TIPS", A["frames"])
    raise SystemExit(0)

sc.render.resolution_percentage = pct
# fast settings: same look as 12 samples with full bounces (checked side by side), ~3x faster on CPU
c = sc.cycles
c.samples = smp
c.use_adaptive_sampling, c.adaptive_threshold = True, 0.08
c.max_bounces, c.diffuse_bounces, c.glossy_bounces = 3, 2, 1
c.transmission_bounces, c.volume_bounces, c.transparent_max_bounces = 0, 0, 2
c.caustics_reflective = c.caustics_refractive = False
c.use_fast_gi = True
c.denoising_prefilter = "FAST"
for m in bpy.data.materials:
    for n in (m.node_tree.nodes if m.node_tree else []):
        if n.type == "BSDF_PRINCIPLED":
            for k in ("Subsurface Weight", "Sheen Weight", "Coat Weight"):
                if k in n.inputs:
                    n.inputs[k].default_value = 0.0
sc.render.use_persistent_data = True
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGBA"
sc.render.filepath = os.path.join(OUT, "m_")
sc.frame_start, sc.frame_end = start, end
sc.frame_step = int(os.environ.get("STEP", "1"))
os.makedirs(OUT, exist_ok=True)
bpy.ops.render.render(animation=True)
print("RENDERED", start, end)
