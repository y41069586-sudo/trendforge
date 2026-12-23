--!strict
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
local windows: { any } = {}
local open: any = nil
local gui: ScreenGui
local size = 50

function S:Init(_cfg: any, ctx: any)
	S.style = ctx.systems["ui/style"]
	S.rules = ctx.shared["ui/dock"]
	S.windows = windows
	-- Opened(id) lets sounds and other systems follow along.
	S.Opened = Instance.new("BindableEvent")
	gui = Instance.new("ScreenGui")
	gui.Name = "Dock"
	gui.ResetOnSpawn = false
	gui.DisplayOrder = 8
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui.Parent = player:WaitForChild("PlayerGui")
	size = math.floor(48 * math.max(1, S.style.size))
end
function S:Card(parent: Instance, extent: UDim2, tone: Color3?): Frame
	local f = Instance.new("Frame")
	f.Size = extent
	f.BorderSizePixel = 0
	local c = S.style.colors
	f.BackgroundColor3 = tone or c.panel:Lerp(c.ink, 0.1)
	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, math.min(12, S.style.cfg.corner))
	corner.Parent = f
	f.Parent = parent
	return f
end
function S:Label(parent: Instance, role: string, text: string, extent: UDim2, at: UDim2, max: number): TextLabel
	local l = Instance.new("TextLabel")
	l.Size = extent
	l.Position = at
	l.BackgroundTransparency = 1
	l.TextScaled = true
	l.TextWrapped = true
	S.style:Text(l, role)
	l.Text = text
	local cap = Instance.new("UITextSizeConstraint")
	cap.MinTextSize = 12
	cap.MaxTextSize = max
	cap.Parent = l
	l.Parent = parent
	return l
end
function S:Action(parent: Instance, text: string, main: boolean, fn: () -> ()): TextButton
	local b = Instance.new("TextButton")
	b.Text = text
	b.TextScaled = true
	b.Size = UDim2.new(1, 0, 0, 36)
	S.style:Button(b, main)
	local cap = Instance.new("UITextSizeConstraint")
	cap.MinTextSize = 12
	cap.MaxTextSize = 16
	cap.Parent = b
	b.Activated:Connect(function()
		fn()
	end)
	b.Parent = parent
	return b
end
local function picture(parent: Instance, icon: string, color: Color3, extent: number, at: UDim2)
	local field = Instance.new("Frame")
	field.Name = "Icon"
	field.AnchorPoint = Vector2.new(0.5, 0)
	field.Position = at
	field.Size = UDim2.fromOffset(extent, extent)
	field.BackgroundTransparency = 1
	for _, r in S.rules.runs(icon) do
		local brick = Instance.new("Frame")
		brick.BorderSizePixel = 0
		brick.BackgroundColor3 = color
		brick.Position = UDim2.fromScale(r.x / 8, r.y / 8)
		brick.Size = UDim2.fromScale(r.w / 8, 1 / 8)
		brick.Parent = field
	end
	field.Parent = parent
end
local function build(w: any): Frame
	local style = S.style
	local frame = Instance.new("Frame")
	frame.Name = "Window"
	frame.AnchorPoint = Vector2.new(0.5, 0.5)
	frame.Position = UDim2.fromScale(0.5, 0.52)
	frame.Size = UDim2.fromScale(0.8, 0.84)
	frame.ZIndex = 5
	style:Panel(frame, "main")
	local limit = Instance.new("UISizeConstraint")
	limit.MaxSize = Vector2.new(760, 520)
	limit.Parent = frame
	local title = S:Label(frame, "title", style:Words(w.title or w.label), UDim2.new(1, -110, 0, 32), UDim2.fromOffset(18, 10), 26)
	title.Name = "Title"
	title.TextXAlignment = Enum.TextXAlignment.Left
	w.head = title
	local close = S:Action(frame, "Close", true, function()
		w:Close()
	end)
	close.Name = "Close"
	close.AnchorPoint = Vector2.new(1, 0)
	close.Position = UDim2.new(1, -12, 0, 10)
	close.Size = UDim2.fromOffset(72, 32)
	local body = Instance.new("ScrollingFrame")
	body.Name = "Body"
	body.Size = UDim2.new(1, -28, 1, -62)
	body.Position = UDim2.fromOffset(14, 52)
	body.BackgroundTransparency = 1
	body.BorderSizePixel = 0
	body.ScrollBarThickness = 6
	body.ScrollBarImageColor3 = style.colors.accent
	body.AutomaticCanvasSize = Enum.AutomaticSize.Y
	body.CanvasSize = UDim2.new()
	body.ClipsDescendants = true
	body.Parent = frame
	w.body = body
	frame.Parent = gui
	return frame
end
function S:Window(options: any): any
	local w = options
	w.Close = function()
		if open == w then
			open = nil
		end
		if w.frame then
			w.frame:Destroy()
			w.frame = nil
		end
	end
	w.Refresh = function()
		if w.frame then
			w.body:ClearAllChildren()
			w.fill(w.body, w)
		end
	end
	w.Open = function()
		if open and open ~= w then
			open:Close()
		end
		if not w.frame then
			w.frame = build(w)
			w.fill(w.body, w)
			S.style:Pop(w.frame, 0.92)
		end
		open = w
		S.Opened:Fire(w.id)
	end
	w.Badge = function(_, text: string?)
		if w.badge then
			w.badge.Visible = text ~= nil
			w.badge.Text = text or ""
		end
	end
	table.insert(windows, w)
	table.sort(windows, function(a: any, b: any)
		return a.order < b.order
	end)
	-- Silent games keep the view clear and list their windows in the menu.
	if S.style.presence == "quiet" or S.style.presence == "none" then
		return w
	end
	local button = Instance.new("TextButton")
	button.Name = w.id
	button.AnchorPoint = Vector2.new(1, 0)
	button.Size = UDim2.fromOffset(size, size)
	button.Text = ""
	S.style:Button(button, false)
	picture(button, w.icon, w.color or S.style.colors.accent, math.floor(size * 0.46), UDim2.new(0.5, 0, 0, math.floor(size * 0.12)))
	local name = S:Label(button, "body", w.label, UDim2.new(1, -2, 0, 16), UDim2.new(0, 1, 1, -18), 13)
	name.Name = "Name"
	local badge = Instance.new("TextLabel")
	badge.Name = "Badge"
	badge.AnchorPoint = Vector2.new(0.5, 0.5)
	badge.Position = UDim2.fromOffset(4, 4)
	badge.Size = UDim2.fromOffset(22, 18)
	badge.BackgroundColor3 = Color3.fromRGB(222, 52, 60)
	badge.TextColor3 = Color3.new(1, 1, 1)
	badge.Font = Enum.Font.GothamBold
	badge.TextSize = 12
	badge.Visible = false
	badge.ZIndex = 3
	local round = Instance.new("UICorner")
	round.CornerRadius = UDim.new(0, 6)
	round.Parent = badge
	badge.Parent = button
	w.badge = badge
	button.Activated:Connect(function()
		if open == w then
			w:Close()
		else
			w:Open()
		end
	end)
	button.Parent = gui
	w.button = button
	for i, other in windows do
		if other.button then
			local x, y = S.rules.place(i, size, 8)
			other.button.Position = UDim2.new(1, x - 12, 0, 136 + y)
		end
	end
	return w
end
return S
