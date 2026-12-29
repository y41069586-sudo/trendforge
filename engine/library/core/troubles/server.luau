--!strict
-- Lets things go wrong on board, hands out tools and sees who fixes what.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local S = {} :: any
type Row = { trouble: any, part: BasePart, prompt: ProximityPrompt?, side: number, engine: number?, stood: number }
local rows: { [number]: Row } = {}
local spots: { [string]: BasePart } = {}
local step = 0.25

local function rootOf(p: Player): BasePart?
	local character = p.Character
	local root = character and character:FindFirstChild("HumanoidRootPart")
	return if root and root:IsA("BasePart") then root else nil
end
local function people(): { Player }
	return if S.deck then S.deck:Crew() else Players:GetPlayers()
end
function S:Holding(p: Player): string?
	return p:GetAttribute("Tool") :: string?
end
function S:Open(): { any }
	return S.run.open
end
local function toolOf(id: string): any
	for _, t in S.cfg.tools do
		if t.id == id then
			return t
		end
	end
	return nil
end
-- One hand holds one tool, everybody sees which.
function S:Give(p: Player, id: string?)
	local character = p.Character
	local old = character and character:FindFirstChild("Tool")
	if old then
		old:Destroy()
	end
	p:SetAttribute("Tool", id)
	local tool = id and toolOf(id)
	local hand = character and (character:FindFirstChild("RightHand") or character:FindFirstChild("HumanoidRootPart"))
	if not tool or not hand or not hand:IsA("BasePart") then
		return
	end
	local model = S.models:Make(tool.model, { loose = true })
	model.Name = "Tool"
	model:PivotTo(hand.CFrame * CFrame.new(0, -0.3, -0.4))
	local root = model.PrimaryPart :: BasePart
	root.Anchored = false
	local weld = Instance.new("WeldConstraint")
	weld.Part0, weld.Part1 = hand, root
	weld.Parent = root
	model.Parent = character
end
local function tell(p: Player, need: string)
	local tool = toolOf(need)
	S.net:Send(p, "trouble-tool", { tool = need, name = if tool then tool.name else need, spot = if tool then tool.spot else "" })
	S.Refused:Fire(p, need)
