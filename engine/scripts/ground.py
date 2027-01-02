"""The land of a map (world/land) as a smooth sheet for scripts/look.py.

Roblox draws its own terrain. This shows the same heights and materials, the blades
of grass and the waves are only hinted at. A Blender preview, never a screenshot.
"""
import bpy
import numpy as np

LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-"


def field(land):
    """Heights in studs and materials, one row for every step of z."""
    text = np.frombuffer(land["heights"].encode(), dtype=np.uint8)
    index = np.zeros(256, dtype=np.int32)
    for i, letter in enumerate(LETTERS):
        index[ord(letter)] = i
    high = (index[text[0::2]] * 72 + text[1::2].astype(np.int32) - 48) / 8 - 64
    stuff = index[np.frombuffer(land["stuff"].encode(), dtype=np.uint8)]
    size = (land["rows"], land["columns"])
    return high.reshape(size), stuff.reshape(size)


def finer(high):
    """Roblox rounds its voxels, so the sheet gets a point between two points."""
    rows, columns = high.shape
    out = np.zeros((rows * 2 - 1, columns * 2 - 1))
    out[::2, ::2] = high
    out[1::2, ::2] = (high[:-1] + high[1:]) / 2
    out[:, 1::2] = (out[:, :-2:2] + out[:, 2::2]) / 2
    soft = out.copy()
    soft[1:-1, 1:-1] = (out[1:-1, 1:-1] * 4 + out[:-2, 1:-1] + out[2:, 1:-1] + out[1:-1, :-2] + out[1:-1, 2:]) / 8
    return soft


def lay(land, scene, surface, veiled, linear, hexed):
    high, stuff = field(land)
    soft = finer(high)
    rows, columns = soft.shape
    cell = land["cell"] / 2
    x = land["x"] + np.arange(columns) * cell
    z = land["z"] + np.arange(rows) * cell
    gx, gz = np.meshgrid(x, z)
    points = np.stack([gx, -gz, soft], axis=2).reshape(-1, 3)
    corner = (np.arange(rows - 1)[:, None] * columns + np.arange(columns - 1)).ravel()
    faces = np.stack([corner, corner + columns, corner + columns + 1, corner + 1], axis=1)
    mesh = bpy.data.meshes.new("Land")
    mesh.from_pydata(points.tolist(), [], faces.tolist())
    # Materials run into each other along a ragged line.
    dice = np.random.default_rng(3)
    ri = np.clip((np.arange(rows)[:, None] / 2 + dice.uniform(-0.6, 0.6, (rows, columns))).round().astype(int), 0, stuff.shape[0] - 1)
    ci = np.clip((np.arange(columns)[None, :] / 2 + dice.uniform(-0.6, 0.6, (rows, columns))).round().astype(int), 0, stuff.shape[1] - 1)
    what = stuff[ri, ci]
    tones = [np.array(linear(hexed(m.split(":")[1]))) for m in land["materials"].split(",")]
    names = [m.split(":")[0] for m in land["materials"].split(",")]
    base = np.array(tones)[what]
    # Large lighter and darker fields, as ground has them.
    wide = dice.normal(size=(rows // 12 + 3, columns // 12 + 3))
    u, v = np.arange(rows) / 12, np.arange(columns) / 12
    i, k = u.astype(int), v.astype(int)
    a, b = (u - i)[:, None], (v - k)[None, :]
    much = (wide[i][:, k] * (1 - a) + wide[i + 1][:, k] * a) * (1 - b) + (wide[i][:, k + 1] * (1 - a) + wide[i + 1][:, k + 1] * a) * b
    base = np.clip(base * (1 + 0.1 * np.clip(much, -1.5, 1.5))[:, :, None], 0, 1)
    color = np.concatenate([base, np.ones((rows, columns, 1))], axis=2).reshape(-1, 4)
    mesh.color_attributes.new("Col", "FLOAT_COLOR", "POINT").data.foreach_set("color", color.astype(np.float32).ravel())
    flat = points[faces.ravel()]
    mesh.uv_layers.new(name="UV").data.foreach_set("uv", flat[:, :2].astype(np.float32).ravel())
    mesh.polygons.foreach_set("use_smooth", np.ones(len(faces), dtype=bool))
    for name in names:
        mesh.materials.append(veiled(surface(name), 0))
    mesh.polygons.foreach_set("material_index", what[:-1, :-1].ravel().astype(np.int32))
    mesh.update()
    scene.collection.objects.link(bpy.data.objects.new("Land", mesh))
    if land["water"] > -900:
        water(land, scene, veiled, linear, hexed)


def water(land, scene, veiled, linear, hexed):
    """Real water: seen steeply one looks into it, seen flat it carries the sky."""
    far = 9000
    mesh = bpy.data.meshes.new("Water")
    y = land["water"]
    mesh.from_pydata([(-far, -far, y), (far, -far, y), (far, far, y), (-far, far, y)], [], [(0, 1, 2, 3)])
    m = bpy.data.materials.new("Water")
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.clear()
    out, body, clear, mix = n.new("ShaderNodeOutputMaterial"), n.new("ShaderNodeBsdfPrincipled"), n.new("ShaderNodeBsdfTransparent"), n.new("ShaderNodeMixShader")
    tint = linear(hexed(land["tint"]))
    body.inputs["Base Color"].default_value = (*tint[:3], 1)
    body.inputs["Roughness"].default_value = 0.09 + 0.12 * land["waves"]
    clear.inputs[0].default_value = (*[0.45 + 0.55 * v for v in tint[:3]], 1)
    place, bump = n.new("ShaderNodeNewGeometry"), n.new("ShaderNodeBump")
    big, small, both = n.new("ShaderNodeTexNoise"), n.new("ShaderNodeTexNoise"), n.new("ShaderNodeMath")
    big.inputs["Scale"].default_value, small.inputs["Scale"].default_value = 0.045, 0.32
    big.inputs["Detail"].default_value = small.inputs["Detail"].default_value = 3
    for t in (big, small):
        l.new(place.outputs["Position"], t.inputs["Vector"])
    both.operation = "MULTIPLY_ADD"
    both.inputs[1].default_value = 3
    l.new(big.outputs[0], both.inputs[0])
    l.new(small.outputs[0], both.inputs[2])
    l.new(both.outputs[0], bump.inputs["Height"])
    bump.inputs["Distance"].default_value = 0.5 + 2.2 * land["waves"]
    bump.inputs["Strength"].default_value = 0.35
    l.new(bump.outputs[0], body.inputs["Normal"])
    # Shallow places show their bottom, deep ones the colour of the water.
    see = n.new("ShaderNodeLayerWeight")
    see.inputs[0].default_value = 0.35
    share = n.new("ShaderNodeMath")
    share.operation = "MULTIPLY_ADD"
    share.inputs[1].default_value, share.inputs[2].default_value = 0.35, 0.62
    l.new(see.outputs["Facing"], share.inputs[0])
    l.new(share.outputs[0], mix.inputs[0])
    l.new(clear.outputs[0], mix.inputs[1])
    l.new(body.outputs[0], mix.inputs[2])
    l.new(mix.outputs[0], out.inputs[0])
    mesh.materials.append(veiled(m, 0))
    scene.collection.objects.link(bpy.data.objects.new("Water", mesh))
