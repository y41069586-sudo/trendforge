--!strict
-- Finds breathe and look around, and a book shows what is still missing.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local player = Players.LocalPlayer
local S = {} :: any
local ink = Color3.fromRGB(16, 19, 23)
local paper = Color3.fromRGB(240, 243, 246)

local function corner(node: Instance, r: number)
	local c = Instance.new("UICorner")
	c.CornerRadius = UDim.new(0, r)
	c.Parent = node
end
local function words(parent: Instance, text: string, size: UDim2, at: UDim2, max: number, color: Color3): TextLabel
	local l = Instance.new("TextLabel")
	l.Size = size
	l.Position = at
	l.BackgroundTransparency = 1
	l.Font = Enum.Font.GothamBlack
	l.TextColor3 = color
	l.TextScaled = true
	l.Text = text
	local cap = Instance.new("UITextSizeConstraint")
	cap.MinTextSize = 9
	cap.MaxTextSize = max
	cap.Parent = l
	l.Parent = parent
	return l
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["economy/collection"]
	S.models = ctx.systems["world/models"]
	S.zones = ctx.world.site.zones or {}
end
local function book(gui: ScreenGui): (Frame, () -> ())
	local frame = Instance.new("Frame")
	frame.Name = "Book"
	frame.AnchorPoint = Vector2.new(0.5, 0.5)
	frame.Position = UDim2.fromScale(0.5, 0.56)
	frame.Size = UDim2.fromScale(0.72, 0.74)
	frame.BackgroundColor3 = ink
	frame.BackgroundTransparency = 0.04
	frame.BorderSizePixel = 0
	frame.ZIndex = 5
	frame.Visible = false
	corner(frame, 12)
	local limit = Instance.new("UISizeConstraint")
	limit.MaxSize = Vector2.new(760, 520)
	limit.Parent = frame
	local title = words(frame, "Collection", UDim2.new(1, -90, 0, 34), UDim2.fromOffset(18, 10), 24, paper)
	title.Name = "Title"
	title.TextXAlignment = Enum.TextXAlignment.Left
	local grid = Instance.new("ScrollingFrame")
	grid.Name = "Grid"
	grid.Size = UDim2.new(1, -28, 1, -62)
	grid.Position = UDim2.fromOffset(14, 52)
	grid.BackgroundTransparency = 1
	grid.BorderSizePixel = 0
	grid.ScrollBarThickness = 6
	grid.AutomaticCanvasSize = Enum.AutomaticSize.Y
	grid.CanvasSize = UDim2.new()
	grid.ClipsDescendants = true
	local layout = Instance.new("UIGridLayout")
	layout.CellSize = UDim2.new(0.25, -8, 0, 118)
	layout.CellPadding = UDim2.fromOffset(8, 8)
	layout.SortOrder = Enum.SortOrder.LayoutOrder
	layout.Parent = grid
	grid.Parent = frame
	frame.Parent = gui
	local filled = false
	return frame,
		function()
			local found: { [string]: boolean } = {}
			for key in tostring(player:GetAttribute("FoundList") or ""):gmatch("%d+") do
				found[key] = true
			end
			title.Text = `Collection {player:GetAttribute("Found") or 0} of {#S.cfg.kinds}`
			if filled then
				grid:ClearAllChildren()
				layout = layout:Clone()
				layout.Parent = grid
			end
			filled = true
			for i, kind in S.cfg.kinds do
				local known = found[tostring(i)] == true
				local cell = Instance.new("Frame")
				cell.Name = "Kind" .. i
				cell.LayoutOrder = i
				cell.BackgroundColor3 = if known then Color3.fromRGB(38, 45, 54) else Color3.fromRGB(26, 31, 37)
				cell.BorderSizePixel = 0
				corner(cell, 8)
				local tier = S.rules.tiers[kind.tier]
				if known then
					-- A picture made from the model itself, nothing is uploaded.
					local view = Instance.new("ViewportFrame")
					view.Size = UDim2.new(1, 0, 1, -42)
					view.BackgroundTransparency = 1
					view.Ambient = Color3.fromRGB(190, 195, 205)
					local camera = Instance.new("Camera")
					camera.CFrame = CFrame.lookAt(Vector3.new(4, 4.4, -8.5), Vector3.new(0, 2.1, 0))
					camera.FieldOfView = 42
					camera.Parent = view
					view.CurrentCamera = camera
					S.models:Make(kind.model).Parent = view
					view.Parent = cell
				end
				words(cell, if known then kind.name else "???", UDim2.new(1, -8, 0, 20), UDim2.new(0, 4, 1, -40), 14, paper)
				words(cell, tier.name, UDim2.new(1, -8, 0, 16), UDim2.new(0, 4, 1, -20), 12, Color3.fromHex(tier.color))
				cell.Parent = grid
			end
		end
