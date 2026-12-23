--!strict
-- Finds breathe and look around, and a book shows what is still missing.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local player = Players.LocalPlayer
local S = {} :: any
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["economy/collection"]
	S.models = ctx.systems["world/models"]
	S.style = ctx.systems["ui/style"]
	S.dock = ctx.systems["ui/dock"]
	S.zones = ctx.world.site.zones or {}
end
local function fill(body: ScrollingFrame, window: any)
	local dock = S.dock
	local found: { [string]: boolean } = {}
	for key in tostring(player:GetAttribute("FoundList") or ""):gmatch("%d+") do
		found[key] = true
	end
	window.head.Text = S.style:Words(`Collection {player:GetAttribute("Found") or 0} of {#S.cfg.kinds}`)
	local layout = Instance.new("UIGridLayout")
	layout.CellSize = UDim2.new(0.25, -8, 0, 118)
	layout.CellPadding = UDim2.fromOffset(8, 8)
	layout.SortOrder = Enum.SortOrder.LayoutOrder
	layout.Parent = body
	local colors = S.style.colors
	for i, kind in S.cfg.kinds do
		local known = found[tostring(i)] == true
		local tier = S.rules.tiers[kind.tier]
		local tone = Color3.fromHex(tier.color)
		local cell = dock:Card(body, UDim2.fromScale(1, 1), if known then colors.panel:Lerp(tone, 0.28) else colors.panel:Lerp(colors.ink, 0.07))
		cell.Name = "Kind" .. i
		cell.LayoutOrder = i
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
		dock:Label(cell, "body", if known then kind.name else "???", UDim2.new(1, -8, 0, 20), UDim2.new(0, 4, 1, -40), 14)
		dock:Label(cell, "soft", tier.name, UDim2.new(1, -8, 0, 16), UDim2.new(0, 4, 1, -20), 12)
	end
end
function S:Start()
	local window = S.dock:Window({ id = "Collection", label = "Book", icon = "book", order = 2, fill = fill })
	player:GetAttributeChangedSignal("Found"):Connect(function()
		window:Badge("!")
		window:Refresh()
	end)
	S.dock.Opened.Event:Connect(function(id)
		if id == "Collection" then
			window:Badge(nil)
		end
	end)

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
	while true do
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
