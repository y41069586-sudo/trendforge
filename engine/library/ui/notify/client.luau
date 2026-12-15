--!strict
local player = game:GetService("Players").LocalPlayer
local function screen(name: string): ScreenGui
	local gui = Instance.new("ScreenGui")
	gui.Name = name
	gui.ResetOnSpawn = false
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui.Parent = player:WaitForChild("PlayerGui")
	return gui
end
local function label(gui: ScreenGui, y: number): TextLabel
	local l = Instance.new("TextLabel")
	l.AnchorPoint = Vector2.new(0.5, 0)
	l.Position = UDim2.fromScale(0.5, y)
	l.Size = UDim2.fromScale(0.84, 0.085)
	l.BackgroundColor3 = Color3.fromRGB(16, 19, 23)
	l.BackgroundTransparency = 0.15
	l.TextColor3 = Color3.fromRGB(236, 238, 241)
	l.Font = Enum.Font.GothamBold
	l.TextWrapped = true
	l.TextScaled = true
	local cap = Instance.new("UITextSizeConstraint")
	cap.MaxTextSize = 19
	cap.MinTextSize = 12
	cap.Parent = l
	l.Text = ""
	l.Parent = gui
	return l
end
local S = {} :: any
local queue: { any } = {}
local busy = false
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["ui/notify"]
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
			local l = label(gui, if msg.style == "chapter" then 0.38 elseif msg.style == "subtitle" then 0.76 else 0.21)
			l.Text = msg.text
			task.wait(S.cfg.seconds)
			l:Destroy()
		end
		gui:Destroy()
		busy = false
	end)
end
return S
