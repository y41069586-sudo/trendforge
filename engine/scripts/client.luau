--!strict
--[[
	Adds the client of one player to the emulated server: LocalScripts with their
	own modules, PlayerGui, camera, key bindings, remotes in both directions and
	frames. The world itself is shared, so replication delay and conflicts between
	server and client are not covered. Nothing is drawn, but every interface has a
	rectangle, which shows overlaps on phones.
]]
local emulator = require("./emulator")
local r = emulator.roblox
local M = {}

function M.attach(world: any, player: any, noMeshes: boolean?): any
	local i = world.internal
	assert(not world.local_player, "Only one client per world")
	world.local_player = player
	local client: any = { sounds = {}, bindings = {}, shaken = 0, particles = 0, no_meshes = noMeshes }
	i.data[player].props.LocaleId = "en-us"
	local gui = i.make(nil, "PlayerGui")
	gui.Parent = player
	local starter = i.make(nil, "PlayerScripts")
	starter.Parent = player

	local camera = i.env.Instance.new("Camera")
	camera.Name = "Camera"
	camera.CFrame = player.Character.PrimaryPart.CFrame * r.CFrame.new(0, 4, 12)
	camera.FieldOfView = 70
	-- Studio knows the size of the window only after the first picture.
	i.data[camera].props.ViewportSize = r.Vector2.new(1, 1)
	camera.Parent = world.workspace
	i.special.Workspace.CurrentCamera = camera

	-- Where a point of the screen looks into the world.
	i.special.Camera = {
		ViewportPointToRay = function(self: any, x: number, y: number)
			local size = self.ViewportSize
			local up = math.tan(math.rad(self.FieldOfView) / 2)
			local way = r.Vector3.new((x / size.X * 2 - 1) * up * size.X / size.Y, (1 - y / size.Y * 2) * up, -1)
			return r.Ray.new(self.CFrame.Position, self.CFrame:VectorToWorldSpace(way.Unit))
		end,
	}
	-- Services as the client sees them. Everything else is shared.
	local steps: { [string]: { order: number, fn: (number) -> () } } = {}
	local own: { [string]: any } = {}
	local function view(name: string, extra: any): any
		local node = world.game:GetService(name)
		return setmetatable({}, {
			__index = function(_, k)
				if extra[k] ~= nil then
					return extra[k]
				end
				local v = node[k]
				if type(v) == "function" then
					return function(_, ...)
						return v(node, ...)
					end
				end
				return v
			end,
			__newindex = function(_, k, v)
				extra[k] = v
			end,
		})
	end
	own.Players = view("Players", { LocalPlayer = player })
	own.RunService = view("RunService", {
		IsClient = function()
			return true
		end,
		IsServer = function()
			return false
		end,
		BindToRenderStep = function(_, name, order, fn)
			steps[name] = { order = order, fn = fn }
		end,
		UnbindFromRenderStep = function(_, name)
			steps[name] = nil
		end,
	})
	own.GuiService = view("GuiService", { ReducedMotionEnabled = false, SelectedObject = false, TouchControlsEnabled = true })
	own.UserInputService = view("UserInputService", {
		TouchEnabled = false,
		KeyboardEnabled = true,
		GamepadEnabled = false,
		IsKeyDown = function()
			return false
		end,
		GetMouseLocation = function()
			return client.mouse or i.data[camera].props.ViewportSize / 2
		end,
		GetLastInputType = function()
			return r.Enum.UserInputType.MouseMovement
		end,
	})
	own.ContextActionService = {
		BindAction = function(_, name, fn, _touch, ...)
			client.bindings[name] = { fn = fn, keys = { ... } }
		end,
		BindActionAtPriority = function(_, name, fn, _touch, _priority, ...)
			client.bindings[name] = { fn = fn, keys = { ... } }
		end,
		UnbindAction = function(_, name)
			client.bindings[name] = nil
		end,
		SetTitle = function() end,
		SetPosition = function() end,
		SetImage = function() end,
	}
	-- Prompts as Roblox shows them: the nearest one within reach, one at a time.
	local calls: { [string]: any } = {}
	for _, name in { "PromptShown", "PromptHidden", "PromptButtonHoldBegan", "PromptButtonHoldEnded", "PromptTriggered", "PromptTriggerEnded" } do
		calls[name] = i.signal()
	end
	calls.Enabled = true
	own.ProximityPromptService = view("ProximityPromptService", table.clone(calls))
	client.service = own.GuiService
	local function tell(name: string, ...)
		calls[name].fire(...)
	end
	local offered: any, by = nil, ""
	client.touch = "Keyboard"
	function client.offer()
		local root = player.Character and player.Character.PrimaryPart
		local best, least = nil, math.huge
		for _, prompt in if root and own.ProximityPromptService.Enabled then world.prompts else {} do
			local part = prompt.Parent
			if part and prompt.Enabled and part:IsA("BasePart") and prompt:IsDescendantOf(world.workspace) then
				local d = (part.Position - root.Position).Magnitude
				if d <= prompt.MaxActivationDistance and d < least then
					best, least = prompt, d
				end
			end
		end
		if best ~= offered or by ~= client.touch then
			by = client.touch
			if offered then
				tell("PromptHidden", offered)
			end
			offered = best
			if best then
				tell("PromptShown", best, r.Enum.ProximityPromptInputType[client.touch])
			end
		end
		return offered
	end
	local grasp, release = world.grasp, world.release
	function world.grasp(who: any, prompt: any)
		grasp(who, prompt)
		if who == player then
			tell("PromptButtonHoldBegan", prompt, who)
		end
	end
	function world.release(who: any, prompt: any, done: boolean)
		if who == player then
			if done then
				tell("PromptTriggered", prompt, who)
			end
			tell("PromptButtonHoldEnded", prompt, who)
		end
		release(who, prompt, done)
	end
	local use = world.use
	function world.use(who: any, part: any, pass: any): boolean
		local prompt = part:FindFirstChildOfClass("ProximityPrompt")
		if who ~= player or not prompt then
			return use(who, part, pass)
		end
		tell("PromptButtonHoldBegan", prompt, who)
		local begin = prompt.PromptButtonHoldEnded:Connect(function()
			tell("PromptButtonHoldEnded", prompt, who)
		end)
		local done = prompt.Triggered:Connect(function()
			tell("PromptTriggered", prompt, who)
		end)
		local ok = use(who, part, pass)
		begin:Disconnect()
		done:Disconnect()
		return ok
	end
	-- Meshes made at run time: only what the documentation promises, with its limits.
	client.meshes, client.pictures = {}, {}
	client.uploaded = 0
	own.AssetService = {
		CreateEditableMesh = function()
			local shape: any = { points = {}, normals = {}, colors = {}, faces = {} }
			local function add(kind: string, value: any): number
				table.insert(shape[kind], value)
				assert(kind ~= "points" or #shape.points <= 60000, "Too many vertices for a mesh")
				assert(kind ~= "faces" or #shape.faces <= 20000, "Too many triangles for a mesh")
				return #shape[kind]
			end
			function shape.AddVertex(_, at)
				assert(typeof(at) == "Vector3" and at == at, "A vertex needs a place")
				return add("points", at)
			end
			function shape.AddNormal(_, way)
				assert(typeof(way) == "Vector3" and way == way, "Broken normal")
				return add("normals", way)
			end
			function shape.AddColor(_, color, alpha)
				assert(typeof(color) == "Color3" and type(alpha) == "number", "Broken color")
				return add("colors", color)
			end
			function shape.AddTriangle(_, a, b, c)
				assert(a ~= b and b ~= c and a ~= c, "A triangle needs three corners")
				assert(shape.points[a] and shape.points[b] and shape.points[c], "Unknown vertex")
				return add("faces", { a, b, c })
			end
			for name, kind in { SetFaceNormals = "normals", SetFaceColors = "colors" } do
				shape[name] = function(_, face, ids)
					assert(shape.faces[face] and #ids == 3, "Unknown face")
					for _, id in ids do
						assert(shape[kind][id], "Unknown id")
					end
				end
			end
			function shape.Destroy()
				-- Whoever still shows it would show nothing from now on.
				shape.gone = true
			end
			return shape
		end,
		-- A finished copy, the original may go afterwards.
		CreateDataModelContentAsync = function(_, content)
			i.task.wait(0.005)
			local number = not content.mesh and tostring(content.Uri):match("^rbxasset://drawn%-while%-playing/(%d+)$")
			if number then
				local copy = table.clone(client.pictures[tonumber(number)])
				assert(not copy.gone, "This picture was thrown away")
				copy.bytes = buffer.fromstring(buffer.tostring(copy.bytes))
				return own.Content.fromObject(copy)
			end
			assert(content.mesh and not content.mesh.gone, "Only meshes and pictures can be fixed")
			return own.Content.fromObject(table.clone(content.mesh))
		end,
		-- A picture drawn at run time, with the size limit of the documentation.
		CreateEditableImage = function(_, options)
			assert(not client.no_meshes, "Not allowed in this experience")
			local size = options.Size
			assert(size.X >= 1 and size.Y >= 1 and size.X <= 1024 and size.Y <= 1024, "Bad picture size")
			local picture: any = { size = size, bytes = buffer.create(size.X * size.Y * 4), turn = 0 }
			function picture.WritePixelsBuffer(_, at, area, bytes)
				assert(at.X + area.X <= size.X and at.Y + area.Y <= size.Y, "Outside of the picture")
				assert(buffer.len(bytes) == area.X * area.Y * 4, "Four bytes per pixel")
				assert(not picture.gone, "This picture was thrown away")
				for y = 0, area.Y - 1 do
					buffer.copy(picture.bytes, ((at.Y + y) * size.X + at.X) * 4, bytes, y * area.X * 4, area.X * 4)
				end
				picture.drawn = true
				picture.turn += 1
			end
			function picture.Destroy()
				picture.gone = true
			end
			return picture
		end,
		CreateMeshPartAsync = function(_, content)
			i.task.wait(0.05)
			if type(content) ~= "table" then
				-- An uploaded one comes from Roblox and needs no permission.
				assert(tostring(content.Uri):match("^rbxassetid://[1-9]%d*$"), "No such mesh")
				client.uploaded += 1
				local part = i.make(nil, "MeshPart")
				part.Size, part.Material = r.Vector3.one, i.env.Enum.Material.Plastic
				part:SetAttribute("Uploaded", tostring(content.Uri):match("%d+$"))
				return part
			end
			assert(not client.no_meshes, "Not allowed in this experience")
			assert(content.mesh and #content.mesh.faces > 0, "The mesh is empty")
			table.insert(client.meshes, content.mesh)
			local part = i.make(nil, "MeshPart")
			local lo, hi = r.Vector3.new(1e9, 1e9, 1e9), r.Vector3.new(-1e9, -1e9, -1e9)
			for _, v in content.mesh.points do
				lo, hi = lo:Min(v), hi:Max(v)
			end
			part.Size, part.Material = hi - lo, i.env.Enum.Material.Plastic
			-- Copies of it keep the number, so a picture can draw them.
			part:SetAttribute("Drawn", #client.meshes)
			return part
		end,
	}
	client.own = own
	local game = setmetatable({
		GetService = function(_, name)
			return own[name] or world.game:GetService(name)
		end,
	}, { __index = world.game })

	-- Sounds play for as long as they claim to and are written down.
	i.special.Sound = {
		Play = function(sound)
			i.data[sound].props.Playing = true
			table.insert(client.sounds, {
				at = world.now,
				id = sound.SoundId,
				speed = sound.PlaybackSpeed,
				volume = sound.Volume,
			})
			assert(sound.SoundId ~= "", "A sound without an id was played")
			i.task.delay(1 / math.max(0.05, sound.PlaybackSpeed), function()
				if not i.data[sound].gone and not sound.Looped then
					i.data[sound].props.Playing = false
					sound.Ended.fire()
				end
			end)
		end,
	}
	i.special.MeshPart = {
		-- Takes over the shape, the size stays (documentation of MeshPart).
		ApplyMesh = function(part, from)
			assert(from:IsA("MeshPart"), "Only from another MeshPart")
			part:SetAttribute("Drawn", from:GetAttribute("Drawn"))
			part:SetAttribute("Uploaded", from:GetAttribute("Uploaded"))
			client.swaps = (client.swaps or 0) + 1
		end,
	}
	i.special.ParticleEmitter = {
		Emit = function(_, n)
			client.particles += n or 1
		end,
	}

	local loaded: { [any]: any } = {}
	-- Roblox adds its control script at run time.
	local controls = i.make(nil, "ModuleScript")
	controls.Name = "PlayerModule"
	client.controls = true
	loaded[controls] = {
		GetControls = function()
			return {
				Enable = function()
					client.controls = true
				end,
				Disable = function()
					client.controls = false
				end,
				-- Keys, thumbstick or gamepad: right is +X, forward is -Z.
				GetMoveVector = function()
					return client.stick or r.Vector3.zero
				end,
			}
		end,
	}
	local env: any
	env = setmetatable({
		game = game,
		Content = {
			fromObject = function(mesh)
				if mesh.WritePixelsBuffer then
					assert(mesh.drawn, "An empty picture")
					table.insert(client.pictures, mesh)
					return r.Content.fromUri(`rbxasset://drawn-while-playing/{#client.pictures}`)
				end
				return { mesh = mesh, content = true }
			end,
			fromUri = r.Content.fromUri,
		},
		require = function(script: any)
			assert(i.data[script] and i.data[script].class == "ModuleScript", "Attempted to call require with invalid argument(s)")
			if loaded[script] == nil then
				loaded[script] = i.execute(script, env)
			end
			return loaded[script]
		end,
	}, { __index = i.env })

	world.frame = function(dt: number)
		if world.local_player ~= player then
			return
		end
		client.beat = (client.beat or 0) + dt
		if client.beat >= 0.2 then
			client.beat = 0
			client.offer()
		end
		local list = {}
		for _, step in steps do
			table.insert(list, step)
		end
		table.sort(list, function(a, b)
			return a.order < b.order
		end)
		for _, step in list do
			i.task.spawn(step.fn, dt)
		end
		world.drive(player, dt)
		local run = i.data[i.services.RunService].signals
		for _, name in { "RenderStepped", "PreRender", "PreSimulation" } do
			if run[name] then
				run[name].fire(dt)
			end
		end
	end

	local folder = i.services.StarterPlayer:FindFirstChild("StarterPlayerScripts")
	assert(folder, "The place has no StarterPlayerScripts")
	for _, child in folder:GetChildren() do
		child:Clone().Parent = starter
	end
	-- Clones keep their source.
	local function sources(from: any, to: any)
		i.data[to].real = i.data[to].real or i.data[from].real
		if from:IsA("Script") or i.data[from].class == "ModuleScript" then
			i.data[to].real = i.data[from].real
		end
		for n, c in from:GetChildren() do
			sources(c, to:GetChildren()[n])
		end
	end
	sources(folder, starter)
	controls.Parent = starter
	for _, script in starter:GetDescendants() do
		if i.data[script].class == "LocalScript" then
			i.task.spawn(i.execute, script, env)
		end
	end
	i.data[camera].props.ViewportSize = r.Vector2.new(1280, 720)
	if i.data[camera].watch["p:ViewportSize"] then
		i.data[camera].watch["p:ViewportSize"].fire()
	end
	world.run(0.2)

	function client.system(id: string): any
		local node = starter:FindFirstChild("Trendforge"):FindFirstChild("Systems")
		for part in id:gmatch("[^/]+") do
			node = node and node:FindFirstChild(part)
		end
		return node and env.require(node)
	end
	function client.press(name: string, ended: boolean?)
		local bound = assert(client.bindings[name], "Nothing is bound to " .. name)
		local state = r.Enum.UserInputState
		bound.fn(name, if ended then state.End else state.Begin, {})
		world.run(0.1)
	end

	-- What a ViewportFrame shows, for previews.
	local function pieces(frame: any): any
		local out = {}
		for _, part in frame:GetDescendants() do
			if part:IsA("BasePart") then
				local mesh = part:FindFirstChildOfClass("SpecialMesh")
				table.insert(out, {
					class = part.ClassName,
					shape = if part.ClassName == "Part" then part.Shape.Name else "",
					mesh = if mesh then mesh.MeshType.Name else "",
					size = { part.Size.X, part.Size.Y, part.Size.Z },
					at = { part.CFrame:GetComponents() },
					-- A sculpted mesh brings its colours in its corners.
					color = if part.Color then part.Color:ToHex() else "ffffff",
					drawn = part:GetAttribute("Drawn"),
					glow = part.Material == r.Enum.Material.Neon,
					clear = part.Transparency,
				})
			end
		end
		local lens = frame.CurrentCamera
		return {
			parts = out,
			camera = { lens.CFrame:GetComponents() },
			fov = lens.FieldOfView,
			ambient = frame.Ambient:ToHex(),
			light = frame.LightColor:ToHex(),
			from = { frame.LightDirection.X, frame.LightDirection.Y, frame.LightDirection.Z },
		}
	end
	local function veils(shade: any): { any }
		local out = {}
		for _, k in shade.Transparency.Keypoints do
			table.insert(out, { k.Time, k.Value })
		end
		return out
	end
	-- Rectangles. Lists and grids are laid out in order, other layouts are not.
	-- With `only` one sign in the world is laid out instead of the screen.
	local function rects(width: number, height: number, pictures: boolean?, only: any): { any }
		local out = {}
		-- Interfaces may follow the size of the screen.
		local eye = i.data[camera]
		if not only then
			eye.props.ViewportSize = r.Vector2.new(width, height)
		end
		if not only and eye.watch["p:ViewportSize"] then
			eye.watch["p:ViewportSize"].fire()
		end
		local function child(node: any, x: number, y: number, w: number, h: number, clip: any)
			local size, at, anchor = node.Size, node.Position, node.AnchorPoint
			local nw = size.X.Scale * w + size.X.Offset
			local nh = size.Y.Scale * h + size.Y.Offset
			-- Letters make their own room, about as wide as most fonts are.
			if node:IsA("TextLabel") and node.AutomaticSize == r.Enum.AutomaticSize.X then
				nw = math.max(nw, (utf8.len(node.Text) or 0) * node.TextSize * 0.56)
			end
			local cap = node:FindFirstChildOfClass("UISizeConstraint")
			if cap then
				nw = math.clamp(nw, cap.MinSize.X, cap.MaxSize.X)
				nh = math.clamp(nh, cap.MinSize.Y, cap.MaxSize.Y)
			end
			return x + at.X.Scale * w + at.X.Offset - anchor.X * nw, y + at.Y.Scale * h + at.Y.Offset - anchor.Y * nh, nw, nh, clip
		end
		local function visit(node: any, x: number, y: number, w: number, h: number, layer: number, scroll: any, faded: number?)
			-- What lies in a group fades with it.
			local seen = faded or 1
			if i.data[node].class == "CanvasGroup" then
				seen *= 1 - (node.GroupTransparency or 0)
			end
			if seen <= 0 then
				return
			end
			-- Only a part of a list is on the screen, the rest is reached by scrolling.
			if i.data[node].class == "ScrollingFrame" then
				scroll = { y, y + h, x, x + w }
			elseif node:IsA("GuiObject") and node.ClipsDescendants then
				local o = scroll or { y, y + h, x, x + w }
				scroll = { math.max(y, o[1]), math.min(y + h, o[2]), math.max(x, o[3]), math.min(x + w, o[4]) }
			end
			local list = node:FindFirstChildOfClass("UIListLayout")
			local items = {}
			for _, c in node:GetChildren() do
				if c:IsA("GuiObject") and c.Visible then
					table.insert(items, c)
				end
			end
			local pad = node:FindFirstChildOfClass("UIPadding")
			if pad then
				local l, t = pad.PaddingLeft, pad.PaddingTop
				local ri, b = pad.PaddingRight, pad.PaddingBottom
				x += l.Scale * w + l.Offset
				y += t.Scale * h + t.Offset
				w -= (l.Scale + ri.Scale) * w + l.Offset + ri.Offset
				h -= (t.Scale + b.Scale) * h + t.Offset + b.Offset
			end
			local places = {}
			if list then
				local across = list.FillDirection == r.Enum.FillDirection.Horizontal
				table.sort(items, function(a, b)
					return a.LayoutOrder < b.LayoutOrder
				end)
				local gap = list.Padding.Offset + list.Padding.Scale * (if across then w else h)
				local total = -gap
				for _, c in items do
					local _, _, cw, ch = child(c, 0, 0, w, h)
					total += gap + (if across then cw else ch)
				end
				local cx, cy = x, y
				local ha, va = list.HorizontalAlignment, list.VerticalAlignment
				if across then
					cx = if ha == r.Enum.HorizontalAlignment.Center
						then x + (w - total) / 2
						elseif ha == r.Enum.HorizontalAlignment.Right then x + w - total
						else x
				else
					cy = if va == r.Enum.VerticalAlignment.Center
						then y + (h - total) / 2
						elseif va == r.Enum.VerticalAlignment.Bottom then y + h - total
						else y
				end
				for _, c in items do
					local _, _, cw, ch = child(c, 0, 0, w, h)
					if across then
						local side = if va == r.Enum.VerticalAlignment.Center
							then y + (h - ch) / 2
							elseif va == r.Enum.VerticalAlignment.Bottom then y + h - ch
							else y
						places[c] = { cx, side, cw, ch }
						cx += cw + gap
					else
						local side = if ha == r.Enum.HorizontalAlignment.Center
							then x + (w - cw) / 2
							elseif ha == r.Enum.HorizontalAlignment.Right then x + w - cw
							else x
						places[c] = { side, cy, cw, ch }
						cy += ch + gap
					end
				end
			end
			local grid = node:FindFirstChildOfClass("UIGridLayout")
			if grid then
				table.sort(items, function(a, b)
					return a.LayoutOrder < b.LayoutOrder
				end)
				local cell, space = grid.CellSize, grid.CellPadding
				local cw, ch = cell.X.Scale * w + cell.X.Offset, cell.Y.Scale * h + cell.Y.Offset
				local gx, gy = space.X.Scale * w + space.X.Offset, space.Y.Scale * h + space.Y.Offset
				local across = math.max(1, math.floor((w + gx + 0.01) / (cw + gx)))
				for n, c in items do
					places[c] = { x + (n - 1) % across * (cw + gx), y + (n - 1) // across * (ch + gy), cw, ch }
				end
			end
			-- Siblings lie on each other by ZIndex, then in the order they came.
			local order = {}
			for n, c in items do
				order[c] = (c.ZIndex or 1) * 1000 + n
			end
			table.sort(items, function(a, b)
				return order[a] < order[b]
			end)
			for _, c in items do
				local cx, cy, cw, ch
				if places[c] then
					cx, cy, cw, ch = table.unpack(places[c])
				else
					cx, cy, cw, ch = child(c, x, y, w, h)
				end
				-- Whoever follows the size of a node hears about it here.
				local known = i.data[c]
				local real = known.props.AbsoluteSize
				known.props.AbsolutePosition = r.Vector2.new(cx, cy)
				if not real or real.X ~= cw or real.Y ~= ch then
					known.props.AbsoluteSize = r.Vector2.new(cw, ch)
					if known.watch["p:AbsoluteSize"] then
						known.watch["p:AbsoluteSize"].fire()
					end
				end
				-- A plate that was painted counts as solid, though its frame is clear.
				local under = c:FindFirstChild("Skin")
				local paint = if under and i.data[under].class == "ImageLabel" and i.data[under].props.ImageContent then under else nil
				local drawing = if i.data[c].class == "ImageLabel" then i.data[c].props.ImageContent else nil
				local corner = c:FindFirstChildOfClass("UICorner")
				local cap = c:FindFirstChildOfClass("UITextSizeConstraint")
				local stroke = c:FindFirstChildOfClass("UIStroke")
				local shade = c:FindFirstChildOfClass("UIGradient")
				local tones = shade and shade.Color.Keypoints
				-- A gradient without colours of its own leaves the colour below as it is.
				if tones and tones[1].Value:ToHex():lower() == "ffffff" and tones[#tones].Value:ToHex():lower() == "ffffff" then
					tones = nil
				end
				-- A course of colours is multiplied with the colour under it.
				local function mixed(k: number): string
					local a, b = tones[k].Value, c.BackgroundColor3
					return r.Color3.new(a.R * b.R, a.G * b.G, a.B * b.B):ToHex()
				end
				local words = (c:IsA("TextLabel") or c:IsA("TextButton")) and c.Text or ""
				if pictures and words ~= "" and (c.MaxVisibleGraphemes or -1) >= 0 then
					local till = utf8.offset(words, c.MaxVisibleGraphemes + 1)
					words = if till then words:sub(1, till - 1) else words
				end
				local solid = if i.data[c].class == "CanvasGroup" then seen * (1 - (c.GroupTransparency or 0)) else seen
				table.insert(out, {
					name = c:GetFullName():gsub("^.-PlayerGui%.", ""),
					class = c.ClassName,
					scrolled = scroll ~= nil and (cy < scroll[1] - 2 or cy + ch > scroll[2] + 2 or cx < scroll[3] - 2 or cx + cw > scroll[4] + 2),
					x = cx,
					y = cy,
					w = cw,
					h = ch,
					layer = layer + (c.ZIndex or 1),
					screen = layer // 1000,
					order = #out,
					text = words,
					scaled = words ~= "" and c.TextScaled,
					textSize = words ~= "" and c.TextSize or 0,
					minText = if cap then cap.MinTextSize else 1,
					maxText = if cap then cap.MaxTextSize else 100,
					align = words ~= "" and c.TextXAlignment.Name or "Center",
					bold = if i.data[c].props.Font then c.Font.Name else "",
					textColor = words ~= "" and c.TextColor3:ToHex() or "",
					textClear = if words ~= "" then 1 - (1 - c.TextTransparency) * solid else 0,
					-- A gradient is measured in its middle, where text lies.
					color = if tones then mixed(math.ceil(#tones / 2)) else c.BackgroundColor3:ToHex(),
					tones = if tones and pictures then { mixed(1), mixed(#tones) } else nil,
					turn = c.Rotation,
					picture = if pictures and i.data[c].class == "ViewportFrame" and c.CurrentCamera then pieces(c) else nil,
					clip = scroll,
					veil = if pictures and shade and (#shade.Transparency.Keypoints > 2 or shade.Transparency.Keypoints[1].Value ~= shade.Transparency.Keypoints[2].Value) then { shade.Rotation, table.unpack(veils(shade)) } else nil,
					slope = if shade then shade.Rotation else 90,
					clear = 1 - (1 - (if paint then paint.ImageTransparency or 0 else c.BackgroundTransparency)) * solid,
					painted = paint ~= nil or nil,
					sheet = if pictures and drawing then {
						id = tonumber(tostring(drawing.Uri):match("(%d+)$")),
						clear = 1 - (1 - (c.ImageTransparency or 0)) * solid,
						tint = (c.ImageColor3 or r.Color3.new(1, 1, 1)):ToHex(),
						slice = if c.ScaleType == r.Enum.ScaleType.Slice then { c.SliceCenter.Min.X, c.SliceScale or 1 } else nil,
					} else nil,
					round = if corner then corner.CornerRadius.Offset + corner.CornerRadius.Scale * math.min(cw, ch) else 0,
					letters = if c:FindFirstChild("Letters") then c.Letters.Thickness elseif (known.props.TextStrokeTransparency or 1) < 0.8 then 1 else 0,
					stroke = if stroke and stroke.Transparency < 1 then stroke.Color:ToHex() else "",
					-- Bright letters have dark edges, dark ones bright edges.
					lettered = (if c:FindFirstChild("Letters") then c.Letters.Color else known.props.TextStrokeColor3 or r.Color3.new()):ToHex(),
					strokeSize = if stroke then stroke.Thickness else 0,
					image = c:IsA("ImageLabel") and not drawing and c.Image or "",
				})
				visit(c, cx, cy, cw, ch, layer + (c.ZIndex or 1), scroll, seen)
			end
		end
		if only then
			visit(only, 0, 0, width, height, 0, nil)
		end
		for _, s in if only then {} else gui:GetChildren() do
			if i.data[s].class == "ScreenGui" and s.Enabled then
				local top = if i.data[s].props.IgnoreGuiInset then 0 else 58 * height / 720
				visit(s, 0, top, width, height - top, s.DisplayOrder * 1000, nil)
			end
		end
		table.sort(out, function(a, b)
			return if a.screen == b.screen then a.order < b.order else a.screen < b.screen
		end)
		return out
	end
	client.rects = rects
	-- Seen through one's own eyes Roblox holds the mouse in the middle of the screen.
	-- It lets go while a button with Modal is to be seen.
	function client.held(): boolean
		if player.CameraMode ~= r.Enum.CameraMode.LockFirstPerson then
			return false
		end
		for _, node in gui:GetDescendants() do
			if node:IsA("GuiButton") and node.Modal then
				local up: any, seen = node, true
				while up and up ~= gui do
					if up:IsA("GuiObject") and not up.Visible or up:IsA("ScreenGui") and not up.Enabled then
						seen = false
					end
					up = up.Parent
				end
				if seen then
					return false
				end
			end
		end
		return true
	end
	function client.click(text: string): boolean
		for _, node in gui:GetDescendants() do
			if node:IsA("GuiButton") and (node.Text == text or text == "PLAY" and node.Name == text) and node.Visible then
				assert(not client.held(), `Nobody can click {text}: the mouse is held in the middle of the screen`)
				node.Activated.fire()
				world.run(0.6)
				return true
			end
		end
		return false
	end
	-- Lets a running cutscene end. The interface is hidden until then.
	function client.settle(): number
		local scenes = client.system("camera/sequence")
		local from = world.now
		world.run(0.8)
		while scenes and scenes:IsPlaying() do
			assert(world.now - from < 120, "A cutscene does not end")
			world.run(0.25)
		end
		return if scenes then world.now - from else 0
	end
	client.gui, client.camera = gui, camera
	return client
end
return M
