--!strict
-- How a player sees the game, and the look at their own hands while they work.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local GuiService = game:GetService("GuiService")
local player = Players.LocalPlayer
local S = {} :: any
local connection: RBXScriptConnection?
-- What somebody works at, since when, and how far the camera has come (0 to 1).
local spot: BasePart? = nil
local last = -100
local near = 0
local from: CFrame? = nil
-- What the work is meant for while the game sends somebody there.
local aimed: Vector3? = nil
local till = 0
local shown: { wish: string, at: BasePart?, side: number } = { wish = "", at = nil, side = 1 }
local known: { [BasePart]: boolean } = setmetatable({}, { __mode = "k" }) :: any
-- Places at which the wide view stands in something.
local tight: BasePart? = nil
local first: { at: Instance?, when: number } = { at = nil, when = -100 }

function S:Init(cfg: any, ctx: any)
	S.distance = cfg.distance
	S.start = cfg.start
	S.hands = cfg.hands
	S.indoors = cfg.indoors
	S.rules = ctx.shared["camera/modes"]
	S.seq = ctx.systems["camera/sequence"]
	S.own = ctx.systems["player/hands"] ~= nil
end
function S:Set(mode: string, arg: any)
	assert(S.rules.valid(mode, arg), "missing view target")
	if connection then
		connection:Disconnect()
		connection = nil
	end
	S.mode = mode
	player.CameraMode = if mode == "first" then Enum.CameraMode.LockFirstPerson else Enum.CameraMode.Classic
	local h = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
	if h then
		h.CameraOffset = if mode == "shoulder" then Vector3.new(2, 1, 0) else Vector3.zero
	end
	if not S.rules.scripted(mode) then
		local c = workspace.CurrentCamera
		if c then
			c.CameraType = Enum.CameraType.Custom
		end
		return
	end
	connection = RunService.RenderStepped:Connect(function()
		local c = workspace.CurrentCamera
		if not c or (S.seq and S.seq:IsPlaying()) then
			return
		end
		c.CameraType = Enum.CameraType.Scriptable
		if mode == "fixed" then
			c.CFrame = arg
		elseif mode == "vehicle" then
			if not arg.Parent then
				S:Set("default", nil)
				return
			end
			c.CFrame =
				CFrame.lookAt(arg.Position - arg.CFrame.LookVector * S.distance + Vector3.new(0, 5, 0), arg.Position)
		elseif player.Character then
			local center = player.Character:GetPivot().Position
			c.CFrame = CFrame.lookAt(center + Vector3.new(0, S.distance, 0.1), center)
		end
	end)
end
-- Looks at the hands of whoever works at this part, nil ends it.
function S:Work(part: BasePart?)
	spot = part
	if part then
		known[part] = true
	end
	last = os.clock()
end
function S:Working(): boolean
	return spot ~= nil
end
local function body(): (BasePart?, Humanoid?)
	local character = player.Character
	local h = character and character:FindFirstChildOfClass("Humanoid")
	return if character then character.PrimaryPart else nil, h
end
local function pressed(prompt: ProximityPrompt)
	local part = prompt.Parent
	local root = body()
	if not root or not part or not part:IsA("BasePart") then
		return
	end
	local now = os.clock()
	local feet = root.Position.Y - 3
	-- Once is a door or a switch, again at the same table is work.
	-- Again at the same table is work, and who comes back to a place they worked at
	-- already is at work at once.
	local again = first.at == part and now - first.when < S.rules.again and S.rules.desk(feet, part.Position.Y)
	if part == spot then
		last = now
	elseif known[part] or again then
		S:Work(part)
	end
	first = { at = part, when = now }
end
local function three(v: Vector3): { number }
	return { v.X, v.Y, v.Z }
