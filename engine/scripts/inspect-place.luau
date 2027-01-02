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
local evidence = { accessibleWings = 0, seatPairs = 0, sightlines = 0, blockedSightlines = 0 }

-- World-aligned size of a part. Cylinders and wedges are stored turned.
local function extent(p, axis: any?)
	local cf, s = p.CFrame, p.Size
	local function along(v)
		return math.abs(cf.RightVector:Dot(v)) * s.X
			+ math.abs(cf.UpVector:Dot(v)) * s.Y
			+ math.abs(cf.LookVector:Dot(v)) * s.Z
	end
	if axis then
		return along(axis)
	end
	local V = roblox.Vector3
	return V.new(along(V.new(1, 0, 0)), along(V.new(0, 1, 0)), along(V.new(0, 0, 1)))
end

-- Clip a finite sightline against the three local axes of an exported part.
local function intersects(p, origin, target)
	local cf = p.CFrame
	local delta = target - origin
	local start = origin - cf.Position
	local first, last = 0, 1
	for i, axis in { cf.RightVector, cf.UpVector, cf.LookVector } do
		local half = ({ p.Size.X, p.Size.Y, p.Size.Z })[i] / 2
		local offset, rate = start:Dot(axis), delta:Dot(axis)
		if math.abs(rate) < 1e-6 then
			if math.abs(offset) > half then
				return false
			end
		else
			local enter, leave = (-half - offset) / rate, (half - offset) / rate
			first = math.max(first, math.min(enter, leave))
			last = math.min(last, math.max(enter, leave))
			if last < first then
				return false
			end
		end
	end
	return true
end

