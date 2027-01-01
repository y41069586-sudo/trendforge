--!strict
-- Moves the own body on its ride and draws everybody's ride under them.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local player = Players.LocalPlayer
local S = {} :: any
type Drawn = { key: string, body: any, model: Model?, wheels: { { part: BasePart, rest: CFrame, round: number } }, rolled: number, last: Vector3, lean: number, yaw: number }
local kinds: { [string]: any } = {}
local drawn: { [Player]: Drawn } = {}
local state: any = nil
local pull: LinearVelocity? = nil
local turn: AlignOrientation? = nil
local slot: any, quick: any = nil, nil
local boosted, ready = 0, 0
local function factor(name: string): number
	return (player:GetAttribute(name) :: number?) or 1
end
local function off()
	if pull then
		pull:Destroy()
		pull = nil
	end
	if turn then
		turn:Destroy()
		turn = nil
	end
	local _, human = S.kit:Body()
	if human and state then
		human.PlatformStand, human.Sit = false, false
	end
	state = nil
	if quick then
		quick:Remove()
		quick = nil
	end
end
local function boost(down: boolean)
	local k = if state then state.kind else nil
	local now = os.clock()
	if down and k and now >= ready then
		boosted, ready = now + k.boostFor, now + k.boostFor + k.rest
		quick:Cool(k.boostFor + k.rest)
		if S.feel then
			S.feel:Cue("gate")
		end
	end
end
local function on(key: string)
	off()
	local root, human = S.kit:Body()
	local k = kinds[key]
	if not root or not human or not k then
		return
	end
	local at = root:FindFirstChild("RootAttachment") or Instance.new("Attachment")
	at.Parent = root
	local v = Instance.new("LinearVelocity")
	v.Attachment0 = at :: Attachment
	v.MaxForce = 1e6
	v.RelativeTo = Enum.ActuatorRelativeTo.World
	v.VectorVelocity = Vector3.zero
	v.Parent = root
	local a = Instance.new("AlignOrientation")
	a.Mode = Enum.OrientationAlignmentMode.OneAttachment
	a.Attachment0 = at :: Attachment
	a.MaxTorque, a.Responsiveness = 1e6, 40
	a.CFrame = root.CFrame.Rotation
	a.Parent = root
	pull, turn = v, a
	state = { kind = k, yaw = S.rules.angle(root.CFrame.LookVector), v = 0, rise = 0, lean = 0, air = false }
	if k.pose == "stand" then
		human.PlatformStand = true
	else
		human.Sit = true
	end
	if k.boost > 1 then
		quick = S.bar:Slot({ id = "RideBoost", name = S.cfg.boostWord, icon = "rocket", order = 8, use = boost })
	end
end
-- Height of what carries a ride at a place, nil when nothing does, and whether it may not go there.
local function floor(k: any, at: Vector3): (number?, boolean)
	local high: number? = nil
	for _, one in S.waters do
		if ((at - one.at) * Vector3.new(1, 0, 1)).Magnitude < one.radius and at.Y > one.at.Y - 12 then
			high = one.at.Y
		end
	end
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	local skip: { Instance } = { S.folder }
	for _, p in Players:GetPlayers() do
		if p.Character then
			table.insert(skip, p.Character)
		end
	end
	params.FilterDescendantsInstances = skip
	local hit = workspace:Raycast(at + Vector3.new(0, 2, 0), Vector3.new(0, -90, 0), params)
	if hit and hit.Material == Enum.Material.Water then
		high = hit.Position.Y
	end
	local wet = high ~= nil and (not hit or hit.Position.Y <= high + 0.5)
	if k.on == "water" then
		return high, not wet
	elseif k.on == "land" then
		return if hit then hit.Position.Y else nil, wet
	end
	return if hit then math.max(hit.Position.Y, high or -math.huge) else high, false
