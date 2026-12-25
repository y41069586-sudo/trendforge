--!strict
-- Something that comes after each player on its own along the courses of the map.
-- Checkpoints are safe. It wakes with a warning when somebody leaves one, leaps
-- from tile to tile behind them and puts whoever it reaches back on it.
local Players = game:GetService("Players")
local S = {} :: any
type Course = { id: string, tiles: { { part: BasePart, goal: BasePart? } }, trail: any, gates: { BasePart }, from: { number } }
type Chase = { course: Course, gate: number, state: string, till: number, s: number, mine: number, near: number }
local courses: { Course } = {}
local chases: { [Player]: Chase } = {}
-- When somebody was last on a course, and when that was asked last.
local played: { [Player]: number } = {}
-- The course somebody finished last and still stands on top of.
local ended: { [Player]: number } = {}
local fails: { [Player]: { [string]: number } } = {}

-- The top of a tile, halfway for one that moves.
local function top(tile: { part: BasePart, goal: BasePart? }): Vector3
	local at = tile.part.CFrame
	local still = if tile.goal then at.Position:Lerp(tile.goal.Position, 0.5) else at.Position
	return still + at.UpVector * (tile.part.Size.Y / 2)
end
local function who(p: Player): any
	local d = S.save:Get(p)
	return S.cfg.cast[S.rules.form(S.cfg.cast, d and d.finishes or 0)]
end
local function place(p: Player, c: Chase): Vector3
	local i, k = S.rules.leap(c.course.trail, c.s)
	local a, b = top(c.course.tiles[i]), top(c.course.tiles[i + 1])
	return a:Lerp(b, k) + Vector3.new(0, S.rules.arc(k, (b - a).Magnitude, who(p).size), 0)
end
local function publish(p: Player)
	local d = S.save:Get(p)
	p:SetAttribute("GiantForm", S.rules.form(S.cfg.cast, d and d.finishes or 0))
end
local function quiet(p: Player)
	chases[p] = nil
	p:SetAttribute("GiantAt", nil)
	p:SetAttribute("GiantState", nil)
	p:SetAttribute("GiantGap", nil)
end
local function onPad(gate: BasePart, at: Vector3): boolean
	local rel = gate.CFrame:PointToObjectSpace(at)
	return math.abs(rel.X) < gate.Size.X / 2 + 1 and math.abs(rel.Z) < gate.Size.Z / 2 + 1 and math.abs(rel.Y) < gate.Size.Y
end
local function running(p: Player): (Course?, number)
	for _, course in courses do
		local run = S.checks:Progress(p, course.id)
		if run and run.started and run.last < #course.gates then
			return course, run.last
		end
	end
	return nil, 0
end
function S:Chase(p: Player): Chase?
	local c = chases[p]
	return if c then table.clone(c) else nil
end
function S:Step(p: Player, now: number, dt: number)
	local character = p.Character
	local human = character and character:FindFirstChildOfClass("Humanoid")
	local root = character and character:FindFirstChild("HumanoidRootPart")
	local course, gate = running(p)
	local c = chases[p]
	if not course or not human or human.Health <= 0 or human.SeatPart or not root or not root:IsA("BasePart") then
		if c then
			quiet(p)
		end
		return
	end
	if not c or c.course ~= course or c.gate ~= gate then
		local from = course.from[gate]
		c = { course = course, gate = gate, state = "rest", till = 0, s = from, mine = from, near = math.huge }
		chases[p] = c
	end
	local me = c :: Chase
	local at = root.Position
	me.mine = S.rules.reached(me.course.trail, { at.X, at.Y - 3, at.Z }, me.mine, 60)
	local key = me.course.id .. me.gate
	fails[p] = fails[p] or {}
	if me.state == "strike" then
		if now < me.till then
			return
		end
		me.state, me.s, me.mine = "rest", me.course.from[me.gate], me.course.from[me.gate]
	elseif onPad(me.course.gates[me.gate], at) then
		-- Back on the checkpoint one is safe again.
		me.state, me.s = "rest", me.course.from[me.gate]
	elseif me.state == "rest" then
		if me.mine > me.s + 1 then
			me.state, me.till, me.near = "warn", now + S.cfg.warning, math.huge
			S.Woke:Fire(p, who(p).name)
		end
	elseif me.state == "warn" then
		if now >= me.till then
			me.state = "run"
		end
	else
		local pace = human.WalkSpeed * S.cfg.pace * S.rules.ease(fails[p][key] or 0)
		me.s = S.rules.follow(me.s, me.mine, dt, pace, math.max(24, human.WalkSpeed * S.cfg.lead))
		local gap = me.mine - me.s
		me.near = math.min(me.near, gap)
		local spot = place(p, me)
		local reach = who(p).size / 2 + 1.5
		if gap < reach and ((spot - at) * Vector3.new(1, 0, 1)).Magnitude < reach + 3 and S.checks:Rescue(p) then
			fails[p][key] = (fails[p][key] or 0) + 1
			me.state, me.till = "strike", now + 0.9
			p:SetAttribute("GiantAt", spot)
			p:SetAttribute("GiantState", "strike")
			p:SetAttribute("GiantGap", nil)
			S.Caught:Fire(p, who(p).name)
			return
		end
	end
	if me.state == "rest" then
		p:SetAttribute("GiantAt", nil)
		p:SetAttribute("GiantState", nil)
		p:SetAttribute("GiantGap", nil)
	else
		p:SetAttribute("GiantAt", place(p, me))
		p:SetAttribute("GiantState", me.state)
		p:SetAttribute("GiantGap", math.floor(me.mine - me.s))
	end
