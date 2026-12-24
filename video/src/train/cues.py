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
        ["creating", "talk", h(0.4)], ["days", "shrug", h(0.5)], ["weeks", "wag", h(0.4)],
        ["Risebrick", "aimR", h(0.7)], ["for", "you", h(0.25)], ["few", "thumbs2", h(0.4)],
        [["One", 3], "oneR", h(0.3)], ["builds", "rocket", h(0.4)], [["whole", 3], "cheer", h(0.3)],
        ["It's", "no", h(0.4)], ["join", "you", h(0.3)], ["risebrickcom", "aimR", h(0.9)],
        ["What", "hold", h(0.3)], [["create", 2], "you", h(0.4)],
    ],
    "faces": [
        [0.0, "happy"], ["AI", "wow"], ["Bro", "oops"], ["You", "sly"], ["Save", "happy"], [["Step", 1], "talk"], ["MCP", "wow"],
        [["Step", 2], "talk"], ["idea", "happy"], ["whole", "wow"], ["Press", "happy"], ["fix", "oops"], ["time", "sly"], ["creating", "talk"], ["days", "oops"],
        ["Risebrick", "happy"], ["few", "wow"], [["One", 3], "sly"], ["builds", "wow"], ["It's", "talk"], ["join", "happy"], ["What", "sly"], [["create", 2], "happy"],
    ],
    "hops": ["AI", "have", "MCP", "desert", "Risebrick", "few", "builds", ["create", 2]],
    "cam": [[0.0, 0, 0], [["Step", 1], 9, 1], ["creating", 4, -3], ["Risebrick", 9, 1], ["What", 0, 0]],
}
json.dump(cues, open(H + "/cues.json", "w"), indent=1)
