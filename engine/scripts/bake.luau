--!strict
--[[
	Collects the meshes and pictures a game would make on the device, so they can be
	uploaded once instead.

	  lune run scripts/bake.luau <game.rbxlx> <out.json>

	Figures are not in here, they lie in the game as data (src/meshes.ts reads them).
	Everything goes through core/baked, which remembers what the device had to make.
	The first player starts and looks into every window, then its list is written.
]]
local fs = require("@lune/fs")
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")

local path, target = process.args[1], process.args[2]
assert(path and target, "Pass a place and an output file")
local world = emulator.open(path)
world.boot()
local spawn = world.workspace:FindFirstChild("SpawnLocation")
world.join(spawn.CFrame + emulator.roblox.Vector3.new(0, 3, 0))
local me = world.game:GetService("Players"):GetPlayers()[1]
local client: any
local meshes: { any }, images: { any } = {}, {}
local function hex(b: buffer): string
	local text = buffer.tostring(b)
	return (text:gsub(".", function(c)
		return string.format("%02x", c:byte())
	end))
end
local function mesh(key: string, part: any, more: any)
	local shape = client.meshes[part:GetAttribute("Drawn")]
	local n = #shape.points
	local at, faces = buffer.create(n * 27), buffer.create(#shape.faces * 6)
	for i, p in shape.points do
		local o, normal, color = (i - 1) * 27, shape.normals[i], shape.colors[i]
		for k, v in { p.X, p.Y, p.Z, normal.X, normal.Y, normal.Z } do
			buffer.writef32(at, o + (k - 1) * 4, v)
		end
		for k, v in { color.R, color.G, color.B } do
			buffer.writeu8(at, o + 23 + k, math.round(math.clamp(v, 0, 1) * 255))
		end
	end
	for i, f in shape.faces do
		for k = 1, 3 do
			buffer.writeu16(faces, (i - 1) * 6 + (k - 1) * 2, f[k] - 1)
		end
	end
	local size = part.Size
	table.insert(meshes, { key = key, points = n, faces = #shape.faces, size = { size.X, size.Y, size.Z }, more = more, at = hex(at), index = hex(faces) })
end
client = require("./client").attach(world, me)
local baked = client.system("core/baked")
if not baked then
	fs.writeFile(target, serde.encode("json", { meshes = {}, images = {} }))
	print("RISEBRICK_BAKE 0 0")
	return
end
client.click("PLAY")
client.settle()
world.run(2)
local passing, skin = client.system("world/passing"), client.system("world/skin")
if passing then
	world.internal.task.spawn(function()
		for kind = 1, 4 do
			passing:Puff(kind)
		end
	end)
end
if skin then
	for _ = 1, 400 do
		if skin.failed or skin:Waiting() == 0 then
			break
		end
		world.run(0.5)
	end
end
local dock = client.system("ui/dock")
for _, w in if dock then dock.windows else {} do
	w:Open()
	world.run(1)
end
-- Pictures of floors are painted a few rows a frame.
local studs, quiet = client.system("world/studs"), 0
while studs and quiet < 400 do
	local busy = false
	for _, tile in studs.tiles do
		busy = busy or tile == false
	end
	if not busy then
		break
	end
	quiet += 1
	world.run(0.5)
end
for key, one in baked.made do
	if one.image then
		local picture = client.pictures[tonumber(tostring(one.image.Uri):match("(%d+)$"))]
		table.insert(images, { key = key, wide = picture.size.X, tall = picture.size.Y, pixels = hex(picture.bytes) })
	elseif not key:find("^figure/") then
		mesh(key, one.mesh, one.more)
	end
end
fs.writeFile(target, serde.encode("json", { meshes = meshes, images = images }))
print(`RISEBRICK_BAKE {#meshes} {#images}`)
