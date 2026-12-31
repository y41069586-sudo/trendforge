"""Extra poses for the mascot (used by gen_anim.py): counting, typing, wagging a finger, plugging two things together, holding objects...
Same channels as rigpose.py. "osc" names a motion layered on top (see gen_anim.py)."""

RELAX = dict(fi=0.2, fm=0.27, fr=0.34, fp=0.42, sp=0.12, th=0.2)
OPEN = dict(fi=0.03, fm=0.03, fr=0.05, fp=0.08, sp=1.2, th=-0.4)
FIST = dict(fi=1, fm=1, fr=1, fp=1, sp=0, th=1)
POINT = dict(fi=0, fm=1, fr=1, fp=1, sp=0, th=1)  # counting: thumb folded
AIM = dict(fi=0, fm=1, fr=1, fp=1, sp=0, th=-0.75)  # pointing: thumb out, so it reads as the index finger
CUP = dict(fi=0.16, fm=0.14, fr=0.18, fp=0.24, sp=0.9, th=0.05)


def arm(flex=5, abd=6, tw=0, el=14, wr=0, pr=75, eabd=0, fingers=RELAX, **kw):
    return {**dict(flex=flex, abd=abd, tw=tw, el=el, wr=wr, pr=pr, eabd=eabd), **fingers, **kw}


TALK_L = arm(26, 14, 20, 72, 0, 40, fi=0.14, fm=0.2, fr=0.26, fp=0.32, sp=0.35)
TALK_R = arm(22, 16, 20, 66, 0, 40, fi=0.14, fm=0.2, fr=0.26, fp=0.32, sp=0.35)
# raised hand: pr > 90 turns the palm to the viewer, so thumb and index sit on the inner side
UP = dict(flex=22, abd=48, tw=78, el=100, pr=128)


def both(a, **kw):
    return dict(L=dict(a), R=dict(a), **kw)


EXTRA = {
    "two": dict(L=arm(**{**UP, "abd": 58, "pr": 128}, fingers=POINT, fm=0, sp=2.4), R=arm(**{**UP, "abd": 58, "pr": 128}, fingers=POINT, fm=0, sp=2.4), head=(-3, 0, 0), torso=(-3, 0, 0), osc="bob"),
    "oneR": dict(L=dict(TALK_L), R=arm(**UP, fingers=POINT), head=(-2, -6, 6), torso=(0, 2, 6)),
    "twoR": dict(L=dict(TALK_L), R=arm(**{**UP, "pr": 128}, fingers=POINT, fm=0, sp=2.4), head=(-2, -6, 6), torso=(0, 2, 6)),
    "hold": both(arm(14, 32, 26, 80, -8, 0, fingers=CUP), head=(6, 0, 0), torso=(-2, 0, 0), osc="weigh"),
    "holdR": dict(L=dict(TALK_L), R=arm(14, 36, 30, 82, -8, 0, fingers=CUP), head=(6, -5, 16), torso=(0, 3, 8), look=(0.7, 0.3)),
    "holdL": dict(R=dict(TALK_R), L=arm(14, 36, 30, 82, -8, 0, fingers=CUP), head=(6, 5, -16), torso=(0, -3, -8), look=(-0.7, 0.3)),
    "type": both(arm(20, 8, -12, 74, -14, 178, fi=0.3, fm=0.3, fr=0.34, fp=0.38, sp=0.45, th=0.3), head=(14, 0, 0), torso=(7, 0, 0), look=(0.0, 0.8), osc="type"),
    "thumbs": dict(L=dict(TALK_L), R=arm(48, 20, 0, 62, 0, 88, fingers=FIST, th=-0.9), head=(-4, -8, 4), torso=(-3, 2, 6)),
    "thumbs2": both(arm(48, 20, 0, 62, 0, 88, fingers=FIST, th=-0.9), head=(-5, 0, 0), torso=(-4, 0, 0)),
    "wag": dict(L=dict(TALK_L), R=arm(36, 34, 40, 104, 0, 140, fingers=AIM), head=(3, 7, -3), torso=(0, -2, 5), osc="wag"),
    "apart": both(arm(34, 52, 18, 70, 0, 88, fingers=FIST), head=(5, 0, 0), torso=(-3, 0, 0), look=(0, 0.5)),
    "plug": both(arm(44, 2, -34, 74, 0, 88, fingers=FIST), head=(12, 0, 0), torso=(5, 0, 0), look=(0, 0.7)),
    "mind": both(arm(40, 72, 88, 98, 0, 135, fingers=OPEN), head=(-9, 0, 0), torso=(-5, 0, 0), osc="wiggle"),
    "wiggle": both(arm(30, 50, 74, 112, 0, 135, fingers=OPEN), head=(-3, 0, 0), torso=(-2, 0, 0), osc="wiggle"),
    "hammer": dict(L=arm(30, 6, -26, 78, 8, 0, fingers=CUP), R=arm(44, 10, -22, 88, 0, 88, fingers=FIST), head=(8, 0, -4), torso=(3, 0, -4), look=(0, 0.5), osc="hammer"),
    # pointing up and to the side, palm to the viewer (R = screen right, L = screen left)
    "aimR": dict(L=dict(TALK_L), R=arm(-6, 138, 0, 10, 0, 0, fingers=AIM), head=(-7, -3, 17), torso=(-2, 3, 8), look=(0.8, -0.5), osc="jab"),
    "aimL": dict(R=dict(TALK_R), L=arm(-6, 138, 0, 10, 0, 0, fingers=AIM), head=(-7, 3, -17), torso=(-2, -3, -8), look=(-0.8, -0.5), osc="jab"),
    "sideR": dict(L=dict(TALK_L), R=arm(4, 112, 0, 34, 0, 0, fingers=AIM), head=(-1, -5, 18), torso=(0, 4, 9), look=(0.9, 0), osc="jab"),
    "rub": dict(L=dict(TALK_L), R=arm(38, 34, 34, 96, -10, -10, fi=0.42, fm=0.42, fr=0.8, fp=0.9, sp=0, th=0.75), head=(0, -9, 6), torso=(-2, 2, 6), osc="rub"),
    "rocket": dict(L=arm(18, 20, 10, 50, 0, 60, fingers=FIST), R=arm(-5, 158, 0, 8, 0, 110, fingers=FIST), head=(-13, -4, 8), torso=(-6, 5, 4), look=(0.5, -0.9)),
    "you": dict(L=arm(10, 24, 20, 62, 0, 60, fingers=FIST), R=arm(76, 10, 0, 12, 0, 60, fingers=AIM), head=(5, 5, -3), torso=(6, 0, -8)),
    "stop": dict(L=arm(10, 24, 20, 62, 0, 60, fingers=FIST), R=arm(**{**UP, "flex": 56, "abd": 26, "el": 96, "pr": 140}, fingers=OPEN, sp=0.15, th=0.1), head=(5, 6, -4), torso=(4, 0, -6), osc="bob"),
    "wave2": dict(L=dict(TALK_L), R=arm(12, 68, 90, 105, 0, 140, fingers=OPEN), head=(-4, -6, -6), torso=(0, 3, -6), osc="wave2"),
}
