--!strict
-- Puts clothes over an avatar and takes them off again.
local Players = game:GetService("Players")
local S = {} :: any
local worn: { [Player]: string } = {}

local function first(character: Model, names: { string }): BasePart?
	for _, name in names do
		local part = character:FindFirstChild(name)
		if part and part:IsA("BasePart") then
			return part
		end
	end
	return nil
end
local function off(character: Model)
	local old = character:FindFirstChild("Outfit")
	if old then
		old:Destroy()
	end
	for _, thing in character:GetDescendants() do
		if thing:IsA("BasePart") and thing:GetAttribute("BeforeOutfit") ~= nil then
			thing.Transparency = thing:GetAttribute("BeforeOutfit") :: number
			thing:SetAttribute("BeforeOutfit", nil)
		end
	end
end
local function weld(part: BasePart, to: BasePart)
	local w = Instance.new("WeldConstraint")
	w.Part0, w.Part1 = to, part
	w.Parent = part
end
local function light(part: BasePart)
	part.Anchored = false
	part.CanCollide, part.CanQuery, part.CanTouch = false, false, false
	part.Massless = true
end
local function dress(character: Model, outfit: any)
	off(character)
	local folder = Instance.new("Model")
	folder.Name = "Outfit"
	local function skin(names: { string }, color: string, more: number)
		if color == "" then
			return
		end
		for _, name in names do
			local part = character:FindFirstChild(name)
			if part and part:IsA("BasePart") then
				-- The same shape, a little larger, fits every avatar.
				local own = part:Clone()
				own:ClearAllChildren()
				own.Name = "Cloth"
				own:SetAttribute("Of", name)
				if own:IsA("MeshPart") then
					own.TextureID = ""
				end
				own.Color = Color3.fromHex(color)
				own.Material = Enum.Material.Fabric
				own.Transparency = 0
				own.Size = part.Size + Vector3.new(more, more * 0.4, more)
				own.CFrame = part.CFrame
				light(own)
				weld(own, part)
				own.Parent = folder
			end
		end
	end
	skin(S.rules.top, outfit.top, 0.09)
	skin(S.rules.bottom, outfit.bottom, 0.07)
	skin(S.rules.shoes, outfit.shoes, 0.12)
	skin(S.rules.gloves, outfit.gloves, 0.08)
	if outfit.bald then
		for _, thing in character:GetChildren() do
			local handle = thing:IsA("Accessory") and thing:FindFirstChild("Handle")
			if handle and handle:IsA("BasePart") and handle:FindFirstChild("HatAttachment") then
				handle:SetAttribute("BeforeOutfit", handle.Transparency)
				handle.Transparency = 1
			end
		end
	end
	for _, piece in outfit.pieces do
		local part = first(character, S.rules.places[piece.on] or {})
		if part then
			local model = S.models:Make(piece.model, { plain = true, scale = S.rules.fit(piece.on, { part.Size.X, part.Size.Y, part.Size.Z }) })
			model:PivotTo(part.CFrame)
			for _, own in model:GetDescendants() do
				if own:IsA("BasePart") then
					light(own)
					weld(own, part)
				end
			end
			model.Parent = folder
		end
	end
	folder.Parent = character
end
function S:Now(p: Player): string?
	return worn[p]
end
-- "off" brings back what they came in.
function S:Wear(p: Player, name: string)
	local outfit = S.rules.find(S.cfg.outfits, name)
	assert(outfit or name == "off", "No outfit " .. name)
	worn[p] = if outfit then name else nil
	p:SetAttribute("Outfit", worn[p])
	local character = p.Character
	if character then
		if outfit then
			dress(character, outfit)
		else
			off(character)
		end
	end
	S.Worn:Fire(p, name)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/outfit"]
	S.models = ctx.systems["world/models"]
	S.Worn = ctx.shared["core/signal"].new()
	local function watch(p: Player)
		p.CharacterAdded:Connect(function(character)
			local name = worn[p]
			if name then
				character:WaitForChild("Head", 10)
				task.wait(0.4)
				dress(character, S.rules.find(S.cfg.outfits, name))
			end
		end)
	end
	Players.PlayerAdded:Connect(watch)
	for _, p in Players:GetPlayers() do
		watch(p)
	end
	Players.PlayerRemoving:Connect(function(p)
		worn[p] = nil
	end)
end
return S
