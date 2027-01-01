--!strict
local S = {} :: any
local recipes: { [string]: any } = {}
local stations: { [string]: any } = {}
local function near(p: Player, key: string): boolean
	if key == "" then
		return true
	end
	local root, place = S.kit:Body(p), stations[key]
	return root ~= nil and place ~= nil and (root.Position - place.at).Magnitude <= 18
end
local function tell(p: Player)
	local d = S.save:Get(p)
	if d then
		S.net:Send(p, "crafts", { items = d.items or {}, jobs = d.crafts or {}, now = os.time() })
	end
end
--- Makes a recipe now, or starts it when it takes time.
function S:Make(p: Player, key: string): boolean
	local r = recipes[key]
	if not r or not near(p, r.station) then
		return false
	end
	local function take(d: any): boolean
		d.crafts = d.crafts or {}
		if r.seconds > 0 and d.crafts[key] then
			return false
		end
		if not S.rules.take(d, r) then
			return false
		end
		if r.seconds > 0 then
			d.crafts[key] = os.time() + r.seconds
		end
		return true
	end
	local ok = if r.seconds > 0 then S.save:Update(p, take) else S.prizes:Give(p, { r.gives }, r.name, take)
	if ok then
		if r.coins > 0 then
			S.money.Paid:Fire(p, "Coins", r.coins)
			p:SetAttribute("Coins", S.money:Balance(p, "Coins"))
		end
		if r.seconds == 0 then
			S.Made:Fire(p, key)
		end
		tell(p)
	end
	return ok
end
--- Takes out what is done. It also went on while the player was away.
function S:Collect(p: Player, key: string): boolean
	local r = recipes[key]
	if not r or not near(p, r.station) then
		return false
	end
	local ok = S.prizes:Give(p, { r.gives }, r.name, function(d: any): boolean
		if not d.crafts or not d.crafts[key] or os.time() < d.crafts[key] then
			return false
		end
		d.crafts[key] = nil
		return true
	end)
	if ok then
		S.Made:Fire(p, key)
		tell(p)
	end
	return ok
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["economy/crafting"]
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.prizes = ctx.systems["economy/prizes"]
	S.zones = ctx.systems["world/triggers"]
	S.Made = ctx.shared["core/signal"].new()
	for _, r in cfg.recipes do
		recipes[r.key] = r
	end
	local key = { kind = "string", max = 24 }
	S.net:Bind("craft", { key = key }, function(p: Player, d: any)
		return S:Make(p, d.key)
	end)
	S.net:Bind("craftdone", { key = key }, function(p: Player, d: any)
		return S:Collect(p, d.key)
	end)
	S.net:Bind("craftlook", {}, function(p: Player)
		tell(p)
		return true
	end, true)
end
function S:Start()
	for _, st in S.cfg.stations do
		local at = S.kit:Spot(st.spot)
		S.kit:Make(st.model, at, st.scale, true)
		stations[st.key] = { at = at.Position }
		local part = S.kit:Part("Station" .. st.key, Vector3.new(3, 3, 3), at * CFrame.new(0, 2.5, 0), Color3.new(1, 1, 1))
		part.Transparency = 1
		S.zones:Prompt(part, st.prompt, function(p: Player)
			tell(p)
			S.net:Send(p, "station", { key = st.key })
		end, 11, 0)
	end
	for _, r in S.cfg.recipes do
		assert(r.station == "" or stations[r.station], `The recipe {r.key} needs the station {r.station}`)
	end
end
return S
