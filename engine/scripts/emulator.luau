--!strict
--[[
	A small stand-in for a Roblox server. It loads an exported place, runs its real
	Boot script with every exported server module and lets a check script act as the
	players. Properties are validated by Lune's Roblox reflection data, so a typo in
	a property name fails here as it would in Roblox.

	Not simulated: physics, collisions, replication, rendering and real services.
	client.luau adds the scripts, screen and input of one player. Time is virtual, a minute of play takes milliseconds.
]]
local fs = require("@lune/fs")
local luau = require("@lune/luau")
local net = require("@lune/net")
local roblox: any = require("@lune/roblox")

local bases: { [string]: { string } } = {
	Part = { "BasePart", "PVInstance" },
	Seat = { "BasePart", "Part", "PVInstance" },
	VehicleSeat = { "BasePart", "PVInstance" },
	SpawnLocation = { "BasePart", "Part", "PVInstance" },
	WedgePart = { "BasePart", "PVInstance" },
	MeshPart = { "BasePart", "PVInstance" },
	Model = { "PVInstance" },
	Workspace = { "Model", "PVInstance" },
	Frame = { "GuiObject" },
	ScrollingFrame = { "GuiObject" },
	CanvasGroup = { "GuiObject" },
	TextLabel = { "GuiObject" },
	ImageLabel = { "GuiObject" },
	TextBox = { "GuiObject" },
	ViewportFrame = { "GuiObject" },
	TextButton = { "GuiObject", "GuiButton" },
	ImageButton = { "GuiObject", "GuiButton" },
	ScreenGui = { "LayerCollector" },
	BillboardGui = { "LayerCollector" },
	SurfaceGui = { "LayerCollector" },
	LocalScript = { "Script" },
}
-- Every other class asks the reflection data of Roblox, a PointLight is a Light.
local known: { [string]: { string } } = {}
local function basesOf(class: string): { string }
	local list = known[class]
	if not list then
		list = table.clone(bases[class] or {})
		local row = roblox.getReflectionDatabase():GetClass(class)
		while row and row.Superclass do
			table.insert(list, row.Superclass)
			row = roblox.getReflectionDatabase():GetClass(row.Superclass)
		end
		known[class] = list
	end
	return list
end
local events = {}
for name in
	string.gmatch(
		"Touched TouchEnded Triggered PromptButtonHoldBegan PromptButtonHoldEnded TriggerEnded PromptShown Changed PlayerAdded PlayerRemoving CharacterAdded CharacterRemoving Died HealthChanged OnServerEvent Heartbeat Stepped ChildAdded ChildRemoved DescendantAdded Destroying AncestryChanged Completed Ended PromptGamePassPurchaseFinished PromptProductPurchaseFinished MouseClick MouseHoverEnter MouseHoverLeave Seated MoveToFinished StateChanged Running Jumping OnClientEvent RenderStepped PreRender PreSimulation Activated MouseButton1Click MouseButton1Down MouseButton1Up MouseEnter MouseLeave InputBegan InputEnded InputChanged JumpRequest Event FocusLost LastInputTypeChanged",
		"%w+"
	)
do
	events[name] = true
end
-- Values a running server computes. Reflection data does not hold them.
local runtime: { [string]: any } = {
	AssemblyLinearVelocity = roblox.Vector3.zero,
	AssemblyAngularVelocity = roblox.Vector3.zero,
	AssemblyMass = 10,
	LocalTransparencyModifier = 0,
	Transparency = 0,
	MoveDirection = roblox.Vector3.zero,
	FloorMaterial = roblox.Enum.Material.Plastic,
	CameraOffset = roblox.Vector3.zero,
	IsLoaded = true,
	TimeLength = 1,
	OnServerInvoke = false,
	TextFits = true,
	-- Nothing has a size on the screen before it was laid out.
	AbsoluteSize = roblox.Vector2.zero,
	AbsolutePosition = roblox.Vector2.zero,
}
local defaults: { [string]: { [string]: any } } = {
	Humanoid = { Health = 100, MaxHealth = 100, WalkSpeed = 16, JumpPower = 50, JumpHeight = 7.2, Sit = false, Jump = false, PlatformStand = false, NameDisplayDistance = 100, HealthDisplayDistance = 100 },
}
local optional =
	{ Parent = true, PrimaryPart = true, Occupant = true, SeatPart = true, Adornee = true, Character = true, Team = true }