end
-- The view from one shoulder, and how much of the way to it is free.
local function seen(head: Vector3, place: Vector3, side: number): (CFrame, number)
	local e, l
	if aimed then
		e, l = S.rules.aim(three(head), three(place), three(aimed), side)
	else
		e, l = S.rules[if S.own then "eyes" else "work"](three(head), three(place), side)
	end
	local eye = Vector3.new(e[1], e[2], e[3])
	local rule = RaycastParams.new()
	rule.FilterDescendantsInstances = { player.Character :: Model }
	rule.FilterType = Enum.RaycastFilterType.Exclude
	local wall = workspace:Raycast(head, eye - head, rule)
	local free = 1
	if wall then
		free = math.max(0.2, (wall.Position - head).Magnitude / (eye - head).Magnitude - 0.15)
	end
	return CFrame.lookAt(head + (eye - head) * free, Vector3.new(l[1], l[2], l[3])), free
end
-- Whoever looks out of their own head does not see it from inside.
local gone: { BasePart }? = nil
local function vanish(on: boolean)
	if on and not gone then
		local list = {}
		local character = player.Character
		for _, one in if character then character:GetDescendants() else {} do
			if one:IsA("BasePart") then
				table.insert(list, one)
			end
		end
		gone = list
	end
	for _, one in gone or {} do
		one.LocalTransparencyModifier = if on then 1 else 0
	end
	if not on then
		gone = nil
	end
end
-- How far the camera may go back, and what the game had set before.
local open: number? = nil
local kept: number? = nil
local measured = 0
local function ceiling(root: BasePart): number?
	local rule = RaycastParams.new()
	rule.FilterDescendantsInstances = { player.Character :: Model }
	rule.FilterType = Enum.RaycastFilterType.Exclude
	local head, top = root.Position + Vector3.new(0, 1.5, 0), nil :: number?
	-- One beam or lamp is no ceiling, the highest of three counts.
	for _, side in { Vector3.zero, Vector3.new(3.5, 0, 2), Vector3.new(-3, 0, -3.5) } do
		local hit = workspace:Raycast(head + side, Vector3.new(0, 40, 0), rule)
		if not hit then
			return nil
		end
		top = math.max(top or 0, hit.Position.Y - head.Y)
	end
	return top
end
local function closer()
	local now = player.CameraMaxZoomDistance
	if kept and now ~= kept then
		-- Somebody else decides, like the cabin of a plane.
		kept, open = nil, nil
		return
	end
	local root = body()
	local far = if root and not root.Anchored then S.rules.under(ceiling(root)) else kept
	if far and (kept or now > far) then
		open = open or now
		if not kept or math.abs(kept - far) > 1 then
			kept = far
			player.CameraMaxZoomDistance = far
		end
	elseif kept and open then
		player.CameraMaxZoomDistance = open
		kept, open = nil, nil
	end
