--!strict
local S = {} :: any
local save: any
local inventory: any
local function publish(p: Player)
	local d = save:Get(p)
	local list = {}
	for key in (d and d.upgrades) or {} do
		table.insert(list, key)
	end
	table.sort(list)
	p:SetAttribute("Owned", table.concat(list, ","))
end
function S:Sell(p: Player, index: number): boolean
	local row = S.cfg.offers[index]
	if not row then
		return false
	end
	local ok = S.ctx.systems["economy/currency"]:Buy(p, "Coins", row.price, function(d)
		if row.kind == "item" then
			return inventory.rules.add(d, inventory.cfg, row.key, 1)
		end
		return S.ctx.shared["economy/shop"].upgrade(d, row.key)
	end)
	if ok then
		publish(p)
		S.Purchased:Fire(p, row.key)
	end
	return ok
end
function S:Init(cfg: any, ctx: any)
	S.cfg, S.ctx = cfg, ctx
	S.Purchased = ctx.shared["core/signal"].new()
	inventory = ctx.systems["player/inventory"]
	save = ctx.systems["core/save"]
	save.Ready:Connect(publish)
	ctx.systems["core/net"]:Bind("buy", { index = { kind = "integer", min = 1, max = 40 } }, function(p, data)
		return S:Sell(p, data.index)
	end, true)
end
-- The stall on the map, when there is one: goods lie on their cushions and can
-- be taken right there.
function S:Start()
	local map = workspace:FindFirstChild("Map")
	local board = map and map:FindFirstChild("Stall_P0", true)
	local zones = S.ctx.systems["world/triggers"]
	local models = S.ctx.shared["world/models"]
	if not board or not zones or not models then
		return
	end
	local place = board.Parent :: Instance
	local icons = S.ctx.shared["ui/icon"]
	local style = S.ctx.systems["ui/style"]
	local hud = S.ctx.shared["ui/hud"]
	local short: any = if hud then hud.short else tostring
	local accent = Color3.fromHex(style.cfg.accent)
	local fear = style.cfg.gloss == 0
	local lamp = place:FindFirstChild("Stall_P1")
	if lamp then
		local light = Instance.new("SpotLight")
		light.Name = "Glow"
		light.Face = Enum.NormalId.Bottom
		light.Angle = 120
		light.Range = 20
		light.Brightness = if fear then 3 else 1
		light.Color = (lamp :: BasePart).Color
		light.Shadows = fear
		light.Parent = lamp
	end
	for i, row in S.cfg.offers do
		local spot = place:FindFirstChild("Stall_P" .. i + 1)
		if not spot or not spot:IsA("BasePart") then
			break
		end
		local name = if row.icon ~= "" then row.icon else icons.face(row.label, row.about)
		local lines = icons.paint(icons.book[name] or icons.book.gift, accent:ToHex(), accent:Lerp(Color3.new(), 0.3):ToHex())
		local ware = models.build(lines, { scale = 0.42 })
		ware.Name = "Ware" .. i
		-- Everything looks at the customer, who stands where the board faces.
		local face = (board :: BasePart).CFrame.LookVector
		ware:PivotTo(CFrame.lookAt(spot.Position + Vector3.new(0, 0.25, 0), spot.Position + Vector3.new(face.X, 0.25, face.Z)))
		ware.Parent = place
		local tag = Instance.new("BillboardGui")
		tag.Name = "Price"
		tag.Size = UDim2.fromScale(2.5, 1)
		tag.StudsOffsetWorldSpace = Vector3.new(0, -1.5, 0)
		tag.MaxDistance = 34
		tag.Adornee = spot
		tag.Parent = spot
		local text = Instance.new("TextLabel")
		text.Size = UDim2.fromScale(1, 1)
		text.BackgroundTransparency = 1
		text.TextScaled = true
		text.Text = short(row.price)
		text.TextColor3 = if fear then Color3.fromRGB(226, 214, 184) else Color3.fromRGB(255, 226, 90)
		text.TextStrokeTransparency = 0.2
		style:Sign(text)
		text.Parent = tag
		zones:Prompt(spot, row.label .. ": " .. row.about, function(p: Player)
			S:Sell(p, i)
		end, 7, if fear then 0.8 else 0.3)
	end
end
return S
