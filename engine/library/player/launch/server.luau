--!strict
local Players = game:GetService("Players")
local S = {} :: any
type Turn = { pad: BasePart, start: number, home: CFrame, ended: boolean, auto: boolean }
local turns: { [Player]: Turn } = {}
local pads: { BasePart } = {}
local gearPad: BasePart? = nil
local board: Instance? = nil

local function data(p: Player): any
	return S.save:Get(p)
end
function S:Gear(p: Player): (any, any)
	local d = data(p)
	local at = d and d.gear or 1
	return S.cfg.gear[at], S.cfg.gear[at + 1]
end
-- How far it flies because of the trail. A trail that helps training leaves the
-- distance alone.
local function boost(gear: any): number
	return if S.cfg.gearHelps == "training" then 1 else gear.factor
end
-- Whatever else changes a launch: passes, upgrades, custom code. Each one is a
-- list of functions(player).
S.Lucks, S.Counts, S.Autos = {}, {}, {}
function S:Luck(p: Player): number
	local all = 1
	for _, more in S.Lucks do
		all *= more(p)
	end
	return all
end
function S:Count(p: Player): number
	local n = 1
	for _, more in S.Counts do
		n = math.max(n, more(p))
	end
	return math.clamp(math.floor(n), 1, 3)
end
function S:MayAuto(p: Player): boolean
	for _, may in S.Autos do
		if may(p) then
			return true
		end
	end
	return false
end
-- Launches with ten times the luck, from codes, gifts or products.
function S:GiveLucky(p: Player, n: number): boolean
	local ok = S.save:Update(p, function(d: any)
		d.lucky = (d.lucky or 0) + n
		return true
	end)
	if ok then
		p:SetAttribute("LuckyThrows", data(p).lucky)
	end
	return ok
end
local function hold(p: Player, on: boolean)
	local character = p.Character
	local body = character and character.PrimaryPart
	if body then
		body.Anchored = on
	end
end
local function guide(p: Player)
	local d = data(p)
	if not d then
		return
	end
	local gear, nextGear = S:Gear(p)
	local best = S.rules.zone(S.zones_, d.best or 1)
	local held = S.pens:Carrying(p)
	local title, hint, kind = S.rules.goal({
		carrying = held and S.pens:Kind(held).name,
		started = d.best ~= nil,
		action = S.cfg.action,
		noun = S.cfg.noun,
		coins = S.money:Balance(p, "Coins") or 0,
		tier = S.gym:Next(p),
		gear = nextGear,
		slot = S.pens:NextSlot(p),
		full = S.pens:Full(p),
		nextZone = S.zones_[best + 1],
		power = S.gym:Power(p),
		factor = boost(gear),
		lifts = S.cfg.gearHelps == "training",
		word = S.gym.cfg.word,
		short = S.short,
	})
	local at: Vector3? = nil
	if kind == "pen" then
		at = S.pens:Pen(p)
	elseif kind == "station" then
		at = S.gym:Spot(S.gym:Tier(p) + 1)
	elseif kind == "train" then
		at = S.gym:Spot(S.gym:Tier(p))
	elseif kind == "gear" then
		at = gearPad and gearPad.Position
	elseif kind == "more" then
		at = S.pens:MorePad(p)
	elseif pads[1] then
		at = pads[1].Position
	end
	-- With something in the hands or in the air nobody is called away.
	local busy = kind == "pen" or turns[p] ~= nil
	if busy or p:GetAttribute("Busy") == "launch" then
		p:SetAttribute("Busy", if busy then "launch" else nil)
	end
	if busy or not p:GetAttribute("Led") then
		p:SetAttribute("Objective", title)
		p:SetAttribute("Hint", hint)
		p:SetAttribute("GoalAt", if turns[p] or kind == "train" and S.gym:Training(p) then nil else at)
	end
	p:SetAttribute("Best", d.best)
	p:SetAttribute("BestShown", if d.best then S.rules.shown(S.zones_, d.best) else nil)
	p:SetAttribute("LuckyThrows", d.lucky or 0)
	p:SetAttribute("AutoOwned", S:MayAuto(p))
	local luck = S:Luck(p) * (S.pens.luck or 1)
	p:SetAttribute("Luck", if luck > 1 then luck else nil)
	p:SetAttribute("Zone", best)
end
-- What happens with the finds once the flight is over. Custom code may put its
-- own scene here and has to end with :Hand.
function S:Hand(p: Player, finds: { any })
	if #finds == 1 then
		S.pens:Carry(p, finds[1])
	else
		for _, find in finds do
			S.pens:Stow(p, find)
		end
	end
	guide(p)
end
function S.Deliver(p: Player, finds: { any })
	S:Hand(p, finds)
