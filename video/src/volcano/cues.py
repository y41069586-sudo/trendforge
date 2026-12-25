"""Mascot of the long video: writes cues.json for mascot/gen_anim.py. After gen_anim.py ran, "slice" keeps
only the frames where he is on screen (anim.json, segments.json for the renderer, shows.json for the video).
  python3 src/volcano/cues.py ; python3 mascot/gen_anim.py ... ; python3 src/volcano/cues.py slice <anim dir>"""
import json, os, re, sys
H = os.path.dirname(os.path.abspath(__file__))
VO, END, FPS = 0.3, 331.0, 60
W = json.load(open(H + "/words.json"))
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())


def at(sec, word, n=1, end=False):
    for w in W:
        if w["c"] == sec and norm(w["w"]) == norm(word):
            n -= 1
            if n == 0:
                return round(w["e" if end else "s"] + VO, 3)
    raise SystemExit(f"{sec} {word}")


a = at
# on screen: start, end, side/size of the figure (cx, hem y, height of the picture), who looks where
SHOWS = [
    [a("hook", "Bro") - .35, a("hook", "Including") - .1, 520, 1130, 1420],
    [a("hook", "And", 3) - .1, a("idea", "This") - .1, 1400, 1130, 1420],
    [a("s1", "Step") - .3, a("s1", "You") - .1, 480, 1130, 1420],
    [a("s1", "See") - .15, a("s1", "Click") - .1, 330, 1110, 1010],
    [a("s1", "youre") - .35, a("s2", "Step") - .25, 420, 1120, 1240],
    [a("s2", "Step") - .2, a("s2", "Because") - .1, 480, 1130, 1420],
    [a("s2", "Then") - .1, a("s2", "Now") - .1, 1600, 1110, 1010],
    [a("s3", "Step") - .3, a("s3", "Because") - .1, 480, 1130, 1420],
    [a("s3", "Its") - .1, a("s4", "Step") - .15, 330, 1110, 1010],
    [a("s4", "See") - .3, a("s4", "Dont") - .1, 520, 1130, 1420],
    [a("s4", "And", 3) - .1, a("s4", "Because") - .1, 960, 1130, 1420],
    [a("s4", "But") - .1, a("s5", "Okay") - .15, 1440, 1130, 1420],
    [a("s5", "Okay") - .1, a("s5", "Light") - .1, 480, 1130, 1420],
    [a("s6", "Step") - .3, a("s6", "Click") - .1, 480, 1130, 1420],
    [a("end", "So") - .2, a("end", "Prompting") - .1, 960, 1130, 1420],
    [a("end", "So", 2) - .1, a("end", "You", 2) - .1, 480, 1130, 1420],
    [a("end", "Its") - .2, END, 420, 1130, 1420],
]
h = lambda s: {"hold": s}
G = [
    [a("hook", "Bro") - .3, "shrug", h(1.6)], [a("hook", "You"), "no", h(.9)], [a("hook", "next"), "talk", h(.4)], [a("hook", "Ill"), "you", h(.5)], [a("hook", "every"), "aimR", h(1.1)],
    [a("hook", "stay"), "stop", h(.8)], [a("hook", "end"), "rub", h(.9)], [a("hook", "way"), "aimL", h(1.7)], [a("hook", "save"), "you", h(.8)], [a("hook", "lets"), "rocket", h(.9)],
    [a("s1", "Step"), "oneR", h(.6)], [a("s1", "Connect") - .15, "apart", h(.45)], [a("s1", "everything"), "plug", h(.9)],
    [a("s1", "See"), "aimR", h(2.6)], [a("s1", "Its"), "you", h(.9)],
    [a("s1", "youre"), "thumbs2", h(1.1)], [a("s1", "No"), "shrug", h(.9)], [a("s1", "Restart"), "you", h(1.0)],
    [a("s2", "Step"), "twoR", h(.6)], [a("s2", "prompt"), "type", h(.8)], [a("s2", "games"), "wag", h(1.5)],
    [a("s2", "one"), "oneR", h(.7)], [a("s2", "most"), "aimL", h(1.1)], [a("s2", "Dont"), "wag", h(.9)], [a("s2", "Show"), "aimL", h(1.2)],
    [a("s3", "Step"), "count3", h(.6)], [a("s3", "small"), "hold", h(.9)], [a("s3", "Never"), "wag", h(1.6)],
    [a("s3", "great"), "thumbs2", h(.8)], [a("s3", "Until"), "mind", h(1.4)],
    [a("s4", "See"), "shrug", h(2.0)], [a("s4", "Relax"), "stop", h(.8)], [a("s4", "bugs"), "shrug", h(.7)], [a("s4", "report"), "you", h(1.0)],
    [a("s4", "And", 3), "rub", h(.9)], [a("s4", "promised"), "you", h(.8)],
    [a("s4", "yours"), "you", h(1.2)], [a("s4", "cant"), "no", h(1.5)], [a("s4", "Only"), "you", h(.9)],
    [a("s5", "works"), "thumbs2", h(.8)], [a("s5", "kind"), "shrug", h(1.1)], [a("s5", "step"), "talk", h(.4)], [a("s5", "alive"), "mind", h(1.0)],
    [a("s6", "Step"), "wave2", h(.7)], [a("s6", "people"), "cheer", h(.9)],
    [a("end", "way"), "thumbs2", h(.8)], [a("end", "works"), "cheer", h(.7)], [a("end", "honest"), "stop", h(.7)],
    [a("end", "remember"), "rub", h(.9)], [a("end", "building"), "aimR", h(1.6)],
    [a("end", "not"), "no", h(.9)], [a("end", "join"), "aimR", h(1.0)], [a("end", "at"), "aimR", h(1.9)],
    [a("end", "got"), "thumbs2", h(.9)], [a("end", "one", 2), "oneR", h(.9)], [a("end", "yours"), "you", h(.8)], [a("end", "Write"), "type", h(1.2)], [a("end", "subscribe"), "aimR", h(1.4)], [a("end", "next"), "cheer", h(.9)], [END - 8.6, "wave", h(1.8)], [END - 4.6, "aimR", h(1.6)], [END - 2.2, "wave", h(1.6)],
]
F = [
    [0, "happy"], [a("hook", "Bro") - .3, "oops"], [a("hook", "You"), "sly"], [a("hook", "next"), "talk"], [a("hook", "every"), "wow"], [a("hook", "stay"), "talk"], [a("hook", "end"), "sly"], [a("hook", "So"), "happy"],
    [a("s1", "Step"), "talk"], [a("s1", "everything"), "wow"], [a("s1", "See"), "sly"], [a("s1", "Its"), "talk"], [a("s1", "youre"), "wow"], [a("s1", "No"), "oops"], [a("s1", "Restart"), "talk"],
    [a("s2", "Step"), "talk"], [a("s2", "die") - .2, "oops"], [a("s2", "Then"), "talk"], [a("s2", "Dont"), "sly"], [a("s2", "Show"), "happy"],
    [a("s3", "Step"), "talk"], [a("s3", "Never"), "oops"], [a("s3", "Its"), "happy"], [a("s3", "Until"), "oops"],
    [a("s4", "See") - .2, "oops"], [a("s4", "Relax"), "sly"], [a("s4", "report"), "talk"], [a("s4", "trick"), "wow"], [a("s4", "But"), "talk"], [a("s4", "Only"), "happy"],
    [a("s5", "works"), "happy"], [a("s5", "But"), "oops"], [a("s5", "alive"), "wow"], [a("s6", "Step"), "talk"], [a("s6", "people"), "happy"],
    [a("end", "works"), "happy"], [a("end", "But"), "sly"], [a("end", "So", 2), "sly"], [a("end", "building"), "happy"], [a("end", "Its"), "talk"], [a("end", "join"), "happy"], [a("end", "one", 2), "wow"], [a("end", "yours"), "sly"], [a("end", "subscribe"), "happy"],
]
HOPS = [a("hook", "have"), a("hook", "lets"), a("s1", "everything"), a("s1", "youre"), a("s3", "great"), a("s4", "trick"), a("s5", "works"), a("s6", "people"), a("end", "works"), a("end", "building"), a("end", "join"), a("end", "one", 2), a("end", "subscribe"), END - 8.4]
# he turns towards the pictures: positive azimuth = body to the right
CAM = [[0, 0, 0]] + [[s[0] - .8, 9 if s[2] < 900 else -9 if s[2] > 1000 else 0, 1] for s in SHOWS]
if len(sys.argv) < 2:
    json.dump({"start": "idle", "gestures": sorted(G, key=lambda x: x[0]), "faces": F, "hops": HOPS, "cam": CAM}, open(H + "/cues.json", "w"), indent=1)
    print("seconds on screen %.1f" % sum(min(END, s[1] + .45) - s[0] for s in SHOWS), "frames", sum(int((min(END, s[1] + .45) - s[0]) * FPS) for s in SHOWS))
else:
    A = json.load(open(sys.argv[2] + "/anim.json"))
    idx, shows, off = [], [], 0
    for s in SHOWS:
        f0, f1 = int(s[0] * FPS), min(A["frames"], int((s[1] + .45) * FPS))
        shows.append({"a": round(s[0], 3), "b": round(s[1], 3), "f0": f0, "f1": f1, "off": off, "cx": s[2], "hem": s[3], "h": s[4]})
        idx += range(f0, f1); off += f1 - f0
    out = {"fps": FPS, "frames": len(idx), "ch": {k: [round(v[i], 3) for i in idx] for k, v in A["ch"].items()}, "faces": [A["faces"][i] for i in idx]}
    json.dump(out, open(H + "/anim.json", "w"), separators=(",", ":"))
    json.dump(shows, open(H + "/shows.json", "w"), indent=1)
    json.dump({"width": 1152, "key": 1250, "samples": 5, "segments": [[len(idx), 100]]}, open(H + "/segments.json", "w"))
    print(len(idx), "frames")
