--!strict
--[[
	Measures while the game runs what a finished map cannot show: whether things
	the game lays down really lie on something, and whether the button of a thing
	sits on it, in the middle of the picture. Numbers only, nothing here says that
	a place looks good.
]]
local M = {}
M.gap = 0.1 -- studs between a thing and what carries it
M.reach = 1 -- studs between a button and its thing
M.eyes = 4.6 -- studs from the ground to the eyes
M.tall = math.tan(math.rad(35)) -- half the height of the picture at a field of view of 70

type Row = { part: any, half: { number }, name: string, slab: boolean }
local cell = 8
-- Nearest point of a turned box, as a distance. Inside it is 0.
local function away(part: any, half: { number }, at: any): number
	local p = part.CFrame:PointToObjectSpace(at)
	local x, y, z = math.max(0, math.abs(p.X) - half[1]), math.max(0, math.abs(p.Y) - half[2]), math.max(0, math.abs(p.Z) - half[3])
	return math.sqrt(x * x + y * y + z * z)
end
local function row(part: any): Row
	local s = part.Size
	local long = { s.X, s.Y, s.Z }
	table.sort(long)
	return {
		part = part,
		half = { s.X / 2, s.Y / 2, s.Z / 2 },
		name = part.Name,
		-- Floors, walls and lawns carry things, but nobody would call them the thing.
		slab = long[2] >= 9,
	}
end

