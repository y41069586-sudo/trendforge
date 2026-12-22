"""Contact sheet of poses: blender -b mascot.blend -P posesheet.py -- <out dir> [pct] [pose ...]"""
import bpy, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from poses import EXTRA
from rigpose import pose, getter
argv = sys.argv[sys.argv.index("--") + 1:]
sc = bpy.context.scene
sc.cycles.samples, sc.cycles.max_bounces, sc.render.resolution_percentage = 4, 2, int(argv[1]) if len(argv) > 1 else 30
sc.render.image_settings.color_mode = "RGBA"
if os.environ.get("THREADS"):
    sc.render.threads_mode, sc.render.threads = "FIXED", int(os.environ["THREADS"])
bpy.data.objects["key"].data.energy = float(os.environ.get("KEY", "1600"))
for n in argv[2:] or EXTRA:
    p = EXTRA[n]
    d = {f"{s}.{k}": v for s in "LR" for k, v in p[s].items()}
    d["head.pitch"], d["head.roll"], d["head.yaw"] = p["head"]
    d["torso.fwd"], d["torso.side"], d["torso.yaw"] = p["torso"]
    pose(getter(d))
    sc.render.filepath = os.path.join(argv[0], n + ".png")
    bpy.ops.render.render(write_still=True)
