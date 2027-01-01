--!strict
-- Clubs over all servers. Who belongs to one stands only in the own save of the member.
local Players = game:GetService("Players")
local S = {} :: any
type Club = { id: string, d: any, at: number }
local clubs: { [string]: Club } = {}
local mine: { [Player]: { id: string, no: string } } = {}
local pending: { [string]: number } = {}
local offers: { [Player]: { [string]: string } } = {}
local busy: { [Player]: boolean } = {}
local best: { any } = {}
local show: (Player) -> ()
local function here(id: string): { Player }
	local out = {}
	for p, own in mine do
		if own.id == id then
			table.insert(out, p)
		end
	end
	table.sort(out, function(a: Player, b: Player): boolean
		return a.Name < b.Name
	end)
	return out
end
local function points(club: Club): number
	return club.d.points + (pending[club.id] or 0)
end
--- What everybody may know of somebody's club, nil without one.
function S:Of(p: Player): any
	local own = mine[p]
	local club = if own then clubs[own.id] else nil
	if not own or not club then
		return nil
	end
	local sum = points(club)
	return { id = club.id, name = club.d.name, tag = club.d.tag, color = club.d.color, points = sum, level = S.rules.level(sum, S.cfg), count = club.d.count, lead = club.d.lead == own.no }
end
function S:Same(a: Player, b: Player): boolean
	return mine[a] ~= nil and mine[b] ~= nil and mine[a].id == mine[b].id
end
local function dress(p: Player)
	local of = S:Of(p)
	p:SetAttribute("Clan", if of then of.id else nil)
	S.labels:Title(p, "clan", if of then `[{of.tag}] {of.name}` else nil, if of then of.color else nil, 3)
	local more = if of and S.cfg.bonus ~= "none" then { [S.cfg.bonus] = 1 + S.cfg.each * (of.level - 1) } else nil
	S.effects:Bonus(p, "clan", more)
	show(p)
end
local function learn(id: string, d: any)
	local before = clubs[id]
	local old = if before then S.rules.level(points(before), S.cfg) else nil
	clubs[id] = { id = id, d = d, at = os.clock() }
	local new = S.rules.level(points(clubs[id]), S.cfg)
	for _, p in here(id) do
		dress(p)
	end
	if old and new > old then
		S.kit:Say(here(id), string.format(S.cfg.up, new))
		S.Level:Fire(id, new)
	end
end
local function belong(p: Player, own: any?)
	return S.save:Update(p, function(d: any): boolean
		d.clan = own
		return true
	end)
end
-- One thing at a time for everybody: the store takes a moment.
local function once(p: Player, fn: () -> boolean): boolean
	if busy[p] then
		return false
	end
	busy[p] = true
	local ok, done = pcall(fn)
	busy[p] = nil
	if not ok then
		warn("[core/clans] " .. tostring(done))
	end
	return ok and done
end
--- Founds a club under a name of two words of the game, for the price.
function S:Found(p: Player, first: string, second: string, color: string): boolean
	if mine[p] or not table.find(S.cfg.first, first) or not table.find(S.cfg.second, second) or not table.find(S.cfg.colors, color) then
		return false
	end
	if (S.money:Balance(p, "Coins") or 0) < S.cfg.price then
		S.money:Buy(p, "Coins", S.cfg.price, function(): boolean
			return false
		end)
		return false
	end
	return once(p, function(): boolean
		local no = S.rules.code(math.random)
		local id: string?, d: any = nil, nil
		for _ = 1, 4 do
			local try = S.rules.code(math.random)
			d = S.save:Shared("clan" .. try, function(draft: any): boolean
				return S.rules.found(draft, `{first} {second}`, string.upper(string.sub(first, 1, 1) .. string.sub(second, 1, 1)), color, no)
			end)
			if d then
				id = try
				break
			end
		end
		if not id then
			S.kit:Say(p, S.cfg.late)
			return false
		end
		local own: { id: string, no: string } = { id = id :: string, no = no }
		local function put(save: any): boolean
			if save.clan then
				return false
			end
			save.clan = own
			return true
		end
		local paid = if S.cfg.price > 0 then S.money:Buy(p, "Coins", S.cfg.price, put) else S.save:Update(p, put)
		if not paid then
			-- Nobody pays for nothing, and no empty club stays behind.
			S.save:Shared("clan" .. id, function(draft: any): boolean
				return S.rules.leave(draft, no)
			end)
			return false
		end
		mine[p] = own
		learn(id, d)
		S.Founded:Fire(p, id)
		return true
	end)
