--!strict
-- A ball, goals, two teams and a score. Kicked with the foot or carried and thrown.
local Players = game:GetService("Players")
local S = {} :: any
type Field = { o: any, middle: Vector3, ball: BasePart, last: Vector3, goals: { any }, team: { [Player]: number }, away: { [Player]: number }, score: { number }, phase: string, till: number, touch: Player?, pass: Player?, holder: Player?, since: number, free: number, still: number, left: number }
local fields: { [string]: Field } = {}
local on: { [Player]: Field } = {}
--- The field somebody plays on and the number of their team, 1 or 2.
function S:In(p: Player): (string?, number?)
	local f = on[p]
	return if f then f.o.key else nil, if f then f.team[p] else nil
end
--- Score and phase ("Waiting", "Playing", "Goal", "Over") of a field.
function S:Score(key: string): ({ number }, string)
	return table.clone(fields[key].score), fields[key].phase
end
function S:Ball(key: string): BasePart
	return fields[key].ball
end
--- The middle of the goal a team guards, looking at the field.
function S:Goal(key: string, team: number): CFrame
	return fields[key].goals[team].at
end
local function everybody(f: Field): { Player }
	local out = {}
	for p in f.team do
		table.insert(out, p)
	end
	return out
end
local function board(f: Field)
	local teams = f.o.teams
	S.card:Show(everybody(f), "ball", {
		place = "top",
		title = if f.phase == "Waiting" then S.cfg.practice else f.o.name,
		till = if f.phase == "Playing" then workspace:GetServerTimeNow() + math.max(0, f.till - os.clock()) else nil,
		sides = { { name = teams[1].name, score = f.score[1], color = teams[1].color }, { name = teams[2].name, score = f.score[2], color = teams[2].color } },
	})
end
local function letGo(f: Field)
	local p = f.holder
	f.holder = nil
	local weld = f.ball:FindFirstChild("Held")
	if weld then
		weld:Destroy()
	end
	f.ball.Massless, f.ball.CanCollide = false, true
	f.free = os.clock()
	if p then
		p:SetAttribute("HasBall", nil)
		S.motion:Stop(p)
	end
end
--- Puts the ball back into the middle of the field.
function S:Reset(key: string)
	local f = fields[key]
	letGo(f)
	f.ball.AssemblyLinearVelocity, f.ball.AssemblyAngularVelocity = Vector3.zero, Vector3.zero
	f.ball.CFrame = CFrame.new(f.middle + Vector3.new(0, f.o.size + 1, 0))
	f.last, f.touch, f.pass, f.still = f.ball.Position, nil, nil, os.clock()
end
local function touched(f: Field, p: Player)
	if f.touch ~= p then
		f.pass, f.touch = f.touch, p
	end
	f.still = os.clock()
end
local function hold(f: Field, p: Player)
	local root = S.kit:Body(p)
	if not root then
		return
	end
	if f.holder then
		letGo(f)
	end
	f.holder, f.since = p, os.clock()
	touched(f, p)
	f.ball.CanCollide, f.ball.Massless = false, true
	f.ball.CFrame = root.CFrame * CFrame.new(1.2, 0.2, -1 - f.o.size / 2)
	local weld = Instance.new("WeldConstraint")
	weld.Name = "Held"
	weld.Part0, weld.Part1 = root, f.ball
	weld.Parent = f.ball
	p:SetAttribute("HasBall", true)
	S.motion:Play(p, "carry")
