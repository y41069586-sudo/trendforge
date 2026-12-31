"""Writes cues.json for mascot/gen_anim.py: gestures, faces, hops and camera angles of the couch short."""
import json, os
H = os.path.dirname(os.path.abspath(__file__))
cues = {
    "start": "hold",
    "gestures": [
        [0.0, "hold", {"hold": 0.6}],
        ["Roblox", "cheer", {"hold": 0.5}],
        [["one", 1], "oneR", {"hold": 0.6}],
        ["Save", "you", {"hold": 0.5}],
        [["one", 2], "oneR", {"hold": 0.3}],
        ["Go", "aimR", {"hold": 1.2}],
        [["create", 2], "you", {"hold": 0.2}],
        ["account", "thumbs2", {"hold": 0.3}],
        ["two", "twoR", {"hold": 0.3}],
        ["Type", "type", {"hold": 1.6}],
        ["truck", "aimR", {"hold": 0.7}],
        ["steep", "wiggle", {"hold": 0.5}],
        ["anything", "wag", {"hold": 0.4}],
        ["three", "talk", {"hold": 0.3}],
        ["few", "aimR", {"hold": 0.6}],
        ["build", "hammer", {"hold": 1.4}],
        ["sounds", "wiggle", {"hold": 0.3}],
        [["this", 2], "aimR", {"hold": 0.5}],
        ["game", "cheer", {"hold": 0.8}],
        ["couch", "apart", {"hold": 0.4}],
        ["tip", "wiggle", {"hold": 0.5}],
        ["watch", "stop", {"hold": 0.5}],
        ["piano", "aimR", {"hold": 0.4}],
        [28.6, "cheer", {"hold": 0.8}],
        ["Its", "shrug", {"hold": 0.5}],
        ["join", "you", {"hold": 0.5}],
        [["risebrickcom", 2], "hold", {"hold": 0.6}],
        ["first", "cheer", {"hold": 0.8}],
    ],
    "faces": [
        [0.0, "happy"], ["Roblox", "wow"], ["from", "sly"], ["Save", "happy"], [["Step", 1], "talk"], [["risebrickcom", 1], "wow"], ["account", "happy"], [["Step", 2], "talk"],
        ["Stack", "happy"], ["steep", "wow"], ["anything", "sly"], [["Step", 3], "talk"], ["Risebrick", "happy"], ["even", "wow"], [["this", 2], "sly"], ["game", "wow"], ["couch", "happy"],
        ["tip", "oops"], ["watch", "talk"], ["piano", "wow"], [29.0, "happy"], ["Its", "oops"], ["join", "happy"], ["first", "wow"],
    ],
    "hops": ["Roblox", ["risebrickcom", 1], "game", "piano", ["risebrickcom", 2], "first"],
    "cam": [[0.0, 0, 0], [["Step", 1], 9, 1], ["Its", 0, 0]],
}
json.dump(cues, open(H + "/cues.json", "w"), indent=1)
