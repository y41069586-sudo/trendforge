--!strict
-- The box with everything one owns, and placing it: a clear copy follows the
-- pointer, the finger or the middle of the screen, green where it fits.
local ContextActionService = game:GetService("ContextActionService")
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local player = Players.LocalPlayer
local S = {} :: any
local home: any = { has = {}, things = {} }
local index = 0
local window: any
local kinds: { [string]: any } = {}
local bar: ScreenGui?
local ui: any = {}
type Hold = { kind: string, id: string?, turn: number, model: Model, light: Highlight, at: Vector2?, x: number, z: number, ok: boolean }
local hold: Hold?
local picking = false
local links: { RBXScriptConnection } = {}
local why: { [string]: string } = {
	outside = "That is outside of your plot",
	taken = "Something stands there",
	full = "Your plot is full",
	none = "You have none of these left",
	noplot = "No plot is free right now",
}

local function base(): BasePart?
	local all = workspace:FindFirstChild("Plots")
	local plot = all and all:FindFirstChild("Plot" .. index)
	return if plot and plot:IsA("BasePart") then plot else nil
end
local function say(text: string)
	if ui.note then
		ui.note.Text = text
	end
end
-- Where a point of the screen meets the floor of the plot, in cells.
local function under(at: Vector2): (number?, number?)
	local plot, camera = base(), workspace.CurrentCamera
	if not plot or not camera then
		return nil, nil
	end
	local ray = camera:ViewportPointToRay(at.X, at.Y)
	local from = plot.CFrame:PointToObjectSpace(ray.Origin)
	local way = plot.CFrame:VectorToObjectSpace(ray.Direction)
	if math.abs(way.Y) < 1e-4 then
		return nil, nil
	end
	local t = (plot.Size.Y / 2 - from.Y) / way.Y
	if t < 0 then
		return nil, nil
	end
	local p = from + way * t
	return p.X / S.cfg.cell + S.cfg.wide / 2, p.Z / S.cfg.cell + S.cfg.deep / 2
end
local function draw()
	local h, plot = hold, base()
	if not h or not plot then
		return
	end
	local kind = kinds[h.kind]
	local item = { kind = h.kind, x = h.x, z = h.z, turn = h.turn }
	local ok, reason = S.rules.fits(home, kinds, S.size, item, h.id)
	h.ok = ok
	local x, z = S.rules.middle(kind, item, S.size, S.cfg.cell)
	h.model:PivotTo(plot.CFrame * CFrame.new(x, plot.Size.Y / 2 + 0.05, z) * CFrame.Angles(0, math.rad(-90 * h.turn), 0))
	local color = if ok then Color3.fromRGB(86, 214, 120) else Color3.fromRGB(235, 82, 70)
	h.light.FillColor, h.light.OutlineColor = color, color
	-- Not the colour alone: who cannot tell red from green reads it.
	say(if ok then kind.name else why[reason or ""] or "Not here")
end
local function aim(at: Vector2)
	local h = hold
	if not h then
		return
	end
	local x, z = under(at)
	if x and z then
		h.x, h.z = S.rules.snap(kinds[h.kind], h.turn, x, z, S.size)
		draw()
	end
end
local function drop()
	if hold then
		hold.model:Destroy()
		hold = nil
	end
end
function S:Stop()
	drop()
	picking = false
	for _, link in links do
		link:Disconnect()
	end
	table.clear(links)
	ContextActionService:UnbindAction("PlacingPut")
	ContextActionService:UnbindAction("PlacingTurn")
	ContextActionService:UnbindAction("PlacingStop")
	if bar then
		bar.Enabled = false
	end
end
local function turn()
	local h = hold
	if h then
		h.turn = (h.turn + 1) % 4
		h.x, h.z = S.rules.snap(kinds[h.kind], h.turn, h.x + kinds[h.kind].wide / 2, h.z + kinds[h.kind].deep / 2, S.size)
		draw()
	end
end
local function put()
	local h = hold
	if not h then
		return
	end
	if not h.ok then
		S.style:Act("deny", ui.put)
		S.style:Shake(ui.put)
		return
	end
	local function after(ok: boolean)
		if not ok then
			return
		end
		S.style:Act("good", ui.put)
		if hold ~= h then
			return
		end
		-- As long as there are more of them the next one is in the hand.
		if h.id or (home.has[h.kind] or 0) < 1 then
			S:Stop()
		else
			draw()
		end
	end
	if h.id then
		S.net:Ask("placemove", { id = h.id, x = h.x, z = h.z, turn = h.turn }, after)
	else
		S.net:Ask("place", { kind = h.kind, x = h.x, z = h.z, turn = h.turn }, after)
	end
