--!strict
-- Rounds in which not all are the same: hunters and hiders, one secret murderer,
-- infected and healthy, tag, freeze tag. Who is what nobody else can read, when it is secret.
local Players = game:GetService("Players")
local S = {} :: any
local roles: { [string]: any } = {}
local as: { [Player]: string } = {}
local out: { [Player]: boolean } = {}
local stiff: { [Player]: boolean } = {}
local waits: { [Player]: number } = {}
local phase = "Waiting"
local till = 0
local head = 0
local round = 0
local dice = Random.new()
--- The role of somebody in this round, or nil.
function S:Role(p: Player): (string?, any)
	return as[p], roles[as[p] or ""]
end
--- "Waiting", "Running" or "Over", and the seconds left.
function S:Phase(): (string, number)
	return phase, math.max(0, till - os.clock())
end
--- Everybody still in, with a role key or a side only those.
function S:In(what: string?): { Player }
	local list = {}
	for p, key in as do
		if not out[p] and (what == nil or what == key or what == roles[key].side) then
			table.insert(list, p)
		end
	end
	return list
end
-- Weapons and powers of a role come from whatever block knows the key.
local lent: { [Player]: { any } } = {}
local function tool(p: Player, key: string)
	for _, id in { "combat/guns", "combat/melee", "combat/powers" } do
		local block = S.systems[id]
		if key ~= "" and block and block:Give(p, key) then
			lent[p] = { block, key }
			return
		end
	end
end
local function untool(p: Player)
	local one = lent[p]
	if one then
		lent[p] = nil
		one[1]:Take(p, one[2])
	end
end
local function strip(p: Player)
	untool(p)
	S.effects:Bonus(p, "role", nil)
	S.effects:Bonus(p, "stiff", nil)
	S.targets:Team(p, nil)
	S.labels:Title(p, "role", nil)
	p:SetAttribute("Role", nil)
	p:SetAttribute("Frozen", nil)
	stiff[p] = nil
end
local function mates(p: Player, role: any): string
	local names = {}
	for q, key in as do
		if q ~= p and key == role.key then
			table.insert(names, q.DisplayName)
		end
	end
	return if role.knows and #names > 0 then `{S.cfg.with} {table.concat(names, ", ")}` else ""
end
local function wear(p: Player, moved: boolean)
	local role = roles[as[p]]
	S.effects:Bonus(p, "role", role.stats)
	S.targets:Team(p, role.side)
	tool(p, role.weapon)
	if not role.secret then
		-- An attribute is read by every device, so a secret one is never written.
		p:SetAttribute("Role", role.key)
		if role.title then
			S.labels:Title(p, "role", role.name, role.color, 1)
		end
	end
	local friends = mates(p, role)
	S.card:Show(p, "role", { place = "middle", title = role.name, about = role.goal .. (if friends ~= "" then "\n" .. friends else ""), tone = role.color, seconds = S.cfg.reveal, order = 1 })
	if moved and role.spot ~= "" then
		local root = S.kit:Body(p)
		if root then
			local at = S.kit:Spot(role.spot)
			S.kit:Put(p, at * CFrame.new(dice:NextNumber(-5, 5), 4, dice:NextNumber(-5, 5)))
		end
	end
end
local function stripAll()
	for p in table.clone(as) do
		strip(p)
	end
