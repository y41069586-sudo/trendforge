--!strict
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local player = Players.LocalPlayer
local S = {} :: any
local rope: any = nil
local since = 0
local lines: { [Player]: { Part } } = {}
local function leave(jump: boolean)
	if rope then
		rope = nil
		S.net:Request("letrope", {})
		local root = S.kit:Body()
		if root and jump then
			root.AssemblyLinearVelocity += Vector3.new(0, 34, 0)
		end
	end
end
local function body(dt: number)
	local root, human = S.kit:Body()
	if not root or not human then
		rope = nil
		return
	end
	if rope then
		local v = root.AssemblyLinearVelocity
		if rope.kind == "swing" then
			-- Steering gives the swing its push, like legs do.
			v += human.MoveDirection * 46 * dt
			root.AssemblyLinearVelocity = S.rules.hold(root.Position, v, rope.a, rope.length)
		elseif rope.kind == "zip" then
			local share, at = S.rules.along(rope.a, rope.b, root.Position)
			if share > 0.97 then
				leave(false)
				return
			end
			local way = (rope.b - rope.a).Unit
			local speed = math.min(rope.speed, 12 + (os.clock() - since) * rope.speed)
			root.AssemblyLinearVelocity = way * speed + (at - Vector3.new(0, 3.4, 0) - root.Position) * 10
		else
			local up = if human.MoveDirection.Magnitude > 0.1 then human.MoveDirection:Dot(Vector3.new(root.CFrame.LookVector.X, 0, root.CFrame.LookVector.Z)) else 0
			local goal = Vector3.new(rope.a.X, root.Position.Y, rope.a.Z)
			root.AssemblyLinearVelocity = (goal - root.Position - root.CFrame.LookVector * 1) * 8 + Vector3.new(0, up * rope.speed + 1.5, 0)
			if root.Position.Y > rope.a.Y + 1 then
				leave(true)
			end
		end
	end
	-- Tied together: who goes too far is held, by whoever it is tied to.
	for _, p in Players:GetPlayers() do
		local to = p:GetAttribute("TiedTo") :: number?
		local other = if to then Players:GetPlayerByUserId(to) else nil
		local mate = if p == player then other elseif other == player then p else nil
		local far = mate and mate.Character and mate.Character.PrimaryPart
		if far then
			root.AssemblyLinearVelocity = S.rules.hold(root.Position, root.AssemblyLinearVelocity, far.Position, (p:GetAttribute("TieLength") :: number?) or S.cfg.chain)
		end
	end
end
local function draw()
	for _, p in Players:GetPlayers() do
		local to = p:GetAttribute("TiedTo") :: number?
		local other = if to then Players:GetPlayerByUserId(to) else nil
		local a, b = p.Character and p.Character.PrimaryPart, other and other.Character and other.Character.PrimaryPart
		if a and b then
			local parts = lines[p]
			if not parts then
				local new: { Part } = {}
				for _ = 1, 8 do
					local piece: Part = S.kit:Part("Tie", Vector3.new(0.2, 0.2, 1), CFrame.new(), Color3.fromHex(S.cfg.color))
					table.insert(new, piece)
				end
				parts, lines[p] = new, new
			end
			local points = S.rules.hang(a.Position - Vector3.new(0, 0.6, 0), b.Position - Vector3.new(0, 0.6, 0), (p:GetAttribute("TieLength") :: number?) or S.cfg.chain, 8)
			for i, part in parts do
				local way = points[i + 1] - points[i]
				if way.Magnitude > 0.01 then
					part.Size = Vector3.new(0.2, 0.2, way.Magnitude)
					part.CFrame = CFrame.lookAt(points[i] + way / 2, points[i + 1])
				end
			end
		elseif lines[p] then
			for _, part in lines[p] do
				part:Destroy()
			end
			lines[p] = nil
		end
	end
	for p in lines do
		if not p.Parent then
			for _, part in lines[p] do
				part:Destroy()
			end
			lines[p] = nil
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/ropes"]
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.net.Message:Connect(function(topic: string, d: any)
		if topic == "rope" then
			rope = if d.key ~= "" then d else nil
			since = os.clock()
		end
	end)
end
function S:Start()
	UserInputService.JumpRequest:Connect(function()
		if os.clock() - since > 0.3 then
			leave(true)
		end
	end)
	RunService.PreSimulation:Connect(body)
	RunService.PreRender:Connect(draw)
end
return S
