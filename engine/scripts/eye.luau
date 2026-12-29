--!strict
--[[
	Where the usual camera of Roblox stands and what stands in its way. It follows
	behind the player and comes closer when a solid thing hides them.
]]
local M = {}

type Box = { at: any, half: any, room: string, name: string, clear: number, solid: boolean, reach: number }
export type View = { frame: any, root: any, far: number, boxes: { Box }, inside: boolean? }

local function boxes(world: any, middle: any, reach: number, people: { [string]: boolean }): { Box }
	local map, out = world.workspace:FindFirstChild("Map"), {}
	for _, item in world.workspace:GetDescendants() do
		if not item:IsA("BasePart") or item:IsA("Terrain") or (item.Transparency or 0) >= 1 then
			continue
		end
		-- The box around a mesh is mostly air. The parts it was made from lie under it
		-- and say exactly where something stands.
		if item.Name == "Figure" and item:IsA("MeshPart") then
			continue
		end
		local size = item.Size.Magnitude / 2
		if (item.Position - middle).Magnitude - size > reach then
			continue
		end
		local owner, body = item, false
		while owner.Parent and owner.Parent ~= map and owner.Parent ~= world.workspace do
			owner = owner.Parent
		end
		body = people[owner.Name] == true
		if not body then
			table.insert(out, {
				room = owner.Name,
				at = item.CFrame,
				half = item.Size / 2,
				name = item.Name,
				clear = item.Transparency or 0,
				solid = item.CanCollide,
				reach = size,
			})
		end
	end
	return out
end
-- Distance to where a ray enters a box, nil when it misses. Starting inside is 0.
local function enter(b: Box, from: any, way: any): number?
	local s, d = b.at:PointToObjectSpace(from), b.at:VectorToObjectSpace(way)
	local near, far = -math.huge, math.huge
	for _, k in { "X", "Y", "Z" } do
		if math.abs(d[k]) < 1e-9 then
			if math.abs(s[k]) > b.half[k] then
				return nil
			end
			continue
		end
		local a, c = (-b.half[k] - s[k]) / d[k], (b.half[k] - s[k]) / d[k]
		near, far = math.max(near, math.min(a, c)), math.min(far, math.max(a, c))
	end
	if near > far or far < 0 then
		return nil
	end
	return math.max(0, near)
end

-- Which way somebody looks, on the ground.
function M.facing(player: any, r: any): any
	local look = player.Character.PrimaryPart.CFrame.LookVector
	local flat = r.Vector3.new(look.X, 0, look.Z)
	return if flat.Magnitude < 0.01 then r.Vector3.new(0, 0, -1) else flat.Unit
end
--- Behind the player and a little above. `zoom` is the distance the game sets,
--- `ahead` where they looked when they joined. `inside`: as close as that, players
--- do not see themselves anymore.
function M.follow(world: any, player: any, r: any, zoom: number, ahead: any?): View
	local people = {}
	for _, p in world.game:GetService("Players"):GetPlayers() do
		people[p.Name] = true
	end
	local root = player.Character.PrimaryPart.Position
	-- A game may keep the camera close, like in a cabin.
	local far = math.min(math.max(1, zoom / 21), math.max(0.4, (tonumber(player.CameraMaxZoomDistance) or 128) / 21))
	local turn = r.CFrame.lookAt(r.Vector3.zero, ahead or M.facing(player, r))
	local eye = root + turn * (r.Vector3.new(4, 9, 19) * far)
	local head = root + r.Vector3.new(0, 1.5, 0)
	local all = boxes(world, root, 150 * far, people)
	local way = eye - head
	local long = way.Magnitude
	local free = long
	for _, b in all do
		-- Glass and things one can walk through do not push the camera.
		if b.solid and b.clear < 0.25 then
			local hit = enter(b, head, way.Unit)
			if hit and hit < free then
				free = hit
			end
		end
	end
	if free < long then
		eye = head + way.Unit * math.max(0.5, free - 0.5)
	end
	return { frame = r.CFrame.lookAt(eye, root + turn * r.Vector3.new(0, 3, -14)), root = root, far = far, boxes = all, inside = (eye - head).Magnitude < 1.6 }
end

