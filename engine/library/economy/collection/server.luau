--!strict
local Players = game:GetService("Players")
local S = {} :: any
type Pen = { id: string, map: Instance, owner: Player?, shown: { [number]: Model } }
local pens: { Pen } = {}
local own: { [Player]: Pen } = {}
local held: { [Player]: { find: any, model: Model } } = {}

local function part(pen: Pen, name: string): BasePart?
	return pen.map:FindFirstChild(name) :: BasePart?
end
local function profile(p: Player): any
	return S.save:Get(p)
end
local function slotsOf(d: any): number
	return d.slots or S.cfg.slots
end
local function count(t: any): number
	local n = 0
	for _ in t or {} do
		n += 1
	end
	return n
end
-- Finds that left the pen but still belong to its owner keep their place.
local function space(d: any): number
	return slotsOf(d) - #S.rules.read(d.out)
end
-- Growing takes less time with a perk. Set by player/perks.
S.Growth = function(_p: Player): number
	return 1
end
local function speedOf(p: Player?): number
	return S.cfg.growSeconds / math.max(1, if p then S.Growth(p) else 1)
end
local function rate(d: any, p: Player?): number
	return S.rules.rate(S.cfg.kinds, S.rules.read(d.pen), count(d.found), S.cfg.bonus, speedOf(p), os.time())
end
local function grown(p: Player, find: any): number
	return S.rules.grown(S.cfg.kinds, find, speedOf(p), os.time())
end
function S:Rate(p: Player): number
	local d = profile(p)
	return if d then rate(d, p) else 0
end
function S:Carrying(p: Player): any
	return held[p] and held[p].find
end
function S:Pen(p: Player): Vector3?
	local pen = own[p]
	local drop = pen and part(pen, "Drop")
	return drop and drop.Position
end
function S:Pick(zone: number, lift: number): (any, number)
	return S.rules.pick(S.cfg.kinds, zone, lift * (S.luck or 1), math.random(), math.random())
end
-- Shifts every draw towards rare finds, for events.
function S:Luck(factor: number)
	S.luck = math.clamp(factor, 1, 10)
end
function S:Kind(find: any): any
	return S.cfg.kinds[find.kind]
end
function S:Full(p: Player): boolean
	local d = profile(p)
	return d ~= nil and #S.rules.read(d.pen) >= space(d)
end
function S:NextSlot(p: Player): number?
	local d = profile(p)
	return d and S.rules.price(S.cfg, slotsOf(d))
end
function S:MorePad(p: Player): Vector3?
	local pen = own[p]
	local more = pen and part(pen, "More")
	return more and more.Position
end

local function label(node: Instance?, text: string)
	local sign = node and node:FindFirstChildWhichIsA("TextLabel", true)
	if sign and sign:IsA("TextLabel") then
		sign.Text = text
	end
end
local function publish(p: Player)
	local d = profile(p)
	if d then
		p:SetAttribute("Rate", rate(d, p))
		p:SetAttribute("Found", count(d.found))
		-- The book on the client marks these.
		local list = {}
		for key in d.found or {} do
			table.insert(list, key)
		end
		table.sort(list)
		p:SetAttribute("FoundList", table.concat(list, ","))
	end
