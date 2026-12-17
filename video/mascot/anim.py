"""Apply anim.json to the mascot and render (inside Blender):
blender -b mascot.blend -P anim.py -- <anim dir> <out dir> [start end] [pct] [samples]
Frames are written as <out>/m_####.png with alpha."""
import bpy, json, math, os, sys

argv = sys.argv[sys.argv.index("--") + 1:]
D, OUT = argv[0], argv[1]
A = json.load(open(os.path.join(D, "anim.json")))
start = int(argv[2]) if len(argv) > 2 else 1
end = int(argv[3]) if len(argv) > 3 else A["frames"]
pct = int(argv[4]) if len(argv) > 4 else 100
smp = int(argv[5]) if len(argv) > 5 else 12

sc = bpy.context.scene
sc.render.fps = A["fps"]
sc.frame_start, sc.frame_end = 1, A["frames"]
ob = bpy.data.objects
rig = ob["rig"]
P = rig.pose.bones
C = A["ch"]
R = math.radians

# face sequence from this episode
img = bpy.data.materials["face"].node_tree.nodes["faceimg"]
im = bpy.data.images.load(os.path.join(D, "faces", "f0001.png"))
im.source = "SEQUENCE"
img.image = im
img.image_user.frame_duration = A["frames"]
img.image_user.frame_start = 1
img.image_user.frame_offset = 0
img.image_user.use_auto_refresh = True

FINGER_INDEX = {"L": [3, 2, 1, 0], "R": [0, 1, 2, 3]}  # index finger first, next to the thumb


def key(o, path, f):
    o.keyframe_insert(path, frame=f)


for i in range(A["frames"]):
    f = i + 1
    g = lambda c: C[c][i]
    for s in "LR":
        sg = 1 if s == "L" else -1
        P[f"up_{s}"].rotation_euler = (R(-g(f"{s}.flex")), R(sg * g(f"{s}.tw")), R(sg * g(f"{s}.abd")))
        P[f"lo_{s}"].rotation_euler = (R(-g(f"{s}.el")), 0, R(sg * C[f"{s}.eabd"][i]))
        P[f"hand_{s}"].rotation_euler = (R(-g(f"{s}.wr") - 8), 0, 0)
        for pb in (P[f"up_{s}"], P[f"lo_{s}"], P[f"hand_{s}"]):
            pb.keyframe_insert("rotation_euler", frame=f)
        for n, k in enumerate(FINGER_INDEX[s]):
            c = g(f"{s}.f{n}")
            b0, b1 = ob[f"f_{s}_{k}_0"], ob[f"f_{s}_{k}_1"]
            b0.rotation_euler = (R(-c * 85), 0, 0)
            b1.rotation_euler = (R(-c * 95), 0, 0)
            key(b0, "rotation_euler", f)
            key(b1, "rotation_euler", f)
        th = ob[f"thumb_{s}"]
        th.rotation_euler = (R(-g(f"{s}.th") * 55), sg * 0.9 * (1 - 0.4 * g(f"{s}.th")), 0)
        key(th, "rotation_euler", f)
    hp = ob["head_pivot"]
    hp.rotation_euler = (R(g("head.pitch")), R(g("head.roll")), R(g("head.yaw")))
    key(hp, "rotation_euler", f)
    to = ob["torso"]
    to.rotation_euler = (R(g("torso.fwd")), R(g("torso.side")), R(g("torso.yaw")))
    to.location = (0, 0, g("torso.z"))
    b = g("breath")
    to.scale = (b, b, 1 + (b - 1) * 0.5)
    for p in ("rotation_euler", "location", "scale"):
        key(to, p, f)

sc.render.resolution_percentage = pct
sc.cycles.samples = smp
sc.render.use_persistent_data = True
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGBA"
sc.render.filepath = os.path.join(OUT, "m_")
sc.frame_start, sc.frame_end = start, end
os.makedirs(OUT, exist_ok=True)
bpy.ops.render.render(animation=True)
print("RENDERED", start, end)