end
--- Shoots, throws or snatches: what the button of the ball does. charge is 0 to 1.
function S:Hit(p: Player, look: Vector3, charge: number): boolean
	local f, root = on[p], S.kit:Body(p)
	if not f or not root or f.phase == "Goal" or f.phase == "Over" then
		return false
	end
	local near = (f.ball.Position - root.Position).Magnitude
	if f.o.kind == "hold" and f.holder ~= p then
		-- Somebody else has it: a hand that is near enough takes it, but not at once.
		local other = f.holder
		if other and f.team[other] ~= f.team[p] and near <= S.cfg.reach + 2 and os.clock() - f.since > S.cfg.safe then
			hold(f, p)
			S.Snatched:Fire(p, other, f.o.key)
			return true
		end
		return false
	end
	if near > S.cfg.reach + f.o.size / 2 then
		return false
	end
	letGo(f)
	f.ball.AssemblyLinearVelocity = S.rules.shot(look, f.o.power, charge, f.o.lift)
	touched(f, p)
	S.motion:Play(p, if f.o.kind == "hold" then "throw" else "kick")
	if S.feel then
		S.feel:Cue("all", "step", { at = f.ball.Position })
	end
	S.Kicked:Fire(p, f.o.key, charge)
	return true
end
local function leave(p: Player)
	local f = on[p]
	if not f then
		return
	end
	if f.holder == p then
		letGo(f)
	end
	on[p], f.team[p], f.away[p] = nil, nil, nil
	S.targets:Team(p, nil)
	S.labels:Title(p, "ball", nil)
	S.card:Hide(p, "ball")
	p:SetAttribute("BallTeam", nil)
	S.Left:Fire(p, f.o.key)
end
local function join(f: Field, p: Player)
	local n = { 0, 0 }
	for _, team in f.team do
		n[team] += 1
	end
	local team = S.rules.join(n, f.score)
	on[p], f.team[p] = f, team
	local one = f.o.teams[team]
	S.targets:Team(p, one.name)
	S.labels:Title(p, "ball", one.name, one.color, 2)
	p:SetAttribute("BallTeam", team)
	S.kit:Say(p, `{S.cfg.joined} {one.name}`)
	S.Joined:Fire(p, f.o.key, team)
	board(f)
end
local function line(f: Field)
	for p, team in f.team do
		local root = S.kit:Body(p)
		if root then
			local own = f.goals[team].at.Position
			local at = f.middle:Lerp(own, 0.45)
			S.kit:Put(p, CFrame.lookAt(at + Vector3.new((p.UserId % 5 - 2) * 4, 3.5, 0), Vector3.new(f.middle.X, at.Y + 3.5, f.middle.Z)))
		end
	end
end
local function finish(f: Field)
	f.phase, f.till = "Over", os.clock() + S.cfg.pause
	local winner = if f.score[1] > f.score[2] then 1 elseif f.score[2] > f.score[1] then 2 else nil
	local won, lost, list = {}, {}, {}
	for p, team in f.team do
		table.insert(if team == winner then won else lost, p)
		table.insert(list, { who = p, name = p.DisplayName, value = (p:GetAttribute("Goals") :: number?) or 0 })
		if team == winner then
			S.rewards:Count(p, "MatchesWon", 1)
			if #f.o.gives > 0 then
				S.prizes:Give(p, f.o.gives, false)
			end
		end
	end
	S.results:Show(list, { title = if winner then `{f.o.teams[winner].name} {S.cfg.wins}` else S.cfg.draw, to = everybody(f), gives = false, podium = false })
	if S.ranks and winner then
		S.ranks:Match(won, lost)
	end
	S.Over:Fire(f.o.key, winner, won)
