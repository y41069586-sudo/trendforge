--!strict
-- What a hit took, and how much is left of things that are damaged.
local player = game:GetService("Players").LocalPlayer
local CollectionService = game:GetService("CollectionService")
local TweenService = game:GetService("TweenService")
local S = {} :: any
local bars: { [Instance]: any } = {}
local function number(data: any)
	local spot = Instance.new("Attachment")
	spot.WorldPosition = data.at + Vector3.new(math.random() * 2 - 1, 1, math.random() * 2 - 1)
	spot.Parent = workspace.Terrain
	local gui = Instance.new("BillboardGui")
	gui.Name = "Dealt"
	gui.Size = UDim2.fromOffset(120, 40)
	gui.AlwaysOnTop = true
	gui.Adornee = spot
	local text = Instance.new("TextLabel")
	text.Size = UDim2.fromScale(1, 1)
	text.BackgroundTransparency = 1
	S.style:Text(text, "value")
	text.Text = tostring(data.n) .. if data.crit then "!" else ""
	text.TextSize = if data.crit then 34 elseif data.fell then 30 else 24
	text.TextColor3 = if data.crit then S.style.colors.accent else S.style.colors.ink
	text.Parent = gui
	gui.Parent = player:WaitForChild("PlayerGui")
	if not S.style:Still() then
		TweenService:Create(gui, TweenInfo.new(0.7, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { StudsOffsetWorldSpace = Vector3.new(0, 3, 0) }):Play()
	end
	task.delay(0.75, function()
		gui:Destroy()
		spot:Destroy()
	end)
end
local function watch(model: Instance)
	local function draw()
		local now, most = model:GetAttribute("Health") :: number?, model:GetAttribute("MaxHealth") :: number?
		local bar = bars[model]
		if not now or not most or now <= 0 or now >= most or not model:IsA("Model") then
			if bar then
				bar.gui:Destroy()
				bars[model] = nil
			end
			return
		end
		if not bar then
			local gui = Instance.new("BillboardGui")
			gui.Name = "Left"
			gui.Size = UDim2.fromOffset(96, 12)
			gui.MaxDistance = 140
			gui.StudsOffsetWorldSpace = Vector3.new(0, model:GetExtentsSize().Y / 2 + 1.5, 0)
			local body = model.PrimaryPart or model:FindFirstChildWhichIsA("BasePart", true)
			if body then
				gui.Adornee = body
			end
			local back = Instance.new("Frame")
			back.Size = UDim2.fromScale(1, 1)
			S.style:Panel(back, "main")
			back.Parent = gui
			local fill = Instance.new("Frame")
			fill.Name = "Fill"
			fill.BorderSizePixel = 0
			fill.BackgroundColor3 = S.style.colors.accent
			fill.Parent = back
			gui.Parent = player:WaitForChild("PlayerGui")
			bar = { gui = gui, fill = fill }
			bars[model] = bar
		end
		bar.fill.Size = UDim2.fromScale(now / most, 1)
	end
	model:GetAttributeChangedSignal("Health"):Connect(draw)
	model.Destroying:Once(function()
		if bars[model] then
			bars[model].gui:Destroy()
			bars[model] = nil
		end
	end)
	draw()
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.style = ctx.systems["ui/style"]
	ctx.systems["core/net"].Message:Connect(function(topic, data)
		if topic == "dealt" then
			number(data)
		end
	end)
end
function S:Start()
	if S.cfg.bars then
		CollectionService:GetInstanceAddedSignal("RisebrickTarget"):Connect(watch)
		for _, model in CollectionService:GetTagged("RisebrickTarget") do
			watch(model)
		end
	end
end
return S