end
-- A moment the game shows: who is in it, from where, and when it began.
local moment: { eye: Vector3, to: Vector3, at: Vector3, begin: number, long: number }? = nil
-- Shows the people or things at these places for some seconds: a table everybody
-- sits at, a guest who eats, a wall that stands. The camera finds a free view
-- itself, so give the heads and never the thing in their middle.
function S:Show(places: { Vector3 }, seconds: number)
	if #places == 0 or (S.seq and S.seq:IsPlaying()) then
		return
	end
	local middle, span = Vector3.zero, 0
	for _, at in places do
		middle += at / #places
	end
	for _, at in places do
		span = math.max(span, (at - middle).Magnitude)
	end
	local rule = RaycastParams.new()
	local out: { Instance } = {}
	for _, p in Players:GetPlayers() do
		if p.Character then
			table.insert(out, p.Character)
		end
	end
	rule.FilterDescendantsInstances = out
	rule.FilterType = Enum.RaycastFilterType.Exclude
	local reach = math.clamp(span * 1.7 + 8, 11, 24)
	-- Who is there turns the face to somewhere, that is the side to stand on.
	local face = Vector3.zero
	for _, p in Players:GetPlayers() do
		local trunk = p.Character and p.Character.PrimaryPart
		for _, at in if trunk then places else {} do
			if ((trunk :: BasePart).Position - at).Magnitude < 5 then
				face += (trunk :: BasePart).CFrame.LookVector
				break
			end
		end
	end
	face = if face.Magnitude > 0.2 then face.Unit else face
	local function vector(v: { number }): Vector3
		return Vector3.new(v[1], v[2], v[3])
	end
	-- Guests, lamps and things the game brought itself are no obstacles for a ray,
	-- a hat right before the lens still fills the picture.
	local loose: { BasePart } = {}
	local map = workspace:FindFirstChild("Map")
	for _, item in workspace:GetChildren() do
		if item ~= map and not table.find(out, item) then
			for _, part in item:GetDescendants() do
				if part:IsA("BasePart") and part.Transparency < 0.6 and part.Size.Magnitude > 1 and (part.Position - middle).Magnitude < reach + part.Size.Magnitude then
					table.insert(loose, part)
				end
			end
		end
	end
	local way, far = S.rules.vantage(reach, function(w: { number }): number
		local hit = workspace:Raycast(middle, vector(w) * (reach + 1), rule)
		return if hit then (hit.Position - middle).Magnitude else reach + 1
	end, function(w: { number }, long: number): (number, number)
		local eye = middle + vector(w) * long
		local share, covered = 0, 0
		-- A ray that begins inside of something does not notice it.
		if #workspace:GetPartBoundsInRadius(eye, 0.7) > 0 then
			return 0, 1
		end
		for _, part in loose do
			for _, step_ in { 1.6, 3.6, 5.6 } do
				if step_ > long - 3 then
					break
				end
				local at = part.CFrame:PointToObjectSpace(eye:Lerp(middle, step_ / long))
				local half = part.Size / 2
				local gap = Vector3.new(math.max(0, math.abs(at.X) - half.X), math.max(0, math.abs(at.Y) - half.Y), math.max(0, math.abs(at.Z) - half.Z))
				-- The further away, the wider the picture is there.
				covered = math.max(covered, 1 - gap.Magnitude / (0.6 + 0.6 * step_))
			end
		end
		for _, at in places do
			local line = at - eye
			local hit = workspace:Raycast(eye, line, rule)
			local open_ = not hit or (hit.Position - eye).Magnitude > line.Magnitude - 1.6
			-- A back hides the bowl on the table before it.
			for _, one in out do
				local trunk = (one :: Model).PrimaryPart
				local along = if trunk then (trunk.Position - eye):Dot(line.Unit) else 0
				if trunk and along > 0 and along < line.Magnitude - 1.2 and (eye + line.Unit * along - trunk.Position).Magnitude < 1.4 then
					open_ = false
				end
			end
			share += if open_ then 1 / #places else 0
		end
		local pose = CFrame.lookAt(eye, middle)
		for x = -2, 2 do
			for y = -1, 1 do
				local ray = (pose.LookVector + pose.RightVector * x * 0.42 + pose.UpVector * y * 0.42).Unit
				covered += if workspace:Raycast(eye, ray * 5, rule) then 1 / 6 else 0
			end
		end
		return share + vector(w):Dot(face) * 0.25, covered
	end)
	local side = Vector3.new(-way[3], 0, way[1])
	local eye = middle + vector(way) * far
	moment = { eye = eye, to = middle + (vector(way) * 0.86 + side * 0.1) * far, at = middle, begin = os.clock(), long = seconds }
end
function S:Showing(): boolean
	return moment ~= nil