end
--- Joins with a code.
function S:Join(p: Player, code: string): boolean
	local id = S.rules.read(code)
	if mine[p] or not id then
		S.kit:Say(p, S.cfg.bad)
		return false
	end
	return once(p, function(): boolean
		local d = S.save:Shared("clan" .. id, function(draft: any): boolean
			return S.rules.join(draft, S.cfg.most)
		end)
		if not d then
			S.kit:Say(p, S.cfg.bad)
			return false
		end
		local own = { id = id, no = S.rules.code(math.random) }
		if not belong(p, own) then
			S.save:Shared("clan" .. id, function(draft: any): boolean
				return S.rules.leave(draft, own.no)
			end)
			return false
		end
		mine[p] = own
		learn(id, d)
		S.Joined:Fire(p, id)
		return true
	end)
end
local function flush(id: string)
	local n = pending[id] or 0
	if n <= 0 then
		return
	end
	pending[id] = nil
	local d = S.save:Shared("clan" .. id, function(draft: any): boolean
		if not draft.name then
			return false
		end
		draft.points += n
		return true
	end)
	if d then
		learn(id, d)
		S.save:Rank("clans", `{d.tag}|{d.name}|{d.color}|{id}`, math.floor(d.points))
	elseif clubs[id] then
		-- Not lost: the next time writes it.
		pending[id] = (pending[id] or 0) + n
	end
end
local function gone(p: Player, id: string)
	mine[p] = nil
	dress(p)
	S.Gone:Fire(p, id)
	if #here(id) == 0 then
		clubs[id] = nil
	end
end
function S:Leave(p: Player): boolean
	local own = mine[p]
	if not own then
		return false
	end
	return once(p, function(): boolean
		flush(own.id)
		local d = S.save:Shared("clan" .. own.id, function(draft: any): boolean
			return S.rules.leave(draft, own.no)
		end)
		if not d then
			S.kit:Say(p, S.cfg.late)
			return false
		end
		belong(p, nil)
		gone(p, own.id)
		if d.name and clubs[own.id] then
			learn(own.id, d)
		end
		return true
	end)
end
--- Points for the club of somebody. They are written down every now and then.
function S:Give(p: Player, n: number)
	local own = mine[p]
	local club = if own then clubs[own.id] else nil
	if not own or not club or n <= 0 then
		return
	end
	local before = S.rules.level(points(club), S.cfg)
	pending[own.id] = (pending[own.id] or 0) + math.floor(n)
	local now = S.rules.level(points(club), S.cfg)
	if now > before then
		for _, one in here(own.id) do
			dress(one)
		end
		S.kit:Say(here(own.id), string.format(S.cfg.up, now))
		S.Level:Fire(own.id, now)
	end
