--!strict
-- Turns what installed systems report into cues for the players concerned.
local Players = game:GetService("Players")
local S = {} :: any
local allowed: { [any]: (number) -> boolean } = {}
local spoke: { [any]: number } = {}

local function place(p: Player): Vector3?
	local character = p.Character
	local root = character and character:FindFirstChild("HumanoidRootPart")
	return if root and root:IsA("BasePart") then root.Position else nil
end
-- What burns stands on the sign too, in the place of the task, until it was read.
-- A call that the game itself has put there stays.
local function warnOnSign(p: Player, text: string, at: Vector3?)
	if p:GetAttribute("Call") ~= nil then
		return
	end
	p:SetAttribute("Call", text)
	p:SetAttribute("CallAt", at)
	task.delay(S.rules.reads(text), function()
		if p.Parent and p:GetAttribute("Call") == text then
			p:SetAttribute("Call", nil)
			p:SetAttribute("CallAt", nil)
		end
	end)
end
function S:Cue(target: Player | "all", name: string, more: { at: Vector3?, text: string?, part: BasePart? }?)
	assert(S.rules.cues[name], "Unknown cue " .. name)
	local gate = allowed[target] or S.rules.limit(12)
	allowed[target] = gate
	if not gate(os.clock()) then
		return
	end
	local at = more and more.at
	if not at and target ~= "all" then
		at = place(target :: Player)
	end
	spoke[target] = os.clock()
	S.net:Send(target, "cue", { name = name, at = at, text = more and more.text, part = more and more.part })
	if S.rules.cues[name].warns and more and more.text then
		if target == "all" then
			for _, p in Players:GetPlayers() do
				warnOnSign(p, more.text, more.at)
			end
		else
			warnOnSign(target :: Player, more.text, more.at)
		end
	end
end

function S:Init(_cfg: any, ctx: any)
	S.rules = ctx.shared["fx/feel"]
	S.net = ctx.systems["core/net"]
	S.systems = ctx.systems
	S.shared = ctx.shared
	Players.PlayerRemoving:Connect(function(p)
		allowed[p] = nil
		spoke[p] = nil
	end)
end

