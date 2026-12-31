--!strict
--[[
	Reads every visible part of an exported place (Lune) for the world review.

	  lune run scripts/geometry.luau <game.rbxlx> <geometry.json>

	The review measures this file, never a reconstruction from the spec.
]]

local fs = require("@lune/fs")
local process = require("@lune/process")
local roblox = require("@lune/roblox")
local serde = require("@lune/serde")

local path, target = process.args[1], process.args[2]
assert(path and target, "Pass a place and an output file")
local game = roblox.deserializePlace(fs.readFile(path))
local map = game.Workspace:FindFirstChild("Map")

local function round(n: number): number
	return math.round(n * 1e5) / 1e5
end

local parts = {}
for _, item in game.Workspace:GetDescendants() do
	if not item:IsA("BasePart") or item.Transparency >= 1 then
		continue
	end
	local owner = item.Parent
	while owner and owner.Parent ~= map do
		owner = owner.Parent
	end
	local cframe = {}
	for i, n in { item.CFrame:GetComponents() } do
		cframe[i] = round(n)
	end
	local color = item.Color
	local label = item:FindFirstChildWhichIsA("TextLabel", true)
	local face = item:FindFirstChildWhichIsA("SurfaceGui")
	table.insert(parts, {
		room = if owner then owner.Name else "",
		name = item.Name,
		size = { round(item.Size.X), round(item.Size.Y), round(item.Size.Z) },
		cframe = cframe,
		color = { round(color.R), round(color.G), round(color.B) },
		material = item.Material.Name,
		collide = item.CanCollide,
		sign = if label then label.Text else nil,
		face = if face and face.Face.Name ~= "Front" then face.Face.Name else nil,
		ink = if label then label.TextColor3:ToHex() else nil,
		relief = item:GetAttribute("Relief"),
		clear = if item.Transparency > 0 then round(item.Transparency) else nil,
		shape = if item:FindFirstChildWhichIsA("SpecialMesh") then "Egg" elseif item:IsA("Part") and item.Shape.Name ~= "Block" then item.Shape.Name else nil,
	})
end
local spawn = game.Workspace:FindFirstChild("SpawnLocation")
local pose = nil
if spawn then
	local at, look = spawn.CFrame.Position, spawn.CFrame.LookVector
	pose = {
		position = { round(at.X), round(at.Y + spawn.Size.Y / 2), round(at.Z) },
		look = { round(look.X), round(look.Y), round(look.Z) },
	}
end
fs.writeFile(target, serde.encode("json", { spawn = pose, parts = parts, land = require("./land")(game.Workspace:FindFirstChild("Map")) }))
print(`{#parts} parts`)
