--!strict
-- Who has which scene, and whether they saw it. What stands there is drawn by each device.
local Players = game:GetService("Players")
local S = {} :: any
type State = { scene: any, round: number, streak: number, ready: number }
local states: { [any]: State } = {}
local things: { [string]: any } = {}
local dice = Random.new()
local function key(p: Player): any
	return if S.cfg.together then "all" else p
end
local function of(p: Player): State
	local k = key(p)
	local s: State = states[k] or { scene = nil, round = 0, streak = 0, ready = 0 }
	states[k] = s
	return s
end
local function here(p: Player): { Player }
	return if S.cfg.together then Players:GetPlayers() else { p }
end
local function tell(p: Player)
	local s = of(p)
	S.net:Send(p, "anomaly", { thing = if s.scene then s.scene.thing else "", change = if s.scene then s.scene.change else "", streak = s.streak })
end
--- What is different for somebody: {thing, change}, nil when nothing is.
function S:Scene(p: Player): any
	return of(p).scene
end
function S:Streak(p: Player): number
	return of(p).streak
end
--- A new scene, and back to the start.
function S:Next(p: Player)
	local s = of(p)
	s.round += 1
	s.scene = if s.round <= S.cfg.first then nil else S.rules.draw(S.cfg.things, S.cfg.chance, s.scene, function()
		return dice:NextNumber()
	end)
	s.ready = os.clock() + 0.8
	for i, who in here(p) do
		tell(who)
		if S.kit:Body(who) then
			S.kit:Put(who, S.home * CFrame.new((i - 1) % 4 * 3 - (if #here(p) > 1 then 4.5 else 0), 3.2, 0))
		end
		S.card:Show(who, "anomaly", { place = "top", rows = { { text = S.cfg.word, value = `{s.streak}/{S.cfg.goal}` } } })
	end
end
--- Somebody decides: wrong is true for "something has changed". Returns whether it was right.
function S:Answer(p: Player, wrong: boolean): boolean
	local s = of(p)
	if os.clock() < s.ready then
		return false
	end
	local scene = s.scene
	local good = (scene ~= nil) == wrong
	if good then
		s.streak += 1
		for _, who in here(p) do
			if scene then
				S.rewards:Count(who, "Anomalies", 1)
			end
			if #S.cfg.each > 0 then
				S.prizes:Give(who, S.cfg.each, false)
			end
			S.kit:Say(who, S.cfg.right)
		end
		if scene then
			S.Found:Fire(p, scene.thing, scene.change)
		end
		S.Right:Fire(p, s.streak)
		if s.streak >= S.cfg.goal then
			s.streak, s.round = 0, 0
			for _, who in here(p) do
				S.prizes:Give(who, S.cfg.gives, S.cfg.done)
				S.Done:Fire(who)
			end
		end
	else
		s.streak = 0
		for _, who in here(p) do
			S.kit:Say(who, S.cfg.bad)
		end
		S.Mistake:Fire(p, scene)
	end
	S:Next(p)
	return good
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/anomalies"]
	S.kit = ctx.systems["core/kit"]
	S.net = ctx.systems["core/net"]
	S.prizes = ctx.systems["economy/prizes"]
	S.rewards = ctx.systems["economy/rewards"]
	S.card = ctx.systems["ui/card"]
	S.labels = ctx.systems["ui/labels"]
	S.zones = ctx.systems["world/triggers"]
	local signal = ctx.shared["core/signal"]
	S.Right, S.Mistake, S.Found, S.Done = signal.new(), signal.new(), signal.new(), signal.new()
	for _, thing in cfg.things do
		things[thing.key] = thing
		assert(not table.find(thing.changes, "other") or thing.other ~= "", `{thing.key} can become another thing, but other is empty`)
	end
	S.rewards:Track("Anomalies")
	Players.PlayerRemoving:Connect(function(p)
		states[p] = nil
	end)
end
local function door(spot: string, model: string, word: string, wrong: boolean): BasePart
	local at = S.kit:Spot(spot)
	local part = S.kit:Part(if wrong then "SomethingWrong" else "AllAsAlways", Vector3.new(4.4, 7.4, 0.5), at * CFrame.new(0, 3.7, 0), S.ink:Lerp(Color3.new(1, 1, 1), if wrong then 0.1 else 0.3))
	if model ~= "" then
		S.kit:Make(model, at, 1, true)
		part.Transparency = 1
	end
	S.labels:Set(part, { title = word, height = 4.6 })
	if not S.cfg.walk then
		S.zones:Prompt(part, word, function(p: Player)
			S:Answer(p, wrong)
		end, 9, 0)
	end
	return part
end
function S:Start()
	S.home = S.kit:Spot(S.cfg.start)
	S.ink = Color3.fromHex("#4a3b30")
	local doors = { [false] = door(S.cfg.same, S.cfg.sameModel, S.cfg.sameWord, false), [true] = door(S.cfg.wrong, S.cfg.wrongModel, S.cfg.wrongWord, true) }
	-- Whoever comes near the start begins: the block can stand anywhere on a map.
	S.kit:Every(0.2, function()
		for _, p in Players:GetPlayers() do
			local root = S.kit:Body(p)
			if not root then
				continue
			end
			local s = of(p)
			if s.round == 0 then
				if (root.Position - S.home.Position).Magnitude < 10 then
					s.round = 1
					s.scene = if S.cfg.first > 0 then nil else S.rules.draw(S.cfg.things, S.cfg.chance, nil, function()
						return dice:NextNumber()
					end)
					tell(p)
					S.card:Show(p, "anomaly", { place = "top", rows = { { text = S.cfg.word, value = `{s.streak}/{S.cfg.goal}` } } })
				end
			elseif S.cfg.walk then
				for wrong, part in doors do
					local off = part.CFrame:PointToObjectSpace(root.Position)
					if math.abs(off.X) < 2.6 and math.abs(off.Z) < 2 and math.abs(off.Y) < 5 then
						S:Answer(p, wrong)
						break
					end
				end
			elseif not S.cfg.together and (root.Position - S.home.Position).Magnitude > 140 then
				-- Gone somewhere else, the card does not follow.
				s.round, s.streak, s.scene = 0, 0, nil
				S.card:Hide(p, "anomaly")
				tell(p)
			end
		end
	end)
end
return S