end
local function board()
	local sides, seen = {}, {}
	for _, role in S.cfg.roles do
		if not seen[role.side] and not role.secret then
			seen[role.side] = true
			table.insert(sides, { name = role.sideName ~= "" and role.sideName or role.name, score = #S:In(role.side), color = role.color })
		end
	end
	-- With a secret role the numbers would tell who it is.
	if #sides < 2 then
		sides = { { name = S.cfg.alive, score = #S:In(nil) } }
	end
	S.card:Show("all", "round", { place = "top", title = S.cfg.title, till = workspace:GetServerTimeNow() + math.max(0, till - os.clock()), sides = sides, order = 0 })
end
--- Ends the round. side wins, "" is nobody.
function S:Win(side: string)
	if phase ~= "Running" then
		return
	end
	phase, till = "Over", os.clock() + S.cfg.pause
	local name, list, winners = "", {}, {}
	for _, role in S.cfg.roles do
		if role.side == side then
			name = if role.sideName ~= "" then role.sideName else role.name
		end
	end
	for p, key in as do
		local won = roles[key].side == side
		if won then
			table.insert(winners, p)
			if #S.cfg.prize > 0 then
				S.prizes:Give(p, S.cfg.prize, false)
			end
			S.rewards:Count(p, "RoundsWon", 1)
		end
		table.insert(list, { who = p, name = p.DisplayName, value = if won then 1 else 0, note = roles[key].name })
	end
	S.card:Hide("all", "round")
	S.results:Show(list, { title = if side == "" then S.cfg.nobody else `{name} {S.cfg.won}`, gives = false })
	stripAll()
	for p in table.clone(as) do
		local root = S.kit:Body(p)
		if root and S.cfg.lobby ~= "" then
			S.kit:Put(p, S.kit:Spot(S.cfg.lobby) * CFrame.new(dice:NextNumber(-6, 6), 4, dice:NextNumber(-6, 6)))
		end
	end
	table.clear(out)
	table.clear(as)
	S.Over:Fire(side, winners)
end
local function check()
	if phase ~= "Running" then
		return
	end
	local alive: { [string]: number } = {}
	for _, role in S.cfg.roles do
		alive[role.side] = 0
	end
	for p, key in as do
		if not out[p] and not stiff[p] then
			alive[roles[key].side] += 1
		end
	end
	local side = S.rules.left(alive)
	if side then
		S:Win(side)
	else
		board()
	end
end
--- Takes somebody out of the round. They watch from the lobby.
function S:Out(p: Player, by: Player?)
	if phase ~= "Running" or not as[p] or out[p] then
		return
	end
	out[p] = true
	local key = as[p]
	strip(p)
	local root = S.kit:Body(p)
	if root and S.cfg.lobby ~= "" then
		S.kit:Put(p, S.kit:Spot(S.cfg.lobby) * CFrame.new(0, 4, 0))
	end
	S.card:Show(p, "role", { place = "middle", title = S.cfg.out, about = S.cfg.outAbout, seconds = 3 })
	S.Caught:Fire(p, by, key)
	check()
end
--- Somebody changes the role in the middle of the round.
function S:Turn(p: Player, key: string, by: Player?)
	assert(roles[key], `There is no role {key}`)
	if phase ~= "Running" or not as[p] or as[p] == key then
		return
	end
	strip(p)
	as[p], out[p] = key, nil
	wear(p, false)
	S.Turned:Fire(p, key, by)
	check()
end
local function freeze(p: Player, on: boolean, by: Player?)
	stiff[p] = if on then true else nil
	p:SetAttribute("Frozen", if on then true else nil)
	S.effects:Bonus(p, "stiff", if on then { speed = 0, jump = 0 } else nil)
	if S.show then
		S.show:Show("burst", if on then "ice" else "light", { at = (S.kit:Body(p) :: any).Position, size = 4 })
	end
	if on then
		S.Caught:Fire(p, by, as[p])
		check()
	end
end
--- A catcher has got somebody: what that means is in the role of the catcher.
function S:Catch(by: Player, p: Player): boolean
	local a, b = roles[as[by] or ""], roles[as[p] or ""]
	if phase ~= "Running" or not a or not b or out[by] or out[p] or stiff[by] or a.side == b.side or os.clock() < head or a.touch == "none" or S.effects:Has(p, "immune") then
		return false
	end
	if a.touch == "freeze" and stiff[p] then
		return false
	end
	S.rewards:Count(by, "Caught", 1)
	if S.feel then
		S.feel:Cue(by, "reward", {})
		S.feel:Cue(p, "hurt", {})
	end
	if a.touch == "turn" then
		S:Turn(p, a.key, by)
	elseif a.touch == "swap" then
		S:Turn(p, a.key, by)
		S:Turn(by, b.key, p)
		S.effects:Give(by, "immune", 2)
	elseif a.touch == "freeze" then
		freeze(p, true, by)
	else
		S:Out(p, by)
	end
	return true
end
--- Starts a round with these players, or with all. False when there are too few.
function S:Begin(list: { Player }?): boolean
	local all = {}
	for _, p in list or Players:GetPlayers() do
		if S.kit:Body(p) and S.Allowed(p) then
			table.insert(all, p)
		end
	end
	if phase == "Running" or #all < S.cfg.minimum then
		return false
	end
	round += 1
	local dealt = S.rules.deal(#all, S.cfg.roles, function(i: number): number
		return 1 + (waits[all[i]] or 0) * 2
	end, function(): number
		return dice:NextNumber()
	end)
	local rest = nil
	for _, role in S.cfg.roles do
		if role.count <= 0 and role.share <= 0 then
			rest = role.key
		end
	end
	phase, till, head = "Running", os.clock() + S.cfg.seconds, os.clock() + S.cfg.head
	table.clear(out)
	for i, p in all do
		as[p] = dealt[i]
		waits[p] = if dealt[i] == rest then (waits[p] or 0) + 1 else 0
	end
	for _, p in all do
		wear(p, true)
		if roles[as[p]].waits and S.cfg.head > 0 then
			S.effects:Bonus(p, "head", { speed = 0, jump = 0 })
			S.card:Show(p, "head", { place = "top", title = S.cfg.wait, seconds = S.cfg.head, order = 1 })
			task.delay(S.cfg.head, function()
				S.effects:Bonus(p, "head", nil)
			end)
		end
	end
	board()
	S.Began:Fire(all, round)
	return true
end
--- Replace it: who may be in a round, like not somebody in a shop.
function S.Allowed(_p: Player): boolean
	return true
end
function S:Init(cfg: any, ctx: any)
	S.cfg, S.systems = cfg, ctx.systems
	S.rules = ctx.shared["core/roles"]
	S.kit = ctx.systems["core/kit"]
	S.card = ctx.systems["ui/card"]
	S.effects = ctx.systems["core/effects"]
	S.targets = ctx.systems["core/targets"]
	S.labels = ctx.systems["ui/labels"]
	S.results = ctx.systems["ui/results"]
	S.prizes = ctx.systems["economy/prizes"]
	S.rewards = ctx.systems["economy/rewards"]
	S.feel = ctx.systems["fx/feel"]
	S.show = ctx.systems["fx/elements"]
	local signal = ctx.shared["core/signal"]
	S.Began, S.Turned, S.Caught, S.Over = signal.new(), signal.new(), signal.new(), signal.new()
	for _, role in cfg.roles do
		roles[role.key] = role
	end
	Players.PlayerRemoving:Connect(function(p)
		as[p], out[p], stiff[p], waits[p], lent[p] = nil, nil, nil, nil, nil
		check()
	end)
end
function S:Start()
	-- Friends do not hurt each other, and nobody is hurt before or after the round.
	table.insert(S.targets.Rules, function(by: any, who: any): boolean?
		if as[by] and as[who] then
			return phase == "Running" and not out[by] and not out[who] and os.clock() >= head and roles[as[by]].side ~= roles[as[who]].side
		end
		return nil
	end)
	S.targets.Fell:Connect(function(who: any, by: any)
		if as[who] then
			local role = roles[as[who]]
			if role.falls == "out" then
				S:Out(who, by)
			elseif role.falls ~= "back" then
				task.delay(0.1, function()
					S:Turn(who, role.falls, by)
				end)
			end
		end
	end)
	S.kit:Each(function(p: Player)
		p.CharacterAdded:Connect(function()
			task.wait(0.3)
			if as[p] and not out[p] and phase == "Running" then
				wear(p, true)
			end
		end)
	end)
	S.kit:Every(0.15, function()
		if phase == "Running" then
			if os.clock() >= till then
				S:Win(S.cfg.late)
				return
			end
			for by, key in table.clone(as) do
				local a, root = roles[key], S.kit:Body(by)
				if not root or out[by] or stiff[by] then
					continue
				end
				for p, other in table.clone(as) do
					local body = if p ~= by and not out[p] then S.kit:Body(p) else nil
					if body and (body.Position - root.Position).Magnitude <= S.cfg.reach then
						if stiff[p] and roles[other].side == a.side then
							freeze(p, false)
							S.rewards:Count(by, "Freed", 1)
						elseif a.touch ~= "none" then
							S:Catch(by, p)
						end
					end
				end
			end
		elseif S.cfg.auto and os.clock() >= till then
			if not S:Begin() then
				local missing = S.cfg.minimum - #Players:GetPlayers()
				if missing > 0 then
					S.card:Show("all", "round", { place = "top", title = `{S.cfg.missing} {missing}`, order = 0 })
				end
				till = os.clock() + 2
			end
		end
	end)
end
return S
