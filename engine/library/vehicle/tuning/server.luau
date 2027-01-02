--!strict
-- What somebody's vehicles can do, and what driving costs them.
local Players = game:GetService("Players")
local S = {} :: any
type State = { fuel: number, condition: number, at: Vector3?, shown: string, told: { [string]: boolean } }
local parts: { [string]: any } = {}
local paints: { [string]: any } = {}
local states: { [Player]: State } = {}
local function saved(p: Player): any
	local d = S.save:Get(p)
	return if d and d.tuning then d.tuning else { levels = {}, paints = {} }
end
function S:Level(p: Player, key: string): number
	return saved(p).levels[key] or 0
end
local function show(p: Player)
	local d = saved(p)
	local rows: { any } = {}
	for _, part in S.cfg.parts do
		local level: number = d.levels[part.key] or 0
		local top = level >= part.levels
		table.insert(rows, { key = part.key, title = part.name, about = `{part.about}{if part.about ~= "" then " " else ""}{S.cfg.level} {level}/{part.levels}`, icon = part.icon, color = part.color, acts = { { key = "up", text = if top then S.cfg.top else S.short(S.rules.price(part, level)), off = top } } })
	end
	for _, one in S.cfg.paints do
		local own = one.price == 0 or d.paints[one.key] == true
		table.insert(rows, { key = "#" .. one.key, title = one.name, icon = "flask", color = one.color, acts = { { key = "paint", text = if d.paint == one.key then S.cfg.inUse elseif own then S.cfg.use else S.short(one.price), main = d.paint ~= one.key, off = d.paint == one.key } } })
	end
	S.shelf:Fill(p, "Tuning", rows)
end
-- Gives the numbers to whatever somebody drives.
local function apply(p: Player)
	local state = states[p]
	if not state then
		return
	end
	local f = S.rules.factors(S.cfg.parts, saved(p).levels)
	local left = S.rules.left(S.cfg.slow, state.fuel, state.condition)
	local function set(name: string, value: number)
		p:SetAttribute(name, if math.abs(value - 1) < 1e-6 then nil else value)
	end
	set("TuneSpeed", f.speed * left)
	set("TunePull", f.pull)
	set("TuneTurn", f.turn)
	p:SetAttribute("Fuel", if S.cfg.tank > 0 then state.fuel else nil)
	p:SetAttribute("Condition", if S.cfg.wears > 0 then state.condition else nil)
	if S.ride then
		S.ride:Faster(p, "tuning", { speed = f.speed * left, pull = f.pull, turn = f.turn, boost = f.boost })
	end
	local paint = paints[saved(p).paint or ""]
	p:SetAttribute("VehiclePaint", if paint then paint.color else nil)
end
--- The next level of a part for its price.
function S:Buy(p: Player, key: string): boolean
	local part = parts[key]
	local level = S:Level(p, key)
	if not part or level >= part.levels then
		return false
	end
	local function put(d: any): boolean
		d.tuning = d.tuning or { levels = {}, paints = {} }
		if (d.tuning.levels[key] or 0) ~= level then
			return false
		end
		d.tuning.levels[key] = level + 1
		return true
	end
	local price = S.rules.price(part, level)
	local ok = if price > 0 then S.money:Buy(p, "Coins", price, put) else S.save:Update(p, put)
	if ok then
		apply(p)
		show(p)
		S.Tuned:Fire(p, key, level + 1)
	end
	return ok
end
--- Paints everything somebody drives, for the price of the colour the first time.
function S:Paint(p: Player, key: string): boolean
	local one = paints[key]
	if not one then
		return false
	end
	local function put(d: any): boolean
		d.tuning = d.tuning or { levels = {}, paints = {} }
		d.tuning.paints[key], d.tuning.paint = true, key
		return true
	end
	local ok = if one.price == 0 or saved(p).paints[key] then S.save:Update(p, put) else S.money:Buy(p, "Coins", one.price, put)
	if ok then
		apply(p)
		show(p)
	end
	return ok
end
local function card(p: Player, on: boolean)
	local state = states[p]
	local rows: { any } = {}
	if S.cfg.tank > 0 then
		table.insert(rows, { text = S.cfg.fuel, value = `{math.ceil(state.fuel * 20) * 5}%` })
	end
	if S.cfg.wears > 0 then
		table.insert(rows, { text = S.cfg.state, value = `{math.ceil(state.condition * 20) * 5}%` })
	end
	local words = ""
	for _, row in if on then rows else {} do
		words ..= row.value
	end
	if words ~= state.shown then
		state.shown = words
		if words == "" then
			S.card:Hide(p, "fuel")
		else
			S.card:Show(p, "fuel", { place = "bottom", rows = rows })
		end
	end
end
local function change(p: Player, name: string, share: number)
	local state = states[p] :: any
	if not state then
		return
	end
	state[name] = math.clamp(state[name] + share, 0, 1)
	if state[name] > 0 then
		state.told[name] = nil
	elseif not state.told[name] then
		state.told[name] = true
		S.kit:Say(p, if name == "fuel" then S.cfg.empty else S.cfg.worn)
		if name == "fuel" then
			S.Empty:Fire(p)
		else
			S.Worn:Fire(p)
		end
	end
	apply(p)
end
--- Fuel for nothing, 1 is a whole tank.
function S:Fill(p: Player, share: number)
	change(p, "fuel", share)
end
function S:Repair(p: Player, share: number)
	change(p, "condition", share)
