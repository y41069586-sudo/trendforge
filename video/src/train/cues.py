"""Writes cues.json for mascot/gen_anim.py: gestures, faces, hops and camera angles of the
"How to create a Roblox game with AI" short (desert train)."""
import json, os
H = os.path.dirname(os.path.abspath(__file__))
h = lambda s: {"hold": s}
cues = {
    "start": "wave",
    "gestures": [
        [0.0, "wave", h(0.3)], ["create", "type", h(0.3)], ["AI", "aimR", h(0.4)],
        ["Bro", "shrug", h(0.9)], ["don't", "no", h(0.5)], ["Save", "you", h(0.4)],
        ["one", "oneR", h(0.25)], ["Connect", "apart", h(0.4)], ["Studio", "aimR", h(0.3)], ["MCP", "plug", h(0.4)],
        ["two", "twoR", h(0.25)], ["Tell", "talk", h(0.3)], ["idea", "mind", h(0.4)], ["train", "aimR", h(0.4)], ["whole", "cheer", h(0.4)],
        ["three", "count3", h(0.25)], ["Press", "you", h(0.4)], ["fix", "aimR", h(0.3)], ["message", "type", h(0.6)],
        ["Days", "shrug", h(0.4)], ["Maybe", "wag", h(0.6)],
        ["let", "aimR", h(0.7)], ["for", "you", h(0.25)],
        [["One", 3], "oneR", h(0.3)], ["oneshot", "rocket", h(0.4)], [["whole", 2], "apart", h(0.4)],
        ["No", "wag", h(0.6)], ["project", "thumbs2", h(0.2)],
        ["It's", "no", h(0.4)], ["join", "you", h(0.3)], ["risebrickcom", "aimR", h(0.9)],
        ["What", "hold", h(0.3)], [["create", 2], "you", h(0.4)],
    ],
    "faces": [
        [0.0, "happy"], ["AI", "wow"], ["Bro", "oops"], ["You", "sly"], ["Save", "happy"], [["Step", 1], "talk"], ["MCP", "wow"],
        [["Step", 2], "talk"], ["idea", "happy"], ["whole", "wow"], ["Press", "happy"], ["fix", "oops"], ["time", "sly"], ["Days", "oops"],
        ["Or", "sly"], ["Risebrick", "happy"], ["oneshot", "wow"], ["No", "sly"], ["project", "happy"], ["It's", "talk"], ["join", "happy"], ["What", "sly"], [["create", 2], "happy"],
    ],
    "hops": ["AI", "have", "MCP", "desert", "Risebrick", "oneshot", ["create", 2]],
    "cam": [[0.0, 0, 0], [["Step", 1], 9, 1], ["Days", 4, -3], ["Or", 9, 1], ["What", 0, 0]],
}
json.dump(cues, open(H + "/cues.json", "w"), indent=1)
