--!strict
local S = {} :: any
local window: any = nil
local mine: any = { list = {}, on = {} }
local open: string? = nil
local words = { health = "health", damage = "damage", taken = "damage taken", speed = "speed", jump = "jump", coins = "coins", luck = "luck" } :: { [string]: string }
local function ask(topic: string, id: string, b: TextButton)
	S.net:Ask(topic, { id = id }, function(ok)
		S.style:Act(if ok then "buy" else "deny", b)
		if not ok then
			S.style:Shake(b)
		end
	end)
end
local function fill(body: ScrollingFrame)
	local dock = S.dock
	dock:List(body)
	local rows = {}
	for id, one in mine.list do
		local k, r = S.kinds[one.kind], S.rarities[one.rarity]
		if k and r then
			local stats = S.rules.stats(k, r, one.roll, one.level, S.cfg)
			table.insert(rows, { id = id, k = k, r = r, one = one, stats = stats, power = S.rules.power(stats), on = mine.on[k.slot] == id })
		end
	end
	table.sort(rows, function(a: any, b: any): boolean
		if a.on ~= b.on then
			return a.on
		end
		return if a.power == b.power then a.id < b.id else a.power > b.power
	end)
	if #rows == 0 then
		dock:Row(body, { order = 1, title = S.style:Words("Nothing here yet"), about = S.cfg.hint, icon = "bag", side = 20 })
	end
	for i, row in rows do
		local about = S.rules.words(row.stats, words)
		local line = dock:Row(body, { order = i * 10, title = `{row.k.name}{if row.one.level > 1 then " +" .. row.one.level - 1 else ""}`, about = `{row.r.name}, {about}`, icon = row.k.icon, color = Color3.fromHex(row.r.color) })
		line.Name = "Gear" .. row.id
		-- Touching the line shows what else can be done with it.
		local touch = Instance.new("TextButton")
		touch.Name = "More"
		touch.Text = ""
		touch.BackgroundTransparency = 1
		touch.Size = UDim2.new(1, -146, 1, 0)
		touch.Activated:Connect(function()
			open = if open == row.id then nil else row.id
			window:Refresh()
		end)
		touch.Parent = line
		local b: TextButton
		b = dock:Act(line, S.style:Words(if row.on then "Take off" else "Wear"), not row.on, function()
			ask("gearon", row.id, b)
		end)
		if open == row.id then
			if row.one.level < S.cfg.levels then
				local better = S.rules.stats(row.k, row.r, row.one.roll, row.one.level + 1, S.cfg)
				local up = dock:Row(body, { order = i * 10 + 1, title = S.style:Words("Make it better"), about = S.rules.words(better, words), icon = "gear" })
				local u: TextButton
				u = dock:Act(up, S.short(S.rules.price(S.cfg, row.r, row.one.level)), true, function()
					ask("gearup", row.id, u)
				end)
			end
			local sell = dock:Row(body, { order = i * 10 + 2, title = S.style:Words("Sell it"), about = S.style:Words("It is gone then"), icon = "moneybag" })
			local s: TextButton
			s = dock:Act(sell, S.short(math.max(1, math.floor(S.rules.price(S.cfg, row.r, row.one.level) * S.cfg.back))), false, function()
				ask("gearsell", row.id, s)
			end)
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/gear"]
	S.net = ctx.systems["core/net"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	local hud = ctx.shared["ui/hud"]
	S.short = if hud and hud.short then hud.short else tostring
	S.kinds, S.rarities = {}, {}
	for _, k in cfg.kinds do
		S.kinds[k.key] = k
	end
	for _, r in cfg.rarities do
		S.rarities[r.key] = r
	end
	S.net.Message:Connect(function(topic, d)
		if topic == "gear" then
			mine = d
			if window then
				window:Refresh()
			end
		end
	end)
end
function S:Start()
	window = S.dock:Window({ id = "Gear", label = S.cfg.label, title = S.cfg.label, icon = "shield", order = 3, high = 460, wallet = "Coins", fill = fill })
end
return S