end
local function step(dt: number)
	local s = state
	local root, human = S.kit:Body()
	local v, a = pull, turn
	if not s or not root or not human or not v or not a then
		return
	end
	local k = s.kind
	local fast = if os.clock() < boosted then k.boost * factor("RideBoost") else 1
	S.rules.steer(s, human.MoveDirection, { speed = k.speed * factor("RideSpeed") * fast, pull = k.pull * factor("RidePull") * fast, turn = k.turn * factor("RideTurn"), lean = k.lean }, dt)
	local way = S.rules.way(s.yaw)
	local high, here = floor(k, root.Position)
	local _, ahead = floor(k, root.Position + way * (2 + s.v * dt * 3))
	if ahead and not here then
		-- A boat does not climb the shore and a horse does not walk on the lake.
		s.v = 0
	end
	local jump = human.Jump and k.jump > 0
	local was = s.air
	local rise = S.rules.rise(s, if high then root.Position.Y - high - k.seat else nil, if jump then k.jump else nil, dt)
	if jump and s.air and not was then
		S.net:Request("ride", { act = "jump" })
	end
	human.Jump = false
	v.VectorVelocity = way * s.v + Vector3.new(0, rise, 0)
	a.CFrame = CFrame.Angles(0, s.yaw, 0) * CFrame.Angles(math.clamp(rise / 130, -0.3, 0.3) * (if s.air then 1 else 0), 0, s.lean)
	if k.pose == "sit" and not human.Sit then
		human.Sit = true
	end
end
local function clear(p: Player)
	local one = drawn[p]
	if one then
		drawn[p] = nil
		if one.body then
			one.body.model:Destroy()
		end
		if one.model then
			one.model:Destroy()
		end
	end
end
local function make(p: Player, key: string, at: Vector3): Drawn
	local k = kinds[key]
	local paint = p:GetAttribute("VehiclePaint") :: string?
	local one: Drawn = { key = key, body = nil, model = nil, wheels = {}, rolled = 0, last = at, lean = 0, yaw = 0 }
	if k.limbs ~= "" then
		one.body = S.body:Make({ model = k.model, name = "Ride", scale = k.scale, limbs = k.limbs }, at, false)
	else
		local model = S.models:Make(k.model, { scale = k.scale, plain = k.wheels ~= "" })
		local home = model:GetPivot():Inverse()
		for n in string.gmatch(k.wheels, "%d+") do
			local part = model:FindFirstChild("P" .. n)
			if part and part:IsA("BasePart") then
				table.insert(one.wheels, { part = part, rest = home * part.CFrame, round = math.max(part.Size.Y, part.Size.Z) / 2 })
			end
		end
		-- Painted by vehicle/tuning: what has its main colour gets the own one.
		if paint then
			local rows = {}
			for _, part in model:GetDescendants() do
				if part:IsA("BasePart") and part.Transparency < 1 then
					table.insert(rows, { color = part.Color:ToHex(), size = part.Size.X * part.Size.Y * part.Size.Z, part = part })
				end
			end
			local main = S.main(rows)
			for _, row in rows do
				if row.color == main then
					row.part.Color = Color3.fromHex(paint)
				end
			end
		end
		model.Name = "Ride"
		model.Parent = S.folder
		one.model = model
	end
	drawn[p] = one
	return one