end
local function away()
	local h = hold
	if h and h.id then
		S.net:Ask("placetake", { id = h.id }, function(ok)
			if ok then
				S:Stop()
			end
		end)
	else
		S:Stop()
	end
end
local function take(kind: string, id: string?)
	drop()
	picking = false
	local row = kinds[kind]
	local model = S.models:Make(row.model, { scale = math.min(row.scale, math.max(row.wide, row.deep) * S.cfg.cell / math.max(0.1, S.build.span(S.models.book[row.model]))) })
	for _, part in model:GetDescendants() do
		if part:IsA("BasePart") then
			part.CanCollide, part.CanQuery, part.CanTouch = false, false, false
			part.Transparency = math.max(part.Transparency, 0.35)
		end
	end
	local light = Instance.new("Highlight")
	light.FillTransparency = 0.6
	light.DepthMode = Enum.HighlightDepthMode.Occluded
	light.Parent = model
	local item = id and home.things[id]
	local middle = { x = math.floor(S.cfg.wide / 2), z = math.floor(S.cfg.deep / 2), turn = 0 }
	local at = item or middle
	local x, z = at.x, at.z
	if not item then
		x, z = S.rules.snap(row, 0, S.cfg.wide / 2, S.cfg.deep / 2, S.size)
	end
	hold = { kind = kind, id = id, turn = at.turn, model = model, light = light, at = nil, x = x, z = z, ok = false }
	model.Parent = workspace
	ui.away.Text = S.style:Words(if id then "Into the box" else "Stop")
	ui.put.Visible, ui.turn.Visible = true, true
	draw()
end
-- The thing of one's own that is under the finger.
local function pick(at: Vector2)
	local camera, all = workspace.CurrentCamera, workspace:FindFirstChild("Plots")
	local things = all and all:FindFirstChild("Things" .. index)
	if not camera or not things then
		return
	end
	local ray = camera:ViewportPointToRay(at.X, at.Y)
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Include
	params.FilterDescendantsInstances = { things }
	local hit = workspace:Raycast(ray.Origin, ray.Direction * 400, params)
	local node: Instance? = hit and hit.Instance
	while node and node.Parent ~= things do
		node = node.Parent
	end
	if node and home.things[node.Name] then
		take(home.things[node.Name].kind, node.Name)
	end
end
local function begin()
	S:Stop()
	window:Close()
	if not base() then
		if S.notify then
			S.notify:Show(why.noplot, "toast")
		end
		return false
	end
	(bar :: ScreenGui).Enabled = true
	table.insert(
		links,
		UserInputService.InputChanged:Connect(function(input, taken)
			if not taken and input.UserInputType == Enum.UserInputType.MouseMovement then
				aim(Vector2.new(input.Position.X, input.Position.Y))
			end
		end)
	)
	table.insert(
		links,
		UserInputService.InputBegan:Connect(function(input, taken)
			if taken then
				return
			end
			local at = Vector2.new(input.Position.X, input.Position.Y)
			local touch = input.UserInputType == Enum.UserInputType.Touch
			if touch or input.UserInputType == Enum.UserInputType.MouseButton1 then
				if picking then
					pick(at)
				else
					aim(at)
					-- A finger covers the place, so it only shows where. The button puts it down.
					if not touch then
						put()
					end
				end
			end
		end)
	)
	-- With a controller the middle of the screen points.
	table.insert(
		links,
		RunService.Heartbeat:Connect(function()
			if string.find(UserInputService:GetLastInputType().Name, "Gamepad") and workspace.CurrentCamera then
				aim(workspace.CurrentCamera.ViewportSize / 2)
			end
		end)
	)
	local function bind(name: string, fn: () -> (), ...: any)
		ContextActionService:BindActionAtPriority(name, function(_, state)
			if state == Enum.UserInputState.Begin then
				fn()
			end
			return Enum.ContextActionResult.Sink
		end, false, 3000, ...)
	end
	bind("PlacingPut", function()
		if picking and workspace.CurrentCamera then
			pick(workspace.CurrentCamera.ViewportSize / 2)
		else
			put()
		end
	end, Enum.KeyCode.ButtonA)
	bind("PlacingTurn", turn, Enum.KeyCode.R, Enum.KeyCode.ButtonX)
	bind("PlacingStop", function()
		S:Stop()
	end, Enum.KeyCode.ButtonB, Enum.KeyCode.Q)
	return true
end
--- Takes one out of the box and lets the player place it.
function S:Hold(kind: string): boolean
	if (home.has[kind] or 0) < 1 or not begin() then
		return false
	end
	take(kind, nil)
	return true