end
local function publish()
	local list = {}
	for _, t in S.run.open do
		table.insert(list, { id = t.id, kind = t.kind.id, spot = t.spot, bad = math.round(S.rules.bad(t) * 100) / 100, held = t.held })
	end
	S.net:Send("all", "troubles", list)
	local root = ReplicatedStorage:WaitForChild("Trendforge")
	root:SetAttribute("Troubles", #list)
	root:SetAttribute("Mended", S.run.mended)
end
local function clear(id: number)
	local row = rows[id]
	rows[id] = nil
	if row then
		row.part:Destroy()
		if S.deck then
			S.deck:Push("trouble" .. id, nil)
			local jams = row.trouble.kind.jams
			if jams ~= "" then
				local still = false
				for _, other in rows do
					still = still or other.trouble.kind.jams == jams
				end
				S.deck:Jam(jams, still)
			end
			if row.engine then
				S.deck:Restart(row.engine)
			end
		end
	end
end
local function push(row: Row)
	if S.deck then
		S.deck:Push("trouble" .. row.trouble.id, S.rules.effect(row.trouble, row.side))
	end
end
local function fixed(p: Player, id: number)
	local row = rows[id]
	if not row or (S.deck and not S.deck:Aboard(p)) then
		return
	end
	local need = S.rules.refuse(row.trouble.kind, S:Holding(p))
	if need then
		tell(p, need)
		return
	end
	S:Mend(p, id)
end
-- Without a player somebody of the story did it, `name` says who.
function S:Mend(p: Player?, id: number, name: string?)
	local t = S.rules.fix(S.run, id)
	if not t then
		return
	end
	clear(id)
	if p then
		p:SetAttribute("Fixes", ((p:GetAttribute("Fixes") :: number?) or 0) + 1)
	end
	S.net:Send("all", "trouble-fixed", { id = id, kind = t.kind.id, spot = t.spot, by = if p then p.DisplayName else name or "Somebody", user = if p then p.UserId else 0 })
	if p then
		S.Fixed:Fire(p, t, t.age)
	end
	publish()
end
function S:Cause(id: string, where: string?): any
	local kind = S.rules.find(S.cfg.kinds, id)
	assert(kind, "core/troubles knows no " .. id)
	local free = S.rules.free(S.run, kind)
	local spot = if where and where ~= "" then where else free[math.random(1, math.max(1, #free))]
	if not spot or not table.find(free, spot) then
		return nil
	end
	local t = S.rules.open(S.run, kind, spot)
	local at = spots[spot]
	local part = Instance.new("Part")
	part.Name = "Trouble_" .. kind.id
	part.Size = Vector3.new(1, 1, 1)
	part.CFrame = at.CFrame
	part.Transparency = 1
	part.Anchored, part.CanCollide, part.CanQuery = true, false, false
	part.Parent = S.folder
	local row: Row = { trouble = t, part = part, prompt = nil, side = 0, engine = nil, stood = 0 }
	if kind.way == "fix" then
		local prompt = S.zones:Prompt(part, kind["do"], function(p: Player)
			fixed(p, t.id)
		end, 8, kind.hold)
		prompt.ObjectText = kind.name
		prompt.RequiresLineOfSight = false
		prompt.PromptButtonHoldBegan:Connect(function(p: Player)
			-- Nobody holds on for seconds to hear no.
			local need = S.rules.refuse(kind, S:Holding(p))
			if need then
				tell(p, need)
			end
		end)
		row.prompt = prompt
	end
	if S.deck then
		local x = S.deck.floor.CFrame:PointToObjectSpace(at.Position).X
		row.side = if math.abs(x) < 1 then 0 else math.sign(x)
		if kind.engine then
			local n = S.deck.cfg.engines
			row.engine = math.clamp(math.round((x / S.deck.cfg.span + 1) / 2 * (n - 1)) + 1, 1, n)
			S.deck:Break(row.engine)
		end
		if (kind.kick or 0) > 0 then
			S.deck:Kick((if row.side == 0 then (if t.id % 2 == 0 then 1 else -1) else row.side) * kind.kick)
		end
		if kind.jams ~= "" then
			S.deck:Jam(kind.jams, true)
		end
	end
	rows[t.id] = row
	push(row)
	S.Began:Fire(t)
	publish()
	return t
end
function S:Begin()
	S:Stop()
	S.run = S.rules.new(S.cfg.quiet)
	S.runs = true
	-- What lies behind a flight that begins on the way has happened already.
	S.rules.behind(S.run, S.cfg.script, if S.deck then S.deck:Progress() else 0)
	publish()
end
function S:Stop()
	S.runs = false
	for id in table.clone(rows) do
		clear(id)
	end
	table.clear(S.run.open)
	publish()
end
local function on(p: Player, at: BasePart): boolean
	local root = rootOf(p)
	if not root then
		return false
	end
	local d = root.Position - at.Position
	return Vector3.new(d.X, 0, d.Z).Magnitude < 4.5 and math.abs(d.Y) < 7
end
local function stands(at: BasePart): Player?
	for _, p in people() do
		if on(p, at) then
			return p
		end
	end
	return nil
end
-- What this person holds down with their own weight.
function S:Stands(p: Player): any
	for _, row in rows do
		if row.trouble.held and on(p, row.part) then
			return row.trouble
		end
	end
	return nil
end
-- Everybody gets something of their own to run to: what one is on already, the
-- others leave alone while there is more to do.
local function share(list: { Player }): { [Player]: any }
	local taken: { [any]: boolean } = {}
	local out: { [Player]: any } = {}
	for _, p in list do
		local mine = S.mine[p]
		if mine and rows[mine] and not rows[mine].trouble.held then
			out[p] = rows[mine].trouble
			taken[mine] = true
		end
	end
	for _, p in list do
		local root = rootOf(p)
		if out[p] or not root then
			continue
		end
		out[p] = S.rules.best(S.run, S:Holding(p), function(spot: string): number
			return (spots[spot].Position - root.Position).Magnitude
		end, taken)
		if out[p] then
			taken[out[p].id] = true
		end
	end
	return out
end
local function guide()
	local list: { Player } = {}
	for _, p in people() do
		if rootOf(p) and not (S.deck and S.deck:Pilot() == p) then
			table.insert(list, p)
		end
	end
	local jobs = share(list)
	table.clear(S.mine)
	for _, p in list do
		local best = jobs[p]
		local holding = S:Stands(p)
		S.led[p] = best ~= nil or holding ~= nil
		S.mine[p] = best and best.id
		if p:GetAttribute("Told") then
			continue
		elseif S.deck and S.deck:Refuels(p) then
			S.led[p] = false
		elseif holding then
			p:SetAttribute("Objective", holding.kind.name)
			p:SetAttribute("Hint", "Your weight holds it, stay there")
			p:SetAttribute("GoalAt", nil)
		elseif best then
			local need = S.rules.refuse(best.kind, S:Holding(p))
			local wanted = need and toolOf(need)
			p:SetAttribute("Objective", best.kind.name)
			if wanted then
				p:SetAttribute("Hint", "Grab the " .. wanted.name .. " first")
				p:SetAttribute("GoalAt", spots[wanted.spot].Position)
			else
				p:SetAttribute("Hint", if best.kind.way == "stand" then "Stand on it and stay there" else best.kind["do"])
				p:SetAttribute("GoalAt", spots[best.spot].Position)
			end
		elseif not S.deck then
			p:SetAttribute("Objective", "All quiet")
			p:SetAttribute("Hint", "It will not stay that way")
			p:SetAttribute("GoalAt", nil)
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["core/troubles"]
	S.net = ctx.systems["core/net"]
	S.zones = ctx.systems["world/triggers"]
	S.touch = ctx.systems["world/touch"]
	S.models = ctx.systems["world/models"]
	S.deck = ctx.systems["vehicle/deck"]
	S.run = S.rules.new(cfg.quiet)
	S.runs = false
	S.led, S.mine = {}, {}
	local signal = ctx.shared["core/signal"]
	for _, name in { "Began", "Fixed", "Grew", "Lost", "Picked", "Refused" } do
		S[name] = signal.new()
	end
	Players.PlayerRemoving:Connect(function(p)
		S.led[p], S.mine[p] = nil, nil
	end)
end
function S:Start()
	local map = workspace:WaitForChild("Map")
	local function spot(name: string)
		spots[name] = spots[name] or assert(map:FindFirstChild("Spot_" .. name, true), "core/troubles needs the spot " .. name) :: BasePart
	end
	for _, k in S.cfg.kinds do
		for _, name in k.spots do
			spot(name)
		end
		for _, name in if S.deck and S.deck.Moves then k.bends or {} else {} do
			S.deck:Moves(name)
		end
		assert(k.tool == "" or toolOf(k.tool), "core/troubles: nobody can bring " .. k.tool)
	end
	S.folder = Instance.new("Folder")
	S.folder.Name = "Troubles"
	S.folder.Parent = workspace
	for _, tool in S.cfg.tools do
		spot(tool.spot)
		local at = spots[tool.spot]
		local model = S.models:Make(tool.model, { scale = 1.25 })
		model.Name = "Rack_" .. tool.id
		-- On the counter below, or on the wall at the height of a hand.
		S.touch:Rest(model, at.CFrame)
		model.Parent = S.folder
		local take = S.zones:Prompt(at, "Take the " .. tool.name, function(p: Player)
			S:Give(p, tool.id)
			S.Picked:Fire(p, tool.id)
		end, 8, 0)
		S.touch:Hold(take, model, at.Position)
	end
	local deck = S.deck
	if deck then
		deck.Busy = function(_, p: Player): boolean
			return S.led[p] == true
		end
		deck.Lifted:Connect(function()
			-- After a stop on the way it goes on where it was.
			if not S.runs then
				S:Begin()
			end
		end)
		deck.Stopped:Connect(function()
			S:Stop()
			table.clear(S.led)
			table.clear(S.mine)
		end)
		deck.Reset:Connect(function()
			for _, p in Players:GetPlayers() do
				S:Give(p, nil)
			end
		end)
	end
	local sent = 0
	while true do
		task.wait(step)
		if not S.runs then
			continue
		end
		local run = S.run
		local way = if deck then deck:Progress() else run.time
		local standing: { { row: any, who: Player } } = {}
		for _, row in rows do
			if row.trouble.kind.way == "stand" then
				local who = stands(row.part)
				row.trouble.held = who ~= nil
				row.stood += if who then step else 0
				if who then
					table.insert(standing, { row = row, who = who })
				end
			end
		end
		local count = #standing
		for _, s in standing do
			-- A big crew can spare one until the end, a small one cannot.
			if s.row.stood >= s.row.trouble.kind.hold and not S.rules.spares(#people(), count) then
				S:Mend(s.who, s.row.trouble.id)
				count -= 1
			end
		end
		for _, change in S.rules.step(run, step) do
			local t = change.trouble
			if change.what == "faded" then
				clear(t.id)
				S.Lost:Fire(t)
			elseif change.what == "worst" then
				S.Grew:Fire(t)
				if t.kind.tears ~= "" and deck and deck:Drop(t.kind.tears) then
					t.torn = true
				end
			elseif change.what == "spreads" then
				S:Cause(t.kind.id)
			end
		end
		local calm = deck ~= nil and (deck.fly.y < S.cfg.height or deck.fly.ground)
		if not calm then
			for _, m in S.rules.due(run, S.cfg.script, way, if deck then deck.flight + 1 else 1) do
				S:Cause(m.kind, m.spot)
			end
			-- Easy, medium or hard, chosen in the lobby.
			local level = ReplicatedStorage:WaitForChild("Trendforge"):GetAttribute("Level")
			if S.rules.next(run, step, #people(), if deck then way else math.min(100, run.time / 3), S.rules.hard(S.cfg, level)) then
				local kind, spotName = S.rules.choose(run, S.cfg.kinds, way, math.random)
				if kind then
					S:Cause(kind.id, spotName)
				end
			end
		end
		for _, row in rows do
			push(row)
		end
		guide()
		sent += step
		if sent >= 0.5 then
			sent = 0
			publish()
		end
	end
end
return S