local function reviewInterior(plot, center, inward, side, activity, problem)
	local parts = plot:GetChildren()
	local eye = center + inward * 2 + roblox.Vector3.new(0, 6, 0)
	local function sample(origin, target, ignore)
		evidence.sightlines += 1
		for _, p in parts do
			if
				p:IsA("BasePart")
				and p.Transparency < 1
				and p.Name:sub(1, #ignore) ~= ignore
				and intersects(p, origin, target)
			then
				evidence.blockedSightlines += 1
				problem("Obstructed view " .. plot.Name .. "/" .. ignore .. " by " .. p.Name)
				break
			end
		end
	end
	local station = plot:FindFirstChild("House_Station")
	if station and station:IsA("Part") then
		sample(eye, station.CFrame.Position, "House_Station")
	end
	local bench = "House_Use_2_Workbench_"
	if activity == "repair" then
		local top = plot:FindFirstChild(bench .. "P4")
		if not top or not top:IsA("Part") or top.Transparency >= 1 then
			problem("Missing work surface " .. plot.Name)
		else
			for _, offset in { -5, 0, 5 } do
				for _, fraction in { -0.4, 0, 0.4 } do
					sample(eye + side * offset, top.CFrame.Position + side * (top.Size.X * fraction), bench)
				end
			end
		end
	end
	if activity ~= "rest" and activity ~= "research" then
		return
	end
	local required = if activity == "rest" then "CoffeeTable" else "WritingDesk"
	local groups = { ["1"] = true, ["3"] = true }
	for _, p in parts do
		local key, kind = p.Name:match("^House_Use_(%d+)_(%a+)_")
		if key and (kind == required or kind == "VisitorChair") then
			groups[key] = true
		end
	end
	for key in groups do
		local prefix = "House_Use_" .. key .. "_"
		local top = plot:FindFirstChild(prefix .. required .. "_P4")
		local seat = plot:FindFirstChild(prefix .. "VisitorChair_P4")
		local back = plot:FindFirstChild(prefix .. "VisitorChair_P5")
		if
			not top
			or not seat
			or not back
			or not top:IsA("Part")
			or not seat:IsA("Part")
			or not back:IsA("Part")
			or top.Transparency >= 1
			or seat.Transparency >= 1
			or back.Transparency >= 1
		then
			problem("Incomplete seating group " .. plot.Name .. "/" .. key)
			continue
		end
		local delta = top.CFrame.Position - seat.CFrame.Position
		local forward = seat.CFrame.Position - back.CFrame.Position
		local gap = math.abs(delta:Dot(inward)) - (top.Size.Z + seat.Size.Z) / 2
		if
			gap < 0.95
			or gap > 1.5
			or math.abs(delta:Dot(side)) > 0.25
			or forward:Dot(inward) * delta:Dot(inward) <= 0
			or math.abs(forward:Dot(side)) > 0.1
			or math.abs(seat.CFrame.Position.Y - center.Y - 2.2) > 0.05
		then
			problem("Misaligned seating group " .. plot.Name .. "/" .. key)
		else
			evidence.seatPairs += 1
		end
	end
end

local function checkWing(plot, center, inward, pad, side, problem)
	local prefix = "House_Wing" .. (if side > 0 then "L" else "R")
	local across = roblox.Vector3.new(inward.Z, 0, -inward.X) * side
	local halfLength = pad * 0.15
	local mid = (pad / 2 - 9 + 13) / 2
	local base = center + roblox.Vector3.new(0, 0.5, 0)
	local function invalid(reason)
		problem(plot.Name .. "/" .. prefix .. " " .. reason)
	end
	for _, suffix in { "Floor", "Roof", "Outside", "Window", "Wall-1", "Wall1", "Lintel", "Rear", "Item0P0", "Item1P0" } do
		local p = plot:FindFirstChild(prefix .. suffix)
		if not p or not p:IsA("Part") or not p.Anchored or p.Transparency >= 1 then
			invalid("missing " .. suffix)
			return
		end
	end
	local floor = plot[prefix .. "Floor"]
	if
		(floor.CFrame.Position - (base + across * mid - inward * halfLength + roblox.Vector3.new(0, 0.025, 0))).Magnitude
			> 0.01
		or math.abs(floor.Size.X - (pad / 2 - 22)) > 0.01
		or math.abs(floor.Size.Z - 2 * halfLength) > 0.01
	then
		invalid("floor mismatch")
		return
	end
	-- Six studs of walking width from the forecourt to the middle of the room.
	for _, p in plot:GetChildren() do
		if not p:IsA("BasePart") or not p.CanCollide then
			continue
		end
		local cf = p.CFrame
		local rel = cf.Position - base
		local function radius(v)
			return (
				math.abs(cf.RightVector:Dot(v)) * p.Size.X
				+ math.abs(cf.UpVector:Dot(v)) * p.Size.Y
				+ math.abs(cf.LookVector:Dot(v)) * p.Size.Z
			) / 2
		end
		if
			rel:Dot(across) + radius(across) > 0
			and rel:Dot(across) - radius(across) < mid + 3
			and math.abs(rel:Dot(inward) + halfLength) < 3 + radius(inward)
			and rel.Y + radius(roblox.Vector3.new(0, 1, 0)) > 0.5
			and rel.Y - radius(roblox.Vector3.new(0, 1, 0)) < 7.5
		then
			invalid("blocked access by " .. p.Name)
			return
		end
	end
	evidence.accessibleWings += 1
end

-- Open worlds: floors, markers, drivable decks, gates and real jump distances.
local function inspectSite()
	local site = w.site
	local V = roblox.Vector3
	local map = game.Workspace:FindFirstChild("Map")
	local solids = {}
	local function problem(message: string)
		if #findings < 12 and not table.find(findings, message) then
			table.insert(findings, message)
		end
	end
	for _, p in map:GetDescendants() do
		if p:IsA("BasePart") then
			if not p.Anchored then
				problem("Loose part " .. p.Name)
			end
			if p.CanCollide then
				table.insert(solids, { part = p, at = p.CFrame.Position, reach = p.Size.Magnitude / 2 })
			end
		end
	end
	-- Whether a solid part reaches into a standing player at this point.
	local function blocker(at, ignore: string?)
		for _, s in solids do
			if (s.at - at).Magnitude > s.reach + 4 or (ignore and s.part.Name:match(ignore)) then
				continue
			end
			local p = s.part
			local rel = p.CFrame:PointToObjectSpace(at + V.new(0, 3.2, 0))
			local e = V.new(1.2, 2.4, 1.2)
			local function pad(axis)
				return math.abs(axis.X) * e.X + math.abs(axis.Y) * e.Y + math.abs(axis.Z) * e.Z
			end
			if
				math.abs(rel.X) < p.Size.X / 2 + pad(p.CFrame.RightVector)
				and math.abs(rel.Y) < p.Size.Y / 2 + pad(p.CFrame.UpVector)
				and math.abs(rel.Z) < p.Size.Z / 2 + pad(p.CFrame.LookVector)
			then
				return p
			end
		end
		return nil
	end
	for _, r in w.rooms do
		local m = map:FindFirstChild(r.id)
		local floor = m and m:FindFirstChild("Floor")
		if not floor then
			problem("Missing area " .. r.id)
			continue
		end
		local size = extent(floor)
		local want = V.new(r.x * site.step, r.area.height - 0.45, r.z * site.step)
		if
			(floor.CFrame.Position - want).Magnitude > 0.01
			or math.abs(size.X - r.area.width) > 0.01
			or math.abs(size.Z - r.area.depth) > 0.01
			-- The floor of a vehicle is drawn, this one only says where it is.
			or floor.CanCollide == (r.area.role == "deck")
		then
			problem("Floor mismatch " .. r.id)
		end
		for _, name in { "Lamp", "Audio", "Camera", "Zone", "Waypoint" } do
			expectClass({ "Workspace", "Map", r.id, name }, "Part")
		end
		local point = m:FindFirstChild("Waypoint")
		local hit = point and blocker(point.CFrame.Position - V.new(0, 3, 0))
		if hit and r.area.role ~= "unlock" then
			problem("Blocked arrival " .. r.id .. "/" .. hit.Name)
		end
	end
	local home = map:FindFirstChild(w.spawn)
	local spawn = game.Workspace:FindFirstChild("SpawnLocation")
	if home and home:FindFirstChild("Floor") and spawn then
		local d = spawn.CFrame.Position - home.Floor.CFrame.Position
		local half = extent(home.Floor) / 2
		if math.abs(d.X) > half.X or math.abs(d.Z) > half.Z or math.abs(d.Y) > 2 then
			problem("Spawn is off the floor")
		end
		local hit = blocker(spawn.CFrame.Position + V.new(0, 0.5, 0))
		if hit then
			problem("Blocked spawn " .. hit.Name)
		end
	end
	evidence.decks, evidence.jumps, evidence.gates = 0, 0, 0
	for _, route in site.routes do
		local m = map:FindFirstChild(route.id)
		if not m then
			problem("Missing route " .. route.id)
			continue
		end
		for i = 1, route.gates do
			local gate = m:FindFirstChild("Gate" .. i)
			if not gate or gate.CanCollide or gate.Transparency < 1 then
				problem("Missing gate " .. route.id .. "/" .. i)
			else
				evidence.gates += 1
			end
		end
		if route.kind == "course" then
			local before
			local i = 0
			while m:FindFirstChild("Step" .. i .. "_Top") or m:FindFirstChild("Step" .. i .. "_Mover") do
				local p = m:FindFirstChild("Step" .. i .. "_Top") or m:FindFirstChild("Step" .. i .. "_Mover")
				if before then
					-- Level gap between the exported boxes, sampled along both outlines.
					local gap = math.huge
					for _, pair in { { before, p }, { p, before } } do
						for a = -1, 1, 0.25 do
							for _, c in
								{
									V.new(a, 1, 1),
									V.new(a, 1, -1),
									V.new(1, 1, a),
									V.new(-1, 1, a),
								}
							do
								local q = pair[1].CFrame * (pair[1].Size / 2 * c)
								local rel = pair[2].CFrame:PointToObjectSpace(q)
								local dx = math.max(0, math.abs(rel.X) - pair[2].Size.X / 2)
								local dz = math.max(0, math.abs(rel.Z) - pair[2].Size.Z / 2)
								gap = math.min(gap, math.sqrt(dx * dx + dz * dz))
							end
						end
					end
					local rise = p.CFrame.Position.Y - before.CFrame.Position.Y
					local root = 50 ^ 2 - 2 * 196.2 * rise
					if root < 0 or gap > (route.speed or 16) * (50 + math.sqrt(root)) / 196.2 then
						problem(string.format("Jump out of reach %s/Step%d %.1f studs", route.id, i, gap))
					end
					evidence.jumps += 1
				end
				before = p
				i += 1
			end
			if i < 2 then
				problem("Missing steps " .. route.id)
			end
		elseif route.kind ~= "rings" and route.kind ~= "river" then
			local before, first
			local i = 1
			while m:FindFirstChild("S" .. i .. "_Deck") do
				local p = m:FindFirstChild("S" .. i .. "_Deck")
				first = first or p
				local top = V.new(0, p.Size.Y / 2, 0)
				if before then
					local a = before.CFrame * V.new(0, before.Size.Y / 2, before.Size.Z / 2)
					local b = p.CFrame * (top - V.new(0, 0, p.Size.Z / 2))
					-- Slabs overlap in bends, so compare height and hole separately.
					local along = (b - a):Dot(p.CFrame.LookVector * -1)
					if along > 0.3 or math.abs(b.Y - a.Y) > 0.3 + math.abs(along) * 0.7 then
						problem("Road seam " .. route.id .. "/S" .. i)
					end
				end
				local steps = math.max(1, math.floor(p.Size.Z / 6))
				for k = 0, steps do
					local at = p.CFrame * (top + V.new(0, 0.3, (k / steps - 0.5) * (p.Size.Z - 1)))
					local hit = blocker(at, "^S%d+_")
					if hit and hit.Parent and hit.Parent.Name ~= route.id and hit.Name == "Floor" then
						hit = nil
					end
					if hit then
						problem("Blocked route " .. route.id .. " by " .. hit.Name)
					end
				end
				evidence.decks += 1
				before = p
				i += 1
			end
			if not first then
				problem("Missing surface " .. route.id)
			elseif route.closed then
				local a = before.CFrame * V.new(0, 0, before.Size.Z / 2)
				local b = first.CFrame * V.new(0, 0, -first.Size.Z / 2)
				if (a - b).Magnitude > 6 then
					problem("Open loop " .. route.id)
				end
			end
		end
	end
	evidence.parts = #map:GetDescendants()
end

if w and w.site then
	inspectSite()
elseif w then
	local map = game.Workspace:FindFirstChild("Map")
	local layouts = {}
	local centers, signs, pads, buildings, activities = {}, {}, {}, {}, {}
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
		buildings[r.id] = r.building
		layouts[r.id] = r.layout
		if r.architecture then
			local profiles = {
				timber = { "Pitch-1", "Pitch1", "Ridge" },
				moderne = { "Crown0", "Crown1", "Crown2" },
				foundry = { "Monitor-1", "Monitor1", "Flue" },
			}
			for _, piece in profiles[r.architecture] do
				expectClass({ "Workspace", "Map", r.id, "House_" .. piece }, "Part")
			end
		end
		activities[r.id] = r.activity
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
						local half = extent(part) / 2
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
			local c, s = p.CFrame.Position, extent(p)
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
			local flat = roblox.Vector3.new(d.X, 0, d.Z)
			if flat.Magnitude ~= spacing then
				problem("Invalid road spacing")
				continue
			end
			local axis = flat.Unit
			local perp = roblox.Vector3.new(-axis.Z, 0, axis.X)
			local start = a + roblox.Vector3.new(0, 0.5, 0) + axis * (pads[l.from] / 2)
			local finish = b + roblox.Vector3.new(0, 0.5, 0) - axis * (pads[l.to] / 2)
			local curved = (l.bend or 0) ~= 0
			local segments = if curved then 10 else 1
			local function point(i)
				local wave = math.sin(math.pi * math.clamp((i - 1) / 8, 0, 1)) ^ 2
				return start + (finish - start) * (i / segments) + perp * ((l.bend or 0) * wave)
			end
			for i = 0, segments - 1 do
				local name = "Road_" .. (if curved then tostring(i) .. "_" else "") .. l.to
				local road = map[l.from]:FindFirstChild(name)
				if not road or not road:IsA("Part") or not road.Anchored or not road.CanCollide then
					problem("Missing or invalid road " .. l.from .. " to " .. l.to)
					continue
				end
				local cf = road.CFrame
				local top = cf.Position + cf.UpVector * (road.Size.Y / 2)
				if curved then
					local skin = map[l.from]:FindFirstChild("Deck_" .. i .. "_" .. l.to)
					if
						not skin
						or not skin:IsA("Part")
						or not skin.Anchored
						or skin.Transparency >= 1
						or skin.CanCollide
						or (skin.CFrame.Position - top).Magnitude > 0.025
						or (skin.CFrame.RightVector - cf.RightVector).Magnitude > 0.001
						or skin.Size.X ~= road.Size.X
						or skin.Size.Z ~= road.Size.Z
					then
						problem("Invalid visible curve " .. name)
					end
				end
				local allowance = if curved then w.outdoor.width * 0.38 else 0
				local half = cf.RightVector * ((road.Size.X - allowance) / 2)
				if
					(top - half - point(i)).Magnitude > 0.005
					or (top + half - point(i + 1)).Magnitude > 0.005
					or cf.UpVector.Y < 0.9701
					or road.Size.Z ~= w.outdoor.width
					or road.Size.Y ~= 1
				then
					problem("Road seam or slope mismatch " .. l.from .. " to " .. l.to)
				end
			end
			for _, id in { l.from, l.to } do
				if buildings[id] then
					for _, side in { -1, 1 } do
						if layouts[id] == "court" or layouts[id] == (if side > 0 then "left" else "right") then
							checkWing(map[id], centers[id], if id == l.to then axis else -axis, pads[id], side, problem)
						end
					end
					for _, name in { "House_Roof", "House_Walk", "House_Header", "House_Back" } do
						expectClass({ "Workspace", "Map", id, name }, "Part")
					end
				end
				local clearance = 12
				if activities[id] then
					local station = map[id]:FindFirstChild("House_Station")
					local inward = if id == l.to then axis else -axis
					reviewInterior(map[id], centers[id], inward, perp, activities[id], problem)
					local expected = centers[id] + inward * (pads[id] / 2 - 12) + roblox.Vector3.new(0, 4.5, 0)
					if
						not station
						or not station:IsA("Part")
						or not station.Anchored
						or (station.CFrame.Position - expected).Magnitude > 0.01
					then
						problem("Invalid activity station " .. id)
					end
					clearance = pads[id] / 2 - 14
					for _, side in { "-1", "1" } do
						expectClass({ "Workspace", "Map", id, "House_Fixture" .. side, "Glow" }, "PointLight")
					end
					local groups = {}
					for _, part in map[id]:GetChildren() do
						local key = part.Name:match("^House_Use_(%d+)_")
						if key and part:IsA("Part") and part.Transparency < 1 then
							groups[key] = true
						end
					end
					for j = 0, 5 do
						if not groups[tostring(j)] then
							problem("Missing furnishing " .. id .. "/" .. j)
						end
					end
				end
				for _, p in map[id]:GetChildren() do
					if not p:IsA("BasePart") or not p.CanCollide or p.Name:match("^Road_") then
						continue
					end
					local rel = p.CFrame.Position - a
					local length, width = extent(p, axis), extent(p, perp)
					local height = extent(p).Y
					local t = rel:Dot(axis)
					local u = math.clamp((t - pads[l.from] / 2) / (spacing - (pads[l.from] + pads[l.to]) / 2), 0, 1)
					local segment = math.min(segments - 1, math.floor(u * segments))
					local centerline = point(segment) + (point(segment + 1) - point(segment)) * (u * segments - segment)
					local side = (p.CFrame.Position - centerline):Dot(perp)
					local inward = if id == l.to then t - spacing else -t
					if
						buildings[id]
						and inward + length / 2 > 0
						and inward - length / 2 < clearance
						and math.abs(rel:Dot(perp)) < width / 2 + 3
						and p.CFrame.Position.Y + height / 2 > centers[id].Y + 0.501
						and p.CFrame.Position.Y - height / 2 < centers[id].Y + 7.5
					then
						problem("Blocked entrance " .. id .. "/" .. p.Name)
					end
					local function deck(offset)
						local along =
							math.clamp((offset - pads[l.from] / 2) / (spacing - (pads[l.from] + pads[l.to]) / 2), 0, 1)
						return a.Y + along * d.Y
					end
					local nearY, farY = deck(t - length / 2), deck(t + length / 2)
					local above = p.CFrame.Position.Y - math.min(nearY, farY)
					if
						above + height / 2 > 0.501
						and p.CFrame.Position.Y - height / 2 < math.max(nearY, farY) + 8.5
						and math.abs(side) < (width + w.outdoor.width) / 2
						and t + length / 2 > 0
						and t - length / 2 < spacing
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

print("TRENDFORGE_PLACE " .. serde.encode("json", { ok = #findings == 0, findings = findings, evidence = evidence }))
process.exit(if #findings == 0 then 0 else 1)
