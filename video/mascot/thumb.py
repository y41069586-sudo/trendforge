"""Thumbnail pictures from the "Host" film, in bright noon light: the giant dog over the city and the boy alone (transparent).
PCT=50 SMP=32 python thumb.py <out dir> [bg|boy]"""
import os, sys
H0 = os.path.dirname(os.path.abspath(__file__))
WHAT = sys.argv[2] if len(sys.argv) > 2 else "bg"
sys.argv = [os.path.join(H0, "host.py"), sys.argv[1]]
__file__ = sys.argv[0]
_h = open(__file__).read()
exec(compile(_h[:_h.index('if __name__ == "__main__":')], "host.py", "exec"))
os.makedirs(OUT, exist_ok=True)
# noon: clear blue sky, white sun from the front left
for l in list(bgn.inputs[0].links):
    n.links.remove(l)
bgn.inputs[0].default_value = (0.13, 0.42, 1.0, 1)
SKYP, EXPO = 0.95, 0.25
sun_d.color, sun_d.energy = (1.0, 0.93, 0.82), 5.5
sun.rotation_euler = (-Vector((-0.55, -0.75, 0.75))).to_track_quat("-Z", "Y").to_euler()
for m in bpy.data.materials:
    for q in (m.node_tree.nodes if m.node_tree else []):
        if q.type == "EMISSION" and abs(q.inputs[1].default_value - 0.72) < 1e-4:
            q.inputs[0].default_value = (0.35, 0.68, 1.0, 1)
sc.view_settings.look = "AgX - High Contrast"
if WHAT == "bg":
    show(CITY)
    vis(hero_g, False), vis(LEASH, False)
    dog(DOG, 14, 0, 0.0, float(os.environ.get("YAW", -1.8)), BIG, 0, 0, 0.35, 0.8, (0, 4, 10))
    cam_look(*map(float, os.environ.get("CAM", "-6,-66,9,2,0,20.5").split(",")), 31, 60)
    shoot(os.path.join(OUT, "bg.webp"), 95)
else:
    show(TOWN)
    for s in ALLSETS:
        vis(s, False)
    vis(DOG["g"], False), vis(LEASH, False), vis(hero_g, True)
    for f in FOG:
        f.default_value = 0.0
    look(0.95, "open", 0, 0.0, 0.0, 0.6, (0.6, 0.6, 0), 1.0)
    HOLDUP = dict(flex=40, abd=74, tw=60, el=62, wr=0, pr=90, **GRIP)
    POINT = [dict(flex=20, abd=80, tw=20, el=14, wr=0, pr=90, fi=0, fm=1, fr=1, fp=1, sp=0, th=0.9), dict(flex=52, abd=62, tw=30, el=30, wr=0, pr=90, fi=0, fm=1, fr=1, fp=1, sp=0, th=0.9), dict(THUMB)][int(os.environ.get("ARM", 0))]
    hero(0, 0, 0, R(6), 0, 0, {"L": HOLDUP, "R": POINT}, head=(-4, 6, 6), torso=(-3, 0, 0), s=1.3)
    cam_look(0.1, -4.4, 1.9, 0.1, 0, 2.02, 45, 16)
    lamp_((-3, -1.0, 3.6), (0, 0, 1.9), 1.2, 260, (1, 1, 1)), lamp_((3.4, 2.2, 3.2), (0, 0, 1.9), 1.2, 420, (0.75, 0.88, 1))
    r.film_transparent, r.image_settings.color_mode = True, "RGBA"
    r.filepath = os.path.join(OUT, "boy.png")
    bpy.ops.render.render(write_still=True)
