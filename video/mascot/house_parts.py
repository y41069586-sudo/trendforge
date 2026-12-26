"""The cake house of toys.py in separate layers with the same camera, for the build animation on risebrick.com/skill.
python house_parts.py <out dir>     env PX (900), SMP (64), LAYERS (7,8 = only these). Stacked from h0 to h9 the pictures give the whole house."""
import os
import sys

OUT_ = sys.argv[1]
os.environ.setdefault("PX", "900")
os.environ.setdefault("SMP", "64")
sys.argv = [sys.argv[0], OUT_, "house"]
_t = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "toys.py")).read()
__file__ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "toys.py")
exec(_t)  # renders the whole house first, which also sets the camera

ROOT = TOY["house"][0]


def layer(o):
    m = o.matrix_world @ (sum((Vector(c) for c in o.bound_box), Vector()) / 8)
    if o.parent.name != BODY.name and m.z < 2.0:
        return None if m.x < -1.15 else 9 if abs(m.x) < 0.5 and m.y < -1 else 8   # hidden side window, door, windows
    if o.active_material == PINK:
        return 5
    if m.z > 2.1:
        return 7 if m.y < 0 else 6          # berries in front, berries and candle behind
    return 0 if m.z < 0.6 else 1 if m.z < 0.75 else 2 if m.z < 1.35 else 3 if m.z < 1.52 else 4


parts = [o for o in tree_of(ROOT) if o.type == "MESH" and not o.hide_render]
BODY = max({o.parent for o in parts}, key=lambda p: len([c for c in p.children]))
where = {o: layer(o) for o in parts}
print("LAYERS", [list(where.values()).count(i) for i in range(10)])
for i in map(int, os.environ.get("LAYERS", "0,1,2,3,4,5,6,7,8,9").split(",")):
    for o in parts:
        o.hide_render = where[o] != i
    r.filepath = os.path.join(OUT_, f"h{i}.png")
    bpy.ops.render.render(write_still=True)
