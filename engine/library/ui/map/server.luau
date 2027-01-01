--!strict
-- Measures the map once and tells everybody which marks they may see.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local S = {} :: any
type Mark = { at: any, text: string, color: string, edge: boolean, hidden: boolean, near: number, travel: boolean, to: Player?, last: Vector3? }
local marks: { [string]: Mark } = {}
local found: { [Player]: { [string]: boolean } } = {}
local dirty: { [Player]: boolean } = {}
local rows: { any } = {}
--- May be replaced: whether somebody may travel now.
function S.Travel(_p: Player): boolean
	return true
end
local function place(one: Mark): Vector3?
	local at: any = one.at
	if typeof(at) == "Vector3" then
		return at
	elseif typeof(at) == "CFrame" then
		return at.Position
	end
	return if at.Parent then at:GetPivot().Position else nil
end
local function sees(p: Player, key: string, one: Mark): boolean
	return (one.to == nil or one.to == p) and (not one.hidden or (found[p] or {})[key] == true)
end
local function send(p: Player)
	local list = {}
	for key, one in marks do
		local at = place(one)
		if at and sees(p, key, one) then
			table.insert(list, { key = key, x = at.X, z = at.Z, text = one.text, color = one.color, edge = one.edge, travel = one.travel })
		end
	end
	S.net:Send(p, "mapmarks", { list = list })
end
local function all()
	for _, p in Players:GetPlayers() do
		dirty[p] = true
	end
end
--- A mark for everybody or for one player. The same key moves or changes it, nil takes it away.
function S:Mark(key: string, mark: any?, p: Player?)
	local old = marks[key]
	marks[key] = if mark
		then {
			at = mark.at,
			text = mark.text or "",
			color = mark.color or "#ffcf4a",
			edge = mark.edge ~= false,
			hidden = mark.hidden == true,
			near = mark.near or 25,
			travel = mark.travel == true,
			to = p,
			last = nil,
		}
		else nil :: any
	if p and (not old or old.to == p) then
		dirty[p] = true
	else
		all()
	end
end
--- Whether somebody has discovered a mark.
function S:Found(p: Player, key: string): boolean
	local one = marks[key]
	return one ~= nil and sees(p, key, one)
end
--- Hides or shows the whole map for a player.
function S:Show(p: Player, on: boolean)
	p:SetAttribute("NoMap", if on then nil else true)
end
local function discover(p: Player, key: string, one: Mark)
	found[p] = found[p] or {}
	found[p][key] = true
	S.save:Update(p, function(d: any): boolean
		d.map = d.map or {}
		d.map[key] = true
		return true
	end)
	dirty[p] = true
	S.kit:Say(p, (string.gsub(S.cfg.found, "%%s", (string.gsub(one.text, "%%", "%%%%")))))
	S.Discovered:Fire(p, key)
end
local function measure()
	local map = workspace:WaitForChild("Map")
	local list = {}
	local ground = 0
	local most = 0
	for _, part in map:GetDescendants() do
		if part:IsA("BasePart") and part.Transparency < 0.9 and part.Size.X * part.Size.Z > most then
			most, ground = part.Size.X * part.Size.Z, part.Position.Y + part.Size.Y / 2
		end
	end
	for _, part in map:GetDescendants() do
		if part:IsA("BasePart") and part.Transparency < 0.9 then
			local pose, size = part.CFrame, part.Size
			-- A lying cylinder or a turned block is as wide as its shadow.
			local flat = math.abs(pose.UpVector.Y) > 0.7
			local wide, deep = size.X, size.Z
			local yaw = math.atan2(-pose.RightVector.Z, pose.RightVector.X)
			if not flat then
				local u, v = pose.RightVector, pose.LookVector
				yaw = 0
				wide = math.abs(u.X) * size.X + math.abs(pose.UpVector.X) * size.Y + math.abs(v.X) * size.Z
				deep = math.abs(u.Z) * size.X + math.abs(pose.UpVector.Z) * size.Y + math.abs(v.Z) * size.Z
			end
			local top = part.Position.Y + size.Y / 2
			if wide * deep > 12 and top - ground < S.cfg.high then
				local round = part:IsA("Part") and part.Shape ~= Enum.PartType.Block
				table.insert(list, { math.floor(part.Position.X * 10) / 10, math.floor(part.Position.Z * 10) / 10, math.ceil(wide * 10) / 10, math.ceil(deep * 10) / 10, math.floor(yaw * 1000) / 1000, math.floor(top * 10) / 10, part.Color:ToHex(), round })
			end
		end
	end
	rows = S.rules.pack(list, S.cfg.parts)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["ui/map"]
	S.kit = ctx.systems["core/kit"]
	S.net = ctx.systems["core/net"]
	S.save = ctx.systems["core/save"]
	local signal = ctx.shared["core/signal"]
	S.Discovered, S.Travelled = signal.new(), signal.new()
	S.net:Bind("map", { key = { kind = "string", max = 40 } }, function(p: Player, d: any): boolean
		if d.key == "" then
			-- In pieces, so that a big map does not hold up the rest.
			for i = 1, math.max(1, #rows), 120 do
				S.net:Send(p, "mapland", { from = i, rows = table.move(rows, i, math.min(#rows, i + 119), 1, {}), all = #rows })
			end
			send(p)
			return true
		end
		local one = marks[d.key]
		local root, human = S.kit:Body(p)
		local at = if one then place(one) else nil
		if not one or not at or not root or not human or human.SeatPart or not one.travel or not sees(p, d.key, one) or not S.Travel(p) then
			return false
		end
		S.kit:Put(p, CFrame.new(S.kit:Ground(at) + Vector3.new(0, 3.2, 0)) * root.CFrame.Rotation)
		S.Travelled:Fire(p, d.key)
		return true
	end, true)
	S.save.Ready:Connect(function(p: Player)
		local d = S.save:Get(p)
		found[p] = if d and d.map then d.map else {}
		dirty[p] = true
	end)
	Players.PlayerRemoving:Connect(function(p)
		found[p], dirty[p] = nil, nil
		for key, one in table.clone(marks) do
			if one.to == p then
				marks[key] = nil
			end
		end
	end)
end
function S:Start()
	for _, one in S.cfg.marks do
		S:Mark(one.key, { at = S.kit:Spot(one.spot).Position, text = one.text, color = one.color, edge = one.edge, hidden = one.hidden, near = one.near, travel = one.travel })
	end
	measure()
	local beat = 0
	RunService.Heartbeat:Connect(function(dt)
		beat += dt
		if beat < 0.5 then
			return
		end
		beat = 0
		for key, one in marks do
			local at = place(one)
			if one.last and (not at or (at - one.last).Magnitude > 2) then
				if one.to then
					dirty[one.to] = true
				else
					all()
				end
			end
			one.last = at
			for p in if one.hidden and at then found else {} do
				local root = S.kit:Body(p)
				if root and at and not sees(p, key, one) and (one.to == nil or one.to == p) and (root.Position - at).Magnitude < one.near then
					discover(p, key, one)
				end
			end
		end
		for p in table.clone(dirty) do
			dirty[p] = nil
			send(p)
		end
	end)
end
return S
