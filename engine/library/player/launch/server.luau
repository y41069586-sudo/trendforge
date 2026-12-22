--!strict
local Players = game:GetService("Players")
local S = {} :: any
type Turn = { pad: BasePart, start: number, home: CFrame, ended: boolean }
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
		factor = gear.factor,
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
	p:SetAttribute("Objective", title)
	p:SetAttribute("Hint", hint)
	p:SetAttribute("GoalAt", if turns[p] or kind == "train" and S.gym:Training(p) then nil else at)
	p:SetAttribute("Best", d.best)
	p:SetAttribute("Zone", best)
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
	local lines = { "FURTHEST ON THIS SERVER" }
	for i = 1, math.min(5, #list) do
		table.insert(lines, `{i}. {list[i].name}  {S.rules.distance(list[i].best)}`)
	end
	label.Text = table.concat(lines, "\n")
end

local function finish(p: Player, turn: Turn)
	if turns[p] == turn then
		turns[p] = nil
		hold(p, false)
	end
end
local function release(p: Player, turn: Turn, marker: number)
	turn.ended = true
	local grade = S.rules.judge(marker)
	local gear = S:Gear(p)
	local reach = S.rules.reach(S.gym:Power(p), grade.power, gear.factor)
	local zone = S.rules.zone(S.zones_, reach)
	local find, odds = S.pens:Pick(zone, grade.lift)
	local kind = S.pens:Kind(find)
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
		model = kind.model,
		name = kind.name,
		tier = kind.tier,
		coat = find.coat,
		odds = odds,
	})
	task.delay(1.1, function()
		if turns[p] == turn then
			S.motion:Play(p, "watch")
		end
	end)
	task.delay(seconds + S.rules.reveal, function()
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
		S.pens:Carry(p, find)
		guide(p)
		records()
		if new and not first then
			S.Reached:Fire(p, S.zones_[zone], true)
		end
		S.Landed:Fire(p, find, S.pens.rules.tiers[kind.tier], odds)
	end)
end
local function begin(p: Player, pad: BasePart)
	local body = p.Character and p.Character.PrimaryPart
	if turns[p] or not body then
		return
	end
	if S.pens:Carrying(p) then
		S.Busy:Fire(p)
		return
	end
	S.gym:End(p)
	local turn: Turn = { pad = pad, start = workspace:GetServerTimeNow(), home = body.CFrame, ended = false }
	turns[p] = turn
	-- The player stands on the pad and faces the way of the flight.
	local from = pad.CFrame
	body.CFrame = CFrame.lookAt(from.Position + Vector3.new(0, 3.2, 0), from.Position + Vector3.new(0, 3.2, 0) + from.LookVector)
	hold(p, true)
	S.motion:Play(p, "windup")
	guide(p)
	S.net:Send(p, "meter", { start = turn.start, period = S.cfg.period })
	task.delay(S.cfg.patience, function()
		if turns[p] == turn and not turn.ended then
			release(p, turn, 0.62)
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
	local signal = ctx.shared["core/signal"]
	S.Released, S.Reached, S.Landed = signal.new(), signal.new(), signal.new()
	S.Geared, S.Busy = signal.new(), signal.new()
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
