"""Aim the index finger at points on screen (inside Blender):
blender -b mascot.blend -P solve.py -- <points.json> <solved.json>
points.json: [{"id", "side", "x", "y"}] with x, y in pixels of the mascot render
(960x1200, y down). For each point a grid search over the arm angles finds the
pose whose finger and whole arm both line up with the point on screen, with the
arm stretched out (not foreshortened), the elbow soft and the hand off the face."""
import bpy, json, math, os, sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rigpose import pose, getter  # noqa: E402
from bpy_extras.object_utils import world_to_camera_view  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:]
pts = json.load(open(argv[0]))
sc = bpy.context.scene
cam, ob = sc.camera, bpy.data.objects
W, H = sc.render.resolution_x, sc.render.resolution_y
for o in ob:
    for m in getattr(o, "modifiers", []):
        m.show_viewport = False  # bones and empties only: skip mesh evaluation

FINGERS = {"fi": 0, "fm": 1, "fr": 1, "fp": 1, "th": -0.75, "sp": 0, "pr": 0}


def px(o):
    p = world_to_camera_view(sc, cam, o.matrix_world.translation)
    return Vector((p.x * W, (1 - p.y) * H))


def ang(a, b):
    if a.length < 1e-6 or b.length < 1e-6:
        return 0.0
    return math.acos(max(-1, min(1, a.normalized().dot(b.normalized()))))


def evaluate(side, flex, abd, el):
    d = {f"{side}.{k}": v for k, v in FINGERS.items()}
    d.update({f"{side}.flex": flex, f"{side}.abd": abd, f"{side}.el": el})
    pose(getter(d))
    bpy.context.view_layer.update()
    rig = ob["rig"]
    sh = rig.matrix_world @ rig.pose.bones[f"up_{side}"].head
    p = world_to_camera_view(sc, cam, sh)
    return Vector((p.x * W, (1 - p.y) * H)), px(ob[f"f_{side}_index_0"]), px(ob[f"tip_{side}"]), px(ob["head_pivot"])


out = {}
for q in pts:
    side, T = q["side"], Vector((q["x"], q["y"]))
    reach = {}
    cache = {}

    def cost(flex, abd, el):
        k = (round(flex, 2), round(abd, 2), round(el, 2))
        if k not in cache:
            S, K, Tip, Hd = evaluate(side, flex, abd, el)
            c = ang(Tip - K, T - Tip) * 1.0 + ang(Tip - S, T - S) * 0.8
            c += max(0.0, 0.85 - (Tip - S).length / 560) * 3.0  # stretched in the picture plane
            c += ((el - 14) / 40) ** 2 * 0.25 + (max(0, flex - 40) / 50) ** 2 * 0.3
            c += max(0.0, abd - 146) / 12  # a clear diagonal, never straight up
            if (Tip - (Hd + Vector((0, -150)))).length < 230:
                c += 2.0  # keep the hand off the face
            cache[k] = c
        return cache[k]

    best = min(((cost(f, a, e), f, a, e) for f in range(-10, 91, 10) for a in range(0, 176, 10) for e in (0, 12, 24, 36)))
    for step in (4, 1.5):
        _, f0, a0, e0 = best
        cand = [(cost(f, a, e), f, a, e) for f in (f0 - step, f0, f0 + step) for a in (a0 - 2 * step, a0, a0 + 2 * step) for e in (max(0, e0 - step), e0, e0 + step)]
        best = min(cand + [best])
        best = min(best, *[(cost(f, a, e), f, a, e) for f in (f0 - 2 * step, f0 + 2 * step) for a in (a0 - 3 * step, a0 + 3 * step) for e in (e0,)])
    c, f, a, e = best
    S, K, Tip, Hd = evaluate(side, f, a, e)
    out[q["id"]] = {"flex": f, "abd": a, "el": e, "cost": round(c, 3), "tip": [round(Tip.x), round(Tip.y)], "aim_deg": round(math.degrees(ang(Tip - K, T - Tip)), 1)}
    print("SOLVED", q["id"], out[q["id"]])
json.dump(out, open(argv[1], "w"), indent=1)
