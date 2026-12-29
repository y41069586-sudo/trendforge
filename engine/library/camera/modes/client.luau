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
local first: { at: Instance?, when: number } = { at = nil, when = -100 }

function S:Init(cfg: any, ctx: any)
	S.distance = cfg.distance
	S.start = cfg.start
	S.hands = cfg.hands
	S.indoors = cfg.indoors
	S.rules = ctx.shared["camera/modes"]
	S.seq = ctx.systems["camera/sequence"]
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
	if part == spot then
		last = now
	elseif first.at == part and now - first.when < S.rules.again and S.rules.desk(feet, part.Position.Y) then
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
		e, l = S.rules.work(three(head), three(place), side)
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
local function step(dt: number)
	local camera = workspace.CurrentCamera
	local root, human = body()
	if not camera then
		return
	end
	if S.indoors and os.clock() - measured > 0.4 then
		measured = os.clock()
		closer()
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
		from, near, aimed, shown = nil, 0, nil, { wish = "", at = nil, side = 1 }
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
	local wish = if aimed then "aim" else "work"
	if wish ~= shown.wish or shown.at ~= at then
		-- From the shoulder that is free, decided once so that nothing flickers.
		local _, right = seen(head, at.Position, 1)
		local _, left = seen(head, at.Position, -1)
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