end
local function step(dt: number)
	local camera = workspace.CurrentCamera
	local root, human = body()
	if not camera then
		return
	end
	local m = moment
	if m then
		local t = (os.clock() - m.begin) / m.long
		if t >= 1 or (S.seq and S.seq:IsPlaying()) then
			moment = nil
			if t >= 1 then
				camera.CameraType = Enum.CameraType.Custom
			end
		else
			local ease = if GuiService.ReducedMotionEnabled then 0 else t * t * (3 - 2 * t)
			camera.CameraType = Enum.CameraType.Scriptable
			camera.CFrame = CFrame.lookAt(m.eye:Lerp(m.to, ease), m.at)
		end
		return
	end
	if S.indoors and os.clock() - measured > 0.4 then
		measured = os.clock()
		closer()
	end
	-- A thread one runs up or a hatch one slips through is no work: whoever was away
	-- from it in between has not stayed at a table.
	local once = first.at
	if once and root and (root.Position - (once :: BasePart).Position).Magnitude > 9 then
		first = { at = nil, when = -100 }
	end
	local at = spot
	if at then
		if
			not root
			or not human
			or not at.Parent
			or human.MoveDirection.Magnitude > 0.1
			or os.clock() - last > S.rules.rest
			or player:GetAttribute("Watching") ~= nil
			or (root.Position - at.Position).Magnitude > 9
		then
			spot, at = nil, nil
		end
	end
	if at and not from then
		-- Somebody else holds the camera, a scene or a seat.
		if camera.CameraType ~= Enum.CameraType.Custom or player.CameraMode == Enum.CameraMode.LockFirstPerson then
			return
		end
		from, near = camera.CFrame, 0
		camera.CameraType = Enum.CameraType.Scriptable
	end
	local begin = from
	if not begin then
		return
	end
	if not at or not root or not human then
		-- Roblox takes over where the player stands, without a jump of its own.
		vanish(false)
		from, near, aimed, shown, tight = nil, 0, nil, { wish = "", at = nil, side = 1 }, nil
		if camera.CameraType == Enum.CameraType.Scriptable then
			camera.CameraType = Enum.CameraType.Custom
		end
		return
	end
	near = if GuiService.ReducedMotionEnabled then 1 else math.min(1, near + dt / 0.45)
	local head = root.Position + Vector3.new(0, 1.5, 0)
	-- Where the game sends them now, and a moment longer: a throw wants to be seen.
	local sent = player:GetAttribute("CallAt") or player:GetAttribute("NowAt") or player:GetAttribute("FocusAt") or player:GetAttribute("GoalAt")
	local goal = if typeof(sent) == "Vector3" then sent else nil
	if S.rules.aims(three(at.Position), goal and three(goal)) then
		aimed, till = goal, os.clock() + 1.6
	elseif os.clock() > till then
		aimed = nil
	end
	if tight == at then
		aimed = nil
	end
	local wish = if aimed then "aim" else "work"
	if wish ~= shown.wish or shown.at ~= at then
		-- From the shoulder that is free, decided once so that nothing flickers.
		local _, right = seen(head, at.Position, 1)
		local _, left = seen(head, at.Position, -1)
		if aimed and not S.rules.wide(right, left) then
			tight, aimed = at, nil
			return
		end
		shown = { wish = wish, at = at, side = if right > 0.85 or right >= left then 1 else -1 }
		-- Whoever works looks at it, whoever throws looks where it goes.
		local to = ((aimed or at.Position) - root.Position) * Vector3.new(1, 0, 1)
		if to.Magnitude > 0.5 and not root.Anchored and not human.Sit then
			root.CFrame = CFrame.lookAt(root.Position, root.Position + to)
		end
		begin, near = camera.CFrame, 0
		from = begin
	end
	local pose = seen(head, at.Position, shown.side)
	local ease = near * near * (3 - 2 * near)
	camera.CFrame = begin:Lerp(pose, ease)
	if S.own then
		local inside = (camera.CFrame.Position - head).Magnitude < 1.8
		if inside or gone then
			vanish(inside)
		end
	end
end
function S:Start()
	if S.start ~= "default" then
		local function again()
			if S.mode == nil or S.mode == S.start then
				S:Set(S.start, nil)
			end
		end
		player.CharacterAdded:Connect(function(character)
			character:WaitForChild("Humanoid", 10)
			again()
		end)
		if player.Character then
			again()
		end
	end
	if S.hands then
		game:GetService("ProximityPromptService").PromptTriggered:Connect(pressed)
	end
	RunService.RenderStepped:Connect(step)
end
return S