return function(world: any, r: any): any
	local V = r.Vector3
	local cells: { [string]: { Row } } = {}
	local function seen(part: any): boolean
		return part:IsA("BasePart") and part.Transparency < 0.9
	end
	for _, part in if world.workspace:FindFirstChild("Map") then world.workspace.Map:GetDescendants() else {} do
		if not seen(part) then
			continue
		end
		local one, c, s = row(part), part.CFrame, part.Size
		local x = (math.abs(c.RightVector.X) * s.X + math.abs(c.UpVector.X) * s.Y + math.abs(c.LookVector.X) * s.Z) / 2 + 1.5
		local z = (math.abs(c.RightVector.Z) * s.X + math.abs(c.UpVector.Z) * s.Y + math.abs(c.LookVector.Z) * s.Z) / 2 + 1.5
		for i = (c.X - x) // cell, (c.X + x) // cell do
			for k = (c.Z - z) // cell, (c.Z + z) // cell do
				local key = i .. "," .. k
				cells[key] = cells[key] or {}
				table.insert(cells[key], one)
			end
		end
	end
	local function around(at: any): { Row }
		return cells[at.X // cell .. "," .. at.Z // cell] or {}
	end
	-- What the game itself put into the world, near a place.
	local function own(at: any, reach: number): { Row }
		local out = {}
		for _, child in world.workspace:GetChildren() do
			if child.Name == "Map" or child:FindFirstChildOfClass("Humanoid") then
				continue
			end
			for _, part in child:GetDescendants() do
				if seen(part) and (part.Position - at).Magnitude < reach + part.Size.Magnitude / 2 then
					table.insert(out, row(part))
				end
			end
		end
		return out
	end
	local self = { findings = {} :: { string }, seen = 0, buttons = 0, gap = 0, reach = 0, low = 0 }
	local function complain(text: string)
		if not table.find(self.findings, text) then
			table.insert(self.findings, text)
		end
	end
	-- Does this model lie, stand or hang on something?
	function self.thing(model: any, name: string)
		local parts = {}
		for _, part in model:GetDescendants() do
			if seen(part) then
				table.insert(parts, part)
			end
		end
		if #parts == 0 then
			return
		end
		self.seen += 1
		local best, points, inside = math.huge, 0, 0
		for _, part in parts do
			local h = part.Size / 2
			for i = -1, 1 do
				for j = -1, 1 do
					for k = -1, 1 do
						local at = part.CFrame * V.new(h.X * i * 0.98, h.Y * j, h.Z * k * 0.98)
						local near = math.huge
						for _, one in around(at) do
							near = math.min(near, away(one.part, one.half, at))
						end
						best = math.min(best, near)
						points += 1
						inside += if near < 0.001 then 1 else 0
					end
				end
			end
		end
		best = if best == math.huge then 99 else best
		self.gap = math.max(self.gap, best)
		if best > M.gap then
			complain(`{name} hangs {string.format("%.1f", best)} studs away from everything that could carry it. Things lie on a surface or hang on a wall`)
		elseif inside > points * 0.8 then
			complain(`{name} is stuck inside something and cannot be seen`)
		end
	end
	-- Does this button sit on what it belongs to, and in the picture?
	function self.button(prompt: any, name: string)
		local part = prompt.Parent
		if not part or not part:IsA("BasePart") or prompt.MaxActivationDistance <= 0 then
			return
		end
		self.buttons += 1
		local offset = prompt:GetAttribute("At")
		local at = if offset then part.CFrame * offset else part.Position
		local best = math.huge
		local holder = prompt:FindFirstChild("Thing")
		local rows = if seen(part) then { row(part) } else {}
		if holder and holder.Value then
			-- The game says itself what it means. Nothing else counts then.
			local piece = prompt:GetAttribute("Piece")
			for _, one in if piece then holder.Value.Parent:GetChildren() else { holder.Value, table.unpack(holder.Value:GetDescendants()) } do
				if seen(one) and (not piece or one.Name:sub(1, #piece) == piece) then
					table.insert(rows, row(one))
				end
			end
		end
		if #rows == 0 then
			-- Also for a door that stands open and is not drawn right now.
			for _, one in around(at) do
				if not one.slab then
					table.insert(rows, one)
				end
			end
			for _, one in own(at, 3) do
				table.insert(rows, one)
			end
		end
		for _, one in rows do
			best = math.min(best, away(one.part, one.half, at))
		end
		best = if best == math.huge then 99 else best
		self.reach = math.max(self.reach, best)
		if best > M.reach then
			complain(
				if best > 3
					then `The button "{prompt.ActionText}" of {name} hangs in the room, nothing it could mean is drawn there. Draw that thing at this place`
					else `The button "{prompt.ActionText}" of {name} is {string.format("%.1f", best)} studs away from its thing`
			)
		end
		-- Whoever stands as far away as it still answers and looks straight ahead.
		local far = prompt.MaxActivationDistance
		local hits: { number } = {}
		for i = 0, 7 do
			local way = V.new(math.cos(i * math.pi / 4), 0, math.sin(i * math.pi / 4)) * math.min(far, 8) * 0.6
			local hit = world.below(at + way + V.new(0, 1, 0), 16)
			-- Next to a plane or a balcony it goes down, nobody stands there.
			if hit and hit.Position.Y > part.Position.Y - 9 then
				table.insert(hits, hit.Position.Y)
			end
		end
		-- Tables are higher than the ground, and one gap in it is no ground.
		table.sort(hits)
		local ground = hits[math.ceil(#hits / 4)]
		if ground then
			local share = (at.Y - (ground + M.eyes)) / far / M.tall
			self.low = math.max(self.low, math.abs(share))
			-- The same on a phone: its picture is as high in degrees, only wider.
			if math.abs(share) > 0.62 then
				complain(`The button "{prompt.ActionText}" of {name} is {string.format("%.1f", at.Y - ground)} studs above the ground, outside of the middle of the picture`)
			end
		end
	end
	-- Everything that answers right now.
	-- With `eyes` only what somebody could see counts. Games draw what moves for
	-- those who are near, far away it may still stand where it was.
	function self.all(name: string, eyes: { any }?)
		local function watched(part: any): boolean
			for _, eye in eyes or {} do
				if (part.Position - eye).Magnitude < 150 then
					return true
				end
			end
			return eyes == nil
		end
		for _, prompt in world.prompts do
			if prompt.Parent and prompt:IsDescendantOf(world.workspace) and prompt.Enabled and (not prompt.Parent:IsA("BasePart") or watched(prompt.Parent)) then
				self.button(prompt, prompt.Parent.Name)
			end
		end
		local story = world.workspace:FindFirstChild("Story")
		for _, model in if story then story:GetChildren() else {} do
			if model:IsA("Model") then
				self.thing(model, `{model.Name} {name}`)
			end
		end
	end
	return self
end
