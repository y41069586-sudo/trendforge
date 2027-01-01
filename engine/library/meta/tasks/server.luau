--!strict
-- Small tasks that are new every day and every week.
local S = {} :: any
--- The clock all tasks go by, a game with its own days puts another one here.
function S.Now(): number
	return os.time()
end
local function drawn(span: string): ({ any }, number)
	local day, week = S.rules.when(S.Now())
	local seed = if span == "day" then day else week
	return S.rules.draw(S.cfg.pool, span, if span == "day" then S.cfg.daily else S.cfg.weekly, seed, S.hash), seed
end
-- A new span starts counting where the player stands now.
local function fresh(p: Player)
	local d = S.save:Get(p)
	if not d then
		return
	end
	for _, span in { "day", "week" } do
		local list, seed = drawn(span)
		local had = d.tasks and d.tasks[span]
		if #list > 0 and (not had or had.seed ~= seed) then
			local from = {}
			for _, one in list do
				from[one.stat] = S.rewards:Value(p, one.stat)
			end
			S.save:Update(p, function(draft: any): boolean
				draft.tasks = draft.tasks or {}
				draft.tasks[span] = { seed = seed, from = from, got = {} }
				return true
			end)
		end
	end
end
--- The running tasks with how far they are: {key, span, text, goal, have, got, gives}
function S:List(p: Player): { any }
	fresh(p)
	local d = S.save:Get(p)
	local out = {}
	for _, span in { "day", "week" } do
		local had = d and d.tasks and d.tasks[span]
		for _, one in if had then drawn(span) else {} do
			table.insert(out, { key = one.key, span = span, text = one.text, icon = one.icon, goal = one.goal, have = math.min(one.goal, math.max(0, S.rewards:Value(p, one.stat) - (had.from[one.stat] or 0))), got = had.got[one.key] == true, gives = one.gives })
		end
	end
	return out
end
local function tell(p: Player)
	local list = S:List(p)
	local day, week = S.rules.when(S.Now())
	S.net:Send(p, "tasks", { list = list, day = (day + 1) * 86400 - S.Now(), week = ((week + 1) * 7 - 3) * 86400 - S.Now() })
	local ready = 0
	for _, one in list do
		ready += if one.have >= one.goal and not one.got then 1 else 0
	end
	p:SetAttribute("TasksReady", ready)
end
function S:Claim(p: Player, key: string): boolean
	for _, one in S:List(p) do
		if one.key == key and one.have >= one.goal and not one.got then
			local ok = S.prizes:Give(p, one.gives, S.cfg.done, function(d: any): boolean
				local span = d.tasks[one.span]
				if span.got[key] then
					return false
				end
				span.got[key] = true
				return true
			end)
			if ok then
				S.Done:Fire(p, key, one.span)
				S.rewards:Count(p, "Tasks", 1)
				tell(p)
			end
			return ok
		end
	end
	return false
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["meta/tasks"]
	S.hash = ctx.shared["core/kit"].hash
	S.net = ctx.systems["core/net"]
	S.save = ctx.systems["core/save"]
	S.kit = ctx.systems["core/kit"]
	S.rewards = ctx.systems["economy/rewards"]
	S.prizes = ctx.systems["economy/prizes"]
	S.Done = ctx.shared["core/signal"].new()
	for _, one in cfg.pool do
		S.rewards:Track(one.stat)
	end
	S.net:Bind("taskdone", { key = { kind = "string", max = 24 } }, function(p: Player, d: any)
		return S:Claim(p, d.key)
	end, true)
	S.save.Ready:Connect(tell)
end
function S:Start()
	local late: { [Player]: boolean } = {}
	S.rewards.Counted:Connect(function(p: Player)
		late[p] = true
	end)
	local minute = 0
	S.kit:Every(1, function()
		minute += 1
		for p in late do
			tell(p)
		end
		table.clear(late)
		-- Midnight comes while people play.
		if minute % 60 == 0 then
			for _, p in game:GetService("Players"):GetPlayers() do
				tell(p)
			end
		end
	end)
end
return S
