--!strict
local Players = game:GetService("Players")
local TweenService = game:GetService("TweenService")
local S = {} :: any
local root: Instance
local home: { [BasePart]: CFrame } = {}
local turn: { [any]: { [string]: number } } = {}
local holding: { [any]: { since: number?, on: boolean, who: { [Player]: any }? } } = {}

local function find(name: string): BasePart
	local map = workspace:WaitForChild("Map")
	local room, part = name:match("^([^/]+)/(.+)$")
	local found: Instance? = if room and part
		then map:WaitForChild(room):FindFirstChild(part)
		else map:FindFirstChild("T_" .. name, true)
	assert(found and found:IsA("BasePart"), "Unknown thing " .. name)
	return found
end
function S:Get(of: string, what: string, p: Player?): number
	if of == "world" then
		return tonumber(root:GetAttribute(what)) or 0
	end
	if not p then
		return 0
	end
	if what == "Coins" and S.money then
		return S.money:Balance(p, "Coins") or 0
	end
	return tonumber(p:GetAttribute(what)) or 0
end
-- Counts reverting effects, so a later one is never cut short by an earlier one.
local function later(key: any, kind: string, seconds: number, revert: () -> ())
	turn[key] = turn[key] or {}
	local ticket = (turn[key][kind] or 0) + 1
	turn[key][kind] = ticket
	if seconds > 0 then
		task.delay(seconds, function()
			if turn[key] and turn[key][kind] == ticket then
				revert()
			end
		end)
	end
end
local function body(p: Player): (Model?, Humanoid?, BasePart?)
	local character = p.Character
	local h = character and character:FindFirstChildOfClass("Humanoid")
	local r = character and character:FindFirstChild("HumanoidRootPart")
	if character and h and h.Health > 0 and r and r:IsA("BasePart") then
		return character, h, r
	end
	return nil, nil, nil
end
local function door(part: BasePart, open: boolean)
	part.Transparency = if open then 0.85 else 0
	part.CanCollide = not open
end

local worldChanged: () -> ()
local acts: { [string]: (e: any, p: Player?) -> () } = {
	open = function(e)
		local part = find(e.thing)
		door(part, true)
		later(part, "door", e.seconds, function()
			door(part, false)
		end)
	end,
	close = function(e)
		local part = find(e.thing)
		door(part, false)
		later(part, "door", e.seconds, function()
			door(part, true)
		end)
	end,
	raise = function(e)
		local part = find(e.thing)
		home[part] = home[part] or part.CFrame
		local far = home[part].Position.Y + e.value - part.Position.Y
		local time = math.clamp(math.abs(far) / 12, 0.4, 8)
		local function go(to: CFrame)
			TweenService:Create(part, TweenInfo.new(time, Enum.EasingStyle.Sine), { CFrame = to }):Play()
		end
		go(home[part] + Vector3.new(0, e.value, 0))
		later(part, "raise", if e.seconds > 0 then e.seconds + time else 0, function()
			go(home[part])
		end)
	end,
	send = function(e, p)
		local character, _, r = body(p :: Player)
		local part = find(e.thing)
		if character and r and not r.Anchored then
			character:PivotTo(CFrame.new(part.Position + Vector3.new(0, part.Size.Y / 2 + 3.2, 0)))
		end
	end,
	launch = function(e, p)
		local _, _, r = body(p :: Player)
		if r then
			r.AssemblyLinearVelocity = Vector3.new(r.AssemblyLinearVelocity.X, e.value, r.AssemblyLinearVelocity.Z)
		end
	end,
	speed = function(e, p)
		local _, h = body(p :: Player)
		if h then
			h.WalkSpeed = e.value
			later(p, "speed", e.seconds, function()
				h.WalkSpeed = 16
			end)
		end
	end,
	heal = function(e, p)
		local _, h = body(p :: Player)
		if h then
			h.Health = math.min(h.MaxHealth, h.Health + math.max(0, e.value))
		end
	end,
	hurt = function(e, p)
		local _, h = body(p :: Player)
		if S.health then
			S.health:Damage(p, math.max(0, e.value))
		elseif h then
			h.Health = math.max(0, h.Health - math.max(0, e.value))
		end
	end,
	say = function(e, p)
		if S.notify then
			S.notify:Send(p, e.text, "info")
		else
			(p :: Player):SetAttribute("Notice", e.text)
		end
	end,
}
local shared = { open = true, close = true, raise = true }

