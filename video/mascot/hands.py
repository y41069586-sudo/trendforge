"""Only the mascot's hands and cuffs, waving with wiggling fingers (seamless 1 s loop at 60 fps):
blender -b mascot.blend -P hands.py -- <out dir> [start end] [pct]"""
import bpy, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from poses import EXTRA  # noqa: E402
from rigpose import pose, getter  # noqa: E402

a = sys.argv[sys.argv.index("--") + 1:]
sc = bpy.context.scene
for o in bpy.data.objects:
    if o.type == "MESH":
        n = o.name
        o.hide_render = not (n.startswith(("cuff_", "wristcyl_", "palmbox_", "fp_", "tp_")))
m = bpy.data.materials["hood_dk"].node_tree.nodes["Principled BSDF"].inputs["Base Color"]
m.default_value = (0.72, 0.19, 0.08, 1)
bpy.data.objects["key"].data.energy = 1250
P = EXTRA["wiggle"]


def apply(scene, *_):
    u = (scene.frame_current - 1) / 60 * 2 * math.pi
    d = {f"{s}.{k}": v for s in "LR" for k, v in P[s].items()}
    for s, ph in (("L", 0.0), ("R", 0.8)):
        d[f"{s}.eabd"] += 12 * math.sin(u + ph)
        d[f"{s}.el"] += 5 * math.sin(u + ph + 1)
        for n, f in enumerate(("fi", "fm", "fr", "fp")):
            d[f"{s}.{f}"] = 0.24 + 0.24 * math.sin(2 * u - n * 0.95 + ph)
    pose(getter(d))


bpy.app.handlers.frame_change_pre.append(apply)
c = sc.cycles
c.samples, c.max_bounces, c.use_fast_gi = 6, 3, True
if os.environ.get("THREADS"):
    sc.render.threads_mode, sc.render.threads = "FIXED", int(os.environ["THREADS"])
sc.render.use_persistent_data = True
sc.render.resolution_percentage = int(a[3]) if len(a) > 3 else 100
sc.render.image_settings.color_mode = "RGBA"
sc.render.filepath = os.path.join(a[0], "p_")
sc.frame_start, sc.frame_end = (int(a[1]), int(a[2])) if len(a) > 2 else (1, 60)
bpy.ops.render.render(animation=True)
