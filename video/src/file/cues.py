"""Writes cues.json for mascot/gen_anim.py: gestures, faces, hops and camera angles of the
"This free file teaches Claude how to make Roblox games" short."""
import json, os
H = os.path.dirname(os.path.abspath(__file__))
cues = {
    "start": "hold",
    "gestures": [
        [0.0, "hold", {"hold": 0.7}],
        ["teaches", "aimR", {"hold": 0.4}],
        ["Roblox", "cheer", {"hold": 0.5}],
        ["Save", "you", {"hold": 0.5}],
        ["Same", "twoR", {"hold": 0.4}],
        ["without", "shrug", {"hold": 0.7}],
        ["with", "cheer", {"hold": 0.5}],
        ["rules", "talk", {"hold": 0.3}],
        ["Idea", "mind", {"hold": 0.6}],
        [["One", 1], "aimR", {"hold": 0.6}],
        ["play", "you", {"hold": 0.4}],
        ["more", "wag", {"hold": 0.4}],
        [["one", 2], "oneR", {"hold": 0.25}],
        ["Get", "hold", {"hold": 0.4}],
        ["free", "thumbs2", {"hold": 0.3}],
        ["risebrickcom", "aimR", {"hold": 1.2}],
        ["join", "you", {"hold": 0.4}],
        ["Risebrick", "aimR", {"hold": 0.4}],
        ["two", "twoR", {"hold": 0.25}],
        ["open", "aimR", {"hold": 1.4}],
        ["upload", "rocket", {"hold": 0.4}],
        [["Step", 3], "talk", {"hold": 0.4}],
        ["Write", "type", {"hold": 1.8}],
        ["ten", "wiggle", {"hold": 0.6}],
        ["bake", "aimR", {"hold": 0.4}],
        ["grows", "apart", {"hold": 0.4}],
        ["house", "cheer", {"hold": 0.4}],
        ["builds", "hammer", {"hold": 1.2}],
        ["tests", "aimR", {"hold": 0.6}],
        ["So", "hold", {"hold": 0.3}],
        [["your", 1], "you", {"hold": 0.4}],
        ["into", "shrug", {"hold": 0.5}],
    ],
    "faces": [
        [0.0, "happy"], ["Roblox", "wow"], ["Save", "happy"], ["Same", "talk"], ["without", "oops"], [["And", 1], "sly"], ["with", "wow"], ["Three", "talk"], ["Idea", "happy"],
        ["small", "talk"], ["play", "happy"], [["Step", 1], "talk"], ["free", "wow"], ["risebrickcom", "happy"], ["join", "sly"], ["Risebrick", "happy"], [["Step", 2], "talk"],
        ["upload", "wow"], [["Step", 3], "talk"], ["ten", "wow"], ["Like", "sly"], ["grows", "wow"], ["Then", "talk"], ["tests", "happy"], ["So", "sly"], ["cake", "happy"],
    ],
    "hops": [["Roblox", 1], "with", "free", "ten", "house", "into"],
    "cam": [[0.0, 0, 0], ["Three", 9, 1], ["So", 0, 0]],
}
json.dump(cues, open(H + "/cues.json", "w"), indent=1)
