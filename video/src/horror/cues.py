"""Writes cues.json for mascot/gen_anim.py: gestures, faces, hops and camera angles of the
"Roblox horror game" short."""
import json, os
H = os.path.dirname(os.path.abspath(__file__))
cues = {
    "start": "aimR",
    "gestures": [
        [0.0, "aimR", {"hold": 0.5}],
        ["horror", "wiggle", {"hold": 0.45}],
        ["AI", "thumbs2", {"hold": 0.3}],
        ["Save", "you", {"hold": 0.4}],
        ["count", "oneR", {"hold": 0.5}],
        [["you", 1], "aimR", {"hold": 0.7}],
        ["one", "oneR", {"hold": 0.3}],
        ["Studio", "aimR", {"hold": 1.4}],
        ["dots", "type", {"hold": 0.4}],
        ["Manage", "aimR", {"hold": 1.2}],
        ["Claude", "thumbs", {"hold": 0.4}],
        ["Risebrick", "aimR", {"hold": 0.4}],
        ["skip", "wag", {"hold": 0.6}],
        ["two", "twoR", {"hold": 0.3}],
        ["Type", "type", {"hold": 1.0}],
        ["monster", "aimR", {"hold": 0.6}],
        ["moves", "wiggle", {"hold": 0.4}],
        ["away", "sideR", {"hold": 0.3}],
        ["Press", "you", {"hold": 0.4}],
        [["And", 4], "stop", {"hold": 0.9}],
        [["away", 2], "wiggle", {"hold": 0.6}],
        ["Aaah", "mind", {"hold": 1.5}],
        [["Risebrick", 2], "aimR", {"hold": 0.3}],
        ["out", "wag", {"hold": 0.3}],
        ["Join", "you", {"hold": 0.25}],
        ["waitlist", "aimR", {"hold": 1.2}],
        ["launch", "thumbs2", {"hold": 0.4}],
        ["So", "type", {"hold": 0.3}],
        [["many", 2], "hold", {"hold": 0.4}],
        ["did", "you", {"hold": 0.5}],
    ],
    "faces": [
        [0.0, "happy"], ["horror", "wow"], ["AI", "happy"], ["count", "sly"], ["monster", "oops"], ["Step", "talk"], ["icon", "happy"], ["dots", "talk"], ["Claude", "happy"],
        ["Or", "sly"], ["Risebrick", "happy"], ["Type", "talk"], [["monster", 2], "sly"], ["away", "oops"], ["Press", "happy"], [["And", 4], "oops"], ["Aaah", "wow"], ["Bro", "oops"],
        [["Risebrick", 2], "talk"], ["Join", "happy"], ["launch", "wow"], ["So", "sly"], ["did", "happy"],
    ],
    "hops": ["horror", "Claude", "Aaah", "discount", [["count", 2]][0]],
    "cam": [[0.0, 0, 0], ["Step", 9, 1], ["Aaah", 4, -3], [["Risebrick", 2], 9, 1], ["So", 0, 0]],
}
json.dump(cues, open(H + "/cues.json", "w"), indent=1)
