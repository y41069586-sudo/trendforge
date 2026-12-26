--!strict
-- Cars and people around the camera. Nobody else sees the same ones, it is a
-- town that lives and nothing one plays with.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local S = {} :: any
type Mover = { loop: any, s: number, v: number, model: Model?, rig: any, pick: number, kind: string, x: number, z: number, yaw: number, tempo: number }
local movers: { Mover } = {}
local spare: { [string]: { Model } } = {}
local folder: Folder
local count = 0

local function take(name: string, plain: boolean): Model
	local list = spare[name]
	local old = list and table.remove(list)
	if old then
		return old
	end
	local model = S.models:Make(name, { plain = plain })
	for _, part in model:GetDescendants() do
		if part:IsA("BasePart") then
			part.CanCollide, part.CanQuery, part.CanTouch = false, false, false
		end
	end
	return model
end
local function show(m: Mover)
	local list: { string } = if m.kind == "car" then S.cfg.cars else S.cfg.people
	local name = list[m.pick % #list + 1]
	local model = take(name, true)
	model.Name = "Passer_" .. name
	model.Parent = folder
	m.model = model
	count += 1
	if m.kind ~= "car" and S.figures:Has(name) then
		task.spawn(function()
			local old = {}
			for _, p in model:GetChildren() do
				if p:IsA("BasePart") then
					table.insert(old, p)
				end
			end
			local ok, rig = pcall(S.figures.Dress, S.figures, model, name, { old = old, driven = true })
			if ok and m.model == model then
				m.rig = rig
			end
		end)
	end
end
local function drop(m: Mover)
	local model = m.model
	if not model then
		return
	end
	count -= 1
	m.model = nil
	local list: { string } = if m.kind == "car" then S.cfg.cars else S.cfg.people
	local name = list[m.pick % #list + 1]
	if m.rig then
		S.figures:Drop(model)
		model:Destroy()
		m.rig = nil
		return
	end
	model.Parent = nil
	spare[name] = spare[name] or {}
	table.insert(spare[name], model)
end
function S:Count(): number
	return count
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/traffic"]
	S.models = ctx.systems["world/models"]
	S.figures = ctx.systems["world/figures"]
	S.world = ctx.world
end
function S:Start()
	local site = S.world and S.world.site
	local city = site and site.city
	if not city then
		return
	end
	folder = Instance.new("Folder")
	folder.Name = "Traffic"
	folder.Parent = workspace
	local lane = city.street / 2 - 8
	for i, b in S.rules.blocks(city, site.step) do
		local road = S.rules.loop(b, lane, 9, false)
		for k = 1, if #S.cfg.cars > 0 then S.cfg.busy else 0 do
			table.insert(movers, { loop = road, s = road.long * ((k + i * 0.37) / S.cfg.busy), v = S.cfg.speed, model = nil, rig = nil, pick = i * 3 + k * 5, kind = "car", x = 0, z = 0, yaw = 0, tempo = 0.82 + (i * 7 + k * 3) % 5 * 0.07 })
		end
		for k = 1, if #S.cfg.people > 0 then S.cfg.crowd else 0 do
			local path = S.rules.loop(b, -7.5 - (k % 2) * 1.6, 1.5, k % 2 == 0)
			table.insert(movers, { loop = path, s = path.long * ((k + i * 0.61) / S.cfg.crowd), v = 4, model = nil, rig = nil, pick = i * 5 + k, kind = "walker", x = 0, z = 0, yaw = 0, tempo = 0.85 + (i * 3 + k * 7) % 6 * 0.06 })
		end
	end
	RunService.RenderStepped:Connect(function(dt: number)
		-- Far away in the air the streets are empty, nobody sees them.
		local camera = workspace.CurrentCamera
		local eye: Vector3 = camera.CFrame.Position
		local map = workspace:FindFirstChild("Map")
		local there = map ~= nil and map:FindFirstChild("City") ~= nil and eye.Y < 400
		local feet: { Vector3 } = {}
		for _, p in Players:GetPlayers() do
			local root = p.Character and p.Character.PrimaryPart
			if root then
				table.insert(feet, root.Position)
			end
		end
		dt = math.min(dt, 0.12)
		for i, m in movers do
			local reach: number = if m.kind == "car" then S.cfg.reach else S.cfg.reach * 0.5
			local far = math.sqrt((m.x - eye.X) ^ 2 + (m.z - eye.Z) ^ 2)
			local near = there and (far < reach or m.x == 0 and m.z == 0)
			if near then
				local most: number = if m.kind == "car" then S.cfg.speed * m.tempo else 4 * m.tempo
				local want = most
				local sin, cos = math.sin(m.yaw), -math.cos(m.yaw)
				if m.kind == "car" then
					for _, other in movers do
						if other.loop == m.loop and other ~= m then
							local room = (other.s - m.s) % m.loop.long
							want = math.min(want, S.rules.pace(room - 8, most))
						end
					end
					for _, at in feet do
						local x, z = at.X - m.x, at.Z - m.z
						local ahead, beside = x * sin + z * cos, math.abs(x * cos - z * sin)
						if beside < 4.6 and ahead > -2 and ahead < 34 then
							want = math.min(want, S.rules.pace(ahead - 6, most))
						elseif beside < 4.6 and ahead <= -2 and ahead > -26 then
							-- Somebody comes up from behind, so it hurries out of the way.
							want = most * 1.9
						end
					end
				end
				m.v += math.clamp(want - m.v, -46 * dt, 12 * dt)
			end
			m.s = (m.s + m.v * dt) % m.loop.long
			m.x, m.z, m.yaw = S.rules.at(m.loop, m.s)
			if near and far < reach * 0.94 then
				if not m.model then
					show(m)
				end
				local model = m.model :: Model
				local y = if m.kind == "car" then 0.06 else 0.6
				local frame = CFrame.new(m.x, y, m.z) * CFrame.Angles(0, -m.yaw, 0)
				if m.rig then
					if model.PrimaryPart then
						model.PrimaryPart.CFrame = frame
					end
					local t = os.clock() + i
					S.figures:Draw(m.rig, S.figures:Posed(m.rig, { act = "walk", since = t, going = m.v, roll = 0, press = 0, scale = 1 }, t))
				else
					model:PivotTo(frame)
				end
			elseif m.model then
				drop(m)
			end
		end
	end)
end
return S