end
local function draw(dt: number)
	for _, p in Players:GetPlayers() do
		local key = p:GetAttribute("Riding") :: string?
		local root = p.Character and p.Character:FindFirstChild("HumanoidRootPart") :: any
		if not key or not root or not kinds[key] then
			clear(p)
			continue
		end
		local one: Drawn = drawn[p]
		local k = kinds[key]
		local ground: Vector3 = (root.CFrame * CFrame.new(0, -k.seat, -k.back)).Position
		if not one or one.key ~= key then
			clear(p)
			one = make(p, key, ground)
		end
		local moved = (ground - one.last) * Vector3.new(1, 0, 1)
		one.last = ground
		if one.body then
			local body = one.body
			S.body:Move(body, ground, 1, 1000)
			S.body:Turn(body, root.CFrame.LookVector, 1)
			local walks = if moved.Magnitude > 0.01 then "walk" else "rest"
			if body.state ~= walks then
				body.state, body.since = walks, os.clock()
			end
			S.body:Draw(body, os.clock())
			S.Legs = (S.Legs or 0) + (if walks == "walk" then 1 else 0)
		elseif one.model then
			one.rolled += moved:Dot(root.CFrame.LookVector)
			local bob = if k.on == "land" or S.style:Still() then 0 else math.sin(os.clock() * 2) * 0.12
			local base = CFrame.new(ground + Vector3.new(0, bob, 0)) * root.CFrame.Rotation
			one.model:PivotTo(base)
			for _, wheel in one.wheels do
				wheel.part.CFrame = base * CFrame.new(wheel.rest.Position) * CFrame.Angles(-one.rolled / math.max(0.1, wheel.round), 0, 0) * wheel.rest.Rotation
			end
			S.Rolled = one.rolled
		end
	end
	for p in table.clone(drawn) do
		if not p.Parent then
			clear(p)
		end
	end
	local _ = dt
end
local function button()
	local want = player:GetAttribute("HasRide") == true or player:GetAttribute("Riding") ~= nil or player:GetAttribute("RideWith") ~= nil
	if want and not slot then
		slot = S.bar:Slot({ id = "Ride", name = S.cfg.call, icon = S.cfg.icon, order = 7, use = function(down: boolean)
			if down then
				S.net:Ask("ride", { act = "call" }, function(ok)
					if not ok then
						S.style:Act("deny")
					end
				end)
			end
		end })
	elseif not want and slot then
		slot:Remove()
		slot = nil
	end
	if slot then
		slot:Light(player:GetAttribute("Riding") ~= nil)
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["vehicle/ride"]
	S.main = ctx.shared["core/kit"].main
	S.kit = ctx.systems["core/kit"]
	S.net = ctx.systems["core/net"]
	S.body = ctx.systems["npc/body"]
	S.models = ctx.systems["world/models"]
	S.bar = ctx.systems["ui/toolbar"]
	S.style = ctx.systems["ui/style"]
	S.feel = ctx.systems["fx/feel"]
	S.Rolled, S.Legs = 0, 0
	S.waters = {}
	for _, k in cfg.kinds do
		kinds[k.key] = k
	end
	local folder = Instance.new("Folder")
	folder.Name = "Rides"
	folder.Parent = workspace
	S.folder = folder
end
function S:Start()
	task.spawn(function()
		local map = workspace:WaitForChild("Map")
		for _, one in S.cfg.waters do
			local spot, tries = map:FindFirstChild("Spot_" .. one.spot, true), 0
			while not spot and tries < 100 do
				task.wait(0.3)
				spot, tries = map:FindFirstChild("Spot_" .. one.spot, true), tries + 1
			end
			if spot and spot:IsA("BasePart") then
				table.insert(S.waters, { at = spot.Position + Vector3.new(0, one.high - 3, 0), radius = one.radius })
			end
		end
	end)
	player:GetAttributeChangedSignal("Riding"):Connect(function()
		local key = player:GetAttribute("Riding") :: string?
		if key then
			on(key)
		else
			off()
		end
		button()
	end)
	player:GetAttributeChangedSignal("RideWith"):Connect(function()
		local _, human = S.kit:Body()
		if human then
			human.Sit = player:GetAttribute("RideWith") ~= nil
		end
		button()
	end)
	player:GetAttributeChangedSignal("HasRide"):Connect(button)
	button()
	RunService.Heartbeat:Connect(step)
	RunService.RenderStepped:Connect(draw)
end
--- What the own ride does now: {kind, yaw, v, rise, lean, air} or nil.
function S:State(): any
	return state
end
return S
