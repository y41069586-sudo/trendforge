--!strict
--[[
	Checks a built place file against the runtime contract (Lune).

	  lune run scripts/inspect-place.luau <game.rbxlx> <order,comma,separated>

	Prints TRENDFORGE_PLACE {"ok":bool,"findings":[...]} as the last line.
]]

local fs = require("@lune/fs")
local process = require("@lune/process")
local roblox = require("@lune/roblox")
local serde = require("@lune/serde")

local path, orderArg = process.args[1], process.args[2] or ""
local findings = {}

local function find(root: any, names: { string }): any
	local node = root
	for _, name in names do
		node = node and node:FindFirstChild(name)
	end
	return node
end

local game = roblox.deserializePlace(fs.readFile(path))

local function expectClass(names: { string }, className: string)
	local node = find(game, names)
	local label = table.concat(names, ".")
	if not node then
		table.insert(findings, `{label} fehlt`)
	elseif node.ClassName ~= className then
		table.insert(findings, `{label} ist {node.ClassName}, erwartet {className}`)
	end
end

expectClass({ "ReplicatedStorage", "Trendforge", "Boot" }, "ModuleScript")
expectClass({ "ReplicatedStorage", "Trendforge", "Config" }, "ModuleScript")
expectClass({ "ServerScriptService", "Trendforge", "Boot" }, "Script")
expectClass({ "StarterPlayer", "StarterPlayerScripts", "Trendforge", "Boot" }, "LocalScript")

local roots = {
	{ "ReplicatedStorage", "Trendforge", "Systems" },
	{ "ServerScriptService", "Trendforge", "Systems" },
	{ "StarterPlayer", "StarterPlayerScripts", "Trendforge", "Systems" },
}
for id in string.gmatch(orderArg, "[^,]+") do
	local category, name = string.match(id, "^([^/]+)/(.+)$")
	local found = false
	for _, root in roots do
		local module = find(game, { table.unpack(root) })
		module = module and find(module, { category :: string, name :: string })
		if module then
			found = true
			if module.ClassName ~= "ModuleScript" then
				table.insert(findings, `{id} ist {module.ClassName}, erwartet ModuleScript`)
			end
		end
	end
	if not found then
		table.insert(findings, `{id} fehlt im Place`)
	end
end

expectClass({ "Workspace", "SpawnLocation" }, "SpawnLocation")
for _, item in game:GetDescendants() do
	if item:IsA("LuaSourceContainer") and not string.find(item.Source, "%S") then
		table.insert(findings, "Empty script " .. item.Name)
	end
end

