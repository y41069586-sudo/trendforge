--!strict
local RunService = game:GetService("RunService")
local S = {} :: any
type Shown = { i: number, o: any, home: CFrame, part: BasePart?, model: Model?, color: Color3, struck: number }
local shown: { Shown } = {}
local folder: Folder? = nil
local function build(one: any): Shown
	local o = one.o
	local color = Color3.fromHex(o.color)
	local part, model = nil, nil
	if o.model ~= "" then
		model = S.models:Make(o.model, { scale = o.scale })
		for _, p in (model :: Model):GetDescendants() do
			if p:IsA("BasePart") then
				p.Anchored = true
				p.CanCollide = false
			end
		end
		(model :: Model).Parent = folder
	else
		local p = S.kit:Part("Obstacle", o.size, one.home, color, folder)
		p.Material = if o.kind == "lava" or o.kind == "laser" then Enum.Material.Neon else Enum.Material.SmoothPlastic
		p.CanCollide = o.kind == "vanish" or (o.solid and o.kind ~= "lava")
		part = p
	end
	return { i = one.i, o = o, home = one.home, part = part, model = model, color = color, struck = 0 }
end
local function step()
	local root, human = S.kit:Body()
	local now = workspace:GetServerTimeNow()
	local camera = workspace.CurrentCamera
	for _, one in shown do
		-- Far ones rest, a long course has hundreds.
		if camera and (camera.CFrame.Position - one.home.Position).Magnitude > S.cfg.far then
			continue
		end
		local pose = S.rules.pose(one.o, one.home, now)
		local tremble = if pose.warn > 0 and one.o.kind == "crush" and not S.style:Still() then math.sin(now * 60) * 0.12 * pose.warn else 0
		if one.model then
			one.model:PivotTo(pose.at * CFrame.new(tremble, 0, 0))
		end
		local part = one.part
		if part then
			part.CFrame = pose.at * CFrame.new(tremble, one.o.size.Y / 2, 0)
			if one.o.kind == "vanish" then
				part.CanCollide = pose.on
				part.Transparency = if pose.on then pose.warn * 0.5 else 1
			elseif one.o.kind == "laser" then
				part.Transparency = if pose.on then 0.1 else 0.92 - pose.warn * 0.3
			else
				part.Color = one.color:Lerp(Color3.new(1, 1, 1), pose.warn * 0.5)
			end
		end
		if root and human and pose.on and one.o.kind ~= "vanish" and os.clock() > one.struck and S.rules.touches(pose.at, one.o.size, root.Position - Vector3.new(0, 1, 0), 1.3) then
			one.struck = os.clock() + S.cfg.rest
			S.net:Request("obstacle", { i = one.i })
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/obstacles"]
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.style = ctx.systems["ui/style"]
	S.models = ctx.systems["world/models"]
	local f = Instance.new("Folder")
	f.Name = "Obstacles"
	f.Parent = workspace
	folder = f
	S.net.Message:Connect(function(topic: string, d: any)
		if topic == "obstacles" then
			f:ClearAllChildren()
			shown = {}
			for _, one in d do
				table.insert(shown, build(one))
			end
		end
	end)
end
function S:Start()
	S.net:Request("obstacles", {})
	RunService.PreSimulation:Connect(step)
end
return S
