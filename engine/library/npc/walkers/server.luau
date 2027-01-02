--!strict
-- Many simple creatures and people. The server moves one small part for each of
-- them, every device draws the body that belongs to it.
local CollectionService = game:GetService("CollectionService")
local PathfindingService = game:GetService("PathfindingService")
local S = {} :: any
local all: { [any]: any } = {}
local step = 0.1
--- options: model, at, speed, scale, limbs, name, fly (height above the ground), health, team, radius.
function S:Add(o: any): any
	local tall = math.max(1, S.build.span(S.models.book[o.model]) * (o.scale or 1))
	local at = S.kit:Ground(o.at)
	local core = Instance.new("Part")
	core.Name = "Core"
	core.Size = Vector3.new(1, 1, 1)
	core.Transparency = 1
	core.Anchored = true
	core.CanCollide, core.CanTouch, core.CanQuery = false, false, false
	core.CFrame = CFrame.new(at + Vector3.new(0, o.fly or 0, 0))
	local model = Instance.new("Model")
	model.Name = o.name or o.model
	core.Parent = model
	model.PrimaryPart = core
	for key, value in { Model = o.model, Scale = o.scale or 1, Limbs = o.limbs or "", State = "rest" } :: { [string]: any } do
		model:SetAttribute(key, value)
	end
	model.Parent = S.folder
	CollectionService:AddTag(model, "RisebrickWalker")
	local w = { model = model, core = core, at = at, look = Vector3.new(0, 0, -1), speed = o.speed or 8, fly = o.fly or 0, tall = tall, path = nil :: any, done = nil :: any, state = "rest", till = 0, gone = false }
	all[model] = w
	if o.health and S.targets then
		S.targets:Add(model, { health = o.health, team = o.team, name = o.name, radius = o.radius or math.clamp(tall / 2, 1.2, 12) })
	end
	return w
end
function S:Of(model: any): any
	return all[model]
end
function S:List(): { any }
	local out = {}
	for _, w in all do
		table.insert(out, w)
	end
	return out
end
local function clear(from: Vector3, to: Vector3): boolean
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Include
	params.FilterDescendantsInstances = { workspace:WaitForChild("Map"), S.kit.folder }
	params.RespectCanCollide = true
	return workspace:Raycast(from + Vector3.new(0, 2, 0), to - from, params) == nil
end
--- Along points one after the other, then done(w) once.
function S:Along(w: any, points: { Vector3 }, done: ((any) -> ())?)
	w.path, w.leg, w.done, w.near = table.clone(points), 1, done, 0.4
end
--- To a place: straight when nothing is in the way, around it otherwise.
function S:Go(w: any, goal: Vector3?, near: number?, done: ((any) -> ())?)
	if not goal then
		w.path, w.done = nil, nil
		return
	end
	w.near = near or 0.4
	w.done = done
	if w.fly > 0 or clear(w.at, goal) then
		w.path, w.leg = { goal }, 1
		return
	end
	-- Asked again every second at most, a way takes time to find.
	if w.asked and os.clock() - w.asked < 1 and w.path then
		return
	end
	w.asked = os.clock()
	w.path, w.leg = w.path or { goal }, w.leg or 1
	task.spawn(function()
		local path = PathfindingService:CreatePath({ AgentRadius = math.clamp(w.tall / 3, 1.5, 4), AgentCanJump = false })
		local ok = pcall(function()
			path:ComputeAsync(w.at + Vector3.new(0, 1, 0), goal)
		end)
		if ok and path.Status == Enum.PathStatus.Success and not w.gone then
			local points = {}
			for _, point in path:GetWaypoints() do
				table.insert(points, point.Position)
			end
			w.path, w.leg = points, math.min(2, #points)
		end
	end)
end
function S:Walking(w: any): boolean
	return w.path ~= nil
end
--- A pose for some seconds: warn before a blow, recover after it, hurt, rest.
function S:Act(w: any, state: string, seconds: number?)
	w.state, w.till = state, os.clock() + (seconds or 0)
	w.model:SetAttribute("State", state)
end
function S:Face(w: any, at: Vector3)
	local way = (at - w.at) * Vector3.new(1, 0, 1)
	if way.Magnitude > 0.1 then
		w.look = way.Unit
		w.core.CFrame = CFrame.lookAt(w.core.Position, w.core.Position + w.look)
	end
end
function S:Put(w: any, at: Vector3)
	w.at = S.kit:Ground(at)
	w.core.CFrame = CFrame.lookAt(w.at + Vector3.new(0, w.fly, 0), w.at + Vector3.new(0, w.fly, 0) + w.look)
	w.model:SetAttribute("Jump", (w.model:GetAttribute("Jump") or 0) + 1)
end
--- fell: it falls apart instead of being gone at once.
function S:Remove(w: any, fell: boolean?)
	if w.gone then
		return
	end
	w.gone = true
	all[w.model] = nil
	if fell then
		w.model:SetAttribute("State", "down")
		task.delay(1, function()
			w.model:Destroy()
		end)
	else
		w.model:Destroy()
	end
end
local function move(w: any, dt: number)
	if w.state ~= "rest" and os.clock() >= w.till then
		S:Act(w, "rest")
	end
	if not w.path or w.state == "warn" or w.state == "hurt" then
		return
	end
	local left = w.speed * dt * (if S.effects then S.effects:Factor(w.model, "speed") else 1)
	while left > 0 and w.path do
		local goal = w.path[w.leg]
		local way = (goal - w.at) * Vector3.new(1, 0, 1)
		local last = w.leg == #w.path
		local stop = if last then w.near else 0.1
		if way.Magnitude <= stop + 0.01 then
			if last then
				local done = w.done
				w.path, w.done = nil, nil
				if done then
					task.spawn(done, w)
				end
			else
				w.leg += 1
			end
			continue
		end
		local go = math.min(left, way.Magnitude - stop)
		left -= math.max(go, 0.001)
		w.look = way.Unit
		w.at += way.Unit * go
	end
	w.at = S.kit:Ground(w.at)
	local at = w.at + Vector3.new(0, w.fly, 0)
	w.core.CFrame = CFrame.lookAt(at, at + w.look)
end
function S:Init(_cfg: any, ctx: any)
	S.kit = ctx.systems["core/kit"]
	S.models = ctx.systems["world/models"]
	S.build = ctx.shared["world/models"]
	S.targets = ctx.systems["core/targets"]
	S.effects = ctx.systems["core/effects"]
	S.folder = Instance.new("Folder")
	S.folder.Name = "Walkers"
	S.folder.Parent = workspace
end
function S:Start()
	S.kit:Every(step, function(dt: number)
		for _, w in table.clone(all) do
			move(w, dt)
		end
	end)
end
return S
