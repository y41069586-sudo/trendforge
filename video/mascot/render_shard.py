"""Render one share of a mascot animation with the bpy module, on any machine (used by
.github/workflows/mascot-render.yml, needs only the repo + `pip install bpy pillow numpy`):
python render_shard.py <anim.json> <segments.json> <shard> <shards> <out dir>
segments.json: {"width", "key", "samples", "segments": [[last frame, percent], ...], "range": [first, last] (optional)}
Draws only the faces it needs, builds the mascot, renders PNGs and writes WebP with alpha."""
import json, os, runpy, sys, tempfile
H = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, H)
import bpy  # noqa: E402
from PIL import Image  # noqa: E402
from face import face_png  # noqa: E402

anim, seg, shard, shards, out = sys.argv[1], json.load(open(sys.argv[2])), int(sys.argv[3]), int(sys.argv[4]), os.path.abspath(sys.argv[5])
A = json.load(open(anim))
n = A["frames"]
r0, r1 = seg.get("range", [1, n])  # optional: only these frames changed
first, last = r0 + shard * (r1 - r0 + 1) // shards, r0 + (shard + 1) * (r1 - r0 + 1) // shards - 1
D = tempfile.mkdtemp()
os.makedirs(os.path.join(D, "faces"))
json.dump(A, open(os.path.join(D, "anim.json"), "w"))
drawn = {}
for f in sorted({1, *range(first, last + 1)}):
    key, p = str(A["faces"][f - 1]), os.path.join(D, "faces", f"f{f:04d}.png")
    if key in drawn:
        os.symlink(drawn[key], p)
    else:
        face_png(A["faces"][f - 1], p)
        drawn[key] = p
blend = os.path.join(D, "mascot.blend")


def script(name, *args):
    sys.argv = [name, "--", *map(str, args)]
    runpy.run_path(os.path.join(H, name), run_name="__main__")


script("build.py", blend)
os.makedirs(out, exist_ok=True)
os.environ["WIDTH"] = str(seg["width"])
a = 1
for b, pct in seg["segments"]:
    lo, hi = max(a, first), min(b, last)
    a = b + 1
    if lo > hi:
        continue
    bpy.ops.wm.open_mainfile(filepath=blend)
    bpy.data.objects["key"].data.energy = seg["key"]
    script("anim.py", D, os.path.join(D, "png"), lo, hi, pct, seg["samples"])
for f in range(first, last + 1):
    Image.open(os.path.join(D, "png", f"m_{f:04d}.png")).save(os.path.join(out, f"m_{f:04d}.webp"), quality=94, alpha_quality=100, method=4)
print("SHARD DONE", first, last)