local function apply(rule: any, players: { Player })
	local touched = false
	for _, e in rule.effects do
		local reached = if e.all then Players:GetPlayers() else players
		if e.act == "add" or e.act == "set" then
			if e.of == "world" then
				root:SetAttribute(e.what, if e.act == "add" then S:Get("world", e.what) + e.value else e.value)
				touched = true
			else
				for _, p in reached do
					if e.what == "Coins" and S.money and e.act == "add" then
						if e.value > 0 then
							S.money:Earn(p, "Coins", e.value)
						elseif e.value < 0 then
							S.money:Buy(p, "Coins", -e.value, function()
								return true
							end)
						end
					else
						p:SetAttribute(e.what, if e.act == "add" then S:Get("player", e.what, p) + e.value else e.value)
					end
				end
			end
		elseif shared[e.act] then
			acts[e.act](e)
		else
			for _, p in reached do
				acts[e.act](e, p)
			end
		end
	end
	if touched then
		worldChanged()
	end
end
local fired: { [string]: boolean } = {}
-- Conditions about players filter who is affected.
local function try(rule: any, players: { Player }): boolean
	local now = os.clock()
	local chosen = {}
	for _, p in players do
		if
			S.gate.ready(rule, p, now)
			and S.logic.holds(rule.when, function(of: string, what: string)
				return S:Get(of, what, p)
			end)
		then
			table.insert(chosen, p)
		end
	end
	if #chosen == 0 or S.gate.spent(rule) then
		return false
	end
	for _, p in chosen do
		S.gate.mark(rule, p, now)
	end
	S.Fired:Fire(rule.id, chosen)
	fired[rule.id] = true
	S:Lead()
	apply(rule, chosen)
	return true
end
local depth = 0
function worldChanged()
	-- Chains end after a few steps, even when two rules feed each other.
	if depth >= 8 then
		return
	end
	depth += 1
	for _, rule in S.list do
		if rule.on == "change" then
			try(rule, Players:GetPlayers())
		end
	end
	depth -= 1
end

function S:Init(cfg: any, ctx: any)
	S.list = cfg.rules
	S.logic = ctx.shared["core/rules"]
	S.zones = ctx.systems["world/triggers"]
	S.money = ctx.systems["economy/currency"]
	S.health = ctx.systems["player/health"]
	S.notify = ctx.systems["ui/notify"]
	S.gate = S.logic.gate()
	S.Fired = ctx.shared["core/signal"].new()
	root = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge")
	if cfg.goal ~= "" then
		root:SetAttribute("Objective", cfg.goal)
	end
	local prompts: { [string]: { any } } = {}
	local begun: { [BasePart]: boolean } = {}
	for _, rule in S.list do
		for _, e in rule.effects do
			if e.thing ~= "" then
				local part = find(e.thing)
				if (e.act == "open" or e.act == "close") and rule.on ~= "leave" and not begun[part] then
					-- What a rule closes or lets appear starts out open.
					begun[part] = true
					door(part, e.act == "close")
				end
			end
		end
		if rule.on == "use" and prompts[rule.thing] then
			-- Rules about the same thing share one prompt.
			table.insert(prompts[rule.thing], rule)
		elseif rule.on == "use" then
			local part = find(rule.thing)
			local group = { rule }
			prompts[rule.thing] = group
			local prompt: ProximityPrompt
			prompt = S.zones:Prompt(part, rule.label, function(p: Player)
				local gone = false
				for _, each in group do
					if try(each, { p }) and each.limit == "world" then
						gone = true
					end
				end
				if gone then
					-- Taken for good, so it leaves the world.
					prompt.Enabled = false
					part.Transparency = 1
					part.CanCollide = false
				end
			end, 9, 0.2)
		end
	end
	local function joined(p: Player)
		S:Lead()
		for _, rule in S.list do
			if rule.on == "join" then
				try(rule, { p })
			end
		end
	end
	Players.PlayerAdded:Connect(joined)
	for _, p in Players:GetPlayers() do
		task.spawn(joined, p)
	end
	Players.PlayerRemoving:Connect(function(p)
		S.gate.forget(p)
		turn[p] = nil
		task.defer(function()
			S:Lead()
		end)
	end)
	S:Lead()