end
--- A crash: takes a share of its condition.
function S:Hurt(p: Player, share: number)
	if S.cfg.wears > 0 then
		change(p, "condition", -share)
	end
end
-- Whether somebody drives: a ride, a seat of a car of any block.
local function drives(p: Player): boolean
	if p:GetAttribute("Riding") or p:GetAttribute("Driving") then
		return true
	end
	local _, human = S.kit:Body(p)
	local seat = if human then human.SeatPart else nil
	return seat ~= nil and seat:GetAttribute("Drive") == true
end
local function place(list: string, word: string, name: string, price: number)
	for spot in string.gmatch(list, "%S+") do
		local part = S.kit:Part("Service", Vector3.new(2.4, 4.4, 1.6), S.kit:Spot(spot) * CFrame.new(0, 2.2, 0), Color3.fromHex(if name == "fuel" then "#d9534f" else "#3d8fd8"))
		part.CanCollide, part.CanQuery = true, true
		S.labels:Set(part, { title = word, height = 3.4 })
		S.zones:Prompt(part, word, function(p: Player)
			local state = states[p] :: any
			local cost = if state then S.rules.bill(price, state[name]) else 0
			if cost > 0 and S.money:Buy(p, "Coins", cost, function(): boolean
				return true
			end) then
				change(p, name, 1)
			end
		end, 16, 0)
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["vehicle/tuning"]
	S.short = ctx.shared["core/kit"].short
	S.main = ctx.shared["core/kit"].main
	S.kit = ctx.systems["core/kit"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.card = ctx.systems["ui/card"]
	S.labels = ctx.systems["ui/labels"]
	S.shelf = ctx.systems["ui/shelf"]
	S.zones = ctx.systems["world/triggers"]
	S.ride = ctx.systems["vehicle/ride"]
	local signal = ctx.shared["core/signal"]
	S.Tuned, S.Empty, S.Worn = signal.new(), signal.new(), signal.new()
	for _, part in cfg.parts do
		parts[part.key] = part
	end
	for _, one in cfg.paints do
		paints[one.key] = one
	end
	S.shelf:Window("Tuning", { label = cfg.label, icon = cfg.icon, order = cfg.order }, function(p: Player, row: string, act: string): any
		return if act == "paint" then S:Paint(p, string.sub(row, 2)) else S:Buy(p, row)
	end)
	S.save.Ready:Connect(function(p: Player)
		local d = saved(p)
		states[p] = { fuel = d.fuel or 1, condition = d.condition or 1, at = nil, shown = "", told = {} }
		apply(p)
		show(p)
	end)
	local road = ctx.systems["vehicle/roadcar"]
	if road then
		road.Bumped:Connect(function(p: Player, speed: number)
			S:Hurt(p, math.clamp(speed / 1500, 0, 0.1))
		end)
		road.Entered:Connect(function(p: Player, name: string)
			-- The car of the street wears the colour of whoever drives it.
			local hex = p:GetAttribute("VehiclePaint") :: string?
			if not hex or not p:GetAttribute("Driving") then
				return
			end
			for _, model in workspace:GetDescendants() do
				if model:IsA("Model") and model:GetAttribute("Car") == name then
					local rows = {}
					for _, part in model:GetDescendants() do
						if part:IsA("BasePart") and part.Transparency < 1 then
							table.insert(rows, { color = part.Color:ToHex(), size = part.Size.X * part.Size.Y * part.Size.Z, part = part })
						end
					end
					-- Painted once, its colour is known: two of them may look alike by then.
					local main = model:GetAttribute("Tone") or S.main(rows)
					for _, row in rows do
						if row.color == main then
							row.part.Color = Color3.fromHex(hex)
						end
					end
					model:SetAttribute("Tone", Color3.fromHex(hex):ToHex())
				end
			end
		end)
	end
	Players.PlayerRemoving:Connect(function(p)
		states[p] = nil
	end)
end
function S:Start()
	place(S.cfg.pumps, S.cfg.fill, "fuel", S.cfg.fuelPrice)
	place(S.cfg.shops, S.cfg.repair, "condition", S.cfg.repairPrice)
	local beat = 0
	S.kit:Every(0.5, function(dt: number)
		beat += dt
		for p, state in states do
			local root = S.kit:Body(p)
			local on = root ~= nil and drives(p)
			if on and root then
				local way = if state.at then (root.Position - state.at).Magnitude else 0
				state.at = root.Position
				-- Somebody the game put elsewhere did not drive there.
				if way > 0.5 and way < 400 * dt then
					local f = S.rules.factors(S.cfg.parts, saved(p).levels)
					if S.cfg.tank > 0 then
						change(p, "fuel", S.rules.used(state.fuel, way, S.cfg.tank * f.tank) - state.fuel)
					end
					if S.cfg.wears > 0 then
						change(p, "condition", S.rules.used(state.condition, way, S.cfg.wears * f.tough) - state.condition)
					end
				end
			else
				state.at = nil
			end
			card(p, on)
		end
		if beat > 15 and (S.cfg.tank > 0 or S.cfg.wears > 0) then
			beat = 0
			for p, state in states do
				S.save:Update(p, function(d: any): boolean
					d.tuning = d.tuning or { levels = {}, paints = {} }
					if d.tuning.fuel == state.fuel and d.tuning.condition == state.condition then
						return false
					end
					d.tuning.fuel, d.tuning.condition = state.fuel, state.condition
					return true
				end)
			end
		end
	end)
end
return S