end
--- Something only the leader may: kick and crown with a member who is here, open, shut.
function S:Lead(p: Player, what: string, who: Player?): boolean
	local own = mine[p]
	local other: { id: string, no: string }? = if who then mine[who] else nil
	if not own or ((what == "kick" or what == "crown") and (not other or other.id ~= own.id or who == p)) then
		return false
	end
	return once(p, function(): boolean
		local d = S.save:Shared("clan" .. own.id, function(draft: any): boolean
			if draft.lead ~= own.no then
				return false
			elseif what == "kick" and other then
				return S.rules.kick(draft, own.no, other.no)
			elseif what == "crown" and other then
				draft.lead = other.no
			else
				draft.shut = if what == "shut" then true else nil
			end
			return true
		end)
		if not d then
			return false
		end
		if what == "kick" and who and other then
			-- It is settled at once, nothing has to wait for them.
			local no: string = other.no
			S.save:Shared("clan" .. own.id, function(draft: any): boolean
				if not draft.out then
					return false
				end
				draft.out[no] = nil
				return true
			end)
			d.out[no] = nil
			belong(who, nil)
			gone(who, own.id)
		end
		learn(own.id, d)
		return true
	end)
end
local function invite(p: Player)
	local of = S:Of(p)
	for _, other in Players:GetPlayers() do
		if other ~= p and not mine[other] and of then
			offers[other] = offers[other] or {}
			offers[other][of.id] = of.id
			S.card:Show(other, "claninvite", { place = "top", title = string.format(S.cfg.invited, of.name), seconds = 20, choices = { { key = "yes", text = S.cfg.yes }, { key = "no", text = S.cfg.no } } }, function(who: Player, answer: string): boolean
				S.card:Hide(who, "claninvite")
				return answer == "no" or S:Join(who, of.id)
			end)
		end
	end
