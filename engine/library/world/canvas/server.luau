--!strict
-- The pictures. A device sends where its brush was, everybody gets the same.
local Players = game:GetService("Players")
local S = {} :: any
type Board = { key: string, cfg: any, part: BasePart, grid: any, rows: number, owner: Player?, locked: boolean, done: boolean, undo: { [Player]: { any } }, last: { [Player]: Vector2 }, face: CFrame }
local boards: { [string]: Board } = {}
local artists: { [Player]: Board } = {}
local dirty: { [Player]: { [string]: boolean } } = {}
local function find(key: string): Board
	return assert(boards[key], "There is no board " .. key)
end
local function picture(to: any, b: Board)
	S.net:Send(to, "picture", { board = b.key, rows = table.concat(S.rules.texts(b.grid), "/") })
end
--- The picture as rows of signs: 0-9 a-v are places in the palette, a dot is bare paper.
function S:Rows(key: string): { string }
	return S.rules.texts(find(key).grid)
end
function S:Set(key: string, rows: { string })
	local b = find(key)
	b.grid = S.rules.grid(b.cfg.cells, b.rows, rows)
	b.undo = {}
	picture("all", b)
end
--- Bare paper again.
function S:Clear(key: string)
	S:Set(key, {})
	find(key).done = false
end
--- Nobody draws there while it is locked, like when a picture is judged.
function S:Lock(key: string, on: boolean)
	find(key).locked = on
end
--- Share of its template that is right.
function S:Match(key: string): number
	local b = find(key)
	return S.rules.match(b.grid, b.cfg.template)
end
local function keep(p: Player, b: Board)
	if b.cfg.keep and b.owner == p then
		S.save:Update(p, function(d: any): boolean
			d.canvas = d.canvas or {}
			d.canvas[b.key] = table.concat(S.rules.texts(b.grid), "/")
			return true
		end)
	end
end
local function leave(p: Player)
	local b = artists[p]
	if b then
		artists[p] = nil
		b.undo[p], b.last[p] = nil, nil
		keep(p, b)
		S.net:Send(p, "easel", { board = "" })
	end
end
--- Somebody begins to draw there. A board of its own belongs to them from now on.
function S:Take(p: Player, key: string): boolean
	local b = find(key)
	if b.locked or (b.cfg.own and b.owner and b.owner ~= p) then
		S.kit:Say(p, S.cfg.others)
		return false
	end
	if artists[p] then
		leave(p)
	end
	if b.cfg.own and not b.owner then
		b.owner = p
		local d = S.save:Get(p)
		local had = if b.cfg.keep and d and d.canvas then d.canvas[key] else nil
		if had then
			S:Set(key, string.split(had, "/"))
		end
	end
	artists[p] = b
	S.net:Send(p, "easel", { board = key })
	return true
end
--- Takes a board from its owner and wipes it.
function S:Free(key: string)
	local b = find(key)
	for p, at in table.clone(artists) do
		if at == b then
			leave(p)
		end
	end
	b.owner = nil
	S:Clear(key)
