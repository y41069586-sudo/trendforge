--!strict
-- Every interface asks here how it looks, so a game has one face.
local TweenService = game:GetService("TweenService")
local GuiService = game:GetService("GuiService")
local S = {} :: any
local fonts: { [string]: Enum.Font } = {}

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["ui/style"]
	S.presence = cfg.presence
	S.size = S.rules.size(cfg.presence)
	S.colors = {}
	for _, key in { "panel", "ink", "soft", "accent", "second", "edge" } do
		S.colors[key] = Color3.fromHex(cfg[key])
	end
	fonts.title = (Enum.Font :: any)[cfg.title]
	fonts.body = (Enum.Font :: any)[cfg.body]
end
local function child(node: Instance, class: string, name: string?): any
	local found = if name then node:FindFirstChild(name) else node:FindFirstChildOfClass(class :: any)
	if not found then
		found = Instance.new(class :: any)
		if name then
			(found :: Instance).Name = name
		end
		(found :: Instance).Parent = node
	end
	return found
end
local function border(node: Instance, soft: number)
	if S.cfg.outline > 0 then
		local edge = child(node, "UIStroke", "Edge")
		edge.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
		edge.Color = S.colors.edge
		edge.Thickness = S.cfg.outline
		edge.Transparency = if S.cfg.outline == 1 then soft else 0
	end
end
-- Letters on a coloured button, dark or light by what is readable.
function S:On(color: Color3): Color3
	return if S.rules.light(color.R, color.G, color.B) then Color3.new(1, 1, 1) else Color3.fromRGB(14, 16, 20)
end
function S:Panel(frame: any, role: string?)
	local cfg = S.cfg
	frame.BackgroundColor3 = S.colors.panel
	frame.BackgroundTransparency = if role == "main" then math.min(0.08, 1 - cfg.solid) else 1 - cfg.solid
	frame.BorderSizePixel = 0
	child(frame, "UICorner").CornerRadius = UDim.new(0, cfg.corner)
	border(frame, 0.6)
end
function S:Text(label: any, role: string?)
	label.Font = if role == "title" or role == "value" then fonts.title else fonts.body
	label.TextColor3 = if role == "soft" then S.colors.soft else S.colors.ink
	-- Clear plates need a shadow behind the letters.
	if S.cfg.lettering > 0 then
		local line = child(label, "UIStroke", "Letters")
		line.Color = S.colors.edge
		line.Thickness = S.cfg.lettering
	elseif S.cfg.solid < 0.5 then
		label.TextStrokeTransparency = 0.6
	end
end
-- Text without a plate, straight over the world.
function S:Loose(label: any, role: string?)
	S:Text(label, role)
	if not S.rules.light(S.colors.panel.R, S.colors.panel.G, S.colors.panel.B) then
		label.TextColor3 = Color3.fromRGB(250, 247, 240)
	end
	if S.cfg.lettering == 0 then
		label.TextStrokeColor3 = Color3.fromRGB(10, 12, 16)
		label.TextStrokeTransparency = 0.35
	end
end
function S:Button(button: any, main: boolean?)
	local cfg = S.cfg
	local color = if main then S.colors.accent else S.colors.panel
	button.BackgroundColor3 = color
	button.BackgroundTransparency = if main then 0 else math.min(0.2, 1 - cfg.solid)
	button.BorderSizePixel = 0
	button.Font = if main then fonts.title else fonts.body
	button.TextColor3 = if main then S:On(color) else S.colors.ink
	child(button, "UICorner").CornerRadius = UDim.new(0, cfg.corner)
	border(button, 0.5)
	if cfg.motion > 0.2 then
		button.MouseEnter:Connect(function()
			S:Scale(button, 1 + 0.08 * cfg.motion)
		end)
		button.MouseLeave:Connect(function()
			S:Scale(button, 1)
		end)
	end
end
function S:Words(text: string): string
	return S.rules.words(text, S.cfg.caps)
end
function S:Scale(node: Instance, to: number)
	TweenService:Create(child(node, "UIScale"), TweenInfo.new(0.12), { Scale = to }):Play()
end
-- A swell when something changed. Silent games and reduced motion stay still.
function S:Pop(node: Instance, amount: number)
	local from = if GuiService.ReducedMotionEnabled then 1 else S.rules.swell(S.cfg.motion, amount)
	if from == 1 then
		return
	end
	local scale = child(node, "UIScale")
	scale.Scale = from
	TweenService
		:Create(scale, TweenInfo.new(0.3, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = 1 })
		:Play()
end
-- Fades a node with everything in it to clear, or back to how it was built.
local full: { [Instance]: { [string]: number } } = setmetatable({}, { __mode = "k" }) :: any
local clear = { "BackgroundTransparency", "TextTransparency", "TextStrokeTransparency" }
function S:Fade(node: Instance, shown: boolean, seconds: number)
	local all = node:GetDescendants()
	table.insert(all, node)
	for _, n in all do
		local props: { string } = if n:IsA("UIStroke")
			then { "Transparency" }
			elseif n:IsA("TextLabel") or n:IsA("TextButton") then clear
			elseif n:IsA("GuiObject") then { "BackgroundTransparency" }
			else {}
		if #props == 0 then
			continue
		end
		local was = full[n]
		if not was then
			was = {}
			for _, key in props do
				was[key] = (n :: any)[key]
			end
			full[n] = was
		end
		local goal: { [string]: any } = {}
		for key, value in was do
			goal[key] = if shown then value else 1
			if shown then
				(n :: any)[key] = 1
			end
		end
		TweenService:Create(n, TweenInfo.new(seconds, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), goal):Play()
	end
end
-- Whether something shows now: while its value changes, or always when urgent.
local marks: { [string]: { value: any, at: number } } = {}
function S:Quiet(key: string, value: any, urgent: boolean?): boolean
	local mark = marks[key]
	if not mark or mark.value ~= value then
		mark = { value = value, at = os.clock() }
		marks[key] = mark
	end
	return S.rules.shown(S.presence, os.clock() - mark.at, urgent) > 0
end
return S
