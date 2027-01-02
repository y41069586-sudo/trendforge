--!strict
local RunService = game:GetService("RunService")
local S = {} :: any
type Lamp = { light: Light, part: BasePart, own: number, on: boolean, level: number }
local lamps: { Lamp } = {}

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/lamps"]
end
function S:Choose(eye: Vector3)
	local rows = {}
	for i, lamp in lamps do
		rows[i] = { far = (lamp.part.Position - eye).Magnitude - (lamp.light :: any).Range, on = lamp.on }
	end
	for i, on in S.rules.pick(rows, S.cfg.most) do
		lamps[i].on = on
	end
end
-- Everything as it is once somebody stands here: a cut to another place, a picture.
function S:Settle(eye: Vector3)
	if #lamps <= S.cfg.most then
		return
	end
	S:Choose(eye)
	for _, lamp in lamps do
		lamp.light.Brightness = if lamp.on and not lamp.light:GetAttribute("Away") then lamp.own else 0
	end
end
function S:Start()
	local map = workspace:WaitForChild("Map")
	for _, node in map:GetDescendants() do
		local part = node.Parent
		if node:IsA("Light") and part and part:IsA("BasePart") then
			local own = node:GetAttribute("Own")
			table.insert(lamps, { light = node, part = part, own = if type(own) == "number" then own else node.Brightness, on = true, level = 1 })
		end
	end
	if #lamps <= S.cfg.most then
		return
	end
	local wait, first = 0, true
	RunService.Heartbeat:Connect(function(dt)
		wait -= dt
		local camera = workspace.CurrentCamera
		if wait <= 0 and camera then
			wait = 0.3
			S:Choose(camera.CFrame.Position)
		end
		for _, lamp in lamps do
			-- The lights of a house nobody looks into are out anyway (world/building).
			local goal = if lamp.on and not lamp.light:GetAttribute("Away") then lamp.own else 0
			if lamp.light.Brightness ~= goal then
				lamp.light.Brightness = if first then goal else S.rules.fade(lamp.light.Brightness, goal, lamp.own, dt, 0.8)
			end
		end
		first = false
	end)
end
return S
