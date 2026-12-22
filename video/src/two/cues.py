"""Writes cues.json for mascot/gen_anim.py: gestures on spoken words, plus faces, hops
and camera angles."""
import json, os
H = os.path.dirname(os.path.abspath(__file__))


cues = {
    "gestures": [
        [0.0, "aimR", {"hold": 1.85}],
        ["Save", "thumbs2", {"hold": 0.55}],
        ["need", "two", {"hold": 0.4}],
        ["things", "hold", {"hold": 0.35}],
        ["one", "oneR", {"hold": 0.7}],
        ["Claude", "aimR", {"hold": 0.7}],
        ["brain", "mind", {"hold": 0.55}],
        ["Download", "aimR", {"hold": 0.6}],
        ["log", "thumbs", {"hold": 0.7}],
        [["two", 2], "twoR", {"hold": 0.6}],
        ["Risebrick", "aimR", {"hold": 0.8}],
        ["builder", "hammer", {"hold": 0.6}],
        ["MCP", "apart", {"hold": 0.8}],
        ["plugs", "plug", {"hold": 0.75}],
        [["Claude", 2], "wiggle", {"hold": 0.5}],
        ["settings", "aimR", {"hold": 0.6}],
        ["connectors", "aimR", {"hold": 0.75}],
        [["Risebrick", 2], "sideR", {"hold": 0.7}],
        ["Done", "thumbs2", {"hold": 0.8}],
        ["has", "wiggle", {"hold": 1.0}],
        [["one", 2], "oneR", {"hold": 0.8}],
        ["Make", "type", {"hold": 2.25}],
        ["plans", "mind", {"hold": 0.7}],
        ["builds", "hammer", {"hold": 0.6}],
        ["map", "sideR", {"hold": 0.45}],
        ["scripts", "type", {"hold": 0.55}],
        ["shop", "aimR", {"hold": 0.5}],
        [["all", 1], "cheer", {"hold": 0.65}],
        ["catch", "wag", {"hold": 1.15}],
        ["isnt", "shrug", {"hold": 0.95}],
        ["risebrickcom", "aimR", {"hold": 1.0}],
        ["join", "aimR", {"hold": 0.85}],
        ["discount", "rub", {"hold": 0.8}],
        ["launches", "rocket", {"hold": 0.75}],
        ["comment", "you", {"hold": 0.75}],
        [["build", 2], "hold", {"hold": 0.6}],
        [38.5, "wave2", {"hold": 2.0}],
    ],
    "faces": [
        [0.0, "wow"], ["Save", "happy"], ["You", "talk"], ["two", "wow"], ["one", "talk"], ["brain", "happy"], ["Download", "talk"],
        ["Risebrick", "wow"], ["Its", "talk"], ["plugs", "wow"], ["Open", "talk"], ["Done", "happy"], ["Now", "wow"],
        ["Then", "talk"], ["plans", "sly"], ["builds", "wow"], ["shop", "happy"], [["one", 3], "sly"], ["isnt", "oops"],
        ["So", "talk"], ["discount", "wow"], ["Oh", "talk"], ["first", "happy"],
    ],
    "hops": ["two", "AI", "Risebrick", "Done", "all", "launches"],
    "cam": [[0.0, 0, 0], ["one", 9, 1], [["two", 2], -9, 1], ["MCP", 0, 2], ["Open", 6, 0], ["Done", -5, 3], ["Then", 0, 5],
            ["plans", 12, 6], [["one", 3], -2, -3], ["So", 9, 0], ["Oh", 0, 1]],
}
# "one"/"One" and "two" are matched case-insensitively: keep the nth counters explicit
json.dump(cues, open(H + "/cues.json", "w"), indent=1)