function S:Start()
	-- Everything has run Init by now, so all signals exist.
	local function on(id: string, name: string, react: (...any) -> ())
		local system = S.systems[id]
		if system and system[name] then
			system[name]:Connect(react)
		end
	end
	local function own(cue: string)
		return function(p: Player)
			S:Cue(p, cue)
		end
	end
	on("world/areas", "Collected", function(p, n)
		S:Cue(p, "collect", { text = "+" .. tostring(n) })
	end)
	on("world/areas", "Sold", function(p, n)
		S:Cue(p, "coins", { text = "+" .. tostring(n) })
	end)
	on("economy/logistics", "Delivered", function(p, n)
		S:Cue(p, "coins", { text = "+" .. tostring(n) })
	end)
	on("vehicle/flights", "Delivered", function(p, n)
		S:Cue(p, "coins", { text = "+" .. tostring(n) })
	end)
	on("vehicle/flights", "Promoted", function(p, rank)
		S:Cue(p, "gate", { text = rank .. "!" })
	end)
	on("vehicle/flights", "Rough", function(p)
		S:Cue(p, "deny", { text = "Too hard" })
	end)
	on("core/contest", "Joined", function(p, name)
		S:Cue(p, "step", { text = "Team " .. name })
	end)
	on("core/contest", "Captured", function(p, part)
		S:Cue(p, "reward", { at = part.Position, part = part })
	end)
	on("core/survive", "Took", own("collect"))
	on("core/survive", "Fed", function(p, n)
		S:Cue(p, "reward", { text = "+" .. tostring(n) })
	end)
	on("core/survive", "Struck", own("fail"))
	on("core/survive", "Storm", function(list)
		for _, p in list do
			S:Cue(p, "alert")
		end
	end)
	local hud = S.shared["ui/hud"]
	local short: (number) -> string = if hud then hud.short else tostring
	on("player/training", "Rep", function(p, gain)
		S:Cue(p, "collect", { text = "+" .. short(gain) })
	end)
	on("player/training", "Bought", own("open"))
	on("player/training", "Locked", function(p, tier)
		S:Cue(p, "deny", { text = `First {tier.name}` })
	end)
	on("player/stride", "Cleared", function(p, _, coins)
		if coins > 0 then
			S:Cue(p, "coins", { text = "+" .. short(coins) })
		end
	end)
	on("player/rebirth", "Reborn", function(p, count)
		S:Cue(p, "finish", { text = `Start {count + 1}` })
	end)
	on("player/launch", "Busy", own("deny"))
	on("player/launch", "Geared", own("open"))
	on("player/launch", "Reached", own("finish"))
	on("economy/collection", "Placed", function(p, _, new)
		S:Cue(p, if new then "reward" else "coins", { text = if new then "New find" else nil })
	end)
	on("economy/collection", "Sold", function(p, n)
		S:Cue(p, "coins", { text = "+" .. short(n) })
	end)
	on("economy/collection", "Away", function(p, n)
		S:Cue(p, "coins", { text = `+{short(n)} while away` })
	end)
	on("economy/collection", "Grew", own("open"))
	on("economy/rewards", "Claimed", function(p, n)
		S:Cue(p, "coins", { text = "+" .. tostring(n) })
	end)
	on("player/levels", "Up", function(p, level, rank)
		S:Cue(p, "lap", { text = if rank ~= "" then `Level {level}, {rank}!` else `Level {level}!` })
	end)
	on("meta/badges", "Awarded", function(p, name)
		S:Cue(p, "lap", { text = `Badge: {name}` })
	end)
	on("world/secrets", "Spotted", function(p, name)
		S:Cue(p, "gate", { text = name })
	end)
	on("world/secrets", "Found", function(p, name, at)
		S:Cue(p, "finish", { text = name, at = at })
	end)
	on("world/secrets", "Opened", own("open"))
	on("world/secrets", "Short", function(p, missing)
		S:Cue(p, "deny", { text = `{missing} more to find` })
	end)
	on("world/secrets", "Next", function(p, what, n)
		S:Cue(p, "open", { text = `{n} {what} appeared!` })
	end)
	on("world/secrets", "Took", function(p, n)
		S:Cue(p, "coins", { text = "+" .. short(n) })
	end)
	on("npc/foes", "Hit", own("hurt"))
	on("npc/foes", "Fell", function(p, by)
		S:Cue(p, "fail", { text = `{by} got you` })
	end)
	on("npc/foes", "Defeated", function(p, _, at, n, boss)
		S:Cue(p, if boss then "finish" else "coins", { text = "+" .. short(n), at = at })
	end)
	on("npc/foes", "Beaten", function(p, name)
		S:Cue(p, "lap", { text = `{name} is beaten!` })
	end)
	on("npc/foes", "Raged", function(p, name, phase, at)
		S:Cue(p, "slam", { text = if phase >= 3 then `{name} fights for its life!` else `{name} gets angry!`, at = at })
	end)
	on("npc/foes", "Opened", function(p, _, name, new)
		S:Cue(p, "open", { text = if new ~= "" then `Next: {name}. New fighter: {new}` else `Next: {name}` })
	end)
	on("npc/foes", "Armed", function(p, name)
		S:Cue(p, "reward", { text = name .. "!" })
	end)
	on("npc/foes", "Became", function(p, name)
		S:Cue(p, "gate", { text = name })
	end)
	on("npc/foes", "Shut", function(p, missing, name)
		S:Cue(p, "deny", { text = `First {missing} more {name}` })
	end)
	on("npc/giant", "Woke", function(p, name)
		S:Cue(p, "alert", { text = `{name} is coming, run!` })
	end)
	on("npc/giant", "Caught", function(p, name)
		S:Cue(p, "fail", { text = `{name} got you!` })
	end)
	on("npc/giant", "Changed", function(p, name)
		S:Cue(p, "open", { text = `From now on: {name}` })
	end)
	on("npc/giant", "Escaped", function(p)
		S:Cue(p, "gate", { text = "Safe here!" })
	end)
	on("npc/hunter", "Spotted", function(p, name)
		S:Cue(p, "alert", { text = `{name} has seen you!` })
	end)
	on("npc/hunter", "Caught", function(p, name, lost)
		S:Cue(p, "fail", { text = if lost > 0 then `{name} got you and took {lost}` else `{name} got you` })
	end)
	on("npc/hunter", "Lost", function(p)
		S:Cue(p, "step", { text = "You got away!" })
	end)
	on("npc/hunter", "Took", function(p, n, at, full)
		S:Cue(p, "collect", { text = if full then "Bag full" else "+" .. n, at = at })
	end)
	on("npc/hunter", "Banked", function(p, _, coins, at)
		S:Cue(p, "coins", { text = "+" .. short(coins), at = at })
	end)
	on("npc/hunter", "Record", function(p, n)
		S:Cue(p, "lap", { text = `New best: {n} at once!` })
	end)
	on("npc/hunter", "Danger", function(p, n)
		S:Cue(p, "lap", { text = `Danger {n}: it pays more now` })
	end)
	on("npc/hunter", "Opened", function(p, _, name)
		S:Cue(p, "open", { text = `Open now: {name}` })
	end)
	on("npc/hunter", "Geared", function(p, name)
		S:Cue(p, "reward", { text = name .. "!" })
	end)
	on("economy/trade", "Traded", function(a, b)
		S:Cue(a, "finish")
		S:Cue(b, "finish")
	end)
	on("core/events", "Began", function(event)
		S:Cue("all", "open", { text = event.name })
	end)
	on("world/areas", "Unlocked", own("open"))
	on("economy/tycoon", "Claimed", own("open"))
	on("world/checkpoints", "Passed", own("gate"))
	on("world/checkpoints", "Finished", own("finish"))
	on("world/checkpoints", "Rescued", own("fall"))
	on("economy/currency", "Paid", own("reward"))
	on("economy/currency", "Refused", function(p, key, missing)
		S:Cue(p, "deny", { text = `{if S.shared["ui/hud"] then S.shared["ui/hud"].short(missing) else missing} {key} missing` })
	end)
	on("world/areas", "Full", function(p)
		S:Cue(p, "deny", { text = "Bag full" })
	end)
	on("world/doors", "Locked", function(_, p)
		S:Cue(p, "deny", { text = "Locked" })
	end)
	-- Whatever else a prompt does, including custom code, gets a small answer.
	on("world/triggers", "Used", function(p, part)
		local now = os.clock()
		if now - math.max(spoke[p] or -1, spoke.all or -1) > 0.1 then
			S:Cue(p, "tick", { at = part.Position, part = part })
		end
	end)
	on("player/health", "Downed", own("fail"))
	on("player/combat", "Hit", own("step"))
	on("npc/agent", "Warning", own("alert"))
	on("story/objectives", "Changed", function(_, done)
		S:Cue("all", if done then "finish" else "reward")
	end)
	on("world/doors", "Opened", function(_, p)
		if p then
			S:Cue(p, "open")
		end
	end)
	local rules = S.systems["core/rules"]
	if rules then
		local cues: { [string]: string } = {}
		for _, rule in rules.list do
			cues[rule.id] = S.rules.cueFor(rule)
		end
		on("core/rules", "Fired", function(id, who)
			local rule = rules:Rule(id)
			local at = rules:Place(id)
			if S.rules.isShared(rule) then
				S:Cue("all", cues[id], { at = at })
			else
				for _, p in who do
					S:Cue(p, cues[id], { text = S.rules.label(rule) })
				end
			end
		end)
	end
	-- Goals without a system of their own still mark progress.
	local goals = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge")
	if not S.systems["story/objectives"] and not rules then
		local before = goals:GetAttribute("Objective")
		goals:GetAttributeChangedSignal("Objective"):Connect(function()
			local now = goals:GetAttribute("Objective")
			if before and now and now ~= before then
				S:Cue("all", "step")
			end
			before = now
		end)
	end
	-- Rounds announce themselves through an attribute.
	local root = goals
	root:GetAttributeChangedSignal("RoundState"):Connect(function()
		local state = root:GetAttribute("RoundState")
		if state == "Won" then
			S:Cue("all", "finish")
		elseif state == "Lost" then
			S:Cue("all", "fail")
		elseif state == "Playing" then
			S:Cue("all", "lap")
		end
	end)
end
return S