end
-- In a game with more to do the course takes its turn. Whoever stands at a finish
-- goes on from there, everybody else starts at the first one.
local function guide(p: Player)
	local course, gate = running(p)
	local root = p.Character and p.Character:FindFirstChild("HumanoidRootPart")
	local past = courses[ended[p] or 0]
	local after = courses[(ended[p] or 0) + 1]
	if course then
		played[p], ended[p] = os.clock(), nil
	elseif past and root and root:IsA("BasePart") and root.Position.Y < past.gates[#past.gates].Position.Y - 6 then
		ended[p], after = nil, courses[1]
	end
	-- A minute to go on upwards, then something else may lead.
	local on = past ~= nil and after ~= nil and after ~= courses[1] and os.clock() - (played[p] or 0) < 60
	if not S.turns:Speaks(p, "giant", { here = course ~= nil or on, last = played[p] or 0, wait = S.cfg.turn }) then
		return
	end
	local one = who(p)
	local small = one.name:gsub("^The ", "the ")
	if course then
		local state = p:GetAttribute("GiantState")
		p:SetAttribute("Objective", if state then "Run!" else `Checkpoint {gate} of {#course.gates}`)
		p:SetAttribute("Hint", if state then `{one.name} is behind you` else "You are safe here")
		p:SetAttribute("GoalAt", course.gates[gate + 1].Position)
	else
		p:SetAttribute("Objective", `Run from {small}`)
		p:SetAttribute("Hint", if one.coins > 0 then `The finish pays {one.coins} Coins` else "Climb to the finish")
		p:SetAttribute("GoalAt", (after or courses[1]).gates[1].Position)
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["npc/giant"]
	S.checks = ctx.systems["world/checkpoints"]
	S.save = ctx.systems["core/save"]
	S.turns = ctx.systems["core/turns"]
	S.money = ctx.systems["economy/currency"]
	local signal = ctx.shared["core/signal"]
	for _, name in { "Woke", "Caught", "Escaped", "Changed" } do
		S[name] = signal.new()
	end
	local map = workspace:WaitForChild("Map")
	for _, r in if ctx.world and ctx.world.site then ctx.world.site.routes else {} do
		if r.kind ~= "course" or r.gates < 2 then
			continue
		end
		local model = map:WaitForChild(r.id)
		local course: Course = { id = r.id, tiles = {}, trail = nil, gates = {}, from = {} }
		local pads, points = {}, {}
		while true do
			local name = "Step" .. #course.tiles .. "_"
			local part = model:FindFirstChild(name .. "Top") or model:FindFirstChild(name .. "Mover")
			if not part or not part:IsA("BasePart") then
				break
			end
			local tile = { part = part, goal = model:FindFirstChild(name .. "Goal") :: BasePart? }
			table.insert(course.tiles, tile)
			local at = top(tile)
			table.insert(points, { at.X, at.Y, at.Z })
			if model:FindFirstChild(name .. "Glow") then
				table.insert(pads, #course.tiles)
			end
		end
		course.trail = S.rules.trail(points)
		for i = 1, r.gates do
			table.insert(course.gates, model:WaitForChild("Gate" .. i) :: BasePart)
			table.insert(course.from, course.trail.at[pads[i]])
		end
		table.insert(courses, course)
	end
	-- Reaching the next checkpoint while it runs is getting away.
	S.checks.Passed:Connect(function(p: Player, id: string, gate: number)
		local c = chases[p]
		if not c or c.course.id ~= id or gate <= c.gate then
			return
		end
		if c.state == "run" or c.state == "warn" then
			local key = c.course.id .. c.gate
			fails[p] = fails[p] or {}
			fails[p][key] = math.max(0, (fails[p][key] or 0) - 1)
			S.Escaped:Fire(p, who(p).name, c.near)
		end
		quiet(p)
	end)
	local ids: { [string]: number } = {}
	for i, course in courses do
		ids[course.id] = i
	end
	S.checks.Finished:Connect(function(p: Player, id: string)
		if not ids[id] then
			return
		end
		played[p], ended[p] = os.clock(), ids[id]
		local before = who(p)
		S.save:Update(p, function(d)
			local had: number = d.finishes or 0
			d.finishes = had + 1
			return true
		end)
		if S.money and before.coins > 0 then
			S.money:Earn(p, "Coins", before.coins)
		end
		local after = who(p)
		publish(p)
		if after ~= before then
			S.Changed:Fire(p, after.name)
		end
	end)
	-- A fall is bad enough, the chase starts over with its warning.
	S.checks.Rescued:Connect(function(p: Player)
		local c = chases[p]
		if c and c.state ~= "strike" then
			c.state, c.s, c.mine = "rest", c.course.from[c.gate], c.course.from[c.gate]
		end
	end)
	Players.PlayerRemoving:Connect(function(p)
		chases[p], fails[p], played[p], ended[p] = nil, nil, nil, nil
	end)
end
function S:Start()
	S.save.Ready:Connect(publish)
	local last, turn = os.clock(), 0
	while #courses > 0 do
		task.wait(0.1)
		turn += 1
		local now = os.clock()
		for _, p in Players:GetPlayers() do
			S:Step(p, now, math.min(0.3, now - last))
			if S.cfg.share and turn % 5 == 0 then
				guide(p)
			end
		end
		last = now
	end
end
return S
