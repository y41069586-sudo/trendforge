"""Thumbnail pictures of the cat film in bright noon light: garden.webp = the finished map with the cat awake, empty.webp = the same view with nothing built.
PCT=67 SMP=16 python garden-thumb.py <out dir>   (the boy comes from thumb.py)"""
import os, sys
H0 = os.path.dirname(os.path.abspath(__file__))
WHAT = sys.argv[2] if len(sys.argv) > 2 else "garden"
sys.argv = [os.path.join(H0, "garden.py"), sys.argv[1]]
__file__ = sys.argv[0]
_g = open(__file__).read()
exec(compile(_g[:_g.index('if os.environ.get("LIST")')], "garden.py", "exec"))
os.makedirs(OUT, exist_ok=True)
for l in list(bgn.inputs[0].links):
    n.links.remove(l)
bgn.inputs[0].default_value = (0.13, 0.42, 1.0, 1)
SKYP, EXPO = 0.95, 0.25
sun_d.color, sun_d.energy = (1.0, 0.93, 0.82), 5.0
sun.rotation_euler = (-Vector((-0.55, -0.75, 0.75))).to_track_quat("-Z", "Y").to_euler()
sc.view_settings.look = "AgX - High Contrast"
show(GARD)
for f in FOG:
    f.default_value = 0.0
clear("fenceF", "house", "socks")
CAMT = list(map(float, os.environ.get("CAM", "17,5.5,47,4.5,10.5,6,30").split(",")))
if WHAT == "garden":
    kitty(2.0, 1.0, 0.0, 0.3)
    vis(GFISH, bool(os.environ.get("FISH")))
    fish(21, 9.5, 14, -0.12, 1.5)
else:
    clear(*GR)
    vis(CATHEAD, False), vis(CATBODY, False), vis(GFISH, False)
    grid = empty()
    pl = mat("7d828c", 0.7)
    box((600, 600, 0.4), (0, 0, 0.0), pl, grid, 0.01, 1)
    ln = mat("a9aeb8", 0.7)
    for i in range(-40, 41):
        box((0.09, 600, 0.02), (i * 1.4, 0, 0.21), ln, grid, 0.001, 1), box((600, 0.09, 0.02), (0, i * 1.4, 0.21), ln, grid, 0.001, 1)
vis(hero_g, False)
cams(*CAMT, 60, None, 0.0, 0)
shoot(os.path.join(OUT, WHAT + ".webp"), 95)