end
local function draw(p: Player, d: any): boolean
	local b = artists[p]
	local sign = if d.color < 0 then "." else string.sub(S.rules.signs, d.color + 1, d.color + 1)
	if not b or b.key ~= d.board or b.locked or d.color >= #S.cfg.palette or not table.find(S.cfg.sizes, d.size) then
		return false
	end
	local points = S.rules.unpack(d.points)
	if not points then
		return false
	end
	local way = {}
	if not d.first and b.last[p] then
		table.insert(points, 1, b.last[p])
	end
	for i, at in points do
		for _, one in S.rules.line(points[math.max(1, i - 1)], at) do
			table.insert(way, one)
		end
	end
	b.last[p] = points[#points]
	local mine = b.undo[p] or {}
	b.undo[p] = mine
	if d.first then
		table.insert(mine, {})
		if #mine > 20 then
			table.remove(mine, 1)
		end
	end
	local stroke = mine[#mine]
	S.rules.paint(b.grid, way, d.size, sign, function(x: number, y: number, was: string)
		if stroke then
			table.insert(stroke, { x = x, y = y, was = was })
		end
	end)
	S.net:Send("all", "painted", { board = b.key, points = S.rules.pack(points), size = d.size, sign = sign })
	dirty[p] = dirty[p] or {}
	dirty[p][b.key] = true
	S.Drawn:Fire(p, b.key)
	if #b.cfg.template > 0 and not b.done and S:Match(b.key) >= S.cfg.match then
		b.done = true
		S.prizes:Give(p, b.cfg.gives, S.cfg.filled)
		S.Filled:Fire(p, b.key)
	end
	return true
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/canvas"]
	S.kit = ctx.systems["core/kit"]
	S.net = ctx.systems["core/net"]
	S.save = ctx.systems["core/save"]
	S.prizes = ctx.systems["economy/prizes"]
	S.zones = ctx.systems["world/triggers"]
	local signal = ctx.shared["core/signal"]
	S.Drawn, S.Filled = signal.new(), signal.new()
	S.net:Bind("paint", { board = { kind = "string", max = 24 }, points = { kind = "string", max = 400 }, color = { kind = "integer", min = -1, max = 31 }, size = { kind = "integer", min = 1, max = 8 }, first = { kind = "boolean" } }, draw)
	S.net:Bind("easeldo", { act = { kind = "string", max = 10 } }, function(p: Player, d: any): boolean
		local b = artists[p]
		if not b then
			return false
		end
		if d.act == "done" then
			leave(p)
		elseif d.act == "clear" and not b.locked and (b.cfg.own or #Players:GetPlayers() == 1 or #b.cfg.template > 0) then
			S:Clear(b.key)
		elseif d.act == "undo" and not b.locked then
			local stroke = b.undo[p] and table.remove(b.undo[p])
			if not stroke then
				return false
			end
			for i = #stroke, 1, -1 do
				local one = stroke[i]
				b.grid[one.y][one.x] = one.was
			end
			picture("all", b)
		else
			return false
		end
		return true
	end)
	Players.PlayerRemoving:Connect(function(p)
		leave(p)
		dirty[p] = nil
		for key, b in boards do
			b.undo[p], b.last[p] = nil, nil
			if b.owner == p then
				S:Free(key)
			end
		end
	end)
end
function S:Start()
	for _, one in S.cfg.boards do
		local spot = S.kit:Spot(one.spot) * CFrame.Angles(0, -math.rad(one.turn), 0)
		local face = spot * CFrame.new(0, one.up + one.high / 2, 0)
		local part = S.kit:Part("Canvas_" .. one.key, Vector3.new(one.wide, one.high, 0.4), face, Color3.fromHex(one.paper))
		part.CanQuery, part.CanCollide = true, true
		local frame = S.kit:Part("Frame", Vector3.new(one.wide + 0.6, one.high + 0.6, 0.3), face * CFrame.new(0, 0, 0.15), Color3.fromHex("#6b4a30"))
		frame.Material = Enum.Material.Wood
		if one.up > 0.5 then
			for _, side in { -1, 1 } do
				local leg = S.kit:Part("Leg", Vector3.new(0.4, one.up + 0.4, 0.4), spot * CFrame.new(side * one.wide * 0.35, one.up / 2, 0.15), Color3.fromHex("#6b4a30"))
				leg.Material = Enum.Material.Wood
			end
		end
		local rows = S.rules.rows(one.cells, one.wide, one.high)
		boards[one.key] = { key = one.key, cfg = one, part = part, grid = S.rules.grid(one.cells, rows), rows = rows, owner = nil, locked = false, done = false, undo = {}, last = {}, face = face }
		part:SetAttribute("Canvas", one.key)
		S.zones:Prompt(part, S.cfg.take, function(p: Player)
			S:Take(p, one.key)
		end, math.min(S.cfg.range, 14), 0)
	end
	S.kit:Each(function(p: Player)
		task.wait(1)
		for _, b in if p.Parent then boards else {} do
			picture(p, b)
		end
	end)
	S.kit:Every(0.5, function()
		for p, b in table.clone(artists) do
			local root = S.kit:Body(p)
			if not root or (root.Position - b.part.Position).Magnitude > S.cfg.range + b.cfg.wide / 2 then
				leave(p)
			end
		end
	end)
	-- What belongs to somebody is kept now and then, not with every stroke.
	S.kit:Every(20, function()
		for p, list in dirty do
			for key in list do
				keep(p, find(key))
			end
			dirty[p] = {}
		end
	end)
end
return S
