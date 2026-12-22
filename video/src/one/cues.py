"""Writes cues.json for mascot/gen_anim.py (same format as ../two/cues.py): gestures on
spoken words, faces, hops and camera angles of the "One sentence" short."""
import json, os
H = os.path.dirname(os.path.abspath(__file__))

cues = {
    "start": "oneR",
    "gestures": [
        [0.0, "oneR", {"hold": 0.3}],
        ["Roblox", "aimR", {"hold": 0.3}],
        ["horror", "wiggle", {"hold": 0.55}],
        ["AI", "aimR", {"hold": 0.6}],
        ["one", "oneR", {"hold": 0.7}],
        ["Save", "aimL", {"hold": 0.65}],
        ["Step", "oneR", {"hold": 0.5}],
        ["type", "type", {"hold": 3.2}],
        ["lies", "shrug", {"hold": 0.6}],
        [["Step", 2], "twoR", {"hold": 0.55}],
        ["Claude", "aimR", {"hold": 0.65}],
        ["plan", "holdR", {"hold": 0.5}],
        ["rooms", "aimR", {"hold": 0.5}],
        ["story", "sideR", {"hold": 0.5}],
        ["scares", "wiggle", {"hold": 0.7}],
        [["Step", 3], "count3", {"hold": 0.5}],
        ["Risebrick", "aimR", {"hold": 0.55}],
        ["brick", "hammer", {"hold": 0.75}],
        ["map", "sideR", {"hold": 0.5}],
        ["scripts", "aimR", {"hold": 0.5}],
        ["shop", "sideR", {"hold": 0.5}],
        ["something", "shrug", {"hold": 0.45}],
        [["type", 2], "type", {"hold": 0.75}],
        [22.98, "mind", {"hold": 0.4}],
        ["problem", "wag", {"hold": 0.8}],
        ["not", "shrug", {"hold": 0.7}],
        ["waitlist", "aimR", {"hold": 0.45}],
        ["risebrickcom", "aimR", {"hold": 1.1}],
        ["discount", "rub", {"hold": 0.45}],
        ["launch", "rocket", {"hold": 0.6}],
        [["you", 2], "you", {"hold": 0.5}],
        [["one", 5], "oneR", {"hold": 0.75}],
        ["Comment", "aimL", {"hold": 0.85}],
        [32.55, "oneR", {"hold": 3}],
    ],
    "faces": [
        [0.0, "wow"], ["horror", "sly"], ["AI", "wow"], ["one", "talk"], ["Save", "happy"], ["Step", "talk"], ["haunted", "sly"], ["lies", "oops"],
        [["Step", 2], "talk"], ["plan", "wow"], ["scares", "sly"], [["Step", 3], "talk"], ["Risebrick", "wow"], ["map", "talk"], ["shop", "happy"],
        ["Dont", "talk"], ["more", "wow"], ["problem", "sly"], ["not", "oops"], ["So", "talk"], ["discount", "wow"], ["Now", "talk"], ["Comment", "happy"], [32.7, "wow"],
    ],
    "hops": ["Roblox", "one", "brick", "shop", "launch"],
    "cam": [[0.0, 0, 0], ["Save", -4, 2], ["Step", 0, 5], [["Step", 2], 9, 1], [["Step", 3], 0, 1], ["map", 9, 1], ["Dont", 0, 3],
            ["problem", -2, -3], ["So", 9, 0], ["Now", 0, 0]],
}
json.dump(cues, open(H + "/cues.json", "w"), indent=1)
