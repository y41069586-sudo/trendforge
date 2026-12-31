"""Writes cues.json for mascot/gen_anim.py: gestures, faces, hops and camera angles of the
"How to make your first Roblox game with AI" short."""
import json, os
H = os.path.dirname(os.path.abspath(__file__))
cues = {
    "start": "wave",
    "gestures": [
        [0.0, "wave", {"hold": 0.35}],
        [["first", 1], "oneR", {"hold": 0.4}],
        ["AI", "aimR", {"hold": 0.4}],
        ["zero", "no", {"hold": 0.5}],
        ["Save", "you", {"hold": 0.4}],
        ["one", "oneR", {"hold": 0.25}],
        ["Connect", "apart", {"hold": 0.4}],
        ["MCP", "plug", {"hold": 0.6}],
        ["Oh", "wiggle", {"hold": 0.4}],
        ["join", "you", {"hold": 0.25}],
        ["risebrickcom", "aimR", {"hold": 0.8}],
        ["type", "type", {"hold": 0.5}],
        ["whole", "aimR", {"hold": 0.6}],
        ["two", "twoR", {"hold": 0.25}],
        ["Tell", "talk", {"hold": 0.4}],
        ["idea", "mind", {"hold": 0.4}],
        [["pizza", 1], "aimR", {"hold": 0.4}],
        ["grows", "apart", {"hold": 0.6}],
        ["order", "cheer", {"hold": 0.3}],
        ["Press", "you", {"hold": 0.4}],
        ["Hey", "shrug", {"hold": 0.8}],
        ["slow", "wag", {"hold": 0.3}],
        ["say", "type", {"hold": 0.6}],
        ["faster", "rocket", {"hold": 0.4}],
        ["hit", "aimR", {"hold": 0.5}],
        ["boom", "cheer", {"hold": 0.5}],
        ["player", "thumbs2", {"hold": 0.4}],
        ["So", "type", {"hold": 0.2}],
        ["what", "hold", {"hold": 0.3}],
        [["first", 3], "you", {"hold": 0.4}],
    ],
    "faces": [
        [0.0, "happy"], ["AI", "wow"], ["zero", "sly"], ["Save", "happy"], [["Step", 1], "talk"], ["MCP", "wow"], ["Oh", "sly"], ["join", "happy"], ["Soon", "talk"], ["whole", "wow"],
        [["Step", 2], "talk"], [["pizza", 1], "happy"], ["order", "wow"], ["Press", "happy"], ["Hey", "oops"], ["slow", "sly"], ["faster", "wow"], ["Then", "happy"], ["boom", "wow"],
        ["player", "happy"], ["So", "sly"], ["game", "happy"],
    ],
    "hops": ["AI", "whole", "order", "Hey", "faster", "boom", "be"],
    "cam": [[0.0, 0, 0], [["Step", 1], 9, 1], ["Hey", 4, -3], ["Then", 9, 1], ["So", 0, 0]],
}
cues["faces"][-1] = [["game", 3], "happy"]
json.dump(cues, open(H + "/cues.json", "w"), indent=1)
