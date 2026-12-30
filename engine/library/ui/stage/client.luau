--!strict
-- Lays the pieces of a picture on the screen and moves them. No two games have the
-- same pieces, so no two games load or begin alike.
local GuiService = game:GetService("GuiService")
local S = {} :: any

type Part = { node: any, row: any, nth: number, of: number, x: number, y: number, w: number, h: number, say: string?, fade: UIGradient?, base: { [string]: number } }
local function corner(node: Instance, round: number)
	if round > 0 then
		local c = Instance.new("UICorner")
		c.CornerRadius = UDim.new(round, 0)
		c.Parent = node
	end
end
local function wipe(at: number): NumberSequence
	-- Clear up to `at`, solid behind it.
	at = math.clamp(at, 0, 1)
	if at <= 0.02 then
		return NumberSequence.new(0)
	elseif at >= 0.98 then
		return NumberSequence.new(1)
	end
	return NumberSequence.new({ NumberSequenceKeypoint.new(0, 1), NumberSequenceKeypoint.new(at - 0.015, 1), NumberSequenceKeypoint.new(at + 0.015, 0), NumberSequenceKeypoint.new(1, 0) })
end
-- `has` are the words for the braces. Returns the picture: Set(share, now), Say(has).
function S:Draw(parent: GuiObject, scene: { any }, moves: { any }, has: { [string]: string }): any
	local rules = S.rules
	local stage = Instance.new("Frame")
	stage.Name = "Stage"
	stage.AnchorPoint, stage.Position = Vector2.new(0.5, 0.5), UDim2.fromScale(0.5, 0.5)
	stage.BackgroundTransparency = 1
	stage.Parent = parent
	local camera = workspace.CurrentCamera
	local tall = 720
	local parts: { Part } = {}
	local play: TextButton? = nil
	for order, row in scene do
		local of = math.max(1, row.count)
		for nth = 1, of do
			local x, y = rules.spot(nth, math.max(1, row.cols), row.x, row.y, row.dx, row.dy, row.uneven)
			local node: any
			if row.kind == "text" then
				node = Instance.new("TextLabel")
				node.TextScaled = true
				node.TextWrapped = true
				S.style:Text(node, row.role)
				node.TextColor3 = Color3.fromHex(row.color)
				node.TextXAlignment = (Enum.TextXAlignment :: any)[row.side]
				node.BackgroundTransparency = 1
			elseif row.kind == "play" then
				node = Instance.new("TextButton")
				node.TextSize = 28
				node.Text = row.say
				node.Selectable = true
				-- Seen through one's own eyes the mouse is held in the middle, nobody could click.
				node.Modal = true
				S.style:Button(node, true)
				play = node
			else
				node = Instance.new("Frame")
				node.BackgroundColor3 = Color3.fromHex(row.color)
				node.BackgroundTransparency = if row.kind == "model" then 1 else row.clear
			end
			node.Name = if row.kind == "play" then "PLAY" else row.id
			node.BorderSizePixel = 0
			node.AnchorPoint = Vector2.new(row.ax, row.ay)
			node.Position, node.Size = UDim2.fromScale(x, y), UDim2.fromScale(row.w, row.h)
			node.Rotation = row.turn
			node.ZIndex = order
			local fade: UIGradient? = nil
			if row.kind == "plate" then
				corner(node, row.round)
				if row.edge ~= "" then
					local line = Instance.new("UIStroke")
					line.Color, line.Thickness = Color3.fromHex(row.edge), row.edgeWide
					line.Parent = node
				end
				if row.color2 ~= "" or row.wipes then
					local g = Instance.new("UIGradient")
					g.Rotation = row.fall
					if row.color2 ~= "" then
						-- A gradient colours what lies under it, white lets it through.
						node.BackgroundColor3 = Color3.new(1, 1, 1)
						g.Color = ColorSequence.new(Color3.fromHex(row.color), Color3.fromHex(row.color2))
					end
					g.Parent = node
					fade = if row.wipes then g else nil
				end
			elseif row.kind == "model" and S.models.book[row.model] then
				local view = S.models:Picture(node, row.model, UDim2.fromScale(1, 1), UDim2.fromScale(0, 0))
				if row.dark and view then
					view.Ambient, view.LightColor = Color3.fromRGB(26, 24, 26), Color3.fromRGB(74, 66, 60)
					view.LightDirection = Vector3.new(0.9, -0.5, 0.6)
				end
			end
			node.Parent = stage
			table.insert(parts, {
				node = node,
				row = row,
				nth = nth,
				of = of,
				x = x,
				y = y,
				w = row.w,
				h = row.h,
				say = if row.kind == "text" then row.say else nil,
				fade = fade,
				base = {},
			})
		end
	end
	local pic = { stage = stage, play = play } :: any
	local words = has
	function pic.Fit()
		if camera then
			local wide, high = rules.fit(camera.ViewportSize.X, camera.ViewportSize.Y)
			tall = high
			stage.Size = UDim2.fromOffset(wide, high)
			if play then
				play.TextSize = math.clamp(high * 0.045, 16, 44)
			end
		end
	end
	function pic.Say(now_: { [string]: string })
		words = now_
	end
	function pic.Set(share: number, now: number)
		words.share = tostring(math.floor(share * 100 + 0.5))
		local still = GuiService.ReducedMotionEnabled
		for _, p in parts do
			local v = { x = p.x, y = p.y, w = p.w, h = p.h, turn = p.row.turn, clear = p.row.clear, wipe = 0, letters = 1, flap = 1 } :: { [string]: number }
			local spoken: { [string]: boolean } = {}
			for _, m in moves do
				if m.who == p.row.id and not (still and m.again > 0) then
					local to = rules.value(m, share, now, p.nth, p.of)
					if m.what == "x" or m.what == "y" then
						-- From where the piece lies, so that rows move together.
						v[m.what] += to
					else
						v[m.what] = to
					end
					spoken[m.what] = true
				end
			end
			local node = p.node
			node.Position, node.Size = UDim2.fromScale(v.x, v.y), UDim2.fromScale(v.w, v.h)
			node.Rotation = v.turn
			if p.fade then
				p.fade.Transparency = wipe(v.wipe)
			end
			if p.row.kind == "text" then
				node.TextTransparency = v.clear
				local text = S.style:Words(rules.words(p.say :: string, words))
				node.Text = if spoken.flap then rules.flap(text, v.flap, now) else text
				node.MaxVisibleGraphemes = if spoken.letters then math.floor((utf8.len(text) or 0) * v.letters + 0.001) else -1
			elseif p.row.kind == "plate" then
				node.BackgroundTransparency = v.clear
				local line = node:FindFirstChildOfClass("UIStroke")
				if line then
					line.Transparency = v.clear
					line.Thickness = math.max(1, p.row.edgeWide * tall / 720)
				end
			end
		end
	end
	if camera then
		local tie = camera:GetPropertyChangedSignal("ViewportSize"):Connect(pic.Fit)
		stage.Destroying:Once(function()
			tie:Disconnect()
		end)
	end
	pic.Fit()
	pic.Set(0, 0)
	return pic
end
function S:Init(_cfg: any, ctx: any)
	S.rules = ctx.shared["ui/stage"]
	S.style = ctx.systems["ui/style"]
	S.models = ctx.systems["world/models"]
end
return S