end
-- Names to choose from, always new ones.
local function names(p: Player)
	local cells = {}
	for i = 1, 6 do
		local color = S.cfg.colors[math.random(#S.cfg.colors)]
		local name = `{S.cfg.first[math.random(#S.cfg.first)]}/{S.cfg.second[math.random(#S.cfg.second)]}`
		cells[i] = { key = `{i}/{name}/{color}`, text = (string.gsub(name, "/", " ")), color = color }
	end
	S.card:Show(p, "clannames", { place = "middle", title = S.cfg.found, cells = cells, columns = 2, choices = { { key = "more", text = S.cfg.other } }, close = true }, function(_: Player, answer: string): boolean
		if answer == "more" then
			names(p)
			return true
		end
		local word = string.split(answer, "/")
		local ok = #word == 4 and S:Found(p, word[2], word[3], word[4])
		if ok then
			S.card:Hide(p, "clannames")
		end
		return ok
	end)
end
function show(p: Player)
	local of = S:Of(p)
	local rows: { any } = {}
	if not of then
		table.insert(rows, { key = "found", title = S.cfg.found, about = S.short(S.cfg.price), icon = "crown", acts = { { key = "found", text = S.cfg.found, main = true } } })
		table.insert(rows, { key = "join", title = S.cfg.join, about = "", icon = "key", acts = { { key = "join", text = S.cfg.join } } })
	else
		local top = of.level >= S.cfg.levels
		table.insert(rows, {
			key = "club",
			title = `[{of.tag}] {of.name}`,
			about = `{S.cfg.levelWord} {of.level}, {S.cfg.points} {S.short(of.points)}{if top then "" else "/" .. S.short(S.rules.need(of.level + 1, S.cfg.level, S.cfg.growth))}, {S.cfg.members} {of.count}/{S.cfg.most}`,
			icon = S.cfg.icon,
			color = of.color,
			acts = { { key = "leave", text = S.cfg.leave } },
		})
		table.insert(rows, { key = "code", title = `{S.cfg.code} {of.id}`, icon = "key", acts = { { key = "invite", text = S.cfg.invite } } })
		if of.lead then
			local shut = clubs[of.id].d.shut == true
			table.insert(rows, { key = "door", title = if shut then S.cfg.open else S.cfg.shut, icon = "locket", acts = { { key = if shut then "open" else "shut", text = if shut then S.cfg.open else S.cfg.shut } } })
		end
		for _, other in here(of.id) do
			local acts = if of.lead and other ~= p then { { key = "kick", text = S.cfg.kick }, { key = "crown", text = S.cfg.crown } } else nil
			table.insert(rows, { key = "p" .. other.UserId, title = other.DisplayName, icon = if S:Of(other).lead then "crown" else "heart", acts = acts })
		end
	end
	for i, one in best do
		table.insert(rows, { key = "best" .. i, title = `{i}. {one.name}`, about = `{S.cfg.best}: {S.short(one.points)}`, icon = "star", color = one.color })
	end
	S.shelf:Fill(p, "Clans", rows)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["core/clans"]
	S.short = ctx.shared["core/kit"].short
	S.effects = ctx.systems["core/effects"]
	S.kit = ctx.systems["core/kit"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.card = ctx.systems["ui/card"]
	S.labels = ctx.systems["ui/labels"]
	S.shelf = ctx.systems["ui/shelf"]
	local signal = ctx.shared["core/signal"]
	S.Founded, S.Joined, S.Gone, S.Level = signal.new(), signal.new(), signal.new(), signal.new()
	S.shelf:Window("Clans", { label = cfg.label, icon = cfg.icon, order = cfg.order }, function(p: Player, row: string, act: string): boolean
		if act == "found" then
			names(p)
			return true
		elseif act == "join" then
			S.card:Show(p, "clancode", { place = "middle", title = cfg.join, field = cfg.code, close = true }, function(_: Player, typed: string): boolean
				local ok = S:Join(p, typed)
				if ok then
					S.card:Hide(p, "clancode")
				end
				return ok
			end)
			return true
		elseif act == "leave" then
			return S:Leave(p)
		elseif act == "invite" then
			invite(p)
			return true
		elseif act == "open" or act == "shut" then
			return S:Lead(p, act)
		end
		local other = Players:GetPlayerByUserId(tonumber(string.sub(row, 2)) or 0)
		return other ~= nil and S:Lead(p, act, other)
	end)
	local each: { [string]: number } = {}
	for _, one in cfg.counts do
		each[one.stat] = one.each
	end
	ctx.systems["economy/rewards"].Counted:Connect(function(p: Player, stat: string, amount: number)
		if each[stat] then
			S:Give(p, amount * each[stat])
		end
	end)
	S.save.Ready:Connect(function(p: Player)
		local d = S.save:Get(p)
		local own = if d then d.clan else nil
		show(p)
		if not own then
			return
		end
		local stays = true
		local record = S.save:Shared("clan" .. own.id, function(draft: any): boolean
			local change
			stays, change = S.rules.come(draft, own.no)
			return change
		end) or S.save:Look("clan" .. own.id)
		if not p.Parent then
			return
		elseif record == nil then
			-- The store is silent: nobody loses a club because of that.
			return
		elseif not stays or not record.name then
			belong(p, nil)
			return
		end
		mine[p] = own
		learn(own.id, record)
	end)
	Players.PlayerRemoving:Connect(function(p)
		local own = mine[p]
		mine[p], offers[p], busy[p] = nil, nil, nil
		if own then
			for _, other in here(own.id) do
				show(other)
			end
			task.spawn(function()
				flush(own.id)
				if #here(own.id) == 0 then
					clubs[own.id] = nil
				end
			end)
		end
	end)
end
function S:Start()
	local due = 0
	S.kit:Every(5, function()
		if os.clock() < due then
			return
		end
		due = os.clock() + S.cfg.save
		for id in table.clone(pending) do
			flush(id)
		end
		-- What happened on other servers.
		for id, club in table.clone(clubs) do
			if os.clock() - club.at > S.cfg.save then
				local d = S.save:Look("clan" .. id)
				if d and d.name then
					learn(id, d)
				end
			end
		end
		best = {}
		for _, row in S.save:Top("clans", 10) or {} do
			local word = string.split(row.key, "|")
			table.insert(best, { name = `[{word[1]}] {word[2]}`, color = word[3], points = row.value })
		end
		for _, p in Players:GetPlayers() do
			show(p)
		end
	end)
	game:BindToClose(function()
		for id in table.clone(pending) do
			flush(id)
		end
	end)
end
return S