end
local function draw(p: Player)
	local pen, d = own[p], profile(p)
	if not pen or not d then
		return
	end
	local slots = slotsOf(d)
	local list = S.rules.read(d.pen)
	for i = 1, S.cfg.maxSlots do
		local plate = part(pen, "Slot" .. i)
		if not plate then
			continue
		end
		plate.Transparency = if i <= slots then 0 else 0.75
		local find = list[i]
		local _, look = S.rules.age(if find then grown(p, find) else 1)
		local tag = if find then `{find.kind}{find.coat or ""}{look}` else ""
		local old = pen.shown[i]
		if old and old:GetAttribute("Tag") ~= tag then
			old:Destroy()
			pen.shown[i] = nil :: any
		end
		if find and not pen.shown[i] then
			local kind = S.cfg.kinds[find.kind]
			-- Rare finds tower over the others, so a pen shows its worth from afar.
			-- Giants stop where their neighbours begin.
			local tall = S.rules.tall(kind.tier, S.models:Span(kind.model)) * look
			local model = S.models:Make(kind.model, { coat = find.coat, loose = true, scale = tall })
			model.Name = "Find"
			model:SetAttribute("Tag", tag)
			model:SetAttribute("Seed", i)
			model:PivotTo(plate.CFrame.Rotation * CFrame.new() + plate.Position + Vector3.new(0, plate.Size.Y / 2, 0))
			local tier = S.rules.tiers[kind.tier]
			local board = Instance.new("BillboardGui")
			board.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
			board.Name = "Tag"
			board.Size = UDim2.fromScale(7, 2)
			board.StudsOffset = Vector3.new(0, 2 + 5 * tall, 0)
			board.MaxDistance = 90 + kind.tier * 20
			local text = Instance.new("TextLabel")
			text.Size = UDim2.fromScale(1, 1)
			text.BackgroundTransparency = 1
			S.style:Sign(text)
			text.TextScaled = true
			text.TextColor3 = Color3.fromHex(tier.color)
			text.TextStrokeTransparency = 0
			text.Text = `{if find.coat then find.coat .. " " else ""}{kind.name}\n+{S.short(S.rules.value(S.cfg.kinds, find))}/s{if look < 1 then ", growing" else ""}`
			text.Parent = board
			board.Adornee = model.PrimaryPart
			board.Parent = model
			model.Parent = pen.map
			pen.shown[i] = model
		end
		if pen.shown[i] then
			pen.shown[i]:SetAttribute("Slot", i)
		end
	end
	local price = S.rules.price(S.cfg, slots)
	local more = part(pen, "More")
	if more then
		more.Transparency = if price then 0 else 1
		label(part(pen, "MoreSign"), if price then `New place\n${S.short(price)}` else "Pen complete")
	end
	S.Drawn:Fire(p)
end
local function claim(p: Player)
	if own[p] then
		return
	end
	for _, pen in pens do
		if not pen.owner then
			pen.owner = p
			own[p] = pen
			label(part(pen, "Owner"), p.Name)
			return
		end
	end
end
local function release(p: Player)
	local pen = own[p]
	if pen then
		own[p] = nil
		pen.owner = nil
		label(part(pen, "Owner"), "Free pen")
		for _, m in pen.shown do
			m:Destroy()
		end
		pen.shown = {}
	end
	if held[p] then
		held[p].model:Destroy()
		held[p] = nil
	end
end

-- Shows a pen again after something else changed it.
function S:Redraw(p: Player)
	draw(p)
	publish(p)
end
-- Who owns the pen in this area, nobody if it is free.
function S:Owner(areaId: string): Player?
	for _, pen in pens do
		if pen.id == areaId then
			return pen.owner
		end
	end
	return nil
end
-- Everything that stands in a pen, in the order of its places.
function S:List(p: Player): { any }
	local d, pen = profile(p), own[p]
	local list = {}
	if d and pen then
		for i, find in S.rules.read(d.pen) do
			table.insert(list, {
				slot = i,
				find = find,
				name = S.cfg.kinds[find.kind].name,
				value = S.rules.value(S.cfg.kinds, find),
				model = pen.shown[i],
			})
		end
	end
	return list
end
-- Takes a find out of a pen. It earns nothing and still belongs to its owner
-- until :Return or :Lose. If nobody decides, it is back at the next join.
function S:Take(p: Player, slot: number): any
	local taken: any = nil
	local ok = S.save:Update(p, function(d)
		local list, out = S.rules.read(d.pen), S.rules.read(d.out)
		if not list[slot] then
			return false
		end
		taken = table.remove(list, slot)
		table.insert(out, taken)
		d.pen, d.out = S.rules.write(list), S.rules.write(out)
		return true
	end)
	if not ok then
		return nil
	end
	draw(p)
	publish(p)
	return taken
