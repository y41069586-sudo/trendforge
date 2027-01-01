--!strict
-- What many blocks need from the world: bodies, spots, models, a beat.
local Players = game:GetService("Players")
local S = {} :: any
--- The body of somebody who lives, or nothing.
function S:Body(p: Player): (BasePart?, Humanoid?)
	local character = p.Character
	local human = character and character:FindFirstChildOfClass("Humanoid")
	local root = character and character:FindFirstChild("HumanoidRootPart")
	local state = p:GetAttribute("PartyState")
	if human and human.Health > 0 and root and root:IsA("BasePart") and (not state or state == "alive") then
		return root, human
	end
	return nil, nil
end
--- The ground of a spot of the map. Loud when it is missing: a typo would hide.
function S:Spot(name: string): CFrame
	local part = workspace:WaitForChild("Map"):FindFirstChild("Spot_" .. name, true)
	assert(part and part:IsA("BasePart"), "There is no spot " .. name)
	return part.CFrame * CFrame.new(0, -3, 0)
end
--- A model of world.site.models that stands still. Solid or to walk through.
function S:Make(name: string, at: CFrame, scale: number?, solid: boolean?, parent: Instance?): Model
	local model = S.models:Make(name, { scale = scale or 1 })
	for _, part in model:GetDescendants() do
		if part:IsA("BasePart") then
			part.Anchored = true
			part.CanCollide = solid == true
		end
	end
	model:PivotTo(at)
	model.Parent = parent or S.folder
	return model
end
--- A plain part without a model, for fields, marks and beams.
function S:Part(name: string, size: Vector3, at: CFrame, color: Color3, parent: Instance?): Part
	local part = Instance.new("Part")
	part.Name = name
	part.Anchored = true
	part.CanCollide, part.CanTouch, part.CanQuery = false, false, false
	part.Size = size
	part.CFrame = at
	part.Color = color
	part.Material = Enum.Material.SmoothPlastic
	part.TopSurface, part.BottomSurface = Enum.SurfaceType.Smooth, Enum.SurfaceType.Smooth
	part.Parent = parent or S.folder
	return part
end
--- The floor of the map under a point.
function S:Ground(at: Vector3): Vector3
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Include
	params.FilterDescendantsInstances = { workspace:WaitForChild("Map") }
	local hit = workspace:Raycast(at + Vector3.new(0, 6, 0), Vector3.new(0, -90, 0), params)
	return if hit then hit.Position else at
end
local limbs: { [string]: { string } } = {
	head = { "Head" },
	body = { "UpperTorso", "Torso" },
	back = { "UpperTorso", "Torso" },
	hand = { "RightHand", "Right Arm" },
	left = { "LeftHand", "Left Arm" },
}
--- Puts a model on the body under a name of its own, or takes it away with nil.
--- on is head, body, back, hand or left.
function S:Wear(p: Player, id: string, name: string?, on: string, turn: CFrame?)
	local character = p.Character
	if not character then
		return
	end
	local old = character:FindFirstChild(id)
	if old then
		old:Destroy()
	end
	if not name or name == "" then
		return
	end
	local limb: Instance? = nil
	for _, try in limbs[on] do
		limb = limb or character:FindFirstChild(try)
	end
	if not limb or not limb:IsA("BasePart") then
		return
	end
	local model = S.models:Make(name, { loose = true, plain = true })
	model.Name = id
	local root = model.PrimaryPart :: BasePart
	model:PivotTo(limb.CFrame * (turn or if on == "back" then CFrame.new(0, 0, 0.9) else CFrame.new()))
	local weld = Instance.new("WeldConstraint")
	weld.Part0 = limb
	weld.Part1 = root
	weld.Parent = root
	for _, part in model:GetDescendants() do
		if part:IsA("BasePart") then
			part.Anchored, part.CanCollide, part.CanQuery, part.CanTouch, part.Massless = false, false, false, false, true
		end
	end
	model.Parent = character
end
--- Puts a model into the right hand, or takes it away with nil.
function S:Grip(p: Player, name: string?, turn: CFrame?)
	S:Wear(p, "Grip", name, "hand", CFrame.new(0, -0.15, 0) * (turn or CFrame.Angles(math.rad(-62), 0, 0)))
end
--- Throws a body: v in studs a second. Instead of its speed, or on top with add.
function S:Push(p: Player, v: Vector3, add: boolean?)
	S.net:Send(p, "push", { v = v, add = add == true })
end
--- Brings somebody somewhere, body and all.
function S:Put(p: Player, at: CFrame)
	if p.Character then
		p.Character:PivotTo(at)
	end
end
--- A line for a player or for all, when the game shows messages.
function S:Say(p: any, text: string, style: string?)
	if S.notify then
		S.notify:Send(p, text, style or "toast")
	end
end
--- Runs fn(dt) again and again. An error is told and does not end it.
function S:Every(seconds: number, fn: (number) -> ())
	task.spawn(function()
		local last = os.clock()
		while true do
			task.wait(seconds)
			local now = os.clock()
			local ok, why = pcall(fn, math.min(1, now - last))
			if not ok then
				warn("[core/kit] " .. tostring(why))
			end
			last = now
		end
	end)
end
--- Calls fn for everybody who is here and everybody who comes.
function S:Each(fn: (Player) -> ())
	Players.PlayerAdded:Connect(fn)
	for _, p in Players:GetPlayers() do
		task.spawn(fn, p)
	end
end
function S:Init(_cfg: any, ctx: any)
	S.net = ctx.systems["core/net"]
	S.models = ctx.systems["world/models"]
	S.notify = ctx.systems["ui/notify"]
	local folder = Instance.new("Folder")
	folder.Name = "Props"
	folder.Parent = workspace
	S.folder = folder
end
return S
