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
	info = { y = 0.27, wide = 0.42, high = 0.1, size = 18 },
}
local S = {} :: any
local function label(gui: ScreenGui, style: string): TextLabel
	local spot = spots[style] or spots.info
	local l = Instance.new("TextLabel")
	l.AnchorPoint = Vector2.new(0.5, 0)
	l.Position = UDim2.fromScale(0.5, spot.y + 0.03)
	l.Size = UDim2.fromScale(spot.wide, spot.high)
	S.style:Panel(l, "main")
	S.style:Text(l, if style == "chapter" then "title" else "body")
	l.BackgroundTransparency = if style == "chapter" then 0.45 else 1 - S.style.cfg.solid * 0.9
	l.TextWrapped = true
	l.TextScaled = true
	local pad = Instance.new("UIPadding")
	pad.PaddingLeft = UDim.new(0, 12)
	pad.PaddingRight = UDim.new(0, 12)
	pad.PaddingTop = UDim.new(0, 5)
	pad.PaddingBottom = UDim.new(0, 5)
	pad.Parent = l
	local cap = Instance.new("UITextSizeConstraint")
	cap.MaxTextSize = spot.size
	cap.MinTextSize = 12
	cap.Parent = l
	l.Text = ""
	l.Parent = gui
	local info = TweenInfo.new(0.22, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
	TweenService:Create(l, info, {
		Position = UDim2.fromScale(0.5, spot.y),
	}):Play()
	S.style:Fade(l, true, 0.22)
	return l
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
			local l = label(gui, msg.style)
			l.Text = msg.text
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