end
function S:Start()
	local gui = Instance.new("ScreenGui")
	gui.Name = "Collection"
	gui.ResetOnSpawn = false
	gui.DisplayOrder = 8
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui.Parent = player:WaitForChild("PlayerGui")
	local open = Instance.new("TextButton")
	open.Name = "Open"
	open.AnchorPoint = Vector2.new(1, 0)
	open.Position = UDim2.new(1, -12, 0, 8)
	open.Size = UDim2.fromOffset(136, 40)
	open.BackgroundColor3 = ink
	open.BackgroundTransparency = 0.12
	open.BorderSizePixel = 0
	open.Font = Enum.Font.GothamBold
	open.TextSize = 14
	open.TextColor3 = paper
	corner(open, 8)
	open.Parent = gui
	local frame, fill = book(gui)
	local close = Instance.new("TextButton")
	close.Name = "Close"
	close.AnchorPoint = Vector2.new(1, 0)
	close.Position = UDim2.new(1, -12, 0, 10)
	close.Size = UDim2.fromOffset(64, 34)
	close.BackgroundColor3 = Color3.fromRGB(52, 60, 70)
	close.BorderSizePixel = 0
	close.Font = Enum.Font.GothamBold
	close.TextSize = 14
	close.TextColor3 = paper
	close.Text = "Close"
	close.ZIndex = 6
	corner(close, 8)
	close.Parent = frame
	open.Activated:Connect(function()
		frame.Visible = not frame.Visible
		if frame.Visible then
			fill()
		end
	end)
	close.Activated:Connect(function()
		frame.Visible = false
	end)
	local function count()
		open.Text = `Collection {player:GetAttribute("Found") or 0}/{#S.cfg.kinds}`
	end
	count()
	player:GetAttributeChangedSignal("Found"):Connect(count)

	-- Only finds close to the camera move, at a rate phones can keep up with.
	local near: { { root: BasePart, home: CFrame, seed: number } } = {}
	local passed = 0
	RunService.Heartbeat:Connect(function(dt)
		passed += dt
		if passed < 1 / 24 then
			return
		end
		passed = 0
		local now = os.clock()
		for _, f in near do
			if f.root.Parent then
				local t = now * 1.6 + f.seed * 1.7
				local hop = math.max(0, math.sin(t * 1.9)) ^ 3 * 0.9
				local turn = math.sin(t * 0.43) * 0.6
				f.root.CFrame = f.home * CFrame.new(0, hop, 0) * CFrame.Angles(math.sin(t * 1.9) * 0.05, turn, math.sin(t) * 0.05)
			end
		end
	end)
	local map = workspace:WaitForChild("Map")
	local homes: { [Model]: CFrame } = setmetatable({}, { __mode = "k" }) :: any
	while gui.Parent do
		local camera = workspace.CurrentCamera
		local list = {}
		for _, pen in if camera then map:GetChildren() else {} do
			for _, m in pen:GetChildren() do
				local root = if m:IsA("Model") and m.Name == "Find" then m.PrimaryPart else nil
				if root then
					homes[m :: Model] = homes[m :: Model] or root.CFrame
					if (root.Position - (camera :: Camera).CFrame.Position).Magnitude < 130 then
						table.insert(list, { root = root, home = homes[m :: Model], seed = m:GetAttribute("Seed") or 1 })
					end
				end
			end
		end
		near = list
		task.wait(1)
	end
end
return S