end
--- The next thing that is touched is in the hand.
function S:Pick(): boolean
	if not begin() then
		return false
	end
	picking = true
	ui.put.Visible, ui.turn.Visible = false, false
	ui.away.Text = S.style:Words("Stop")
	say("Choose something on your plot")
	return true
end
function S:Carrying(): any
	return hold
end
local function build()
	local gui = Instance.new("ScreenGui")
	gui.Name = "Placing"
	gui.ResetOnSpawn = false
	gui.DisplayOrder = 9
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui.Enabled = false
	local card = Instance.new("Frame")
	card.Name = "Bar"
	card.AnchorPoint = Vector2.new(0.5, 1)
	card.Position = UDim2.new(0.5, 0, 1, -16)
	card.Size = UDim2.fromOffset(372, 104)
	S.style:Panel(card, "main")
	card.Parent = gui
	local note = Instance.new("TextLabel")
	note.Name = "Note"
	note.BackgroundTransparency = 1
	note.Position, note.Size = UDim2.fromOffset(14, 8), UDim2.new(1, -28, 0, 26)
	note.TextTruncate = Enum.TextTruncate.AtEnd
	note.Text = ""
	S.style:Text(note, "body")
	note.TextSize = 18
	note.Parent = card
	ui.note = note
	local function button(name: string, text: string, x: number, main: boolean, fn: () -> ())
		local b = Instance.new("TextButton")
		b.Name = name
		b.Position, b.Size = UDim2.fromOffset(x, 42), UDim2.fromOffset(112, 48)
		b.Text = S.style:Words(text)
		b.TextSize = 17
		S.style:Button(b, main)
		b.Parent = card
		b.Activated:Connect(function()
			fn()
		end)
		return b
	end
	ui.away = button("Away", "Stop", 14, false, away)
	ui.turn = button("Turn", "Turn", 130, false, turn)
	ui.put = button("Put", "Put here", 246, true, put)
	gui.Parent = player:WaitForChild("PlayerGui")
	bar = gui
end
local function fill(body: ScrollingFrame, w: any)
	local dock = S.dock
	dock:List(body)
	if index == 0 then
		dock:Row(body, { order = 0, title = "No plot is free", about = "You get the next one. What you own is safe", icon = "clock" })
	elseif next(home.things) then
		local row = dock:Row(body, { order = 0, title = S.cfg.changeTitle, about = "Move it, turn it or put it back into the box", icon = "gear" })
		dock:Act(row, "Choose", false, function()
			S:Pick()
		end)
	end
	for i, kind in S.cfg.kinds do
		local n = home.has[kind.key] or 0
		local stands = S.rules.count(home, kind.key)
		if n == 0 and stands == 0 and (kind.price == 0 or not S.sells) then
			continue
		end
		local about = if n > 0 then `{n} in your box` elseif stands > 0 then `{stands} on your plot` else kind.about
		local row = dock:Row(body, { order = i, title = kind.name, about = about, icon = kind.icon })
		if n > 0 then
			if index > 0 then
				dock:Act(row, "Place", true, function()
					S:Hold(kind.key)
				end)
			end
		elseif kind.price > 0 and S.sells and stands < kind.most then
			local b: TextButton
			b = dock:Act(row, S.short(kind.price), false, function()
				S.net:Ask("placebuy", { kind = kind.key }, function(ok)
					if ok then
						dock:Coins(b)
						w:Refresh()
					else
						S.style:Act("deny", b)
						S.style:Shake(b)
					end
				end)
			end)
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.size = { wide = cfg.wide, deep = cfg.deep, most = cfg.most }
	S.rules = ctx.shared["world/placing"]
	S.build = ctx.shared["world/models"]
	S.net = ctx.systems["core/net"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	S.models = ctx.systems["world/models"]
	S.notify = ctx.systems["ui/notify"]
	S.sells = false
	local hud = ctx.shared["ui/hud"]
	S.short = if hud and hud.short then hud.short else tostring
	for _, kind in cfg.kinds do
		kinds[kind.key] = kind
	end
end
function S:Start()
	build()
	window = S.dock:Window({ id = "Placing", label = S.cfg.label, title = S.cfg.title, icon = S.cfg.icon, order = 3, high = 440, wallet = S.cfg.wallet, fill = fill })
	S.net.Message:Connect(function(topic, data)
		if topic == "home" then
			home = { has = data.has, things = data.things }
			index = data.plot
			S.sells = data.sells
			if hold and hold.id and not home.things[hold.id] then
				S:Stop()
			end
			draw()
			window:Refresh()
		elseif topic == "homeno" then
			say(why[data.why] or "Not right now")
		end
	end)
	-- Whoever falls or dies has empty hands.
	player.CharacterRemoving:Connect(function()
		S:Stop()
	end)
	S.net:Ask("home", {}, function() end)
end
return S
