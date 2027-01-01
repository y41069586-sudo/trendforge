--!strict
local S = {} :: any
local nodes: { [string]: any } = {}
local has: { [string]: string } = { power = "combat/powers", gun = "combat/guns", blade = "combat/melee" }
local function state(p: Player): (any, { [string]: number }, number)
	local d = S.save:Get(p)
	local s = d and d.skills or { at = {}, extra = 0 }
	local level = if S.levels then S.levels:Level(p) else 1
	return d, s.at, S.cfg.start + (level - 1) * S.cfg.perLevel + s.extra
end
local function apply(p: Player)
	local d, at, all = state(p)
	if not d then
		return
	end
	S.effects:Bonus(p, "skills", S.rules.total(S.cfg.nodes, at))
	local free = S.rules.free(S.cfg.nodes, at, all)
	p:SetAttribute("SkillPoints", free)
	S.net:Send(p, "skills", { at = at, free = free })
end
local function gives(p: Player)
	local _, at = state(p)
	for key in at do
		local node = nodes[key]
		if node and node.gives.key ~= "" then
			S.prizes:Give(p, { node.gives }, false)
		end
	end
end
function S:Has(p: Player, key: string): number
	local _, at = state(p)
	return at[key] or 0
end
--- More points for quests, finds and prizes.
function S:Points(p: Player, n: number): boolean
	local ok = S.save:Update(p, function(d: any): boolean
		d.skills = d.skills or { at = {}, extra = 0 }
		d.skills.extra += n
		return true
	end)
	apply(p)
	return ok
end
function S:Learn(p: Player, key: string): boolean
	local node = nodes[key]
	local d, _, all = state(p)
	if not node or not d then
		return false
	end
	local ok = S.save:Update(p, function(draft: any): boolean
		draft.skills = draft.skills or { at = {}, extra = 0 }
		local at = draft.skills.at
		if S.rules.why(S.cfg.nodes, at, key, S.rules.free(S.cfg.nodes, at, all)) then
			return false
		end
		at[key] = (at[key] or 0) + 1
		return true
	end)
	if ok then
		if node.gives.key ~= "" then
			S.prizes:Give(p, { node.gives }, node.name)
		end
		apply(p)
		S.Learned:Fire(p, key, S:Has(p, key))
	end
	return ok
end
--- Everything forgotten, all points back.
function S:Reset(p: Player): boolean
	local function forget(d: any): boolean
		if not d.skills or not next(d.skills.at) then
			return false
		end
		d.skills.at = {}
		return true
	end
	local ok = if S.cfg.reset > 0 then S.money:Buy(p, "Coins", S.cfg.reset, forget) else S.save:Update(p, forget)
	if ok then
		for _, node in S.cfg.nodes do
			for kind, id in has do
				if node.gives.kind == kind and node.gives.key ~= "" and S.systems[id] then
					S.systems[id]:Take(p, node.gives.key)
				end
			end
		end
		apply(p)
	end
	return ok
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.systems = ctx.systems
	S.rules = ctx.shared["player/skilltree"]
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.effects = ctx.systems["core/effects"]
	S.prizes = ctx.systems["economy/prizes"]
	S.levels = ctx.systems["player/levels"]
	S.Learned = ctx.shared["core/signal"].new()
	for _, node in cfg.nodes do
		nodes[node.key] = node
	end
	for _, node in cfg.nodes do
		for _, need in node.needs do
			assert(nodes[need], `The skill {node.key} needs {need}, which is not there`)
		end
	end
	S.prizes:Kind("skillpoints", function(p: Player, _key: string, n: number): boolean
		return S:Points(p, n)
	end)
	S.net:Bind("learn", { key = { kind = "string", max = 24 } }, function(p: Player, d: any)
		return S:Learn(p, d.key)
	end)
	S.net:Bind("unlearn", {}, function(p: Player)
		return S:Reset(p)
	end)
	S.save.Ready:Connect(function(p: Player)
		apply(p)
		gives(p)
	end)
end
function S:Start()
	S.kit:Each(function(p: Player)
		p:GetAttributeChangedSignal("Level"):Connect(function()
			apply(p)
		end)
	end)
end
return S
