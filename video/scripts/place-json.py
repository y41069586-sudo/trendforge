"""Reads the visible parts of a Roblox place (.rbxlx) for Blender: python3 place-json.py in.rbxlx out.json
One row per part: path, shape, position + rotation (3x3), size, colour 0..1, material, transparency."""
import json, sys
import xml.etree.ElementTree as ET
MATS = {256: "Plastic", 272: "SmoothPlastic", 288: "Neon", 512: "Wood", 528: "WoodPlanks", 784: "Marble", 788: "Basalt", 800: "Slate", 816: "Concrete", 820: "Limestone", 832: "Granite", 848: "Brick", 864: "Pebble", 880: "Cobblestone", 1040: "CorrodedMetal", 1056: "DiamondPlate", 1072: "Foil", 1088: "Metal", 1280: "Grass", 1284: "LeafyGrass", 1296: "Sand", 1312: "Fabric", 1536: "Ice", 1568: "Glass"}
SHAPE, MESH = {0: "Ball", 1: "Block", 2: "Cylinder", 3: "Wedge", 4: "CornerWedge"}, {0: "Head", 1: "Torso", 2: "Wedge", 3: "Ball", 4: "Cylinder", 6: "Block"}
rows, seen = [], {}


def props(it):
    return {p.get("name"): p for p in it.find("Properties")} if it.find("Properties") is not None else {}


def go(it, path):
    c, p = it.get("class"), props(it)
    name = p["Name"].text if "Name" in p else c
    path = path + [name]
    if c in ("Part", "WedgePart", "CornerWedgePart", "SpawnLocation", "MeshPart", "Seat", "TrussPart"):
        f = {e.tag: float(e.text) for e in p["CFrame"]}
        s = [float(e.text) for e in p["size"]]
        col = int(p["Color3uint8"].text) if "Color3uint8" in p else 0xA3A2A5
        sh = {"WedgePart": "Wedge", "CornerWedgePart": "CornerWedge"}.get(c) or SHAPE.get(int(p["shape"].text) if "shape" in p else 1, "Block")
        for k in it.findall("Item"):
            if k.get("class") == "SpecialMesh":
                q = props(k)
                sh = MESH.get(int(q["MeshType"].text), sh)
                if "Scale" in q:
                    s = [a * float(e.text) for a, e in zip(s, q["Scale"])]
        rows.append(dict(n="/".join(path[1:]), h=sh, p=[f["X"], f["Y"], f["Z"]], r=[f[f"R{i}{j}"] for i in range(3) for j in range(3)], s=s, c=[(col >> b & 255) / 255 for b in (16, 8, 0)], m=MATS.get(int(p["Material"].text) if "Material" in p else 256, "Plastic"), t=float(p["Transparency"].text if "Transparency" in p else 0)))
    for k in it.findall("Item"):
        go(k, path)


root = ET.parse(sys.argv[1]).getroot()
for w in root.findall("Item"):
    if w.get("class") == "Workspace":
        go(w, [])
json.dump(rows, open(sys.argv[2], "w"), separators=(",", ":"))
import collections
print(len(rows), collections.Counter("/".join(r["n"].split("/")[:3]) for r in rows).most_common(60))
print(collections.Counter((r["h"], r["m"]) for r in rows))