end
local function settle(p: Player, find: any, back: boolean): boolean
	local ok = S.save:Update(p, function(d)
		local out = S.rules.read(d.out)
		for i, f in out do
			if f.kind == find.kind and f.coat == find.coat then
				table.remove(out, i)
				if back then
					local list = S.rules.read(d.pen)
					table.insert(list, f)
					d.pen = S.rules.write(list)
				end
				d.out = S.rules.write(out)
				return true
			end
		end
		return false
	end)
	draw(p)
	publish(p)
	return ok
end
function S:Return(p: Player, find: any): boolean
	return settle(p, find, true)
end
function S:Lose(p: Player, find: any): boolean
	return settle(p, find, false)
end
-- Puts a find into a pen without carrying it there. False if it is full.
function S:Add(p: Player, find: any): boolean
	local ok = S.save:Update(p, function(d)
		local list = S.rules.read(d.pen)
		if #list >= space(d) then
			return false
		end
		table.insert(list, { kind = find.kind, coat = find.coat, born = find.born })
		d.pen = S.rules.write(list)
		d.found = d.found or {}
		d.found[tostring(find.kind)] = true
		return true
	end)
	if ok then
		draw(p)
		publish(p)
	end
	return ok
end
function S:Drop(p: Player)
	if held[p] then
		held[p].model:Destroy()
		held[p] = nil
		p:SetAttribute("Carrying", nil)
		S.motion:Stop(p)
	end
end
function S:Carry(p: Player, find: any)
	S:Drop(p)
	local character = p.Character
	local body = character and character.PrimaryPart
	if not body then
		return
	end
	local model = S.models:Make(S:Kind(find).model, { coat = find.coat, loose = true, scale = 0.8 })
	model.Name = "Carried"
	model:PivotTo(body.CFrame * CFrame.new(0, 3.6, 0))
	local root = model.PrimaryPart :: BasePart
	local weld = Instance.new("WeldConstraint")
	weld.Part0 = body
	weld.Part1 = root
	weld.Parent = root
	root.Anchored = false
	model.Parent = character
	held[p] = { find = find, model = model }
	p:SetAttribute("Carrying", S:Kind(find).name)
	S.motion:Play(p, "carry")
end
-- Puts a find into the pen of a player from wherever they stand. A full pen keeps
-- the better ones and sells the rest. False if nothing could be saved.
function S:Stow(p: Player, find: any): boolean
	if S.cfg.growSeconds > 0 then
		find.born = find.born or os.time()
	end
	local spare: any, fresh = nil, false
	local ok = S.save:Update(p, function(d)
		local list = S.rules.read(d.pen)
		d.found = d.found or {}
		local key = tostring(find.kind)
		fresh = not d.found[key]
		d.found[key] = true
		local _, out = S.rules.put(S.cfg.kinds, list, space(d), find)
		d.pen = S.rules.write(list)
		spare = out
		return true
	end)
	if not ok then
		return false
	end
	if spare then
		-- What does not fit pays one minute of its income.
		local coins = S.rules.value(S.cfg.kinds, spare) * 60
		S.money:Earn(p, "Coins", coins)
		S.Sold:Fire(p, coins)
	end
	draw(p)
	publish(p)
	S.Placed:Fire(p, find, fresh)
	return true
end
local function place(p: Player)
	local have = held[p]
	if have and S:Stow(p, have.find) then
		S:Drop(p)
	end
end
function S:Young(p: Player): boolean
	local d = profile(p)
	for _, find in if d then S.rules.read(d.pen) else {} do
		if grown(p, find) < 1 then
			return true
		end
	end
	return false
