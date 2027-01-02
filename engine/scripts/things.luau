--!strict
--[[
	What stands where in a built game, in numbers: for src/bench.ts.

	  lune run scripts/things.luau <game.rbxlx>

	Prints { rooms = { [id] = { low, high, things = { { i, low, high } }, spots = { name = at } } } }.
]]
local fs = require("@lune/fs")
local process = require("@lune/process")
local roblox: any = require("@lune/roblox")
local serde = require("@lune/serde")

local V = roblox.Vector3
local place = roblox.deserializePlace(fs.readFile(process.args[1]))
local map = place:GetService("Workspace"):FindFirstChild("Map")
local function list(v: any): { number }
	return { math.round(v.X * 100) / 100, math.round(v.Y * 100) / 100, math.round(v.Z * 100) / 100 }
end
local rooms: { [string]: any } = {}
for _, room in if map then map:GetChildren() else {} do
	local floor = room:FindFirstChild("Floor")
	if not floor then
		continue
	end
	local boxes: { [number]: { any } } = {}
	local spots: { [string]: { number } } = {}
	for _, part in room:GetDescendants() do
		if not part:IsA("BasePart") then
			continue
		end
		local spot = part.Name:match("^Spot_(.+)$")
		if spot then
			spots[spot] = list(part.CFrame.Position)
		end
		local n = tonumber(part.Name:match("^Set(%d+)_P%d+$"))
		if n then
			local c, s = part.CFrame, part.Size / 2
			local reach = V.new(
				math.abs(c.RightVector.X) * s.X + math.abs(c.UpVector.X) * s.Y + math.abs(c.LookVector.X) * s.Z,
				math.abs(c.RightVector.Y) * s.X + math.abs(c.UpVector.Y) * s.Y + math.abs(c.LookVector.Y) * s.Z,
				math.abs(c.RightVector.Z) * s.X + math.abs(c.UpVector.Z) * s.Y + math.abs(c.LookVector.Z) * s.Z
			)
			local box = boxes[n]
			local low, high = part.CFrame.Position - reach, part.CFrame.Position + reach
			boxes[n] = if box then { box[1]:Min(low), box[2]:Max(high) } else { low, high }
		end
	end
	local things = {}
	for i, box in boxes do
		table.insert(things, { i = i, low = list(box[1]), high = list(box[2]) })
	end
	table.sort(things, function(a, b)
		return a.i < b.i
	end)
	local half = floor.Size / 2
	local round = floor.Shape == roblox.Enum.PartType.Cylinder
	local across = if round then V.new(floor.Size.Y / 2, floor.Size.X / 2, floor.Size.Z / 2) else half
	rooms[room.Name] = { low = list(floor.CFrame.Position - across), high = list(floor.CFrame.Position + across), things = things, spots = spots }
end
print(serde.encode("json", { rooms = rooms }))
