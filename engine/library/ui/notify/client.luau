--!strict
local TweenService = game:GetService("TweenService")
local player = game:GetService("Players").LocalPlayer
local function screen(name: string): ScreenGui
	local gui = Instance.new("ScreenGui")
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.Name = name
	gui.ResetOnSpawn = false
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui.Parent = player:WaitForChild("PlayerGui")
	return gui
end
-- Notices sit below the goal card, chapters fill the middle, spoken lines stay low.
local spots: { [string]: { y: number, wide: number, high: number, size: number } } = {
	chapter = { y = 0.4, wide = 0.7, high = 0.16, size = 44 },
	subtitle = { y = 0.76, wide = 0.6, high = 0.11, size = 20 },
	-- Narrow enough to stay beside the plate of a run on a phone.
	-- Whoever looks through a pane keeps it free: such words hang at the upper edge.
	above = { y = 0.03, wide = 0.36, high = 0.1, size = 18 },
	info = { y = 0.27, wide = 0.36, high = 0.1, size = 18 },
}
local S = {} :: any
local function label(gui: ScreenGui, style: string, text: string): Frame
	local spot = spots[style] or spots.info
	local plate = Instance.new("Frame")
	plate.Name = "Plate"
	plate.AnchorPoint = Vector2.new(0.5, 0)
	plate.Position = UDim2.fromScale(0.5, spot.y + 0.03)
	plate.Size = UDim2.fromScale(spot.wide, spot.high)
	S.style:Panel(plate, "main")
	plate.BackgroundTransparency = if style == "chapter" then 0.45 else 1 - S.style.cfg.solid * 0.9
	-- As wide as its words, a long empty plate only hides the view.
	local limit = Instance.new("UISizeConstraint")
	limit.MaxSize = Vector2.new(math.max(180, 48 + (utf8.len(text) :: number) * spot.size * 0.62), math.max(spot.size * 2.1, 54) + (if style == "chapter" then 40 else 12))
	-- Long words need two or three lines on a phone.
	limit.MinSize = Vector2.new(160, if utf8.len(text) :: number > 34 then 54 else 30)
	limit.Parent = plate
	local l = Instance.new("TextLabel")
	l.Name = "Words"
	l.Position = UDim2.fromOffset(14, 5)
	l.Size = UDim2.new(1, -28, 1, -10)
	l.BackgroundTransparency = 1
	S.style:Text(l, if style == "chapter" then "title" else "body")
	l.TextWrapped = true
	l.TextScaled = true
	local cap = Instance.new("UITextSizeConstraint")
	cap.MaxTextSize = spot.size
	cap.MinTextSize = 12
	cap.Parent = l
	l.Text = text
	l.Parent = plate
	plate.Parent = gui
	local info = TweenInfo.new(0.22, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
	TweenService:Create(plate, info, {
		Position = UDim2.fromScale(0.5, spot.y),
	}):Play()
	S.style:Fade(plate, true, 0.22)
	return plate
end
local queue: { any } = {}
local busy = false
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["ui/notify"]
	S.style = ctx.systems["ui/style"]
	ctx.systems["core/net"].Message:Connect(function(topic, d)
		if topic == "notice" then
			S:Show(d.text, d.style)
		end
	end)
end
function S:Show(text: string, style: string)
	S.rules.push(queue, { text = text, style = style }, S.cfg.capacity)
	if busy then
		return
	end
	busy = true
	task.spawn(function()
		local gui = screen("Notifications")
		while #queue > 0 do
			local msg = table.remove(queue, 1)
			local l = label(gui, msg.style, msg.text)
			task.wait(S.cfg.seconds)
			S.style:Fade(l, false, 0.18)
			task.wait(0.2)
			l:Destroy()
		end
		gui:Destroy()
		busy = false
	end)
end
return S
