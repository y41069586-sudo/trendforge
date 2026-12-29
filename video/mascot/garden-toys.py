"""The things of the cat game one by one on a clear background, for the title cards of the film (public/props/cattoys/*.webp).
PCT=60 SMP=32 python garden-toys.py <out dir> [cat,fish,...]"""
import os, sys
H0 = os.path.dirname(os.path.abspath(__file__))
WHAT = sys.argv[2].split(",") if len(sys.argv) > 2 else None
sys.argv = [os.path.join(H0, "garden.py"), sys.argv[1]]
__file__ = sys.argv[0]
_g = open(__file__).read()
exec(compile(_g[:_g.index('if os.environ.get("LIST")')], "garden.py", "exec"))
from PIL import Image
os.makedirs(OUT, exist_ok=True)
r.film_transparent = True
r.resolution_x, r.resolution_y, r.resolution_percentage = 1500, 1500, round(PCT)
r.image_settings.color_mode = "RGBA"
sun_d.energy *= 1.1


def tree(o):
    return [o] + [q for c in o.children for q in tree(c)]


def toy(name, keep, cam):
    """keep = groups that stay; cam = camera and target in studs and the lens"""
    if WHAT and name not in WHAT:
        return
    for f in FOG:
        f.default_value = 0.0
    ok = {q.name for k in keep for q in tree(k)}
    was = [(o, o.hide_render) for o in bpy.data.objects if o.type in ("MESH", "CURVE")]
    for o, h in was:
        if o.name not in ok:
            o.hide_render = True
    cams(*cam, 60, None, 0.0, 0)
    p = os.path.join(OUT, name + ".png")
    r.filepath = p
    bpy.ops.render.render(write_still=True)
    for o, h in was:
        o.hide_render = h
    im = Image.open(p).convert("RGBA")
    b = im.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox()
    print("TOY", name, im.size, b, flush=True)
    im.crop(b).save(os.path.join(OUT, name + ".webp"), "WEBP", quality=90, method=6)
    os.remove(p)


def scene_(awake=0.0, turn=0.0):
    show(GARD)
    kitty(2.0, awake, 0, turn)
    look(0.6, "happy", 0, 0, 0.2, 0.3)


scene_(); toy("cat", [CATHEAD, CATBODY], (34, 12, 62, -4, 6, 0, 46))
scene_(1, 0.25); toy("catup", [CATHEAD, CATBODY], (34, 12, 62, -3, 9, 0, 40))
scene_(); fish(0, 0, 0, 0.25, 1.0); toy("fish", [GFISH], (6, 2.5, 30, 0, 0, 0, 60))
scene_(); toy("house", [GR["house"]], (12, 15, 6, -11, 6, 55, 42))
scene_(); toy("socks", [GR["socks"]], (4, 9, 66, -10, 3, 42, 60))
scene_(); boy(0, 0, -14, 0, 0, {"L": CARRY, "R": CARRY}, head=(-4, 0, 0)); fish(0, 7.7, 0, 0.1, 1.0); toy("boyfish", [hero_g, GFISH], (-5, 5, 34, 0, 5.6, 0, 52))
scene_(); look(0.0, "open", 0, -0.5, 0.2); boy(0, 0, 118, 0.6, 0.2, {"L": TIPA, "R": TIPA}, head=(4, 0, 0), torso=(12, 0, 0), bend=(0.2, 0.35)); toy("boysneak", [hero_g], (3, 4.4, 30, 0, 3.4, 0, 70))
scene_(); look(0.6, "open", 0, 0, 0.1, 0.4); boy(0, 0, -10, 0, 0, {"L": dict(REST, flex=-5, abd=150, el=12, **GRIP), "R": OPEN_}, head=(-3, 0, 4)); toy("boywave", [hero_g], (-4, 4.6, 30, 0, 3.9, 0, 66))
scene_(); GR["house"].location.x = P(0, 0, 0).x; toy("hidden", [GR["house"], CATHEAD, CATBODY], (50, 17, 100, 0, 6, 26, 30))
scene_(); vis(COINS[0], True); COINS[0].location, COINS[0].rotation_euler, COINS[0].scale = P(0, 0, 0), (0, 0, 0.5), (1.5,) * 3; toy("coin", [COINS[0]], (0, 1.2, 14, 0, 0, 0, 90))
scene_(); toy("stand", [GR["stand"], GFISH], (24, 12, 2, 20, 4, -34, 62))
scene_(); dress(True); look(0.6, "open", 0, 0, 0.1, 0.4); boy(0, 0, 10, 0, 0, {"R": dict(REST, flex=-5, abd=150, el=12, **GRIP), "L": OPEN_}, head=(-3, 0, -4)); toy("friend", [hero_g], (4, 4.6, 30, 0, 3.9, 0, 66)); dress(False)
