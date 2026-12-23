"""Writes cues.json for mascot/gen_anim.py: gestures, faces, hops and camera angles of the
"Rising lava obby" short."""
import json, os
H = os.path.dirname(os.path.abspath(__file__))
cues = {
    "start": "wave2",
    "gestures": [
        [0.0, "wave2", {"hold": 0.5}],
        ["Roblox", "aimR", {"hold": 0.6}],
        ["AI", "thumbs2", {"hold": 0.4}],
        ["save", "you", {"hold": 0.5}],
        [["Step", 1], "oneR", {"hold": 0.35}],
        ["Connect", "plug", {"hold": 0.8}],
        ["Studio", "thumbs", {"hold": 0.4}],
        ["two", "twoR", {"hold": 0.3}],
        ["Type", "type", {"hold": 0.7}],
        ["obby", "aimR", {"hold": 0.4}],
        ["lava", "wiggle", {"hold": 0.4}],
        ["rising", "rocket", {"hold": 0.4}],
        ["Press", "you", {"hold": 0.4}],
        ["run", "sideR", {"hold": 0.7}],
        ["code", "wag", {"hold": 0.4}],
        ["need", "stop", {"hold": 0.6}],
        ["soon", "oneR", {"hold": 0.3}],
        [["Risebrick", 1], "aimR", {"hold": 0.5}],
        ["whole", "hammer", {"hold": 0.4}],
        ["not", "wag", {"hold": 0.45}],
        ["join", "you", {"hold": 0.3}],
        ["waitlist", "sideR", {"hold": 1.1}],
        ["tell", "type", {"hold": 0.4}],
        ["should", "hold", {"hold": 0.6}],
        ["next", "wave2", {"hold": 0.7}],
    ],
    "faces": [
        [0.0, "happy"], ["Roblox", "wow"], ["AI", "happy"], ["save", "happy"], ["Connect", "talk"], ["Studio", "happy"], ["Type", "talk"],
        ["lava", "oops"], ["Press", "happy"], ["run", "wow"], ["Bro", "sly"], ["need", "happy"], ["soon", "talk"], ["Risebrick", "wow"], ["game", "happy"],
        ["not", "oops"], ["join", "happy"], ["tell", "talk"], ["next", "happy"],
    ],
    "hops": ["AI", "Studio", "run", "any", "next"],
    "cam": [[0.0, 0, 0], ["Step", 9, 1], ["run", 4, -3], ["soon", 9, 1], ["tell", 0, 0]],
}
json.dump(cues, open(H + "/cues.json", "w"), indent=1)
