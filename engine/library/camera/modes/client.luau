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
local first: { at: Instance?, when: number } = { at = nil, when = -100 }

function S:Init(cfg: any, ctx: any)
	S.distance = cfg.distance
	S.start = cfg.start
	S.hands = cfg.hands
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
local function step(dt: number)
	local camera = workspace.CurrentCamera
	local root, human = body()
	if not camera then
		return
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
	if not at or not root then
		-- Roblox takes over where the player stands, without a jump of its own.
		from, near = nil, 0
		if camera.CameraType == Enum.CameraType.Scriptable then
			camera.CameraType = Enum.CameraType.Custom
		end
		return
	end
	near = if GuiService.ReducedMotionEnabled then 1 else math.min(1, near + dt / 0.45)
	local head, goal = root.Position + Vector3.new(0, 1.5, 0), at.Position
	local e, l = S.rules.work({ head.X, head.Y, head.Z }, { goal.X, goal.Y, goal.Z })
	local eye = Vector3.new(e[1], e[2], e[3])
	-- A wall or a shelf behind the back comes first.
	local rule = RaycastParams.new()
	rule.FilterDescendantsInstances = { player.Character :: Model }
	rule.FilterType = Enum.RaycastFilterType.Exclude
	local wall = workspace:Raycast(head, eye - head, rule)
	if wall then
		eye = head + (eye - head) * math.max(0.2, (wall.Position - head).Magnitude / (eye - head).Magnitude - 0.15)
	end
	local ease = near * near * (3 - 2 * near)
	camera.CFrame = begin:Lerp(CFrame.lookAt(eye, Vector3.new(l[1], l[2], l[3])), ease)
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