end

-- Leads to the first thing that has not done anything yet.
function S:Lead()
	for _, rule in S.list do
		-- Nobody is sent to a place that needs more players than there are.
		local enough = rule.on ~= "stand" or (rule.count or 1) <= #Players:GetPlayers()
		if rule.thing ~= "" and not fired[rule.id] and rule.on ~= "leave" and enough then
			root:SetAttribute("GoalAt", find(rule.thing).Position)
			return
		end
	end
	root:SetAttribute("GoalAt", nil)
end
function S:Rule(id: string): any
	for _, rule in S.list do
		if rule.id == id then
			return rule
		end
	end
	return nil
end
-- Where a rule shows its effect, or where it was triggered.
function S:Place(id: string): Vector3?
	local rule = S:Rule(id)
	for _, e in rule.effects do
		if e.thing ~= "" then
			return find(e.thing).Position
		end
	end
	return if rule.thing ~= "" then find(rule.thing).Position else nil
end

local function standing(part: BasePart): { Player }
	local list = {}
	for _, p in Players:GetPlayers() do
		local _, _, r = body(p)
		if r then
			local d = part.CFrame:PointToObjectSpace(r.Position)
			if S.logic.over(d.X, d.Y, d.Z, part.Size) then
				table.insert(list, p)
			end
		end
	end
	return list
end
function S:Start()
	local parts: { [any]: BasePart } = {}
	local due: { [any]: number } = {}
	for _, rule in S.list do
		if rule.on == "stand" or rule.on == "leave" then
			parts[rule] = find(rule.thing)
			holding[rule] = { on = false }
		elseif rule.on == "every" then
			due[rule] = os.clock() + math.max(0.5, rule.seconds)
		end
	end
	while true do
		task.wait(0.2)
		local now = os.clock()
		for rule, part in parts do
			local list = standing(part)
			local state = holding[rule]
			local enough = S.logic.enough(#list, rule.count, #Players:GetPlayers())
			if rule.on == "leave" then
				if enough then
					state.on = true
				elseif state.on then
					state.on = false
					try(rule, Players:GetPlayers())
				end
			elseif not enough then
				state.since, state.on, state.who = nil, false, nil
			elseif S.logic.personal(rule) then
				local who: { [Player]: any } = state.who or {}
				state.who = who
				for _, p in list do
					who[p] = who[p] or { since = now, on = false }
					local own = who[p]
					if (not own.on or S.logic.repeats(rule)) and now - own.since >= rule.seconds then
						own.on = try(rule, { p }) or own.on
					end
				end
				for p in who do
					if not table.find(list, p) then
						who[p] = nil
					end
				end
			else
				state.since = state.since or now
				if (not state.on or S.logic.repeats(rule)) and now - (state.since :: number) >= rule.seconds then
					-- Stays armed while its conditions are not met yet.
					state.on = try(rule, list) or state.on
				end
			end
		end
		for rule, at in due do
			if now >= at then
				due[rule] = now + math.max(0.5, rule.seconds)
				try(rule, Players:GetPlayers())
			end
		end
	end
end
return S