end
-- Everything in the pen is grown at once.
function S:Ripen(p: Player): boolean
	local ok = S.save:Update(p, function(d)
		local list, any = S.rules.read(d.pen), false
		for _, find in list do
			if grown(p, find) < 1 then
				find.born, any = nil, true
			end
		end
		d.pen = S.rules.write(list)
		return any
	end)
	if ok then
		draw(p)
		publish(p)
	end
	return ok
end
local function expand(p: Player)
	local d = profile(p)
	local slots = d and slotsOf(d)
	local price = slots and S.rules.price(S.cfg, slots)
	if price and S.money:Buy(p, "Coins", price, function(draft)
		if slotsOf(draft) ~= slots then
			return false
		end
		draft.slots = slots + 1
		return true
	end) then
		draw(p)
		S.Grew:Fire(p)
	end
end

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["economy/collection"]
	local hud = ctx.shared["ui/hud"]
	S.short = if hud then hud.short else tostring
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.zones = ctx.systems["world/triggers"]
	S.models = ctx.systems["world/models"]
	S.motion = ctx.systems["player/motion"]
	S.style = ctx.systems["ui/style"]
	local signal = ctx.shared["core/signal"]
	S.Placed, S.Sold, S.Grew, S.Away = signal.new(), signal.new(), signal.new(), signal.new()
	S.Drawn = signal.new()
	local map = workspace:WaitForChild("Map")
	for _, room in ctx.world.rooms do
		if room.area and room.area.role == "pen" then
			local pen: Pen = { id = room.id, map = map:WaitForChild(room.id), owner = nil, shown = {} }
			table.insert(pens, pen)
			local function mine(act: (Player) -> ())
				return function(p: Player)
					if pen.owner == p then
						act(p)
					end
				end
			end
			S.zones:Prompt(part(pen, "Drop"), "Place", mine(place), 14, 0)
			S.zones:Prompt(part(pen, "More"), "New place", mine(expand), 9, 0.3)
		end
	end
	assert(#pens > 0, "A collection needs an area with the role pen")
	S.save.Ready:Connect(function(p: Player)
		claim(p)
		S.save:Update(p, function(d)
			local out, list = S.rules.read(d.out), S.rules.read(d.pen)
			for _, find in out do
				table.insert(list, find)
			end
			d.out, d.pen = nil, S.rules.write(list)
			return #out > 0
		end)
		local d = profile(p)
		if d and d.seen and d.pen then
			local coins = S.rules.away(cfg, rate(d), os.time() - d.seen)
			if coins > 0 and S.money:Earn(p, "Coins", coins) then
				S.Away:Fire(p, coins)
			end
		end
		draw(p)
		publish(p)
	end)
	Players.PlayerRemoving:Connect(release)
end
-- Whether a find in this pen just reached its next size.
local function changed(p: Player): boolean
	local pen, d = own[p], profile(p)
	for i, find in if pen and d and S.cfg.growSeconds > 0 then S.rules.read(d.pen) else {} do
		local _, look = S.rules.age(grown(p, find))
		local shown = (pen :: Pen).shown[i]
		if shown and shown:GetAttribute("Tag") ~= `{find.kind}{find.coat or ""}{look}` then
			return true
		end
	end
	return false
end
function S:Start()
	local beat = 0
	while true do
		task.wait(1)
		beat += 1
		for _, p in Players:GetPlayers() do
			if not own[p] then
				claim(p)
				draw(p)
			end
			if beat % 3 == 0 and changed(p) then
				draw(p)
			end
			if beat % 3 == 0 and S.cfg.growSeconds > 0 then
				publish(p)
			end
			local now = S:Rate(p)
			if now > 0 then
				S.money:Earn(p, "Coins", now)
			end
			if beat % 15 == 0 then
				S.save:Update(p, function(d)
					d.seen = os.time()
					return true
				end)
			end
		end
	end
end
return S
