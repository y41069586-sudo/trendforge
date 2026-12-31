"""Writes cues.json for mascot/gen_anim.py: few gestures, each held while its picture stands, no hops."""
import json, os
H = os.path.dirname(os.path.abspath(__file__))
cues = {
    "start": "hold",
    "gestures": [
        [0.0, "hold", {"hold": 2.2}],
        ["Save", "you", {"hold": 0.6}],
        ["Bro", "hold", {"hold": 1.2}],
        ["Dont", "shrug", {"hold": 1.0}],
        ["describe", "thumbs2", {"hold": 0.7}],
        ["one", "oneR", {"hold": 0.6}],
        ["Go", "aimR", {"hold": 2.0}],
        ["account", "thumbs2", {"hold": 1.1}],
        ["two", "twoR", {"hold": 0.5}],
        ["furniture", "aimR", {"hold": 2.0}],
        ["anything", "thumbs2", {"hold": 1.2}],
        ["questions", "aimR", {"hold": 1.5}],
        ["map", "aimR", {"hold": 2.0}],
        ["not", "shrug", {"hold": 0.7}],
        ["join", "you", {"hold": 1.2}],
        ["first", "thumbs2", {"hold": 2.0}],
    ],
    "faces": [
        [0.0, "happy"], ["Bro", "oops"], ["Dont", "sly"], ["describe", "happy"], [["Step", 1], "talk"], ["account", "happy"], [["Step", 2], "talk"], ["Stack", "happy"],
        [["Step", 3], "talk"], ["Risebrick", "happy"], ["Its", "talk"], ["join", "happy"],
    ],
    "hops": [],
    "cam": [[0.0, 0, 0], [["Step", 1], 9, 1], ["Its", 0, 0]],
}
json.dump(cues, open(H + "/cues.json", "w"), indent=1)
