"""Writes cues.json for mascot/gen_anim.py: gestures, faces, hops and camera angles of the
"How to make Roblox games with Claude AI" short."""
import json, os
H = os.path.dirname(os.path.abspath(__file__))
cues = {
    "start": "aimR",
    "gestures": [
        [0.0, "aimR", {"hold": 0.5}],
        [["Claude", 1], "thumbs2", {"hold": 0.4}],
        ["No", "wag", {"hold": 0.4}],
        ["Save", "you", {"hold": 0.4}],
        [["one", 1], "oneR", {"hold": 0.25}],
        ["Connect", "plug", {"hold": 0.6}],
        ["Open", "aimR", {"hold": 0.4}],
        [["this", 2], "aimR", {"hold": 0.8}],
        ["dots", "type", {"hold": 0.3}],
        ["Manage", "aimR", {"hold": 1.0}],
        [["Claude", 3], "thumbs", {"hold": 0.3}],
        [["Risebrick", 1], "aimR", {"hold": 0.4}],
        ["skip", "wag", {"hold": 0.4}],
        ["two", "twoR", {"hold": 0.25}],
        ["Type", "type", {"hold": 0.8}],
        ["sneak", "wiggle", {"hold": 0.4}],
        ["steal", "aimR", {"hold": 0.4}],
        ["run", "sideR", {"hold": 0.3}],
        ["Press", "you", {"hold": 0.3}],
        ["Go", "rocket", {"hold": 0.4}],
        ["Hey", "mind", {"hold": 0.7}],
        ["Give", "wag", {"hold": 0.5}],
        [["Risebrick", 2], "aimR", {"hold": 0.3}],
        ["out", "wag", {"hold": 0.3}],
        ["Join", "you", {"hold": 0.25}],
        ["waitlist", "aimR", {"hold": 1.1}],
        ["launch", "thumbs2", {"hold": 0.4}],
        ["So", "type", {"hold": 0.2}],
        ["what", "hold", {"hold": 0.3}],
        ["would", "you", {"hold": 0.4}],
    ],
    "faces": [
        [0.0, "happy"], [["Claude", 1], "wow"], ["No", "sly"], ["Save", "happy"], [["Step", 1], "talk"], ["icon", "happy"], ["dots", "talk"], [["Claude", 3], "happy"],
        ["Or", "sly"], [["Risebrick", 1], "happy"], ["Type", "talk"], ["sneak", "sly"], ["run", "wow"], ["Press", "happy"], ["Hey", "oops"], ["Give", "sly"],
        [["Risebrick", 2], "talk"], ["Join", "happy"], ["launch", "wow"], ["So", "sly"], ["would", "happy"],
    ],
    "hops": [["Claude", 1], ["Claude", 3], "run", "Hey", "discount", "make"],
    "cam": [[0.0, 0, 0], [["Step", 1], 9, 1], ["Hey", 4, -3], [["Risebrick", 2], 9, 1], ["So", 0, 0]],
}
json.dump(cues, open(H + "/cues.json", "w"), indent=1)
