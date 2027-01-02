--!strict
-- The creature as players see and hear it: a body, steps, a tune it hums from
-- where it is, and the dread that comes before it.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local player = Players.LocalPlayer
local S = {} :: any
local view: any = nil
local beat, note = 0, 0
-- Until when somebody who was caught looks it in the face.
local gaze = 0

function S:Body(): any
	return view
end
local function drop()
	if view then
		S.figures:Drop(view.model)
		view.model:Destroy()
		view = nil
	end
end
local function step(node: Instance, now: number, dt: number)
	local at = node:GetAttribute("At") :: Vector3?
	local state = (node:GetAttribute("State") :: string?) or "away"
	if gaze > 0 and view then
		-- The rules may have carried it off already, whoever is held still sees it.
		at, state = view.at, "recover"
	end
	if not at or state == "away" then
		drop()
		return
	end
	if not view then
		view = S.body:Make(S.cfg.kind, at, true)
		view.at = at
	end
	local body = view
	local camera = workspace.CurrentCamera
	if camera and not player:GetAttribute("Watching") then
		local eye = camera.CFrame.Position
		if math.abs(eye.Y - at.Y) < body.tall * body.scale + 3 and gaze == 0 then
			local x, z = S.rules.apart(at.X, at.Z, eye.X, eye.Z, math.clamp(body.tall * body.scale * 0.42, 2.6, 6))
			at = Vector3.new(x, at.Y, z)
		end
	end
	if (at - body.at).Magnitude > 30 then
		body.at = at
	end
	local before = math.floor(body.phase / math.pi)
	local moved = S.body:Move(body, at, dt, 10)
	local going = moved.Magnitude > 0.35
	-- The body knows walking, drawing back, striking and standing.
	local pose = if state == "warn" then "warn" elseif state == "recover" then "recover" elseif going then "walk" else "rest"
	if pose ~= body.state then
		body.state, body.since = pose, now
	end
	local face = (node:GetAttribute("Face") :: Vector3?) or Vector3.zAxis
	local prey = node:GetAttribute("Prey")
	local who = if type(prey) == "number" then Players:GetPlayerByUserId(prey) else nil
	local root = who and who.Character and who.Character.PrimaryPart
	if state == "warn" and root then
		face = root.Position - body.at
	elseif state == "search" and not going then
		-- It looks around, slowly.
		local a = math.sin(now * 1.3) * 1.2
		face = Vector3.new(face.X * math.cos(a) - face.Z * math.sin(a), 0, face.X * math.sin(a) + face.Z * math.cos(a))
	end
	if gaze > 0 and camera then
		face = camera.CFrame.Position - body.at
	end
	S.body:Turn(body, face, dt)
	S.body:Draw(body, now)
	S.body:Hide(body, false)
	local me = player.Character and player.Character.PrimaryPart
	local far = if me then (me.Position - body.at).Magnitude else math.huge
	local mine = prey == player.UserId
	if going and far < 75 and math.floor(body.phase / math.pi) ~= before then
		S.feel:Press(body.at, { kind = "soft", body = "thud", note = -20, volume = if state == "hunt" then 1 else 0.6 })
	end
	if going and far < S.cfg.heard and math.floor(body.phase / math.pi) ~= before then
		local at_ = body.at + Vector3.new(0, body.tall * 0.45, 0)
		for _, ring in S.rules.rings(S.cfg.carries, math.random) do
			task.delay(ring.after, function()
				S.feel:Tone(ring.tone, ring.loud * S.cfg.loud * (if state == "hunt" then 1.4 else 1), at_)
			end)
		end
	end
	if far < 200 and not player:GetAttribute("Watching") then
		S.dread:Near(body.at, S.rules.dread(far, if mine or state == "roam" or state == "search" then state else "roam", (player:GetAttribute("Noticed") :: number?) or 0), mine)
	end
	-- Whoever hears the tune has time. When it stops, it has seen somebody.
	local hums = #S.tune > 0 and (state == "roam" or state == "still" or state == "search")
	if hums and now >= beat and far < S.cfg.heard then
		beat = now + S.cfg.beat
		note = note % #S.tune + 1
		local tone = S.tune[note]
		if tone then
			S.feel:Tone(tone, S.cfg.loud, body.at + Vector3.new(0, body.tall * 0.8, 0))
		end
	end
end
-- The one moment everybody waits for: it bends down to whoever it caught. Without
-- this one only sees a sleeve and then the words.
local function gripped()
	local camera = workspace.CurrentCamera
	local root = player.Character and player.Character.PrimaryPart
	local body = view
	if gaze > 0 or not camera or not root or not body or player:GetAttribute("Watching") then
		return
	end
	local tall = body.tall * body.scale
	local top = body.at + Vector3.new(0, tall * 0.86, 0)
	local to = (root.Position - body.at) * Vector3.new(1, 0, 1)
	to = if to.Magnitude > 0.1 then to.Unit else -camera.CFrame.LookVector
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = { body.model, player.Character :: Instance }
	local reach = tall * 0.38 + 1.4
	local wall = workspace:Raycast(top, to * (reach + 0.6), params)
	if wall then
		reach = math.max(1.8, (wall.Position - top).Magnitude - 0.6)
	end
	local eye = top + to * reach - Vector3.new(0, tall * 0.1, 0)
	local before, wide = camera.CameraType, camera.FieldOfView
	gaze = os.clock() + 1.25
	player:SetAttribute("Gripping", true)
	camera.CameraType = Enum.CameraType.Scriptable
	local from = camera.CFrame
	local goal = CFrame.lookAt(eye, top)
	local link: RBXScriptConnection? = nil
	link = RunService.RenderStepped:Connect(function()
		local left = gaze - os.clock()
		if left > 0 and not player:GetAttribute("Watching") then
			local share = math.min(1, (1.25 - left) / 0.16)
			local shake = math.max(0, left - 0.85) * 0.22
			camera.CFrame = from:Lerp(goal, share * share) * CFrame.new(math.sin(left * 71) * shake, math.cos(left * 57) * shake, 0)
			camera.FieldOfView = wide - 14 * (1 - left / 1.25)
			return
		end
		if link then
			link:Disconnect()
		end
		gaze = 0
		camera.FieldOfView = wide
		if not player:GetAttribute("Watching") then
			camera.CameraType = if before == Enum.CameraType.Scriptable then Enum.CameraType.Custom else before
		end
		player:SetAttribute("Gripping", nil)
	end)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["npc/stalker"]
	S.tune = S.rules.tune(cfg.tune)
	S.body = ctx.systems["npc/body"]
	S.figures = ctx.systems["world/figures"]
	S.feel = ctx.systems["fx/feel"]
	S.dread = ctx.systems["fx/dread"]
end
function S:Start()
	local node = workspace:WaitForChild("Stalker")
	player:GetAttributeChangedSignal("Gripped"):Connect(gripped)
	local passed = 0
	RunService.Heartbeat:Connect(function(dt)
		passed += dt
		if passed < 1 / 40 then
			return
		end
		local now = passed
		passed = 0
		step(node, os.clock(), now)
	end)
end
return S
