"""Writes cues.json for mascot/gen_anim.py: gestures, faces, hops and camera angles of the
"Create Roblox games with AI" short."""
import json, os
H = os.path.dirname(os.path.abspath(__file__))
cues = {
    "start": "aimR",
    "gestures": [
        [0.0, "aimR", {"hold": 1.5}],
        ["this", "you", {"hold": 0.35}],
        ["save", "aimR", {"hold": 0.5}],
        ["Claude", "sideR", {"hold": 0.4}],
        ["connect", "plug", {"hold": 0.75}],
        ["MCP", "thumbs", {"hold": 0.4}],
        [["one", 2], "oneR", {"hold": 0.3}],
        ["a", "type", {"hold": 1.2}],
        ["teacher", "aimR", {"hold": 0.4}],
        ["hunts", "wiggle", {"hold": 0.4}],
        ["build", "hammer", {"hold": 0.4}],
        ["map", "aimR", {"hold": 0.4}],
        ["scripts", "type", {"hold": 0.4}],
        [["teacher", 2], "sideR", {"hold": 0.6}],
        ["jumpscare", "mind", {"hold": 0.75}],
        ["Easy", "oneR", {"hold": 0.3}],
        ["risebrickcom", "aimR", {"hold": 0.6}],
        [["type", 2], "type", {"hold": 0.5}],
        ["not", "wag", {"hold": 0.45}],
        ["join", "you", {"hold": 0.3}],
        ["waitlist", "sideR", {"hold": 0.9}],
        ["comment", "type", {"hold": 0.5}],
        ["craziest", "wiggle", {"hold": 0.4}],
        ["best", "oneR", {"hold": 0.4}],
        ["next", "thumbs", {"hold": 0.7}],
    ],
    "faces": [
        [0.0, "happy"], ["Roblox", "wow"], ["AI", "happy"], ["this", "talk"], ["save", "happy"], ["Claude", "talk"], ["MCP", "happy"], ["Type", "talk"],
        ["haunted", "sly"], ["hunts", "oops"], ["Let", "talk"], ["map", "happy"], [["teacher", 2], "oops"], ["jumpscare", "wow"], ["Bro", "sly"], ["Easy", "happy"],
        ["not", "oops"], ["join", "happy"], ["comment", "talk"], ["craziest", "wow"], ["best", "happy"],
    ],
    "hops": ["AI", "MCP", "jumpscare", "Easy", "next"],
    "cam": [[0.0, 0, 0], ["Step", 9, 1], ["jumpscare", 4, -3], ["Easy", 9, 1], ["comment", 0, 0]],
}
json.dump(cues, open(H + "/cues.json", "w"), indent=1)
