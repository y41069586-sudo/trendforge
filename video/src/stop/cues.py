"""Writes cues.json for mascot/gen_anim.py: gestures, faces, hops and camera angles of the
"Stop scripting Roblox games by hand" short."""
import json, os
H = os.path.dirname(os.path.abspath(__file__))
cues = {
    "start": "stop",
    "gestures": [
        [0.0, "stop", {"hold": 0.75}],
        ["Roblox", "aimR", {"hold": 0.8}],
        ["Save", "you", {"hold": 0.4}],
        ["risebrickcom", "aimR", {"hold": 0.7}],
        ["type", "type", {"hold": 1.1}],
        ["pirate", "sideR", {"hold": 0.5}],
        ["treasure", "aimR", {"hold": 0.9}],
        ["builds", "hammer", {"hold": 1.1}],
        ["shop", "sideR", {"hold": 0.4}],
        ["way", "oneR", {"hold": 0.25}],
        ["not", "wag", {"hold": 0.45}],
        ["join", "you", {"hold": 0.45}],
        [["risebrickcom", 2], "aimR", {"hold": 0.7}],
        ["have", "aimR", {"hold": 0.5}],
        [["Studio", 1], "sideR", {"hold": 0.4}],
        ["Assistant", "aimR", {"hold": 0.5}],
        [["on", 2], "sideR", {"hold": 0.5}],
        ["connect", "plug", {"hold": 0.7}],
        [["one", 2], "oneR", {"hold": 0.5}],
        ["door", "aimR", {"hold": 1.3}],
        ["Nope", "mind", {"hold": 0.35}],
        ["tell", "type", {"hold": 0.8}],
        ["there", "sideR", {"hold": 0.6}],
        ["Thats", "oneR", {"hold": 0.5}],
        ["Risebrick", "aimR", {"hold": 1.4}],
        [["join", 2], "you", {"hold": 0.6}],
        ["comment", "type", {"hold": 0.6}],
        [["game", 2], "you", {"hold": 0.8}],
    ],
    "faces": [
        [0.0, "oops"], ["scripting", "talk"], ["Roblox", "wow"], ["Save", "happy"], ["Soon", "sly"], ["type", "talk"], ["treasure", "wow"], ["builds", "happy"],
        ["way", "oops"], ["join", "happy"], [["risebrickcom", 2], "wow"], ["until", "sly"], ["Claude", "talk"], ["connect", "happy"], ["Then", "talk"], ["Wait", "sly"], ["Nope", "oops"], ["tell", "talk"], ["there", "happy"],
        ["Thats", "talk"], ["whole", "wow"], [["join", 2], "happy"], ["comment", "talk"], ["first", "wow"],
    ],
    "hops": ["Roblox", "treasure", "Nope", "there", "whole"],
    "cam": [[0.0, 0, 0], ["Soon", 9, 1], ["way", 4, -3], ["join", 9, 1], ["Nope", 4, -3], ["there", 9, 1], [["join", 2], 0, 0]],
}
json.dump(cues, open(H + "/cues.json", "w"), indent=1)