end
local function records()
	local label = board and board:FindFirstChildWhichIsA("TextLabel", true)
	if not label or not label:IsA("TextLabel") then
		return
	end
	local list: { { name: string, best: number } } = {}
	for _, p in Players:GetPlayers() do
		local best = p:GetAttribute("Best")
		if type(best) == "number" then
			table.insert(list, { name = p.Name, best = best })
		end
	end
	table.sort(list, function(a: any, b: any): boolean
		return a.best > b.best
	end)
	local lines = { if S.cfg.way == "up" then "HIGHEST ON THIS SERVER" elseif S.cfg.way == "down" then "DEEPEST ON THIS SERVER" else "FURTHEST ON THIS SERVER" }
	for i = 1, math.min(5, #list) do
		table.insert(lines, `{i}. {list[i].name}  {S.rules.distance(S.rules.shown(S.zones_, list[i].best))}`)
	end
	label.Text = table.concat(lines, "\n")
end

local function finish(p: Player, turn: Turn)
	if turns[p] == turn then
		turns[p] = nil
		hold(p, false)
	end
end
local begin: (Player, BasePart, boolean?) -> ()
local function release(p: Player, turn: Turn, marker: number)
	turn.ended = true
	local grade = S.rules.judge(marker)
	local gear = S:Gear(p)
	local reach = S.rules.reach(S.gym:Power(p), grade.power, boost(gear))
	local zone = S.rules.zone(S.zones_, reach)
	local lift = grade.lift * S:Luck(p)
	if p:GetAttribute("LuckyOn") and S.save:Update(p, function(d: any)
		if (d.lucky or 0) < 1 then
			return false
		end
		d.lucky -= 1
		return true
	end) then
		lift *= 10
	end
	p:SetAttribute("LuckyOn", nil)
	local finds, shown = {}, {}
	for i = 1, S:Count(p) do
		local find, odds = S.pens:Pick(zone, lift)
		local kind = S.pens:Kind(find)
		finds[i] = find
		shown[i] = { model = kind.model, name = kind.name, tier = kind.tier, coat = find.coat, odds = odds }
	end
	local progress = S.rules.progress(S.zones_, reach)
	local seconds = S.rules.seconds(progress)
	S.motion:Play(p, S.cfg.verb)
	S.Released:Fire(p, grade)
	S.net:Send("all", "flight", {
		who = p.UserId,
		pad = turn.pad,
		reach = reach,
		progress = progress,
		seconds = seconds,
		grade = grade.name,
		color = gear.color,
		zone = zone,
		finds = shown,
	})
	task.delay(1.1, function()
		if turns[p] == turn then
			S.motion:Play(p, "watch")
		end
	end)
	local landing = if S.zones_[zone].place then S.rules.landing else 0
	-- Rare finds get a longer scene, see the client.
	local grade_ = 1
	for _, find in shown do
		grade_ = math.max(grade_, S.show:Grade(find.odds, find.tier))
	end
	local scene = S.show:Hold(grade_) + (if S.cfg.suspense > 0 then S.show:Wait(grade_) else 0)
	task.delay(seconds + landing + S.rules.reveal + S.cfg.suspense + scene, function()
		if turns[p] ~= turn then
			return
		end
		finish(p, turn)
		local new = false
		local first = false
		S.save:Update(p, function(d)
			first = d.best == nil
			new = zone > S.rules.zone(S.zones_, d.best or 1)
			d.best = math.max(d.best or 0, reach)
			return true
		end)
		if turn.auto then
			for _, find in finds do
				S.pens:Stow(p, find)
			end
		else
			S.Deliver(p, finds)
		end
		guide(p)
		records()
		if new and not first then
			S.Reached:Fire(p, S.zones_[zone], true)
		end
		for i, find in finds do
			S.Landed:Fire(p, find, S.pens.rules.tiers[shown[i].tier], shown[i].odds)
		end
		if turn.auto then
			task.delay(0.8, function()
				if p:GetAttribute("AutoOn") and not turns[p] then
					begin(p, turn.pad, true)
				end
			end)
		end
	end)
end
function begin(p: Player, pad: BasePart, auto: boolean?)
	local body = p.Character and p.Character.PrimaryPart
	if turns[p] or not body or p:GetAttribute("Busy") then
		return
	end
	if S.pens:Carrying(p) then
		S.Busy:Fire(p)
		return
	end
	S.gym:End(p)
	local turn: Turn = { pad = pad, start = workspace:GetServerTimeNow(), home = body.CFrame, ended = false, auto = auto == true }
	turns[p] = turn
	-- The player stands on the pad and faces the way of the flight.
	local from = pad.CFrame
	body.CFrame = CFrame.lookAt(from.Position + Vector3.new(0, 3.2, 0), from.Position + Vector3.new(0, 3.2, 0) + from.LookVector)
	hold(p, true)
	S.motion:Play(p, "windup")
	guide(p)
	S.net:Send(p, "meter", { start = turn.start, period = S.cfg.period })
	-- An automatic launch lets go shortly before the best moment.
	task.delay(if auto then S.cfg.period * 0.39 else S.cfg.patience, function()
		if turns[p] == turn and not turn.ended then
			release(p, turn, if auto then 0.9 else 0.62)
		end
	end)
end

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/launch"]
	local hud = ctx.shared["ui/hud"]
	S.short = if hud then hud.short else tostring
	S.zones_ = ctx.world.site.zones
	S.save = ctx.systems["core/save"]
	S.net = ctx.systems["core/net"]
	S.money = ctx.systems["economy/currency"]
	S.pens = ctx.systems["economy/collection"]
	S.gym = ctx.systems["player/training"]
	S.motion = ctx.systems["player/motion"]
	S.show = ctx.systems["fx/spectacle"]
	local signal = ctx.shared["core/signal"]
	S.Released, S.Reached, S.Landed = signal.new(), signal.new(), signal.new()
	S.Geared, S.Busy = signal.new(), signal.new()
	if cfg.gearHelps == "training" then
		table.insert(S.gym.Factors, function(p: Player): number
			local gear = S:Gear(p)
			return gear.factor
		end)
	end
	local triggers = ctx.systems["world/triggers"]
	local map = workspace:WaitForChild("Map")
	for _, room in ctx.world.rooms do
		local role = room.area and room.area.role
		local m = map:WaitForChild(room.id)
		board = board or m:FindFirstChild("Records")
		if role == "launch" then
			for _, part in m:GetChildren() do
				if part:IsA("BasePart") and part.Name:match("^Launch%d*$") then
					table.insert(pads, part)
					triggers:Prompt(part, cfg.action, function(p)
						begin(p, part)
					end, 12, 0)
				end
			end
		elseif role == "gear" then
			local pad = m:WaitForChild("Gear") :: BasePart
			gearPad = pad
			triggers:Prompt(pad, "Upgrade trail", function(p: Player)
				local d = data(p)
				local at = d and d.gear or 1
				local offer = cfg.gear[at + 1]
				if not offer then
					S.Busy:Fire(p)
					return
				end
				if S.money:Buy(p, "Coins", offer.price, function(draft)
					if (draft.gear or 1) ~= at then
						return false
					end
					draft.gear = at + 1
					return true
				end) then
					S.Geared:Fire(p, offer)
					guide(p)
				end
			end, 12, 0.2)
		end
	end
	assert(#pads > 0, "A launch needs an area with the role launch")
	-- The buttons on the screen start from the nearest pad, wherever somebody is.
	local function nearest(p: Player): BasePart?
		local body = p.Character and p.Character.PrimaryPart
		local best: BasePart?, far = nil, math.huge
		for _, pad in if body then pads else {} do
			local d = (pad.Position - (body :: BasePart).Position).Magnitude
			if d < far then
				best, far = pad, d
			end
		end
		return best
	end
	S.net:Bind("launch", {}, function(p)
		local pad = cfg.button and nearest(p)
		if not pad then
			return false
		end
		p:SetAttribute("AutoOn", nil)
		begin(p, pad :: BasePart)
		return turns[p] ~= nil
	end)
	S.net:Bind("auto", {}, function(p)
		if p:GetAttribute("AutoOn") then
			p:SetAttribute("AutoOn", nil)
			return true
		end
		local pad = cfg.button and nearest(p)
		if not pad or not S:MayAuto(p) or turns[p] or S.pens:Carrying(p) then
			S.Busy:Fire(p)
			return false
		end
		p:SetAttribute("AutoOn", true)
		begin(p, pad :: BasePart, true)
		return true
	end)
	S.net:Bind("lucky", {}, function(p)
		local d = data(p)
		if turns[p] or not d or (d.lucky or 0) < 1 then
			return false
		end
		p:SetAttribute("LuckyOn", if p:GetAttribute("LuckyOn") then nil else true)
		return true
	end)
	S.net:Bind("release", { at = { kind = "number", min = 0, max = 1e11 } }, function(p, m)
		local turn = turns[p]
		if not turn or turn.ended then
			return false
		end
		-- The moment on the screen of the player counts, within a normal delay.
		local now = workspace:GetServerTimeNow()
		local at = math.clamp(m.at, now - 0.4, now)
		if at - turn.start < 0.25 then
			return false
		end
		release(p, turn, S.rules.marker(at - turn.start, S.cfg.period))
		return true
	end)
	Players.PlayerRemoving:Connect(function(p)
		turns[p] = nil
	end)
	Players.PlayerAdded:Connect(function(p)
		p.CharacterAdded:Connect(function()
			turns[p] = nil
		end)
	end)
end
function S:Start()
	while true do
		for _, p in Players:GetPlayers() do
			guide(p)
		end
		records()
		task.wait(1)
	end
end
return S
