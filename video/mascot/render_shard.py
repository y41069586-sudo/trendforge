"""Render one share of a mascot animation with the bpy module, on any machine (used by
.github/workflows/mascot-render.yml, needs only the repo + `pip install bpy pillow numpy`):
python render_shard.py <anim.json> <segments.json> <shard> <shards> <out dir>
segments.json: {"width", "key", "samples", "segments": [[last frame, percent], ...], "range": [first, last] (optional),
"skip": [first, last] (optional, frames nobody sees)}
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
s0, s1 = seg.get("skip", [r1 + 1, r1])
want = [f for f in range(r0, r1 + 1) if not s0 <= f <= s1]
mine = want[shard * len(want) // shards:(shard + 1) * len(want) // shards]
runs = [[mine[0], mine[-1]]] if mine[-1] - mine[0] < len(mine) else [[mine[0], s0 - 1], [s1 + 1, mine[-1]]]
D = tempfile.mkdtemp()
os.makedirs(os.path.join(D, "faces"))
json.dump(A, open(os.path.join(D, "anim.json"), "w"))
drawn = {}
for f in sorted({1, *mine}):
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
    for first, last in runs:
        lo, hi = max(a, first), min(b, last)
        if lo > hi:
            continue
        bpy.ops.wm.open_mainfile(filepath=blend)
        bpy.data.objects["key"].data.energy = seg["key"]
        script("anim.py", D, os.path.join(D, "png"), lo, hi, pct, seg["samples"])
    a = b + 1
for f in mine:
    Image.open(os.path.join(D, "png", f"m_{f:04d}.png")).save(os.path.join(out, f"m_{f:04d}.webp"), quality=94, alpha_quality=100, method=4)
print("SHARD DONE", mine[0], mine[-1])