-- Inspect the exported geometry, independently of the Rojo tree.
local configPath = string.gsub(path, "game%.rbxlx$", "src/shared/Config.json")
local w = serde.decode("json", fs.readFile(configPath)).world
if w then
	local map = game.Workspace:FindFirstChild("Map")
	local centers, signs, pads = {}, {}, {}
	local spacing = if w.outdoor then w.outdoor.spacing else 32
	local function problem(message: string)
		if not table.find(findings, message) then
			table.insert(findings, message)
		end
	end
	for _, r in w.rooms do
		local m = map and map:FindFirstChild(r.id)
		if not m or not m:FindFirstChild("Floor") then
			problem("Missing room " .. r.id)
			continue
		end
		local floor = m.Floor
		pads[r.id] = if w.outdoor then (r.pad or 48) else 32
		local c = floor.CFrame.Position
		if
			not floor.Anchored
			or not floor.CanCollide
			or c.X ~= r.x * spacing
			or c.Z ~= r.z * spacing
			or c.Y ~= 16 * (r.floor or 0) - 0.5
			or floor.Size.X ~= pads[r.id]
			or floor.Size.Z ~= pads[r.id]
			or floor.Size.Y ~= 1
		then
			problem("Floor mismatch " .. r.id)
		end
		centers[r.id] = c
		signs[r.id] = r.sign
		for _, name in { "Lamp", "Audio", "Camera", "Zone", "Waypoint" } do
			expectClass({ "Workspace", "Map", r.id, name }, "Part")
		end
		if r.hide then
			for _, name in
				{ "Locker", "LockerBack", "LockerTop", "LockerLeft", "LockerRight", "Inside", "Peek", "Latch" }
			do
				expectClass({ "Workspace", "Map", r.id, name }, "Part")
			end
			local inside, peek = m:FindFirstChild("Inside"), m:FindFirstChild("Peek")
			if inside and peek then
				-- Require standing clearance, plus a small unobstructed camera volume.
				for _, part in m:GetChildren() do
					if not part:IsA("BasePart") or not part.CanCollide then
						continue
					end
					local function overlaps(point, radius, height)
						local d = point.CFrame.Position - part.CFrame.Position
						local half = part.Size / 2
						return math.abs(d.X) < half.X + radius
							and math.abs(d.Y) < half.Y + height
							and math.abs(d.Z) < half.Z + radius
					end
					if overlaps(inside, 1.5, 3) or overlaps(peek, 0.2, 0.2) then
						problem("Blocked hiding space " .. r.id .. "/" .. part.Name)
					end
				end
			end
		end
		if r.pickup then
			expectClass({ "Workspace", "Map", r.id, "Card" }, "Part")
		end
	end
	local spawn = game.Workspace:FindFirstChild("SpawnLocation")
	if not spawn or centers[w.spawn] ~= spawn.CFrame.Position then
		problem("Spawn is off the floor")
	end
	-- Agent clearance at two-stud radius, six studs tall. Doors can retract.
	local function clear(id: string, x: number, z: number, door: string?)
		for _, p in map[id]:GetChildren() do
			if not p:IsA("BasePart") or not p.CanCollide or p.Name == door then
				continue
			end
			local c, s = p.CFrame.Position, p.Size
			if
				c.Y + s.Y / 2 > centers[id].Y + 0.5
				and c.Y - s.Y / 2 < centers[id].Y + 6.5
				and math.abs(c.X - x) < s.X / 2 + 2
				and math.abs(c.Z - z) < s.Z / 2 + 2
			then
				problem("Blocked " .. id .. "/" .. p.Name)
				return
			end
		end
	end
	if centers[w.spawn] then
		clear(w.spawn, centers[w.spawn].X, centers[w.spawn].Z, nil)
	end
	local function inspectSign(from, to, delta)
		if not signs[to] then
			return
		end
		local dir, face
		if delta.Y ~= 0 then
			dir, face = "Lift", roblox.Enum.NormalId.Front
		elseif delta.X > 0 then
			dir, face = "East", roblox.Enum.NormalId.Left
		elseif delta.X < 0 then
			dir, face = "West", roblox.Enum.NormalId.Right
		elseif delta.Z > 0 then
			dir, face = "South", roblox.Enum.NormalId.Front
		else
			dir, face = "North", roblox.Enum.NormalId.Back
		end
		local gui = find(map, { from, dir .. "Lintel", "Sign" })
		local label = gui and gui:FindFirstChild("Destination")
		if
			not gui
			or not gui:IsA("SurfaceGui")
			or gui.Face ~= face
			or gui.AlwaysOnTop
			or not label
			or not label:IsA("TextLabel")
			or label.Text ~= signs[to]
			or not label.TextScaled
		then
			problem("Invalid direction sign " .. from .. " to " .. to)
		end
	end
	for _, l in w.links do
		local a, b = centers[l.from], centers[l.to]
		if not a or not b then
			continue
		end
		local d = b - a
		if l.lift then
			inspectSign(l.from, l.to, d)
			inspectSign(l.to, l.from, -d)
			if d.X ~= 0 or d.Z ~= 0 or d.Y == 0 then
				problem("Bad lift " .. l.from)
			end
			for _, id in { l.from, l.to } do
				expectClass({ "Workspace", "Map", id, "LiftCall" }, "Part")
				clear(id, centers[id].X, centers[id].Z, nil)
			end
			continue
		end
		if w.outdoor then
			local road = map[l.from]:FindFirstChild("Road_" .. l.to)
			local flat = roblox.Vector3.new(d.X, 0, d.Z)
			if
				not road
				or not road:IsA("Part")
				or not road.Anchored
				or not road.CanCollide
				or flat.Magnitude ~= spacing
			then
				problem("Missing or invalid road " .. l.from .. " to " .. l.to)
				continue
			end
			local axis = flat.Unit
			local start = a + roblox.Vector3.new(0, 0.5, 0) + axis * (pads[l.from] / 2)
			local finish = b + roblox.Vector3.new(0, 0.5, 0) - axis * (pads[l.to] / 2)
			local cf = road.CFrame
			local top = cf.Position + cf.UpVector * (road.Size.Y / 2)
			local half = cf.RightVector * (road.Size.X / 2)
			if
				(top - half - start).Magnitude > 0.005
				or (top + half - finish).Magnitude > 0.005
				or cf.UpVector.Y < 0.9701
				or road.Size.Z ~= w.outdoor.width
				or road.Size.Y ~= 1
			then
				problem("Road seam or slope mismatch " .. l.from .. " to " .. l.to)
			end
			for _, id in { l.from, l.to } do
				for _, p in map[id]:GetChildren() do
					if not p:IsA("BasePart") or not p.CanCollide or p.Name:match("^Road_") then
						continue
					end
					local rel = p.CFrame.Position - a
					local extent = if d.X ~= 0 then p.Size.X else p.Size.Z
					local width = if d.X ~= 0 then p.Size.Z else p.Size.X
					local side = if d.X ~= 0 then rel.Z else rel.X
					local t = rel:Dot(axis)
					local function deck(offset)
						local along =
							math.clamp((offset - pads[l.from] / 2) / (spacing - (pads[l.from] + pads[l.to]) / 2), 0, 1)
						return a.Y + along * d.Y
					end
					local nearY, farY = deck(t - extent / 2), deck(t + extent / 2)
					local above = p.CFrame.Position.Y - math.min(nearY, farY)
					if
						above + p.Size.Y / 2 > 0.501
						and p.CFrame.Position.Y - p.Size.Y / 2 < math.max(nearY, farY) + 8.5
						and math.abs(side) < (width + w.outdoor.width) / 2
						and t + extent / 2 > 0
						and t - extent / 2 < spacing
					then
						problem("Blocked road " .. id .. "/" .. p.Name)
					end
				end
			end
			continue
		end
		if d.Magnitude ~= 32 then
			problem("Disconnected " .. l.from .. " " .. l.to)
		end
		inspectSign(l.from, l.to, d)
		inspectSign(l.to, l.from, -d)
		local door = nil
		if l.lock then
			door = (if d.X > 0 then "East" elseif d.X < 0 then "West" elseif d.Z > 0 then "South" else "North")
				.. "Door"
			expectClass({ "Workspace", "Map", l.from, door }, "Part")
		end
		for i = 0, 32 do
			local p = a + d * (i / 32)
			clear(l.from, p.X, p.Z, door)
			clear(l.to, p.X, p.Z, nil)
		end
	end
end

print("TRENDFORGE_PLACE " .. serde.encode("json", { ok = #findings == 0, findings = findings }))
process.exit(if #findings == 0 then 0 else 1)