--[[
	How much of the picture (0 to 1) shows something other than ground closer to
	the camera than `within` studs behind the player, and what covers most of it.
	`craft` is the room of a plane or ship one is aboard: its frames, panels and lamps
	belong around the picture and only count where they close the middle of it.
]]
function M.covered(view: View, r: any, within: number, craft: string?): (number, string?)
	local eye = view.frame.Position
	local limit = (view.root - eye).Magnitude + within
	local tall = math.tan(math.rad(35))
	local wide = tall * 16 / 9
	-- A cabin, a tent, a cage: what closes around the player and stands higher than
	-- the head is the room one starts in, like the walls of a house.
	local hulls: { [string]: { any } } = {}
	local function whose(b: any): string?
		local set = b.name:match("^Set%d+")
		return if set then b.room .. " " .. set else nil
	end
	for _, b in view.boxes do
		local key = whose(b)
		if key then
			local h = hulls[key] or { math.huge, -math.huge, math.huge, -math.huge, -math.huge }
			local x = math.abs(b.at.RightVector.X) * b.half.X + math.abs(b.at.UpVector.X) * b.half.Y + math.abs(b.at.LookVector.X) * b.half.Z
			local y = math.abs(b.at.RightVector.Y) * b.half.X + math.abs(b.at.UpVector.Y) * b.half.Y + math.abs(b.at.LookVector.Y) * b.half.Z
			local z = math.abs(b.at.RightVector.Z) * b.half.X + math.abs(b.at.UpVector.Z) * b.half.Y + math.abs(b.at.LookVector.Z) * b.half.Z
			local p = b.at.Position
			hulls[key] = { math.min(h[1], p.X - x), math.max(h[2], p.X + x), math.min(h[3], p.Z - z), math.max(h[4], p.Z + z), math.max(h[5], p.Y + y) }
		end
	end
	local function around(b: any): boolean
		local h = hulls[whose(b) or ""]
		local at = view.root
		return h ~= nil and h[1] < at.X - 3 and h[2] > at.X + 3 and h[3] < at.Z - 3 and h[4] > at.Z + 3 and h[5] > at.Y + 2.5
	end
	-- A roof over the camera is the room as well. One looks out under it, only what
	-- hangs lower than the eyes stands in the way.
	local function above(b: any): boolean
		local h = hulls[whose(b) or ""]
		if not h then
			return false
		end
		if h[1] > eye.X or h[2] < eye.X or h[3] > eye.Z or h[4] < eye.Z then
			return false
		end
		local low = b.at.Position.Y - math.abs(b.at.RightVector.Y) * b.half.X - math.abs(b.at.UpVector.Y) * b.half.Y - math.abs(b.at.LookVector.Y) * b.half.Z
		return low > eye.Y
	end
	local near = {}
	for _, b in view.boxes do
		-- What ends at the feet of the player is ground.
		local top = b.at.Position.Y + math.abs(b.at.RightVector.Y) * b.half.X + math.abs(b.at.UpVector.Y) * b.half.Y + math.abs(b.at.LookVector.Y) * b.half.Z
		-- Walls and ceiling of a closed room belong around the player.
		local shell = b.name == "Ceiling" or b.name:match("^R_.+_Top$") or b.name == "Wall" or b.name:match("^North") or b.name:match("^South") or b.name:match("^East") or b.name:match("^West")
		shell = shell or around(b) or above(b)
		if not shell and b.clear < 0.6 and top > view.root.Y - 1.5 and (b.at.Position - eye).Magnitude - b.reach < limit then
			table.insert(near, b)
		end
	end
	local columns, rows = 32, 18
	local count, by = 0, {} :: { [string]: number }
	for x = 1, columns do
		for y = 1, rows do
			local way = view.frame:VectorToWorldSpace(r.Vector3.new(((x - 0.5) / columns * 2 - 1) * wide, ((y - 0.5) / rows * 2 - 1) * tall, -1)).Unit
			local best, who = limit, nil :: string?
			local middle = math.abs(x - 0.5 - columns / 2) < columns / 4 and math.abs(y - 0.5 - rows / 2) < rows / 4
			for _, b in near do
				local hit = if middle or b.room ~= craft then enter(b, eye, way) else nil
				if hit and hit < best then
					best, who = hit, b.room .. " " .. (b.name:match("^Set%d+") or b.name)
				end
			end
			if who then
				count += 1
				by[who] = (by[who] or 0) + 1
			end
		end
	end
	local most: string? = nil
	for name, n in by do
		if not most or n > by[most] or n == by[most] and name < most then
			most = name
		end
	end
	return count / (columns * rows), most
end
--- How much of what a camera shows is one near thing, for a camera the game placed
--- itself. A table one looks down at is fine, a pot that fills the picture is not.
function M.before(world: any, r: any, frame: any): (number, string?)
	local eye = frame.Position
	return M.covered({ frame = frame, root = eye - r.Vector3.new(0, 5, 0), far = 1, boxes = boxes(world, eye, 30, {}) }, r, 4)
end
--- A camera at `eye` that looks at `goal`, lifted a little if that shows more, and
--- how much of its picture something right in front hides.
function M.lift(world: any, r: any, eye: any, goal: any): (any, number)
	local all = boxes(world, eye, 400, {})
	local best, least = nil :: any, math.huge
	for i = 0, 3 do
		local from = eye + r.Vector3.new(0, i * 7, 0)
		local frame = r.CFrame.lookAt(from, goal)
		local hidden = M.covered({ frame = frame, root = r.Vector3.new(from.X, goal.Y - 4, from.Z), far = 1, boxes = all }, r, 10)
		if hidden < least - 0.05 then
			best, least = frame, hidden
		end
		if hidden < 0.25 then
			break
		end
	end
	return best, least
end
--- Where somebody can look from who was sent to `eye`. A place often lies on a
--- stool, in a pot or at a lamp: nobody looks out of the inside of a thing, they
--- step aside until they see something.
function M.free(world: any, r: any, eye: any, goal: any): any
	local all = boxes(world, eye, 60, {})
	local function hidden(from: any): number
		return (M.covered({ frame = r.CFrame.lookAt(from, goal), root = from - r.Vector3.new(0, 3, 0), far = 1, boxes = all }, r, 1))
	end
	local best, least = eye, hidden(eye)
	if least < 0.4 then
		return eye
	end
	local back = (eye - goal) * r.Vector3.new(1, 0, 1)
	back = if back.Magnitude > 0.1 then back.Unit else r.Vector3.new(0, 0, 1)
	for far = 2, 10, 2 do
		for turn = 0, 7 do
			local side = (if turn % 2 == 0 then 1 else -1) * math.ceil(turn / 2)
			local from = eye + r.CFrame.Angles(0, side * math.pi / 4, 0) * back * far
			local much = hidden(from)
			if much < least - 0.05 then
				best, least = from, much
			end
			if much < 0.2 then
				return from
			end
		end
	end
	return best
end
return M
