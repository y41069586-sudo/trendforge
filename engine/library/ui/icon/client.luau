--!strict
local TweenService = game:GetService("TweenService")
local S = {} :: any
function S:Init(cfg: any, ctx: any)
	S.rules = ctx.shared["ui/icon"]
	S.models = ctx.shared["world/models"]
	S.style = ctx.systems["ui/style"]
	S.own = {}
	for _, picture in cfg.own do
		S.own[picture.name] = picture.lines
	end
end
function S:Lines(name: string): { string }
	return S.own[name] or S.rules.book[name] or S.rules.book[S.rules.guess(name)]
end
local function eye(view: ViewportFrame)
	local camera = Instance.new("Camera")
	camera.FieldOfView = 30
	camera.CFrame = CFrame.lookAt(Vector3.new(3.2, 4.4, -9.6), Vector3.new(0, 1.95, 0))
	camera.Parent = view
	view.CurrentCamera = camera
end
function S:Make(parent: Instance, name: string, options: any?): ViewportFrame
	local o = options or {}
	local main: Color3 = o.color or S.style.colors.accent
	local view = Instance.new("ViewportFrame")
	view.Name = "Icon"
	view.BackgroundTransparency = 1
	view.Active = false
	-- The same picture is bright in a toy shop and barely lit in the dark.
	local dim = S.style.cfg.gloss == 0
	view.Ambient = if dim then Color3.fromRGB(74, 74, 80) else Color3.fromRGB(176, 178, 188)
	view.LightColor = if dim then Color3.fromRGB(150, 142, 126) else Color3.fromRGB(255, 252, 244)
	view.LightDirection = Vector3.new(0.6, -1, 0.9)
	eye(view)
	local dark: Color3 = o.second or main:Lerp(Color3.new(0, 0, 0), 0.3)
	local model = S.models.build(S.rules.paint(S:Lines(name), main:ToHex(), dark:ToHex()))
	if dim then
		-- Colour drains out of things in the dark.
		for _, part in model:GetChildren() do
			if part:IsA("BasePart") then
				local c = part.Color
				local grey = c.R * 0.3 + c.G * 0.59 + c.B * 0.11
				part.Color = c:Lerp(Color3.new(grey, grey * 0.96, grey * 0.9), 0.6)
			end
		end
	end
	local rim: number = if o.rim ~= nil then o.rim elseif S.style.cfg.outline >= 3 then 0.12 else 0
	if rim > 0 then
		-- The same picture in black and a little thicker lies behind: a drawn
		-- line around it, as on a sticker. The caller moves both as one.
		local back = Instance.new("ViewportFrame")
		back.Name = "Icon"
		back.BackgroundTransparency = 1
		back.Active = false
		back.Ambient = Color3.new()
		back.LightColor = Color3.new()
		eye(back)
		local shadow = model:Clone()
		for _, part in shadow:GetChildren() do
			if part:IsA("BasePart") then
				part.Size += Vector3.one * rim * 2
				part.Material = Enum.Material.SmoothPlastic
				part.Color = Color3.new()
			end
		end
		shadow.Parent = back
		view.Name = "Front"
		view.Size = UDim2.fromScale(1, 1)
		model.Parent = view
		view.Parent = back
		back.Parent = parent
		return back
	end
	model.Parent = view
	view.Parent = parent
	return view
end
-- A short wiggle, for things that want to be looked at.
function S:Wiggle(view: GuiObject)
	if S.style.cfg.motion < 0.45 or S.style:Still() then
		return
	end
	view.Rotation = -7
	TweenService:Create(view, TweenInfo.new(0.45, Enum.EasingStyle.Elastic, Enum.EasingDirection.Out), { Rotation = 0 }):Play()
end
return S
