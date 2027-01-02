--!strict
local Players = game:GetService("Players")
local player = Players.LocalPlayer
local S = {} :: any
local window: any = nil
local mine: { [string]: boolean } = {}
local function fill(body: ScrollingFrame)
	local dock, style = S.dock, S.style
	local grid = Instance.new("UIGridLayout")
	grid.CellSize = UDim2.fromOffset(112, 104)
	grid.CellPadding = UDim2.fromOffset(8, 8)
	grid.SortOrder = Enum.SortOrder.LayoutOrder
	grid.Parent = body
	for i, e in S.cfg.emotes do
		local b = Instance.new("TextButton")
		b.Name = e.key
		b.LayoutOrder = i
		b.Text = ""
		local locked = e.price > 0 and not mine[e.key]
		style:Button(b, not locked)
		local face: any = (b :: any):FindFirstChild("Face") or b
		local view = S.icons:Make(face, if locked then "lock" else e.icon, {})
		view.Size = UDim2.fromOffset(60, 60)
		view.Position = UDim2.new(0.5, -30, 0, 2)
		dock:Label(face, "value", if locked then S.short(e.price) else e.name, UDim2.new(1, -8, 0, 22), UDim2.new(0, 4, 1, -30), 16)
		b.Activated:Connect(function()
			S.net:Ask(if locked then "emotebuy" else "emote", { key = e.key }, function(ok)
				if not ok then
					style:Act("deny", b)
					style:Shake(b)
				elseif not locked then
					window:Close()
				end
			end)
		end)
		b.Parent = body
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.net = ctx.systems["core/net"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	S.icons = ctx.systems["ui/icon"]
	ctx.shared["player/emotes"].add(ctx.shared["player/motion"].motions, cfg.emotes)
	local hud = ctx.shared["ui/hud"]
	S.short = if hud and hud.short then hud.short else tostring
	S.net.Message:Connect(function(topic, d)
		if topic == "emotes" then
			mine = d
			if window then
				window:Refresh()
			end
		end
	end)
end
function S:Start()
	window = S.dock:Window({ id = "Emotes", label = S.cfg.label, title = S.cfg.label, icon = "heart", order = 12, high = 380, fill = fill })
	local gui = Instance.new("ScreenGui")
	gui.Name = "DanceAlong"
	gui.ResetOnSpawn = false
	local b = Instance.new("TextButton")
	b.Name = "Join"
	b.AnchorPoint = Vector2.new(0.5, 1)
	b.Position = UDim2.new(0.5, 0, 1, -130)
	b.Size = UDim2.fromOffset(180, 42)
	b.Text = S.cfg.join
	b.TextSize = 18
	b.Visible = false
	S.style:Button(b, true)
	b.Activated:Connect(function()
		S.net:Request("emotejoin", {})
	end)
	b.Parent = gui
	gui.Parent = player:WaitForChild("PlayerGui")
	while true do
		task.wait(0.3)
		local near = false
		local root = player.Character and player.Character.PrimaryPart
		if root and not player:GetAttribute("Emote") then
			for _, q in Players:GetPlayers() do
				local other = q.Character and q.Character.PrimaryPart
				if q ~= player and other and q:GetAttribute("Emote") and (other.Position - root.Position).Magnitude < S.cfg.near then
					near = true
				end
			end
		end
		b.Visible = near
	end
end
return S
