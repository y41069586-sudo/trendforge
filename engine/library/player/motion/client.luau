--!strict
-- Overrides joints after the normal animations ran, blended in and out.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local S = {} :: any
type Body = { joints: { [string]: any }, name: string?, turn: number, from: number, weight: number, last: any }
local bodies: { [Model]: Body } = {}

local function read(character: Model): { [string]: any }
	local joints = {}
	for _, node in character:GetDescendants() do
		if node:IsA("Motor6D") or node.ClassName == "AnimationConstraint" then
			joints[node.Name] = node
		end
	end
	return joints
end
function S:Init(_cfg: any, ctx: any)
	S.rules = ctx.shared["player/motion"]
	S.Shown = 0
end
function S:Start()
	RunService.PreSimulation:Connect(function(dt)
		local camera = workspace.CurrentCamera
		for _, p in Players:GetPlayers() do
			local character = p.Character
			if not character then
				continue
			end
			local name = p:GetAttribute("Motion") :: string?
			local body = bodies[character]
			if not body then
				if not name then
					continue
				end
				local fresh: Body = { joints = read(character), name = nil, turn = -1, from = 0, weight = 0, last = nil }
				body = fresh
				bodies[character] = fresh
				character.Destroying:Once(function()
					bodies[character] = nil
				end)
			end
			local turn = (p:GetAttribute("MotionTurn") or 0) :: number
			if turn ~= body.turn or name ~= body.name then
				body.turn, body.name, body.from = turn, name, os.clock()
			end
			local pose = if name then S.rules.sample(name, os.clock() - body.from) else nil
			body.weight = math.clamp(body.weight + (if pose then dt * 9 else -dt * 6), 0, 1)
			pose = pose or body.last
			body.last = pose
			if not pose or body.weight <= 0 then
				continue
			end
			local root = character.PrimaryPart
			if camera and root and (root.Position - camera.CFrame.Position).Magnitude > 260 then
				continue
			end
			S.Shown += 1
			for joint, a in pose do
				local node = body.joints[joint]
				if node then
					local goal = CFrame.Angles(math.rad(a[1]), math.rad(a[2]), math.rad(a[3]))
					node.Transform = node.Transform:Lerp(goal, body.weight)
				end
			end
		end
	end)
end
return S
