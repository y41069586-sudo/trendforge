--!strict
local RunService = game:GetService("RunService")
local S = {} :: any
local used: { [Instance]: number } = {}
local float: VectorForce? = nil
S.Count = 0
local function fly(root: BasePart, share: number)
	-- Less weight: a force that carries part of the body.
	if not float or float.Parent ~= root then
		if float then
			float:Destroy()
		end
		local at = root:FindFirstChild("RootAttachment") or Instance.new("Attachment")
		at.Parent = root
		local f = Instance.new("VectorForce")
		f.Attachment0 = at :: Attachment
		f.RelativeTo = Enum.ActuatorRelativeTo.World
		f.ApplyAtCenterOfMass = true
		f.Parent = root
		float = f
	end
	(float :: VectorForce).Force = Vector3.new(0, root.AssemblyMass * workspace.Gravity * share, 0)
end
local function step(dt: number)
	local root, human = S.kit:Body()
	local light = 0
	if root and human then
		local feet = root.Position - Vector3.new(0, human.HipHeight + root.Size.Y / 2, 0)
		for _, part in S.folder:GetChildren() do
			local kind, power = part:GetAttribute("Kind") :: string, part:GetAttribute("Power") :: number
			local box = part:GetAttribute("Box") :: Vector3?
			if not kind or not box or not S.rules.inside(part.CFrame * CFrame.new(0, -part.Size.Y / 2, 0), box, feet) then
				continue
			end
			local v, way = root.AssemblyLinearVelocity, S.rules.way(part:GetAttribute("Turn") :: number)
			if kind == "jump" or kind == "boost" then
				if os.clock() < (used[part] or 0) then
					continue
				end
				used[part] = os.clock() + 0.5
				S.Count += 1
				root.AssemblyLinearVelocity = if kind == "jump" then Vector3.new(v.X, power, v.Z) else way * power + Vector3.new(0, math.max(v.Y, 12), 0)
				if S.feel then
					S.feel:Cue("open", part.Position)
					if kind == "boost" then
						S.feel:Widen(8)
					end
				end
			elseif kind == "wind" then
				root.AssemblyLinearVelocity = S.rules.carry(v, way, power, dt)
			elseif kind == "lift" then
				root.AssemblyLinearVelocity = S.rules.carry(v, Vector3.yAxis, power, dt * 2)
			elseif kind == "pull" then
				local to = part.Position - root.Position
				if to.Magnitude > 2 then
					root.AssemblyLinearVelocity = S.rules.carry(v, to.Unit, power, dt)
				end
			elseif kind == "light" then
				light = math.max(light, math.clamp(1 - power / 100, 0, 0.98))
			end
		end
	end
	if root and light > 0 then
		fly(root, light)
	elseif float then
		float:Destroy()
		float = nil
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/forces"]
	S.kit = ctx.systems["core/kit"]
	S.feel = ctx.systems["fx/feel"]
end
function S:Start()
	S.folder = workspace:WaitForChild("Forces")
	RunService.PreSimulation:Connect(step)
end
return S
