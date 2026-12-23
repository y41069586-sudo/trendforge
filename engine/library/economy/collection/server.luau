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
local function rate(d: any): number
	return S.rules.rate(S.cfg.kinds, S.rules.read(d.pen), count(d.found), S.cfg.bonus)
end
function S:Rate(p: Player): number
	local d = profile(p)
	return if d then rate(d) else 0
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
	return d ~= nil and #S.rules.read(d.pen) >= slotsOf(d)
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
		p:SetAttribute("Rate", rate(d))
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
		local tag = if find then find.kind .. (find.coat or "") else ""
		local old = pen.shown[i]
		if old and old:GetAttribute("Tag") ~= tag then
			old:Destroy()
			pen.shown[i] = nil :: any
		end
		if find and not pen.shown[i] then
			local kind = S.cfg.kinds[find.kind]
			-- Rare finds tower over the others, so a pen shows its worth from afar.
			local grown = 1 + (kind.tier - 1) * 0.22
			local model = S.models:Make(kind.model, { coat = find.coat, loose = true, scale = grown })
			model.Name = "Find"
			model:SetAttribute("Tag", tag)
			model:SetAttribute("Seed", i)
			model:PivotTo(plate.CFrame.Rotation * CFrame.new() + plate.Position + Vector3.new(0, plate.Size.Y / 2, 0))
			local tier = S.rules.tiers[kind.tier]
			local board = Instance.new("BillboardGui")
			board.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
			board.Name = "Tag"
			board.Size = UDim2.fromScale(7, 2)
			board.StudsOffset = Vector3.new(0, 7 * grown, 0)
			board.MaxDistance = 90 + kind.tier * 20
			local text = Instance.new("TextLabel")
			text.Size = UDim2.fromScale(1, 1)
			text.BackgroundTransparency = 1
			S.style:Sign(text)
			text.TextScaled = true
			text.TextColor3 = Color3.fromHex(tier.color)
			text.TextStrokeTransparency = 0
			text.Text = `{if find.coat then find.coat .. " " else ""}{kind.name}\n+{S.short(S.rules.value(S.cfg.kinds, find))}/s`
			text.Parent = board
			board.Adornee = model.PrimaryPart
			board.Parent = model
			model.Parent = pen.map
			pen.shown[i] = model
		end
	end
	local price = S.rules.price(S.cfg, slots)
	local more = part(pen, "More")
	if more then
		more.Transparency = if price then 0 else 1
		label(part(pen, "MoreSign"), if price then `New place\n${S.short(price)}` else "Pen complete")
	end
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
local function place(p: Player)
	local have = held[p]
	if not have then
		return
	end
	local find = have.find
	local spare: any, fresh = nil, false
	local ok = S.save:Update(p, function(d)
		local list = S.rules.read(d.pen)
		d.found = d.found or {}
		local key = tostring(find.kind)
		fresh = not d.found[key]
		d.found[key] = true
		local _, out = S.rules.put(S.cfg.kinds, list, slotsOf(d), find)
		d.pen = S.rules.write(list)
		spare = out
		return true
	end)
	if not ok then
		return
	end
	S:Drop(p)
	if spare then
		-- What does not fit pays one minute of its income.
		local coins = S.rules.value(S.cfg.kinds, spare) * 60
		S.money:Earn(p, "Coins", coins)
		S.Sold:Fire(p, coins)
	end
	draw(p)
	publish(p)
	S.Placed:Fire(p, find, fresh)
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
