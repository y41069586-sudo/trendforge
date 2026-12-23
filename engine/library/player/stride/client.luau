--!strict
-- Tiles of a stage sink and ring under the feet, and the view widens with speed.
local TweenService = game:GetService("TweenService")
local RunService = game:GetService("RunService")
local GuiService = game:GetService("GuiService")
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
type Tile = { part: BasePart, home: CFrame, order: number }
local cell = 24
local tiles: { [string]: { Tile } } = {}
local down: { [Tile]: boolean } = {}

local function key(x: number, z: number): string
	return math.floor(x / cell) .. "/" .. math.floor(z / cell)
end
local function learn(model: Instance)
	for _, part in model:GetChildren() do
		local row, side = part.Name:match("^Step(%d+)_Key(%d)$")
		if row and part:IsA("BasePart") then
			local tile = { part = part, home = part.CFrame, order = (tonumber(row) :: number) * 3 + (tonumber(side) :: number) }
			-- Long tiles reach into neighbours, so they are listed there as well.
			local seen: { [string]: boolean } = {}
			local half = part.Size.Z / 2
			for _, z in { -half, 0, half } do
				local at = part.CFrame * Vector3.new(0, 0, z)
				local k = key(at.X, at.Z)
				if not seen[k] then
					seen[k] = true
					tiles[k] = tiles[k] or {}
					table.insert(tiles[k], tile)
				end
			end
		end
	end
end
local function move(tile: Tile, depth: number, seconds: number)
	TweenService:Create(tile.part, TweenInfo.new(seconds, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), {
		CFrame = tile.home * CFrame.new(0, -depth, 0),
	}):Play()
end
local function press(tile: Tile)
	down[tile] = true
	move(tile, 0.4, 0.05)
	if S.cfg.tune and S.feel then
		S.feel:Note(S.rules.note(tile.order), 0.32)
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/stride"]
	S.feel = ctx.systems["fx/feel"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	S.net = ctx.systems["core/net"]
	local hud = ctx.shared["ui/hud"]
	S.short = if hud then hud.short else tostring
end
-- Every stage with what it needs and pays. Open ones are one press away.
local function fill(body: ScrollingFrame, window: any)
	local dock = S.dock
	dock:List(body)
	local next = tonumber(player:GetAttribute("Stage")) or 1
	local word = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge"):GetAttribute("PowerName") or "Speed"
	local function go(row: Frame, stage: number)
		local button: TextButton
		button = dock:Act(row, "Go", stage == next, function()
			S.net:Ask("travel", { stage = stage }, function(ok)
				if not button.Parent then
					return
				end
				S.style:Act(if ok then "tap" else "deny", button)
				if ok then
					window:Close()
				else
					S.style:Shake(button)
				end
			end)
		end)
		button:SetAttribute("Act", "none")
	end
	go(dock:Row(body, { order = 0, title = "Start", about = "Training and shop", icon = "home" }), 0)
	for i, stage in S.cfg.stages do
		local row = dock:Row(body, {
			order = i,
			title = `Stage {i}`,
			about = if i < next
				then `Done. Pays {S.short(stage.coins)} Coins`
				else `{word} {S.short(stage.need)}, pays {S.short(stage.coins)} Coins`,
			icon = if i < next then "star" else "shoe",
		})
		if i <= next then
			go(row, i)
		end
	end
end
function S:Start()
	local map = workspace:WaitForChild("Map")
	for _, stage in S.cfg.stages do
		learn(map:WaitForChild(stage.route))
	end
	S.dock:Window({ id = "Stages", label = "Stages", icon = "shoe", order = 2, fill = fill })
	local wide = 0
	while true do
		RunService.Heartbeat:Wait()
		local character = player.Character
		local root = character and character:FindFirstChild("HumanoidRootPart")
		local h = character and character:FindFirstChildOfClass("Humanoid")
		if not root or not root:IsA("BasePart") or not h then
			continue
		end
		local on: { [Tile]: boolean } = {}
		if h.FloorMaterial ~= Enum.Material.Air then
			for _, tile in tiles[key(root.Position.X, root.Position.Z)] or {} do
				local at = tile.home:PointToObjectSpace(root.Position)
				local size = tile.part.Size
				if math.abs(at.X) <= size.X / 2 and math.abs(at.Z) <= size.Z / 2 and at.Y > 0 and at.Y < 7 then
					on[tile] = true
					if not down[tile] then
						press(tile)
					end
				end
			end
		end
		for tile in down do
			if not on[tile] then
				down[tile] = nil
				move(tile, 0, 0.22)
			end
		end
		-- Speed is felt when the edges of the picture rush by.
		local camera = workspace.CurrentCamera
		if S.feel and camera and not GuiService.ReducedMotionEnabled then
			local speed = (root.AssemblyLinearVelocity * Vector3.new(1, 0, 1)).Magnitude
			local goal = math.clamp((speed - 20) * 0.4, 0, 22)
			wide += (goal - wide) * 0.06
			S.feel:Widen(wide)
		end
	end
end
return S