-- With keeps the stores of a published game are there, in memory: what somebody saved
-- waits for them when they come back. Without it a game runs like a file that was never published.
local function open(path: string, keeps: boolean?)
	local place = roblox.deserializePlace(fs.readFile(path))
	local world: any = { errors = {}, warnings = {}, sent = {}, heard = {}, prompts = {}, now = 0 }

	-- Scheduler with virtual time.
	-- Whoever waits, as a heap: the next one is always on top. A big game has
	-- hundreds of them, searching all for every step took most of the time.
	type Waiting = { at: number, order: number, thread: thread, args: { any }, gone: boolean }
	local queue: { Waiting } = {}
	local rows: { [thread]: { Waiting } } = {}
	local function sooner(a: Waiting, b: Waiting): boolean
		return a.at < b.at or a.at == b.at and a.order < b.order
	end
	local function pop(): Waiting
		local top = queue[1]
		local last = table.remove(queue) :: Waiting
		if #queue > 0 then
			local i = 1
			while true do
				local child = i * 2
				if child > #queue then
					break
				end
				if child < #queue and sooner(queue[child + 1], queue[child]) then
					child += 1
				end
				if not sooner(queue[child], last) then
					break
				end
				queue[i] = queue[child]
				i = child
			end
			queue[i] = last
		end
		local own = rows[top.thread]
		if own then
			local k = table.find(own, top)
			if k then
				table.remove(own, k)
			end
			if #own == 0 then
				rows[top.thread] = nil
			end
		end
		return top
	end
	local order = 0
	local function resume(thread: thread, ...)
		local ok, message = coroutine.resume(thread, ...)
		if not ok then
			table.insert(world.errors, tostring(message) .. "\n" .. debug.traceback(thread))
		end
	end
	local function push(delay: number, thread: thread, ...)
		order += 1
		local row: Waiting = { at = world.now + math.max(0, delay), order = order, thread = thread, args = { ... }, gone = false }
		local i = #queue + 1
		while i > 1 and sooner(row, queue[i // 2]) do
			queue[i] = queue[i // 2]
			i //= 2
		end
		queue[i] = row
		local own = rows[thread]
		if own then
			table.insert(own, row)
		else
			rows[thread] = { row }
		end
	end
	local function threadOf(f: any): thread
		return if type(f) == "thread" then f else coroutine.create(f)
	end
	local task = {}
	function task.wait(seconds: number?)
		local from = world.now
		push(math.max(seconds or 0, 1 / 60), coroutine.running())
		coroutine.yield()
		return world.now - from
	end
	function task.spawn(f: any, ...)
		local thread = threadOf(f)
		resume(thread, ...)
		return thread
	end
	function task.defer(f: any, ...)
		local thread = threadOf(f)
		push(0, thread, ...)
		return thread
	end
	function task.delay(seconds: number, f: any, ...)
		local thread = threadOf(f)
		push(seconds, thread, ...)
		return thread
	end
	function task.cancel(thread: thread)
		for _, row in rows[thread] or {} do
			row.gone = true
		end
		rows[thread] = nil
	end

	local function signal()
		local listeners: { any } = {}
		local s = {}
		function s.Connect(_, fn)
			local link = { Connected = true, fn = fn }
			function link.Disconnect(_)
				link.Connected = false
			end
			table.insert(listeners, link)
			return link
		end
		function s.Once(_, fn)
			local link
			link = s:Connect(function(...)
				link:Disconnect()
				fn(...)
			end)
			return link
		end
		function s.Wait(_)
			local thread = coroutine.running()
			s:Once(function(...)
				push(0, thread, ...)
			end)
			return coroutine.yield()
		end
		function s.count(): number
			local n = 0
			for _, link in listeners do
				n += if link.Connected then 1 else 0
			end
			return n
		end
		function s.fire(...)
			for _, link in table.clone(listeners) do
				if link.Connected then
					task.spawn(link.fn, ...)
				end
			end
		end
		return s
	end

	local make: (any, string?) -> any
	local revive: (any) -> ()
	local methods: { [string]: any } = {}
	local special: { [string]: { [string]: any } } = {}
	local data: { [any]: any } = setmetatable({}, { __mode = "k" }) :: any
	local meta = {}
	local function adopt(child: any, parent: any)
		local d = data[child]
		local old = d.parent
		if old == parent then
			return
		end
		if old then
			table.remove(data[old].children, table.find(data[old].children, child) :: number)
		end
		d.parent = parent
		if parent then
			table.insert(data[parent].children, child)
			local added = data[parent].signals.ChildAdded
			if added then
				added.fire(child)
			end
			local node = parent
			while node do
				local deep = data[node].signals.DescendantAdded
				if deep then
					deep.fire(child)
					for _, c in child:GetDescendants() do
						deep.fire(c)
					end
				end
				node = data[node].parent
			end
		end
	end
	-- The part everything hangs on that holds together with this one: what is
	-- anchored first, then a body, then the biggest. Whoever sits hangs on the seat.
	local function heart(self: any): any
		local met, list, best, most = { [self] = true }, { self }, self, -1
		while #list > 0 do
			local part = table.remove(list) :: any
			local size = part.Size
			local worth = if part.Anchored then 1e12 elseif part.Name == "HumanoidRootPart" then 1e11 else size.X * size.Y * size.Z
			if worth > most or worth == most and part.Name < best.Name then
				best, most = part, worth
			end
			local near = {}
			for _, weld in data[part].welds or {} do
				local w = data[weld]
				if not w.gone and w.props.Enabled ~= false then
					table.insert(near, w.props.Part0)
					table.insert(near, w.props.Part1)
				end
			end
			local body = if part.Name == "HumanoidRootPart" then part.Parent:FindFirstChildOfClass("Humanoid") else nil
			table.insert(near, body and body.SeatPart)
			local rider = data[part].props.Occupant
			table.insert(near, rider and rider.Parent and rider.Parent.PrimaryPart)
			for _, other in near do
				if not met[other] and not data[other].gone then
					met[other] = true
					table.insert(list, other)
				end
			end
		end
		return best
	end
	function meta.__index(self: any, k: string): any
		local d = data[self]
		local own = special[d.class]
		if own and own[k] ~= nil then
			return own[k]
		end
		if methods[k] then
			return methods[k]
		end
		if k == "Parent" then
			return d.parent
		elseif k == "ClassName" then
			return d.class
		elseif d.props[k] ~= nil then
			return d.props[k]
		elseif events[k] then
			d.signals[k] = d.signals[k] or signal()
			return d.signals[k]
		elseif k == "AssemblyRootPart" and d.cframe then
			return heart(self)
		elseif k == "Position" and d.cframe then
			-- Terrain is a BasePart too, it lies at the origin and stores no frame.
			if d.class == "Terrain" then
				return roblox.Vector3.zero
			end
			return self.CFrame.Position
		end
		if d.real then
			local ok, value = pcall(function()
				return d.real[k]
			end)
			if ok and value ~= nil then
				if typeof(value) ~= "Instance" then
					d.props[k] = value
					return value
				end
			end
		end
		if runtime[k] ~= nil then
			return runtime[k]
		end
		for _, c in d.children do
			if c.Name == k then
				return c
			end
		end
		if optional[k] or not d.real then
			return nil
		end
		error(`{k} is not a valid member of {d.class} "{self:GetFullName()}"`, 2)
	end
	-- Whatever is welded to a part and not anchored goes where it went.
	local function carry(self: any, from: any, to: any, but: any?)
		local delta = to * from:Inverse()
		local met, list = { [self] = true }, { self }
		if but then
			met[but] = true
		end
		while #list > 0 do
			for _, weld in data[table.remove(list) :: any].welds or {} do
				local w = data[weld]
				for _, other in if w.gone or w.props.Enabled == false then {} else { w.props.Part0, w.props.Part1 } do
					if other and not met[other] and not data[other].gone and not other.Anchored then
						met[other] = true
						table.insert(list, other)
						data[other].props.CFrame = delta * other.CFrame
					end
				end
			end
		end
	end
	function meta.__newindex(self: any, k: string, value: any)
		local d = data[self]
		if k == "Parent" then
			assert(not (d.gone and value), "The Parent property of a destroyed instance is locked")
			adopt(self, value)
			return
		end
		if k == "Position" and d.cframe then
			d.props.CFrame = roblox.CFrame.new(value) * (self.CFrame - self.CFrame.Position)
			return
		end
		if d.real and runtime[k] == nil and not data[value] and value ~= nil then
			local ok, message = pcall(function()
				d.real[k] = value
			end)
			if not ok then
				error(`{d.class}.{k}: {message}`, 2)
			end
		end
		local before = d.props[k]
		-- An anchored part takes along whatever is welded to it and not anchored itself.
		local from = if k == "CFrame" and d.welds and (self.Anchored or self.Name == "HumanoidRootPart") then self.CFrame else nil
		d.props[k] = value
		if from and from ~= value then
			carry(self, from, value)
		end
		if (d.class == "WeldConstraint" or d.class == "Weld") and (k == "Part0" or k == "Part1") and value then
			data[value].welds = data[value].welds or {}
			table.insert(data[value].welds, self)
		end
		-- A weld with offsets holds its second part where they say, and what hangs on that one.
		if d.class == "Weld" and (k == "C0" or k == "Part1") and d.props.Part0 and d.props.Part1 and d.props.C0 then
			local held = d.props.Part1
			local was, now = held.CFrame, d.props.Part0.CFrame * d.props.C0
			data[held].props.CFrame = now
			if was ~= now and not held.Anchored then
				carry(held, was, now, d.props.Part0)
			end
		end
		if before ~= value and k == "Health" and d.signals.HealthChanged then
			d.signals.HealthChanged.fire(value)
		end
		if k == "Health" and before ~= value and value <= 0 and not d.dead then
			d.dead = true
			if d.signals.Died then
				d.signals.Died.fire()
			end
			revive(self.Parent)
		end
		if before ~= value and d.watch["p:" .. k] then
			d.watch["p:" .. k].fire()
		end
	end
	function meta.__tostring(self)
		return self.Name
	end
	make = function(real: any, class: string?)
		local self = setmetatable({}, meta)
		data[self] = {
			real = real,
			class = class or real.ClassName,
			children = {},
			props = { Name = if real then real.Name else class },
			attributes = {},
			signals = {},
			watch = {},
		}
		local d = data[self]
		d.cframe = methods.IsA(self, "BasePart")
		for k, v in defaults[d.class] or {} do
			d.props[k] = v
		end
		return self
	end

	function methods.IsA(self: any, name: string): boolean
		local class = data[self].class
		return class == name or name == "Instance" or table.find(basesOf(class), name) ~= nil
	end
	function methods.GetChildren(self: any)
		return table.clone(data[self].children)
	end
	function methods.GetDescendants(self: any)
		local out = {}
		local function visit(node: any)
			for _, c in data[node].children do
				table.insert(out, c)
				visit(c)
			end
		end
		visit(self)
		return out
	end
	function methods.FindFirstChild(self: any, name: string, deep: boolean?): any
		for _, c in if deep then self:GetDescendants() else data[self].children do
			if data[c].props.Name == name then
				return c
			end
		end
		return nil
	end
	function methods.WaitForChild(self: any, name: string, limit: number?): any
		local found = self:FindFirstChild(name)
		local waited = 0
		while not found and waited < (limit or 5) do
			waited += task.wait(0.1)
			found = self:FindFirstChild(name)
		end
		if not found and not limit then
			error(`Infinite yield possible on {self:GetFullName()}:WaitForChild("{name}")`, 2)
		end
		return found
	end
	local function first(test: (any, string) -> boolean)
		return function(self: any, name: string): any
			for _, c in data[self].children do
				if test(c, name) then
					return c
				end
			end
			return nil
		end
	end
	methods.FindFirstChildOfClass = first(function(c, name)
		return data[c].class == name
	end)
	function methods.FindFirstChildWhichIsA(self: any, name: string, deep: boolean?): any
		for _, c in if deep then self:GetDescendants() else data[self].children do
			if c:IsA(name) then
				return c
			end
		end
		return nil
	end
	function methods.FindFirstAncestor(self: any, name: string): any
		local node = data[self].parent
		while node and node.Name ~= name do
			node = data[node].parent
		end
		return node
	end
	function methods.FindFirstAncestorOfClass(self: any, name: string): any
		local node = data[self].parent
		while node and data[node].class ~= name do
			node = data[node].parent
		end
		return node
	end
	-- Terrain keeps no voxels here, only that somebody wrote them and where.
	function methods.SetMaterialColor(_self: any, _material: any, _color: any) end
	function methods.WriteVoxelChannels(self: any, region: any, resolution: number, channels: any)
		local size = region.Size / resolution
		assert(resolution == 4 and #channels.SolidMaterial == size.X, "The voxels do not fit their region")
		assert(#channels.SolidOccupancy[1] == size.Y and #channels.LiquidOccupancy[1][1] == size.Z, "The voxels do not fit their region")
		data[self].props.Written = (data[self].props.Written or 0) + 1
	end
	function methods.IsDescendantOf(self: any, other: any): boolean
		local node = data[self].parent
		while node and node ~= other do
			node = data[node].parent
		end
		return node ~= nil
	end
	function methods.GetFullName(self: any): string
		local names = {}
		local node = self
		while node do
			table.insert(names, 1, data[node].props.Name)
			node = data[node].parent
		end
		return table.concat(names, ".")
	end
	function methods.GetAttribute(self: any, k: string)
		return data[self].attributes[k]
	end
	function methods.GetAttributes(self: any)
		return table.clone(data[self].attributes)
	end
	function methods.SetAttribute(self: any, k: string, value: any)
		local d = data[self]
		assert(#k <= 100 and not k:match("[^%w_]"), "Invalid attribute name " .. k)
		assert(value == nil or type(value) ~= "table", "Attribute type is not supported: " .. k)
		if d.attributes[k] ~= value then
			d.attributes[k] = value
			if d.watch["a:" .. k] then
				d.watch["a:" .. k].fire()
			end
		end
	end
	local function watcher(prefix: string)
		return function(self: any, k: string)
			local d = data[self]
			d.watch[prefix .. k] = d.watch[prefix .. k] or signal()
			return d.watch[prefix .. k]
		end
	end
	methods.GetAttributeChangedSignal = watcher("a:")
	methods.GetPropertyChangedSignal = watcher("p:")
	function methods.Destroy(self: any)
		local d = data[self]
		if d.signals.Destroying then
			d.signals.Destroying.fire()
		end
		for _, c in table.clone(d.children) do
			c:Destroy()
		end
		adopt(self, nil)
		d.gone = true
	end
	function methods.ClearAllChildren(self: any)
		for _, c in self:GetChildren() do
			c:Destroy()
		end
	end
	function methods.Clone(self: any): any
		local d = data[self]
		local copy = make(if d.real then roblox.Instance.new(d.class) else nil, d.class)
		for k, v in d.props do
			data[copy].props[k] = v
		end
		if d.real and d.cframe then
			for _, k in { "CFrame", "Size", "Anchored", "CanCollide", "Transparency", "Color", "Material", "CastShadow" } do
				data[copy].props[k] = self[k]
			end
			if d.class == "Part" then
				data[copy].props.Shape = self.Shape
			end
		end
		data[copy].attributes = table.clone(d.attributes)
		for _, c in d.children do
			c:Clone().Parent = copy
		end
		return copy
	end

	-- Parts and models
	function methods.GetPivot(self: any)
		if data[self].cframe then
			return self.CFrame
		end
		local main = self.PrimaryPart or self:FindFirstChildWhichIsA("BasePart")
		return if main then main.CFrame else roblox.CFrame.new()
	end
	-- The box around a model, turned as its pivot is.
	function methods.GetBoundingBox(self: any): (any, any)
		local pivot = self:GetPivot()
		local rest = pivot:Inverse()
		local low, high = { math.huge, math.huge, math.huge }, { -math.huge, -math.huge, -math.huge }
		for _, part in self:GetDescendants() do
			if part:IsA("BasePart") then
				local half = part.Size / 2
				for corner = 0, 7 do
					local at = rest * (part.CFrame * roblox.Vector3.new(
						if corner % 2 == 0 then half.X else -half.X,
						if corner // 2 % 2 == 0 then half.Y else -half.Y,
						if corner // 4 == 0 then half.Z else -half.Z
					))
					for n, v in { at.X, at.Y, at.Z } do
						low[n], high[n] = math.min(low[n], v), math.max(high[n], v)
					end
				end
			end
		end
		if low[1] == math.huge then
			return pivot, roblox.Vector3.zero
		end
		local middle = roblox.Vector3.new((low[1] + high[1]) / 2, (low[2] + high[2]) / 2, (low[3] + high[3]) / 2)
		return pivot * roblox.CFrame.new(middle), roblox.Vector3.new(high[1] - low[1], high[2] - low[2], high[3] - low[3])
	end
	function methods.GetExtentsSize(self: any): any
		local _, size = self:GetBoundingBox()
		return size
	end
	function methods.GetScale(self: any): number
		return data[self].scaled or 1
	end
	function methods.ScaleTo(self: any, to: number)
		assert(to > 0, "A scale is above zero")
		local own = data[self]
		local k = to / (own.scaled or 1)
		own.scaled = to
		local pivot = self:GetPivot()
		for _, d in self:GetDescendants() do
			if d:IsA("BasePart") then
				local at = pivot:Inverse() * d.CFrame
				d.Size *= k
				d.CFrame = pivot * (roblox.CFrame.new(at.Position * k) * at.Rotation)
			end
		end
	end
	function methods.PivotTo(self: any, goal: any)
		local from = self:GetPivot():Inverse()
		local list = {}
		for _, part in if data[self].cframe then { self } else self:GetDescendants() do
			if part:IsA("BasePart") then
				table.insert(list, { part = part, to = goal * from * part.CFrame })
			end
		end
		for _, row in list do
			row.part.CFrame = row.to
		end
	end
	function methods.SetNetworkOwner(self: any, owner: any)
		assert(not self.Anchored, "Network ownership API cannot be called on anchored parts")
		data[self].props.owner = owner or false
	end
	function methods.CanSetNetworkOwnership(self: any): (boolean, string?)
		return not self.Anchored and self:IsDescendantOf(world.workspace)
	end
	function methods.GetConnectedParts(self: any)
		return self.Parent:GetChildren()
	end
	function methods.ApplyImpulse() end
	function methods.TakeDamage(self: any, n: number)
		self.Health = math.max(0, self.Health - n)
	end
	-- A new body, as Roblox gives it: the old one goes first.
	function methods.LoadCharacter(self: any)
		if not self.Parent then
			return
		end
		local old = self.Character
		if old then
			self.CharacterRemoving.fire(old)
			old:Destroy()
		end
		local spawn = world.workspace:FindFirstChildWhichIsA("SpawnLocation", true)
		world.embody(self, if spawn then spawn.CFrame + roblox.Vector3.new(0, 3, 0) else data[self].start)
		self.CharacterAdded.fire(self.Character)
	end
	methods.LoadCharacterAsync = methods.LoadCharacter
	revive = function(character: any)
		local players = world.players
		local p = character and players:GetPlayerFromCharacter(character)
		if not p or players.CharacterAutoLoads == false then
			return
		end
		task.delay(players.RespawnTime or 5, function()
			if p.Parent and p.Character == character then
				methods.LoadCharacter(p)
			end
		end)
	end
	function methods.MoveTo(self: any, point: any)
		local d = data[self]
		local body = self.Parent
		d.move = (d.move or 0) + 1
		local ticket = d.move
		local from = body:GetPivot()
		local way = point - from.Position
		task.delay((way * roblox.Vector3.new(1, 0, 1)).Magnitude / math.max(1, self.WalkSpeed or 16), function()
			if d.move == ticket and body.Parent then
				body:PivotTo(from + roblox.Vector3.new(way.X, 0, way.Z))
				self.MoveToFinished.fire(true)
			end
		end)
	end
	function methods.ChangeState() end
	function methods.SetStateEnabled() end
	function methods.GetState(self: any)
		return if self.FloorMaterial == roblox.Enum.Material.Air
			then roblox.Enum.HumanoidStateType.Freefall
			else roblox.Enum.HumanoidStateType.Running
	end
	function methods.Play(self: any)
		data[self].props.Playing = true
	end
	function methods.Stop(self: any)
		data[self].props.Playing = false
	end
	function methods.Emit() end
	-- Remotes copy tables and refuse what Roblox cannot send.
	local function packed(value: any): any
		assert(type(value) ~= "function" and type(value) ~= "thread", "Remotes cannot send functions")
		if type(value) ~= "table" or data[value] then
			return value
		end
		local copy = {}
		for k, v in value do
			assert(type(k) == "string" or type(k) == "number", "Remotes need string or number keys")
			copy[k] = packed(v)
		end
		return copy
	end
	function methods.FireClient(self: any, player: any, ...)
		local args = packed({ ... })
		table.insert(world.sent, { player = player, args = args })
		if world.local_player == player then
			self.OnClientEvent.fire(table.unpack(args))
		end
	end
	function methods.FireAllClients(self: any, ...)
		local args = packed({ ... })
		table.insert(world.sent, { args = args })
		if world.local_player then
			self.OnClientEvent.fire(table.unpack(args))
		end
	end
	function methods.FireServer(self: any, ...)
		assert(world.local_player, "FireServer needs a client")
		local args = packed({ ... })
		table.insert(world.heard, { remote = self, args = args })
		self.OnServerEvent.fire(world.local_player, table.unpack(args))
	end
	function methods.InvokeServer(self: any, ...)
		assert(world.local_player, "InvokeServer needs a client")
		local args = packed({ ... })
		table.insert(world.heard, { remote = self, args = args })
		local answer = data[self].props.OnServerInvoke
		assert(answer, `Nobody answers {self.Name}`)
		return packed(answer(world.local_player, table.unpack(args)))
	end
	function methods.Fire(self: any, ...)
		self.Event.fire(...)
	end

	-- Services
	local services: { [string]: any } = {}
	local function service(name: string, own: any?): any
		local s = make(nil, name)
		special[name] = own
		services[name] = s
		return s
	end
	local players
	players = service("Players", {
		GetPlayers = function()
			return methods.GetChildren(players)
		end,
		GetPlayerByUserId = function(_, id)
			for _, p in data[players].children do
				if p.UserId == id then
					return p
				end
			end
			return nil
		end,
		GetPlayerFromCharacter = function(_, model)
			for _, p in data[players].children do
				if p.Character == model then
					return p
				end
			end
			return nil
		end,
	})
	local stores: { [string]: any } = {}
	local function storeOf(name: string): any
		local kept: { [string]: any } = {}
		local store = stores[name]
			or {
				GetAsync = function(_, key)
					return kept[key]
				end,
				SetAsync = function(_, key, value)
					kept[key] = value
				end,
				UpdateAsync = function(_, key, fn)
					local value = fn(kept[key])
					if value ~= nil then
						kept[key] = value
					end
					return value
				end,
				GetSortedAsync = function(_, up, count)
					local list = {}
					for key, value in kept do
						table.insert(list, { key = key, value = value })
					end
					table.sort(list, function(a, b)
						return if up then a.value < b.value else a.value > b.value
					end)
					return {
						GetCurrentPage = function()
							return table.move(list, 1, math.min(#list, count), 1, {})
						end,
					}
				end,
			}
		stores[name] = store
		return store
	end
	service("DataStoreService", {
		GetDataStore = function(_, name)
			return storeOf(name)
		end,
		GetOrderedDataStore = function(_, name)
			return storeOf("sorted " .. name)
		end,
	})
	service("RunService", {
		IsStudio = function()
			return true
		end,
		IsServer = function()
			return true
		end,
		IsClient = function()
			return false
		end,
	})
	service("Debris", {
		AddItem = function(_, item, seconds)
			task.delay(seconds or 10, function()
				if not data[item].gone then
					item:Destroy()
				end
			end)
		end,
	})
	service("HttpService", {
		GenerateGUID = function()
			order += 1
			return "guid-" .. order
		end,
		JSONEncode = function(_, value)
			return net.jsonEncode(value)
		end,
		JSONDecode = function(_, value)
			return net.jsonDecode(value)
		end,
	})
	-- The curves of Roblox. Whoever films a movement sees whether it gathers speed,
	-- so a tween may not run evenly here when it does not do so there.
	local curves: { [string]: (number) -> number } = {
		Linear = function(t)
			return t
		end,
		Sine = function(t)
			return 1 - math.cos(t * math.pi / 2)
		end,
		Quad = function(t)
			return t ^ 2
		end,
		Cubic = function(t)
			return t ^ 3
		end,
		Quart = function(t)
			return t ^ 4
		end,
		Quint = function(t)
			return t ^ 5
		end,
		Exponential = function(t)
			return if t <= 0 then 0 else 2 ^ (10 * (t - 1))
		end,
		Circular = function(t)
			return 1 - math.sqrt(math.max(0, 1 - t ^ 2))
		end,
		Back = function(t)
			return t * t * (2.70158 * t - 1.70158)
		end,
		Elastic = function(t)
			return if t <= 0 or t >= 1 then t else -(2 ^ (10 * (t - 1))) * math.sin((t - 1.075) * 2 * math.pi / 0.3)
		end,
		Bounce = function(t)
			local x = 1 - t
			local n, d = 7.5625, 2.75
			local y = if x < 1 / d
				then n * x * x
				elseif x < 2 / d then n * (x - 1.5 / d) ^ 2 + 0.75
				elseif x < 2.5 / d then n * (x - 2.25 / d) ^ 2 + 0.9375
				else n * (x - 2.625 / d) ^ 2 + 0.984375
			return 1 - y
		end,
	}
	local function eased(t: number, style: any, direction: any): number
		local curve = curves[if style then style.Name else "Quad"] or curves.Quad
		local way = if direction then direction.Name else "Out"
		t = math.clamp(t, 0, 1)
		if way == "In" then
			return curve(t)
		elseif way == "InOut" then
			return if t < 0.5 then curve(t * 2) / 2 else 1 - curve(2 - t * 2) / 2
		end
		return 1 - curve(1 - t)
	end
	local function between(a: any, b: any, share: number): any
		if type(a) == "number" and type(b) == "number" then
			return a + (b - a) * share
		end
		local kind = typeof(b)
		if typeof(a) == kind and (kind == "Vector3" or kind == "CFrame" or kind == "Color3" or kind == "UDim2" or kind == "Vector2") then
			return a:Lerp(b, share)
		end
		return nil
	end
	service("TweenService", {
		GetValue = function(_, alpha, style, direction)
			return eased(alpha, style, direction)
		end,
		Create = function(_, item, info, goal)
			local tween = { Completed = signal() }
			local turn = 0
			for k in goal do
				-- An unknown property fails when the tween is made, as in Roblox.
				local _ = item[k]
			end
			local long = math.max(info.Time or 1, 1e-3)
			local once = long * (if info.Reverses then 2 else 1)
			local times = (info.RepeatCount or 0) + 1
			function tween.Play()
				turn += 1
				local mine = turn
				local home = {}
				for k in goal do
					home[k] = item[k]
				end
				local from = world.now + (info.Delay or 0)
				local function set(share: number)
					for k, v in goal do
						local now = between(home[k], v, share)
						if now ~= nil then
							item[k] = now
						end
					end
				end
				-- Whatever travels is on its way in between, pictures and people see it there.
				if long > 0.3 or world.fine or times <= 0 then
					task.spawn(function()
						while true do
							task.wait(if world.fine then 1 / 60 else 0.1)
							local passed = world.now - from
							if mine ~= turn or data[item].gone or (times > 0 and passed >= once * times) then
								return
							elseif passed > 0 then
								local at = passed % once
								set(eased((if at > long then once - at else at) / long, info.EasingStyle, info.EasingDirection))
							end
						end
					end)
				end
				if times <= 0 then
					return -- Goes on until somebody stops it.
				end
				task.delay(once * times + (info.Delay or 0), function()
					if mine ~= turn or data[item].gone then
						return
					end
					for k, v in goal do
						item[k] = if info.Reverses then home[k] else v
					end
					tween.Completed.fire(roblox.Enum.PlaybackState.Completed)
				end)
			end
			function tween.Cancel()
				turn += 1
			end
			return tween
		end,
	})
	service("MarketplaceService", {
		UserOwnsGamePassAsync = function()
			return false
		end,
		PromptGamePassPurchase = function() end,
		PromptProductPurchase = function() end,
	})
	service("PolicyService", {
		GetPolicyInfoForPlayerAsync = function()
			return { IsPaidItemTradingAllowed = true, ArePaidRandomItemsRestricted = false }
		end,
	})
	-- Paths are straight lines. Walls do not exist here.
	service("PathfindingService", {
		CreatePath = function()
			local route: any = { Status = roblox.Enum.PathStatus.NoPath, Blocked = signal() }
			function route.ComputeAsync(_, from, to)
				route.points = { { Position = from, Action = 0 }, { Position = to, Action = 0 } }
				route.Status = roblox.Enum.PathStatus.Success
			end
			function route.GetWaypoints()
				return route.points or {}
			end
			function route.Destroy() end
			return route
		end,
	})
	local tags: { [string]: { list: { any }, added: any } } = {}
	local function tag(name: string)
		tags[name] = tags[name] or { list = {}, added = signal() }
		return tags[name]
	end
	service("CaptureService", {
		CaptureScreenshot = function(_, ready)
			world.pictures = (world.pictures or 0) + 1
			ready("rbxtemp://" .. world.pictures)
		end,
		PromptSaveCapturesToGallery = function(_, list, done)
			local kept = {}
			for _, id in list do
				kept[id] = true
			end
			done(kept)
		end,
		PromptShareCapture = function() end,
	})
	service("CollectionService", {
		GetTagged = function(_, name)
			local list = {}
			for _, node in tag(name).list do
				if not data[node].gone then
					table.insert(list, node)
				end
			end
			return list
		end,
		HasTag = function(_, node, name)
			return table.find(tag(name).list, node) ~= nil
		end,
		AddTag = function(_, node, name)
			if not table.find(tag(name).list, node) then
				table.insert(tag(name).list, node)
				tag(name).added.fire(node)
			end
		end,
		GetInstanceAddedSignal = function(_, name)
			return tag(name).added
		end,
	})
	local game: any = make(nil, "DataModel")
	special.DataModel = {
		GameId = if keeps then 1 else 0,
		PlaceId = 0,
		JobId = "local",
		BindToClose = function() end,
		IsLoaded = function()
			return true
		end,
		GetService = function(_, name)
			if not services[name] then
				service(name)
				services[name].Parent = game
			end
			return services[name]
		end,
	}
	special.Seat = {
		-- Somebody is put on it, the way a prompt does.
		Sit = function(seat, h)
			if seat.Occupant == nil then
				if h.SeatPart then
					h.SeatPart.Occupant = nil
				end
				h.SeatPart, h.Sit, seat.Occupant = seat, true, h
			end
		end,
	}
	special.VehicleSeat = special.Seat
	special.Workspace = {
		BulkMoveTo = function(_, list, frames)
			assert(#list == #frames, "BulkMoveTo needs as many frames as parts")
			for i, part in list do
				part.CFrame = frames[i]
			end
		end,
		Gravity = 196.2,
		GetServerTimeNow = function()
			return 1800000000 + world.now
		end,
		-- Only straight down is measured, against the map, so wheels find ground.
		-- Every other ray hits nothing. Checks must not rely on those.
		Raycast = function(_, from, way, params)
			if way.X ~= 0 or way.Z ~= 0 or way.Y >= 0 then
				return world.ray(from, way, params)
			end
			return world.below(from, -way.Y)
		end,
		-- Parts whose box comes this close, of the map and of what the game made.
		GetPartBoundsInRadius = function(_, at, radius)
			return world.near(at, radius)
		end,
	}
	local function import(real: any, parent: any)
		local node = make(real)
		if parent then
			data[node].parent = parent
			table.insert(data[parent].children, node)
		end
		data[node].attributes = real:GetAttributes()
		for _, name in real:GetTags() do
			local list = tag(name).list
			table.insert(list, node)
		end
		for _, c in real:GetChildren() do
			import(c, node)
		end
		return node
	end
	for _, name in { "Workspace", "ReplicatedStorage", "ServerScriptService", "Lighting", "StarterPlayer" } do
		services[name] = import(place:GetService(name), game)
	end
	-- A game that says nothing about its light has the light of an empty place.
	for key, value in
		{
			ClockTime = 14.5,
			Brightness = 3,
			ExposureCompensation = 0,
			Ambient = roblox.Color3.fromRGB(70, 70, 70),
			OutdoorAmbient = roblox.Color3.fromRGB(70, 70, 70),
		} :: { [string]: any }
	do
		local ok, set = pcall(function()
			return data[services.Lighting].real[key]
		end)
		if not ok or set == nil then
			data[services.Lighting].props[key] = value
		end
	end
	if not services.Workspace:FindFirstChild("Terrain") then
		make(nil, "Terrain").Parent = services.Workspace
	end
	for _, s in services do
		if not data[s].parent then
			adopt(s, game)
		end
	end
	world.game, world.workspace, world.players = game, services.Workspace, players

	-- Code
	local loaded: { [any]: any } = {}
	local env: any = {
		task = task,
		game = game,
		workspace = services.Workspace,
		warn = function(...)
			local words = {}
			for _, v in { ... } do
				table.insert(words, tostring(v))
			end
			table.insert(world.warnings, table.concat(words, " "))
		end,
		print = function() end,
		os = table.freeze({
			clock = function()
				return world.now
			end,
			time = function()
				return 1800000000 + math.floor(world.now)
			end,
			date = os.date,
		}),
		typeof = function(value: any)
			return if data[value] then "Instance" elseif type(value) == "table" and rawget(value, "content") then "Content" else typeof(value)
		end,
	}
	for name in
		string.gmatch(
			"assert error pcall xpcall select type tostring tonumber setmetatable getmetatable rawget rawset rawequal rawlen next pairs ipairs unpack math table string coroutine bit32 buffer utf8 debug vector",
			"%w+"
		)
	do
		env[name] = (getfenv(0) :: any)[name]
	end
	for name, value in roblox do
		if env[name] == nil and name ~= "Instance" and type(name) == "string" and name:match("^%u") then
			env[name] = value
		end
	end
	-- Not part of Lune. Plain tables hold what the code sets.
	env.TweenInfo = {
		new = function(time: number?, style: any, direction: any, count: number?, back: boolean?, wait: number?)
			return { Time = time or 1, EasingStyle = style, EasingDirection = direction, RepeatCount = count or 0, Reverses = back or false, Delay = wait or 0 }
		end,
	}
	env.Random = {
		new = function(seed: number?)
			local state = (seed or 1) % 2147483647
			local function roll(): number
				state = (state * 48271 + 11) % 2147483647
				return state / 2147483647
			end
			roll()
			return {
				NextNumber = function(_, low: number?, high: number?)
					return (low or 0) + roll() * ((high or 1) - (low or 0))
				end,
				NextInteger = function(_, low: number, high: number)
					return low + math.floor(roll() * (high - low + 1))
				end,
			}
		end,
	}
	for _, name in { "RaycastParams", "OverlapParams" } do
		env[name] = {
			new = function()
				return {}
			end,
		}
	end
	env.Instance = {
		new = function(class: string, parent: any)
			local ok, real = pcall(roblox.Instance.new, class)
			assert(ok, "Unable to create an Instance of type " .. class)
			local node = make(real)
			if class == "ProximityPrompt" then
				table.insert(world.prompts, node)
			end
			node.Parent = parent
			return node
		end,
	}
	local function execute(script: any, side: any?): any
		local scope = setmetatable({ script = script }, { __index = side or env })
		return luau.load(data[script].real.Source, {
			debugName = script:GetFullName(),
			environment = scope :: any,
			injectGlobals = false,
		})()
	end
	env.require = function(script: any)
		assert(data[script] and data[script].class == "ModuleScript", "Attempted to call require with invalid argument(s)")
		if loaded[script] == nil then
			loaded[script] = execute(script)
			assert(loaded[script] ~= nil, "Module code did not return exactly one value")
		end
		return loaded[script]
	end
	world.require = env.require

	-- Control for checks
	local function advance(seconds: number)
		local goal = world.now + seconds
		while true do
			if not queue[1] or queue[1].at > goal then
				break
			end
			local row = pop()
			if row.gone then
				continue
			end
			world.now = math.max(world.now, row.at)
			resume(row.thread, table.unpack(row.args))
		end
		world.now = goal
	end
	-- Whoever sits is carried along by the seat, and who stands up leaves it free.
	local function seated()
		for _, p in services.Players:GetPlayers() do
			local h = p.Character and p.Character:FindFirstChildOfClass("Humanoid")
			local seat = h and h.SeatPart
			if seat and h.Sit then
				p.Character:PivotTo(seat.CFrame * roblox.CFrame.new(0, 2, 0))
			elseif seat then
				seat.Occupant = nil
				h.SeatPart = nil
			end
		end
	end
	function world.run(seconds: number)
		seated()
		if world.frame then
			-- With a screen attached, time passes in frames.
			local left = seconds
			while left > 1e-6 do
				local step = math.min(left, 1 / 30)
				advance(step)
				seated()
				world.frame(step)
				left -= step
			end
		else
			advance(seconds)
		end
		seated()
		local beat = data[services.RunService].signals.Heartbeat
		if beat then
			beat.fire(seconds)
		end
	end
	-- The clock jumps and everything that waited runs once, for long pauses in
	-- which nothing else is measured. Short jumps, because a server that stands
	-- still for minutes loses its hold on the saves.
	function world.skip(seconds: number)
		local left = seconds
		while left > 0 do
			local jump = math.min(left, 10)
			world.now += jump * 0.99
			world.run(jump * 0.01)
			left -= jump
		end
	end
	-- Replaces a server module with an empty one, to see what depends on it.
	function world.disable(id: string)
		local node = services.ServerScriptService:FindFirstChild("Trendforge"):FindFirstChild("Systems")
		for part in id:gmatch("[^/]+") do
			node = node and node:FindFirstChild(part)
		end
		assert(node, "There is no server module " .. id)
		loaded[node] = {}
	end
	-- Other values for systems, before anything runs. A scenario of an approved core
	-- begins as the core began, also in a whole game that begins elsewhere.
	function world.begin(from: { [string]: { [string]: any } }?)
		local list = env.require(services.ReplicatedStorage:FindFirstChild("Trendforge"):FindFirstChild("Config"))
		for id, values in from or {} do
			for key, value in values do
				if list.systems[id] then
					list.systems[id][key] = value
				end
			end
		end
	end
	function world.boot()
		for _, script in services.ServerScriptService:GetDescendants() do
			if data[script].class == "Script" then
				task.spawn(execute, script)
			end
		end
		world.run(0.2)
	end
	function world.system(id: string): any
		local node = services.ServerScriptService:FindFirstChild("Trendforge"):FindFirstChild("Systems")
		for part in id:gmatch("[^/]+") do
			node = node and node:FindFirstChild(part)
		end
		return node and env.require(node)
	end
	local count = 0
	function world.embody(p: any, at: any)
		local character = env.Instance.new("Model")
		character.Name = p.Name
		for name, shape in { HumanoidRootPart = { 0, 0, 2, 2 }, Head = { 0, 1.5, 2, 1 }, RightHand = { 1.5, -0.8, 1, 0.3 }, LeftHand = { -1.5, -0.8, 1, 0.3 }, UpperTorso = { 0, 0.2, 2, 1.6 } } do
			local part = env.Instance.new("Part", character)
			part.Name = name
			part.Size = roblox.Vector3.new(shape[3], shape[4], 1)
			part.CFrame = roblox.CFrame.new(shape[1], shape[2], 0)
		end
		character.PrimaryPart = character:FindFirstChild("HumanoidRootPart")
		-- Roblox holds a body together with its own joints.
		for _, part in character:GetChildren() do
			if part ~= character.PrimaryPart then
				local joint = {}
				data[joint] = { props = { Part0 = character.PrimaryPart, Part1 = part } }
				for _, one in { part, character.PrimaryPart } do
					data[one].welds = data[one].welds or {}
					table.insert(data[one].welds, joint)
				end
			end
		end
		local h = env.Instance.new("Humanoid", character)
		h.Health, h.MaxHealth = 100, 100
		data[p].props.Character = character
		character:PivotTo(at)
		character.Parent = services.Workspace
	end
	-- Whoever was here before and comes back has the same number and finds what was saved.
	function world.join(at: any, back: number?): any
		count += if back then 0 else 1
		local id = back or count
		local p = make(nil, "Player")
		data[p].props.Name = "Tester" .. id
		data[p].props.UserId = id
		data[p].props.DisplayName = "Player" .. id
		data[p].props.CameraMaxZoomDistance = 128
		data[p].props.CameraMinZoomDistance = 0.5
		data[p].start = at
		world.embody(p, at)
		p.Parent = players
		players.PlayerAdded.fire(p)
		p.CharacterAdded.fire(p.Character)
		world.run(0.3)
		return p
	end
	function world.leave(p: any)
		players.PlayerRemoving.fire(p)
		p.Parent = nil
		if p.Character then
			p.Character:Destroy()
		end
		world.run(0.3)
	end
	function world.move(p: any, at: any)
		-- A seat holds on to its body, so whoever is put elsewhere stands up first.
		local h = p.Character:FindFirstChildOfClass("Humanoid")
		if h and h.SeatPart then
			h.SeatPart.Occupant = nil
			h.SeatPart, h.Sit = nil, false
		end
		p.Character:PivotTo(if typeof(at) == "CFrame" then at else roblox.CFrame.new(at))
	end
	-- Out of the world: Roblox takes away what falls below its lowest height.
	function world.fall(p: any)
		local deep = world.workspace.FallenPartsDestroyHeight
		world.move(p, roblox.Vector3.new(0, (if type(deep) == "number" then deep else -500) - 10, 0))
		p.Character:FindFirstChildOfClass("Humanoid").Health = 0
	end
	-- Uses a prompt as a player would: only when it is on and close enough.
	-- `pass` lets the time of a long hold go by in steps. When it returns false the
	-- hand lets go before the end.
	function world.use(p: any, part: any, pass: ((number) -> any)?): boolean
		local prompt = part:FindFirstChildOfClass("ProximityPrompt")
		local root = p.Character.PrimaryPart
		if not prompt or not prompt.Enabled or (root.Position - part.Position).Magnitude > prompt.MaxActivationDistance then
			return false
		end
		prompt.PromptButtonHoldBegan.fire(p)
		local kept = (pass or world.run)(prompt.HoldDuration)
		if kept == false or not prompt.Enabled or (root.Position - part.Position).Magnitude > prompt.MaxActivationDistance then
			prompt.PromptButtonHoldEnded.fire(p)
			return false
		end
		prompt.Triggered.fire(p)
		prompt.PromptButtonHoldEnded.fire(p)
		world.run(0.05)
		return true
	end
	-- The two ends of a press, for whoever does something else in between.
	function world.grasp(p: any, prompt: any)
		prompt.PromptButtonHoldBegan.fire(p)
	end
	function world.release(p: any, prompt: any, done: boolean)
		if done then
			prompt.Triggered.fire(p)
		end
		prompt.PromptButtonHoldEnded.fire(p)
	end
	-- Somebody who lets go before the button is through.
	function world.hold(p: any, part: any, seconds: number, pass: ((number) -> any)?): boolean
		local prompt = part:FindFirstChildOfClass("ProximityPrompt")
		if not prompt or not prompt.Enabled or seconds >= prompt.HoldDuration then
			return false
		end
		prompt.PromptButtonHoldBegan.fire(p);
		(pass or world.run)(seconds)
		prompt.PromptButtonHoldEnded.fire(p)
		world.run(0.05)
		return true
	end
	-- Games with a ready check only start once enough players confirmed at spawn.
	function world.enter(roster: { any })
		local spot = services.Workspace:FindFirstChild("SpawnLocation")
		local root = services.ReplicatedStorage:FindFirstChild("Trendforge")
		if not spot or not spot:FindFirstChildOfClass("ProximityPrompt") or root:GetAttribute("EntryOpen") then
			return
		end
		for _ = 1, 8 do
			for _, p in roster do
				if not p:GetAttribute("EntryReady") then
					world.move(p, spot.Position + roblox.Vector3.new(0, 3, 0))
					world.use(p, spot)
				end
			end
			world.run(3.6)
			if root:GetAttribute("EntryOpen") then
				return
			end
			table.insert(roster, world.join(spot.CFrame + roblox.Vector3.new(0, 3, 0)))
		end
		error("The ready check never starts the game")
	end
	local cells: { [string]: { any } }? = nil
	-- Where a ray enters a box, as a share of its length, or nil.
	local function enters(a: any, d: any, size: any): number?
		local near, far = 0, 1
		for _, axis in { "X", "Y", "Z" } do
			local half = size[axis] / 2
			if math.abs(d[axis]) < 1e-9 then
				if math.abs(a[axis]) > half then
					return nil
				end
			else
				local t1, t2 = (-half - a[axis]) / d[axis], (half - a[axis]) / d[axis]
				near, far = math.max(near, math.min(t1, t2)), math.min(far, math.max(t1, t2))
			end
		end
		return if near <= far then near else nil
	end
	local still: { any }? = nil
	-- Lines of sight against the map and every player.
	function world.ray(from: any, way: any, params: any): any
		if not still then
			still = {}
			local map = services.Workspace:FindFirstChild("Map")
			for _, part in if map then map:GetDescendants() else {} do
				if part:IsA("BasePart") and part.CanQuery and part.Anchored then
					local at = part.Position
					table.insert(still :: any, { part = part, x = at.X, y = at.Y, z = at.Z, reach = part.Size.Magnitude / 2 })
				end
			end
		end
		local only = params ~= nil and params.FilterType == roblox.Enum.RaycastFilterType.Include
		local skip = if params and not only then params.FilterDescendantsInstances or {} else {}
		local function skipped(part: any): boolean
			for _, root in skip do
				if part == root or part:IsDescendantOf(root) then
					return true
				end
			end
			return false
		end
		local long = way.Magnitude
		local fx, fy, fz = from.X, from.Y, from.Z
		local ux, uy, uz = way.X / long, way.Y / long, way.Z / long
		local best, hit = 1, nil
		local function try(part: any)
			local share =
				enters(part.CFrame:PointToObjectSpace(from), part.CFrame:VectorToObjectSpace(way), part.Size)
			if share and share < best and not skipped(part) and not (params and params.RespectCanCollide and not part.CanCollide) then
				best, hit = share, part
			end
		end
		for _, row in still :: any do
			-- Plain numbers, a scene asks this for every part in every frame.
			local ax, ay, az, reach = row.x - fx, row.y - fy, row.z - fz, row.reach
			local along = math.clamp(ax * ux + ay * uy + az * uz, 0, long)
			local bx, by, bz = ax - ux * along, ay - uy * along, az - uz * along
			if bx * bx + by * by + bz * bz <= reach * reach and row.part.CanQuery then
				try(row.part)
			end
		end
		for _, p in if only then {} else players:GetPlayers() do
			for _, part in if p.Character then p.Character:GetChildren() else {} do
				if part:IsA("BasePart") then
					try(part)
				end
			end
		end
		-- What the game put up while it runs, when the ray is meant for it.
		local props = services.Workspace:FindFirstChild("Props")
		if props and (not only or table.find(params.FilterDescendantsInstances or {}, props)) then
			for _, part in props:GetDescendants() do
				if part:IsA("BasePart") and part.CanQuery then
					try(part)
				end
			end
		end
		if not hit then
			return nil
		end
		-- The side of the box it came through.
		local through = from + way * best
		local p, half = hit.CFrame:PointToObjectSpace(through), hit.Size / 2
		local least, normal = math.huge, roblox.Vector3.yAxis
		for _, axis in { "X", "Y", "Z" } do
			local gap = math.abs(math.abs(p[axis]) - half[axis])
			if gap < least then
				local sign = if p[axis] < 0 then -1 else 1
				least = gap
				normal = hit.CFrame:VectorToWorldSpace(
					roblox.Vector3.new(if axis == "X" then sign else 0, if axis == "Y" then sign else 0, if axis == "Z" then sign else 0)
				)
			end
		end
		return { Instance = hit, Distance = best * long, Position = through, Normal = normal }
	end
	local nearby: { [string]: { any } }? = nil
	function world.near(at: any, radius: number): { any }
		local cell = 16
		if not nearby then
			local made = {}
			local map = services.Workspace:FindFirstChild("Map")
			for _, part in if map then map:GetDescendants() else {} do
				if part:IsA("BasePart") and part.CanQuery then
					local c, far = part.Position, part.Size.Magnitude / 2
					for i = (c.X - far) // cell, (c.X + far) // cell do
						for k = (c.Z - far) // cell, (c.Z + far) // cell do
							local key = i .. "," .. k
							made[key] = made[key] or {}
							table.insert(made[key], part)
						end
					end
				end
			end
			nearby = made
		end
		local out, had = {}, {}
		for i = (at.X - radius) // cell, (at.X + radius) // cell do
			for k = (at.Z - radius) // cell, (at.Z + radius) // cell do
				for _, part in (nearby :: any)[i .. "," .. k] or {} do
					if had[part] then
						continue
					end
					had[part] = true
					local p, h = part.CFrame:PointToObjectSpace(at), part.Size / 2
					local x, y, z = math.max(0, math.abs(p.X) - h.X), math.max(0, math.abs(p.Y) - h.Y), math.max(0, math.abs(p.Z) - h.Z)
					if x * x + y * y + z * z <= radius * radius then
						table.insert(out, part)
					end
				end
			end
		end
		return out
	end
	function world.below(from: any, reach: number): any
		if not cells then
			local made = {}
			local map = services.Workspace:FindFirstChild("Map")
			for _, part in if map then map:GetDescendants() else {} do
				if part:IsA("BasePart") and part.CanQuery and part.Anchored then
					local size, pose = part.Size, part.CFrame
					local x, z = pose.X, pose.Z
					local wide = math.abs(pose.RightVector.X) * size.X + math.abs(pose.UpVector.X) * size.Y + math.abs(pose.LookVector.X) * size.Z
					local deep = math.abs(pose.RightVector.Z) * size.X + math.abs(pose.UpVector.Z) * size.Y + math.abs(pose.LookVector.Z) * size.Z
					local tall = math.abs(pose.RightVector.Y) * size.X + math.abs(pose.UpVector.Y) * size.Y + math.abs(pose.LookVector.Y) * size.Z
					-- The outer box as plain numbers rules out most parts at once.
					local row = {
						part = part,
						half = { size.X / 2, size.Y / 2, size.Z / 2 },
						pose = pose,
						down = pose:VectorToObjectSpace(roblox.Vector3.new(0, -1, 0)),
						x = x,
						z = z,
						wide = wide / 2 + 0.01,
						deep = deep / 2 + 0.01,
						top = pose.Y + tall / 2 + 0.01,
						foot = pose.Y - tall / 2 - 0.01,
					}
					for i = (x - wide / 2) // 64, (x + wide / 2) // 64 do
						for k = (z - deep / 2) // 64, (z + deep / 2) // 64 do
							local key = i .. "," .. k
							made[key] = made[key] or {}
							table.insert(made[key], row)
						end
					end
				end
			end
			cells = made
		end
		local best, hit = reach, nil
		local x, y, z = from.X, from.Y, from.Z
		for _, row in (cells :: any)[x // 64 .. "," .. z // 64] or {} do
			if
				math.abs(x - row.x) > row.wide
				or math.abs(z - row.z) > row.deep
				or y < row.foot
				or y - best > row.top
			then
				continue
			end
			local a, d = row.pose:PointToObjectSpace(from), row.down
			local near, far = 0, best
			for i, axis in { "X", "Y", "Z" } do
				local half = row.half[i]
				local at, by = a[axis], d[axis]
				if math.abs(by) < 1e-6 then
					if math.abs(at) > half then
						far = -1
					end
				else
					local t1, t2 = (-half - at) / by, (half - at) / by
					near, far = math.max(near, math.min(t1, t2)), math.min(far, math.max(t1, t2))
				end
			end
			if near <= far and near < best then
				best, hit = near, row.part
			end
		end
		-- Grown land has no parts, its own system knows how high it lies.
		local map = services.Workspace:FindFirstChild("Map")
		local land = if map and map:FindFirstChild("Land") then world.system("world/land") else nil
		local high = land and land:Height(x, z)
		if high and y >= high and y - high < best then
			best, hit = y - high, services.Workspace:FindFirstChild("Terrain")
		end
		return if hit
			then { Instance = hit, Distance = best, Position = from - roblox.Vector3.new(0, best, 0), Normal = roblox.Vector3.yAxis }
			else nil
	end
	function world.sit(p: any, seat: any?)
		local h = p.Character:FindFirstChildOfClass("Humanoid")
		if h.SeatPart then
			h.SeatPart.Occupant = nil
		end
		h.SeatPart = seat
		h.Sit = seat ~= nil
		if seat then
			seat.Occupant = h
		end
		world.run(0.1)
	end
	-- A body its own client moves, with LinearVelocity and AlignOrientation on the
	-- root as in every arcade vehicle of code. It has no weight and hits nothing.
	function world.drive(p: any, dt: number)
		local root = p.Character and p.Character.PrimaryPart
		local pull = root and root:FindFirstChildOfClass("LinearVelocity")
		if not pull or root.Anchored then
			return
		end
		local turn = root:FindFirstChildOfClass("AlignOrientation")
		local from = root.CFrame
		local to = roblox.CFrame.new(from.Position + pull.VectorVelocity * dt) * (if turn then turn.CFrame.Rotation else from.Rotation)
		root.AssemblyLinearVelocity = pull.VectorVelocity
		root.CFrame = to
	end
	-- Carries a plane along an arc and sets it down at the sink speed. There is no
	-- flight physics here, only ground contact and what the game makes of it.
	function world.fly(p: any, seat: any, goal: any, sink: number)
		local from = seat.Position
		local flat = (goal - from) * roblox.Vector3.new(1, 0, 1)
		local high = math.max(from.Y, goal.Y) + 50
		local rest = goal.Y + 2.6
		local function at(x: number, y: number, velocity: any)
			local spot = from + flat * x
			seat.Parent:PivotTo(roblox.CFrame.new(spot.X, y, spot.Z) * seat.CFrame.Rotation)
			seat.AssemblyLinearVelocity = velocity
			p.Character:PivotTo(roblox.CFrame.new(spot.X, y + 2, spot.Z))
			world.run(0.1)
		end
		local steps = math.max(20, math.ceil(flat.Magnitude / 7))
		local speed = flat / (steps * 0.1)
		for i = 1, steps do
			local x = i / steps
			at(x, from.Y + (high - from.Y) * math.min(1, x * 3), speed)
		end
		local y = high
		while y > rest do
			y = math.max(rest, y - math.max(sink, 2) * 0.1)
			at(1, y, roblox.Vector3.new(0, -sink, 0))
		end
		at(1, rest, roblox.Vector3.zero)
		world.run(0.6)
	end
	-- What the screen of a player sends through core/net.
	local serials: { [any]: number } = {}
	function world.tell(p: any, topic: string, what: any)
		serials[p] = (serials[p] or 0) + 1
		world.game:GetService("ReplicatedStorage"):FindFirstChild("Trendforge"):FindFirstChild("RisebrickBus").OnServerEvent.fire(p, serials[p], topic, what)
	end
	function world.touch(part: any, p: any)
		part.Touched.fire(p.Character.PrimaryPart)
		world.run(0.05)
	end
	world.internal = {
		data = data,
		env = env,
		execute = execute,
		make = make,
		players = players,
		services = services,
		signal = signal,
		special = special,
		task = task,
	}
	return world
end

return { open = open, roblox = roblox }
