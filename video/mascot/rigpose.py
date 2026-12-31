"""Shared pose code for the mascot rig (runs inside Blender).
pose(get, keyf=None): get(channel) -> value; keyf(frame) keyframes what it set.

Arm channels per side S (L = screen left):
  S.flex  forward raise (deg)   S.abd  outward raise   S.tw  upper-arm twist
  S.el    elbow bend            S.eabd forearm swing   S.wr  wrist bend
  S.pr    forearm twist (+ = palm turns toward the body)
  S.fi S.fm S.fr S.fp  curl 0..1 of index, middle, ring, pinky
  S.sp    finger spread 0..1, up to 2.6 for a V sign
  S.th    thumb curl 0..1 (1 = folded over the fingers), down to -0.8 for thumbs up
"""
import math
import bpy

R = math.radians
ROLES = (("fi", "index", -1.0), ("fm", "middle", -0.25), ("fr", "ring", 0.45), ("fp", "pinky", 1.0))
JOINT = (78, 92, 62)  # degrees of a full curl per joint, knuckle first


def clamp01(x):
    return 0.0 if x < 0 else 1.0 if x > 1 else x


def pose(get, keyf=None):
    ob = bpy.data.objects
    P = ob["rig"].pose.bones
    touched = []
    for s in "LR":
        sg = 1 if s == "L" else -1
        lat = -1 if s == "L" else 1
        P[f"up_{s}"].rotation_euler = (R(-get(f"{s}.flex")), R(sg * get(f"{s}.tw")), R(sg * get(f"{s}.abd")))
        P[f"lo_{s}"].rotation_euler = (R(-get(f"{s}.el")), 0, R(sg * get(f"{s}.eabd")))
        P[f"hand_{s}"].rotation_euler = (R(-get(f"{s}.wr") - 6), R(lat * get(f"{s}.pr")), 0)
        touched += [P[f"up_{s}"], P[f"lo_{s}"], P[f"hand_{s}"]]
        sp = min(2.6, max(0.0, get(f"{s}.sp")))  # > 1 opens a V
        for ch, role, fan in ROLES:
            c = clamp01(get(f"{s}.{ch}"))
            for j, deg in enumerate(JOINT):
                o = ob[f"f_{s}_{role}_{j}"]
                # curl toward the palm (-Y); the knuckle also fans out a little on an open hand
                o.rotation_euler = (R(-c * deg), R(lat * fan * sp * 9) if j == 0 else 0, 0)
                touched.append(o)
        th = min(1.0, max(-0.8, get(f"{s}.th")))  # < 0 sticks the thumb out
        t0, t1 = ob[f"thumb_{s}_0"], ob[f"thumb_{s}_1"]
        # rest: thumb points down and a bit out; curled: swings across the palm and bends in
        t0.rotation_euler = (R(-12 - th * 23), R(-lat * 22 + lat * th * 95), 0)
        t1.rotation_euler = (R(-th * 30), 0, 0)
        touched += [t0, t1]
    hp = ob["head_pivot"]
    hp.rotation_euler = (R(get("head.pitch")), R(get("head.roll")), R(get("head.yaw")))
    to = ob["torso"]
    to.rotation_euler = (R(get("torso.fwd")), R(get("torso.side")), R(get("torso.yaw")))
    to.location = (0, 0, get("torso.z"))
    b = get("breath")
    to.scale = (b, b, 1 + (b - 1) * 0.5)
    if keyf is not None:
        for o in touched + [hp]:
            o.keyframe_insert("rotation_euler", frame=keyf)
        for p in ("rotation_euler", "location", "scale"):
            to.keyframe_insert(p, frame=keyf)


DEFAULT = {"torso.z": 0.0, "breath": 1.0}


def getter(d):
    return lambda c: d.get(c, DEFAULT.get(c, 0.0))