end
local function goal(f: Field, team: number)
	local p = f.touch
	local own = p ~= nil and f.team[p] ~= team
	f.score[team] += 1
	-- The clock stands still while everybody cheers.
	f.left = math.max(5, f.till - os.clock())
	f.phase, f.till = "Goal", os.clock() + 3
	if p and not own then
		p:SetAttribute("Goals", ((p:GetAttribute("Goals") :: number?) or 0) + 1)
		S.rewards:Count(p, "Goals", 1)
		if #f.o.each > 0 then
			S.prizes:Give(p, f.o.each, false)
		end
		if f.pass and f.team[f.pass] == team then
			S.rewards:Count(f.pass, "Assists", 1)
		end
	end
	S.card:Show(everybody(f), "goal", { place = "middle", title = S.cfg.goal, about = if p then `{p.DisplayName}{if own then " (own goal)" else ""}` else nil, seconds = 2.5 })
	if S.feel then
		S.feel:Cue("all", "finish", { at = f.ball.Position })
	end
	if S.show then
		S.show:Show("burst", "confetti", { at = f.ball.Position, size = 10 })
	end
	board(f)
	S.Scored:Fire(p, f.o.key, team, own)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["core/ball"]
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.models = ctx.systems["world/models"]
	S.card = ctx.systems["ui/card"]
	S.results = ctx.systems["ui/results"]
	S.targets = ctx.systems["core/targets"]
	S.labels = ctx.systems["ui/labels"]
	S.prizes = ctx.systems["economy/prizes"]
	S.rewards = ctx.systems["economy/rewards"]
	S.motion = ctx.systems["player/motion"]
	S.ranks = ctx.systems["meta/ranks"]
	S.feel = ctx.systems["fx/feel"]
	S.show = ctx.systems["fx/elements"]
	local signal = ctx.shared["core/signal"]
	S.Joined, S.Left, S.Kicked, S.Snatched, S.Scored, S.Over = signal.new(), signal.new(), signal.new(), signal.new(), signal.new(), signal.new()
	local unit = { kind = "number", min = -1, max = 1 }
	S.net:Bind("ballhit", { x = unit, y = unit, z = unit, charge = { kind = "number", min = 0, max = 1 } }, function(p: Player, d: any)
		return S:Hit(p, Vector3.new(d.x, d.y, d.z), d.charge)
	end)
	Players.PlayerRemoving:Connect(leave)
