--!strict
local S = {} :: any
local moving: { [BasePart]: any } = {}
function S:Stop(part: BasePart)
	moving[part] = nil
	part.AssemblyLinearVelocity = Vector3.zero
end
function S:Belt(part: BasePart, v: Vector3)
	assert(part.Anchored, "anchor belt")
	S:Stop(part)
	part.AssemblyLinearVelocity = if v.Magnitude > S.speed then v.Unit * S.speed else v
end
function S:Platform(part: BasePart, goal: CFrame, seconds: number)
	assert(part.Anchored, "anchor platform")
	S:Stop(part)
	moving[part] = {
		a = part.CFrame,
		b = goal,
		t = 0,
		d = S.rules.duration((goal.Position - part.Position).Magnitude, seconds, S.speed),
	}
end
function S:Init(cfg: any, ctx: any)
	S.rules = ctx.shared["world/movers"]
	S.speed = cfg.maxSpeed
end
function S:Start()
	while true do
		local dt = task.wait(1 / 30)
		for p, s in moving do
			if not p.Parent then
				moving[p] = nil
				continue
			end
			s.t += dt
			local goal = s.a:Lerp(s.b, S.rules.phase(s.t, s.d))
			p.AssemblyLinearVelocity = (goal.Position - p.Position) / dt
			p.CFrame = goal
		end
	end
end
return S
