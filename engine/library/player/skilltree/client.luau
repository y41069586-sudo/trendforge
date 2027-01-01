--!strict
-- A real tree: nodes at their places, lines between them.
local S = {} :: any
local window: any = nil
local mine: any = { at = {}, free = 0 }
local chosen: string? = nil
local cell, gap = 76, 22
local function place(node: any): Vector2
	return Vector2.new(node.col * (cell + gap) + 14, node.row * (cell + gap) + 12)
end
local function fill(body: ScrollingFrame)
	local dock, style = S.dock, S.style
	local wide: number = 0
	local high: number = 0
	for _, node in S.cfg.nodes do
		local at = place(node)
		wide = math.max(wide, at.X + cell)
		high = math.max(high, at.Y + cell)
	end
	local field = Instance.new("Frame")
	field.Name = "Tree"
	field.BackgroundTransparency = 1
	field.Position = UDim2.fromOffset(0, 74)
	field.Size = UDim2.fromOffset(wide + 14, high + 14)
	local known: any = nil
	for _, node in S.cfg.nodes do
		known = if node.key == chosen then node else known
		for _, need in node.needs do
			for _, from in S.cfg.nodes do
				if from.key == need then
					local a, b = place(from) + Vector2.one * cell / 2, place(node) + Vector2.one * cell / 2
					local line = Instance.new("Frame")
					line.Name = "Line"
					line.AnchorPoint = Vector2.new(0.5, 0.5)
					line.BorderSizePixel = 0
					line.BackgroundColor3 = if (mine.at[need] or 0) > 0 then style.colors.accent else style.colors.edge
					line.Position = UDim2.fromOffset((a.X + b.X) / 2, (a.Y + b.Y) / 2)
					line.Size = UDim2.fromOffset((a - b).Magnitude, 5)
					line.Rotation = math.deg(math.atan2(b.Y - a.Y, b.X - a.X))
					line.Parent = field
				end
			end
		end
	end
	for _, node in S.cfg.nodes do
		local at = place(node)
		local have = mine.at[node.key] or 0
		local why = S.rules.why(S.cfg.nodes, mine.at, node.key, mine.free)
		local b = Instance.new("TextButton")
		b.Name = node.key
		b.Text = ""
		b.ZIndex = 2
		b.Position = UDim2.fromOffset(at.X, at.Y)
		b.Size = UDim2.fromOffset(cell, cell)
		style:Button(b, have > 0 or node.key == chosen)
		local face: any = (b :: any):FindFirstChild("Face") or b
		local view = S.icons:Make(face, node.icon, {})
		view.Size = UDim2.fromOffset(52, 52)
		view.Position = UDim2.fromOffset(cell / 2 - 26, 2)
		view.ImageTransparency = if why == "needs" then 0.6 else 0
		dock:Label(face, "value", if have >= node.most then style:Words("Full") else `{have}/{node.most}`, UDim2.new(1, 0, 0, 18), UDim2.new(0, 0, 1, -22), 15)
		b.Activated:Connect(function()
			chosen = node.key
			window:Refresh()
		end)
		b.Parent = field
	end
	field.Parent = body
	-- What the chosen one does stands above the tree.
	local head = dock:Row(body, { order = 0, title = if known then known.name else `{mine.free} {S.cfg.points}`, about = if known then known.about else S.cfg.hint, icon = if known then known.icon else "star" })
	head.Position = UDim2.fromOffset(4, 4)
	if known then
		local why = S.rules.why(S.cfg.nodes, mine.at, known.key, mine.free)
		if why ~= "full" then
			local b: TextButton
			b = dock:Act(head, `{style:Words("Learn")} ({known.cost})`, why == nil, function()
				S.net:Ask("learn", { key = known.key }, function(ok)
					style:Act(if ok then "buy" else "deny", b)
					if not ok then
						style:Shake(b)
					end
				end)
			end)
		end
	elseif next(mine.at) then
		dock:Act(head, if S.cfg.reset > 0 then `{style:Words("Forget")} {S.short(S.cfg.reset)}` else style:Words("Forget"), false, function()
			S.net:Request("unlearn", {})
		end)
	end
	body.CanvasSize = UDim2.fromOffset(wide + 14, high + 100)
	body.AutomaticCanvasSize = Enum.AutomaticSize.None
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/skilltree"]
	S.net = ctx.systems["core/net"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	S.icons = ctx.systems["ui/icon"]
	local hud = ctx.shared["ui/hud"]
	S.short = if hud and hud.short then hud.short else tostring
	S.net.Message:Connect(function(topic, d)
		if topic == "skills" then
			mine = d
			if window then
				window:Refresh()
				window:Badge(if d.free > 0 then tostring(d.free) else nil)
			end
		end
	end)
end
function S:Start()
	window = S.dock:Window({ id = "Skills", label = S.cfg.label, title = S.cfg.label, icon = "book", order = 2, high = 480, fill = fill })
end
return S