end
function S:Start()
	for _, o in S.cfg.fields do
		local middle = S.kit:Spot(o.middle).Position
		local ball: BasePart
		if o.model ~= "" then
			local model = S.models:Make(o.model, { scale = o.scale, loose = true })
			ball = model.PrimaryPart
			model.Parent = S.kit.folder
		else
			ball = S.kit:Part("Ball", Vector3.one * o.size, CFrame.new(middle), Color3.fromHex(o.color));
			(ball :: Part).Shape = Enum.PartType.Ball
		end
		ball.Name = "Ball_" .. o.key
		ball.Anchored, ball.CanCollide, ball.CanQuery = false, true, true
		ball.CustomPhysicalProperties = PhysicalProperties.new(0.25, 0.4, o.bounce, 1, 1)
		local goals = {}
		for i, name in { o.goalA, o.goalB } do
			local at = S.kit:Spot(name)
			local way = CFrame.lookAt(at.Position, Vector3.new(middle.X, at.Y, middle.Z))
			local size = Vector3.new(o.wide, o.high, o.deep)
			local box = way * CFrame.new(0, o.up + o.high / 2, 0)
			goals[i] = { at = box, size = size }
			local tone = Color3.fromHex(o.teams[i].color)
			if o.up == 0 then
				for _, x in { -1, 1 } do
					S.kit:Part("Post", Vector3.new(0.6, o.high, 0.6), box * CFrame.new(x * o.wide / 2, 0, 0), Color3.new(1, 1, 1)).CanCollide = true
				end
				S.kit:Part("Bar", Vector3.new(o.wide + 0.6, 0.6, 0.6), box * CFrame.new(0, o.high / 2, 0), Color3.new(1, 1, 1)).CanCollide = true
				local net = S.kit:Part("Net", Vector3.new(o.wide, o.high, 0.2), box * CFrame.new(0, 0, o.deep), tone)
				net.Transparency, net.CanCollide = 0.6, true
			else
				-- A hoop that hangs: a pole, a board and a ring.
				S.kit:Part("Pole", Vector3.new(0.8, o.up + o.high + 3, 0.8), way * CFrame.new(0, (o.up + o.high + 3) / 2, o.deep / 2 + 1.5), Color3.fromHex("#5b6472")).CanCollide = true
				S.kit:Part("Board", Vector3.new(o.wide * 1.8, o.wide, 0.4), box * CFrame.new(0, o.wide / 2, o.deep / 2 + 0.4), Color3.new(1, 1, 1)).CanCollide = true
				for k = 1, 10 do
					local turn = CFrame.Angles(0, k * math.pi / 5, 0)
					S.kit:Part("Ring", Vector3.new(o.wide * 0.34, 0.3, 0.3), CFrame.new(box.Position) * turn * CFrame.new(0, 0, o.wide / 2), tone)
				end
			end
		end
		fields[o.key] = { o = o, middle = middle, ball = ball, last = ball.Position, goals = goals, team = {}, away = {}, score = { 0, 0 }, phase = "Waiting", till = 0, touch = nil, pass = nil, holder = nil, since = 0, free = 0, still = 0, left = 0 }
		S:Reset(o.key)
	end
	S.kit:Every(0.05, function()
		for key, f in fields do
			local at = f.ball.Position
			if f.phase == "Playing" or f.phase == "Waiting" then
				for i, one in f.goals do
					if S.rules.through(one.at, one.size, f.last, at) and (f.o.up == 0 or at.Y <= f.last.Y + 0.01) and f.holder == nil then
						goal(f, 3 - i)
						break
					end
				end
			end
			f.last = at
			if f.holder and not S.kit:Body(f.holder) then
				letGo(f)
			end
			for p in f.team do
				local root = S.kit:Body(p)
				if root and not f.holder and f.phase ~= "Goal" and f.phase ~= "Over" then
					local way = at - root.Position
					if way.Magnitude < 3 + f.o.size / 2 and os.clock() - f.free > 0.5 then
						if f.o.kind == "hold" then
							hold(f, p)
						else
							-- Running into it takes it along, a little ahead of the feet.
							local speed = root.AssemblyLinearVelocity * Vector3.new(1, 0, 1)
							if speed.Magnitude > 4 then
								f.ball.AssemblyLinearVelocity = speed * 1.25 + Vector3.new(0, 2, 0)
								f.free = os.clock() - 0.3
								touched(f, p)
							end
						end
					end
				end
			end
			if (at - f.middle).Magnitude > f.o.radius * 1.3 or at.Y < f.middle.Y - 20 or (f.touch and not f.holder and os.clock() - f.still > S.cfg.lost) then
				S:Reset(key)
			end
		end
	end)
	S.kit:Every(0.4, function()
		for key, f in fields do
			for _, p in Players:GetPlayers() do
				local root = S.kit:Body(p)
				local here = root ~= nil and ((root.Position - f.middle) * Vector3.new(1, 0.3, 1)).Magnitude <= f.o.radius
				if here and not on[p] then
					join(f, p)
				elseif on[p] == f then
					if here then
						f.away[p] = nil
					else
						f.away[p] = f.away[p] or os.clock()
						if os.clock() - f.away[p] > 6 then
							leave(p)
							board(f)
						end
					end
				end
			end
			local n = { 0, 0 }
			for _, team in f.team do
				n[team] += 1
			end
			local enough = math.min(n[1], n[2]) >= 1 and n[1] + n[2] >= f.o.least
			if f.phase == "Waiting" and enough then
				f.phase, f.score, f.till = "Playing", { 0, 0 }, os.clock() + f.o.seconds
				for p in f.team do
					p:SetAttribute("Goals", 0)
				end
				S:Reset(key)
				line(f)
				board(f)
			elseif f.phase == "Goal" and os.clock() >= f.till then
				if math.max(f.score[1], f.score[2]) >= f.o.limit and enough then
					finish(f)
				else
					f.phase, f.till = if enough then "Playing" else "Waiting", if enough then os.clock() + f.left else 0
					S:Reset(key)
					if enough then
						line(f)
					end
					board(f)
				end
			elseif f.phase == "Playing" and not enough then
				f.phase = "Waiting"
				board(f)
			elseif f.phase == "Playing" and os.clock() >= f.till then
				finish(f)
			elseif f.phase == "Over" and os.clock() >= f.till then
				f.phase, f.score = "Waiting", { 0, 0 }
				S:Reset(key)
				board(f)
			end
		end
	end)
end
return S
