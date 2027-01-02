--!strict
-- Sculpted figures in the game: loads their meshes, follows their place and lets
-- them move. Where Roblox allows no meshes at run time the parts stay visible.
local AssetService = game:GetService("AssetService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local GuiService = game:GetService("GuiService")
local Players = game:GetService("Players")
local S = {} :: any
type Master = { bone: number, part: MeshPart, center: CFrame, size: Vector3 }
-- A part of the draft and the way back from where it was drawn.
type Lead = { part: BasePart, back: CFrame, now: CFrame }
export type Rig = {
	model: Instance, root: BasePart, name: string, figure: any, way: string,
	parts: { MeshPart }, frames: { CFrame }, masters: { Master }, old: { BasePart },
	scale: number, born: number, tall: number, act: string, own: string, since: number, step: number, fast: number,
	last: Vector3, gone: number, wheels: { any }, faced: number, seed: number, from: any, pose: any, turned: number,
	light: boolean, coat: string?, press: number, still: boolean, driven: boolean, hidden: number, nextTry: number, met: number, count: number,
	yaw: number, pitch: number, nod: number,
	lead: { [number]: Lead }?, trunk: number, led: boolean,
}
local figures: { [string]: any } = {}
local masters: { [string]: { Master } | false } = {}
local rigs: { [Instance]: Rig } = {}
local store: Instance?
-- Every figure that stands somewhere, also those that never move.
local all: { Rig } = {}

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/figures"]
	S.rigs = rigs
	S.baked = ctx.systems["core/baked"]
	store = ReplicatedStorage:WaitForChild("Trendforge"):FindFirstChild("Figures")
end
function S:Has(name: string): boolean
	return store ~= nil and store:FindFirstChild(name) ~= nil
end
-- Seconds of a frame there are for new surfaces. Behind a loading screen nobody
-- sees a slow frame, so it does most of the work.
function S:Share(): number
	return S.cfg.budget / 1000 * (if Players.LocalPlayer:GetAttribute("Covered") then 6 else 1)
end
local since = 0
local function rest()
	if os.clock() - since > S:Share() then
		task.wait()
		since = os.clock()
	end
end
local function load(name: string): any
	if not figures[name] then
		local module = assert(store and store:FindFirstChild(name), "No figure " .. name) :: ModuleScript
		local head = require(module) :: any
		if S.baked:Whole(name, #head.meshes) then
			figures[name] = S.rules.read(nil, head)
			return figures[name]
		end
		local text = {}
		for i = 1, head.parts do
			text[i] = ((store :: Instance):WaitForChild(name .. "_" .. i) :: StringValue).Value
		end
		figures[name] = S.rules.read(S.rules.bytes(table.concat(text), rest), head, rest)
	end
	return figures[name]
end
-- Parts of a model that stay what they are, next to its mesh.
function S:Left(name: string): { [number]: boolean }
	local module = store and store:FindFirstChild(name)
	local out = {}
	for _, i in if module then (require(module :: ModuleScript) :: any).left or {} else {} do
		out[i] = true
	end
	return out
end
-- Longest side of a figure, from its list alone.
local spans: { [string]: number } = {}
function S:Span(name: string): number
	if not spans[name] then
		local module = store and store:FindFirstChild(name)
		local long = 0
		for _, mesh in if module then (require(module :: ModuleScript) :: any).meshes else {} do
			for i = 1, 3 do
				long = math.max(long, mesh.high[i] - mesh.low[i])
			end
		end
		spans[name] = long
	end
	return spans[name]
end
S.Load = function(_, name: string)
	return load(name)
end
local function shaped(mesh: any, coat: string?, low: number, high: number): MeshPart
	assert(#mesh.at > 0, "The uploaded mesh did not load")
	local lo: any, hi: any = Vector3.new(1e9, 1e9, 1e9), Vector3.new(-1e9, -1e9, -1e9)
	for i = 1, #mesh.at, 3 do
		local v = Vector3.new(mesh.at[i], mesh.at[i + 1], mesh.at[i + 2])
		lo, hi = lo:Min(v), hi:Max(v)
	end
	local center = (lo + hi) / 2
	local shape = assert(AssetService:CreateEditableMesh(), "No memory for a mesh")
	local points, normals, colors = {}, {}, {}
	for i = 1, #mesh.at, 3 do
		points[#points + 1] = shape:AddVertex(Vector3.new(mesh.at[i], mesh.at[i + 1], mesh.at[i + 2]) - center)
		normals[#normals + 1] = shape:AddNormal(Vector3.new(mesh.normal[i], mesh.normal[i + 1], mesh.normal[i + 2]))
		local r, g, b = S.rules.coat(coat, mesh.color[i], mesh.color[i + 1], mesh.color[i + 2], (mesh.lift + mesh.at[i + 1] - low) / math.max(0.1, high - low))
		colors[#colors + 1] = shape:AddColor(Color3.new(r, g, b), 1)
		if i % 300 == 1 then
			rest()
		end
	end
	for i = 1, #mesh.faces, 3 do
		local a, b, c = mesh.faces[i], mesh.faces[i + 1], mesh.faces[i + 2]
		if a ~= b and b ~= c and a ~= c then
			local face = shape:AddTriangle(points[a], points[b], points[c])
			shape:SetFaceNormals(face, { normals[a], normals[b], normals[c] })
			shape:SetFaceColors(face, { colors[a], colors[b], colors[c] })
		end
		if i % 600 == 1 then
			rest()
		end
	end
	-- Meshes that can still be changed fill a small budget of the device. This one
	-- is finished: a fixed copy of it does not count, and the original goes.
	local content = (Content :: any).fromObject(shape)
	local solid = false
	for _, answer in { pcall(function()
		return (AssetService :: any):CreateDataModelContentAsync(content)
	end) } do
		if typeof(answer) == "Content" then
			content, solid = answer, true
		end
	end
	local part = AssetService:CreateMeshPartAsync(content, {
		CollisionFidelity = Enum.CollisionFidelity.Box,
	})
	if solid then
		shape:Destroy()
	end
	return part
end
local function mastersOf(name: string, coat: string?): { Master }?
	local key = name .. "/" .. (coat or "")
	while masters[key] == false do
		-- Somebody else is making the same figure right now.
		task.wait(0.05)
	end
	if not masters[key] then
		masters[key] = false
		local ok, made = pcall(function()
			local figure = load(name)
			local low, high = 1e9, -1e9
			for _, mesh in figure.meshes do
				mesh.lift = figure.bones[mesh.bone].at[2]
				low, high = math.min(low, mesh.lift + mesh.low[2]), math.max(high, mesh.lift + mesh.high[2])
			end
			figure.tall = math.max(0.5, high :: number)
			figure.wide = 0
			for _, mesh in figure.meshes do
				for i = 1, 3 do
					figure.wide = math.max(figure.wide, math.abs(mesh.low[i]), math.abs(mesh.high[i]))
				end
			end
			local list: { Master } = {}
			for i, mesh in figure.meshes do
				local part = S.baked:Mesh(`figure/{name}/{i}`, function()
					return shaped(mesh, coat, low :: number, high :: number)
				end)
				local a, b = Vector3.new(mesh.low[1], mesh.low[2], mesh.low[3]), Vector3.new(mesh.high[1], mesh.high[2], mesh.high[3])
				local center, size = CFrame.new((a + b) / 2), b - a
				part.Color = Color3.new(S.rules.tint(if #mesh.at == 0 then coat else nil))
				part.Name = "Figure"
				part.Material = (Enum.Material :: any)[S.rules.finish(coat, mesh.material)]
				part.Transparency = if part.Material == Enum.Material.Glass then math.max(0.2, mesh.clear) else mesh.clear
				part.Anchored = true
				part.CanCollide, part.CanTouch, part.CanQuery = false, false, false
				part.Massless = true
				-- Panes and thin skins let the sun through.
				part.CastShadow = not mesh.thin and mesh.clear < 0.5
				table.insert(list, { bone = mesh.bone, part = part, center = center, size = size })
			end
			return list
		end)
		if not ok then
			masters[key] = nil
			error(made, 0)
		end
		masters[key] = made
	end
	return masters[key] or nil
end

-- Made limb by limb: whoever moves the limbs takes these meshes in place of the parts.
function S:Jointed(name: string): boolean
	local module = store and store:FindFirstChild(name)
	for i, bone in if module then (require(module :: ModuleScript) :: any).bones else {} do
		if i > 1 and tostring(bone[1]):match("^P%d+$") then
			return true
		end
	end
	return false
end
-- `pieces` are { part, offset, limb, ... } with parts P1, P2 and so on, `limbs` have
-- from and name. Gives the pieces to move from now on and where each old one went.
function S:Swap(model: Instance, name: string, scale: number, pieces: { any }, limbs: { any }): ({ any }, { [number]: { number } })
	since = os.clock()
	local list = mastersOf(name) :: { Master }
	local bones, left = figures[name].bones, S:Left(name)
	local of: { [number]: { Master } } = {}
	for _, master in list do
		local tag = tonumber(bones[master.bone].name:match("^P(%d+)$")) or 0
		of[tag] = of[tag] or {}
		table.insert(of[tag], master)
	end
	local out: { any }, went: { [number]: { number } } = {}, {}
	local done: { [number]: { number } } = {}
	for i, piece in pieces do
		local n = tonumber(piece.part.Name:match("^P(%d+)$")) or 0
		local limb = limbs[piece.limb]
		local tag = if not limb then 0 elseif limb.name:match("^Leg") or limb.name:match("^Arm") then n else limb.from
		if left[n] or not of[tag] then
			table.insert(out, piece)
			went[i] = { #out }
			continue
		end
		if not done[tag] then
			local made: { number } = {}
			for _, master in of[tag] do
				local part = master.part:Clone()
				part.Size = master.size * scale
				part.CFrame = (model :: any).PrimaryPart.CFrame * CFrame.new(master.center.Position * scale)
				part.Parent = model
				local new = table.clone(piece)
				new.part, new.offset, new.color = part, CFrame.new(master.center.Position * scale), part.Color
				table.insert(out, new)
				table.insert(made, #out)
			end
			done[tag] = made
		end
		went[i] = done[tag]
		piece.part:Destroy()
	end
	return out, went
end
-- Where every bone is, inside the figure and at its own size.
local function frame(rig: Rig, pose: any): CFrame
	local r = pose.root
	local k = rig.scale
	local out = rig.frames
	for i, bone in rig.figure.bones do
		local turn = pose.bones[bone.name]
		local parent = bone.parent
		local home = CFrame.new(bone.at[1], bone.at[2], bone.at[3])
		if parent > 0 then
			local over = rig.figure.bones[parent].at
			home = out[parent] * CFrame.new(bone.at[1] - over[1], bone.at[2] - over[2], bone.at[3] - over[3])
		end
		out[i] = if turn
			then home * CFrame.new(turn[1], turn[2], turn[3]) * CFrame.fromOrientation(math.rad(turn[4]), math.rad(turn[5]), math.rad(turn[6]))
			else home
	end
	return CFrame.new(r[1] * k, r[2] * k, r[3] * k) * CFrame.fromOrientation(math.rad(r[4]), math.rad(r[5]), math.rad(r[6]))
end
-- Games sit somebody down or let them walk by turning the parts of the draft. The
-- figure turns its own joints by the same angles, so a thigh bends at the hip.
-- Games shrink and grow what they made with ScaleTo. The mesh may come in while
-- the thing is tiny, so its size always counts from the model as it is now.
local function grown(model: Instance): number
	return if model:IsA("Model") then model:GetScale() else 1
end
local function led(rig: Rig): CFrame?
	local lead = rig.lead
	if not lead then
		return nil
	end
	for _, l in lead do
		l.now = l.part.CFrame * l.back
	end
	local trunk = lead[rig.trunk]
	local base = trunk.now:Inverse()
	if not rig.led then
		for _, l in lead do
			local _, angle = (base * l.now):ToAxisAngle()
			rig.led = rig.led or math.abs(angle) > 0.06
		end
		if not rig.led then
			return nil
		end
	end
	local out, drop = rig.frames, 0
	for i, bone in rig.figure.bones do
		local home = CFrame.new(bone.at[1], bone.at[2], bone.at[3])
		if bone.parent > 0 then
			local over = rig.figure.bones[bone.parent].at
			home = out[bone.parent] * CFrame.new(bone.at[1] - over[1], bone.at[2] - over[2], bone.at[3] - over[3])
		end
		local l = lead[i]
		if l and i ~= rig.trunk then
			local over = lead[bone.parent] or trunk
			local turned = (over.now:Inverse() * l.now).Rotation
			home *= turned
			local _, own = turned:ToAxisAngle()
			if bone.role == "head" and math.abs(own) < 0.1 then
				-- Nobody turns it, so it looks at who comes near like every other head.
				home *= CFrame.fromOrientation(math.rad(rig.pitch), math.rad(rig.yaw), 0)
			end
			if bone.role == "leg" then
				-- Whoever sits down sits as deep as the draft did, its hip may be lower.
				local turn = base * l.now
				local axis, angle = turn:ToAxisAngle()
				if math.abs(angle) > 0.5 then
					local t = turn.Position
					local flat = t - axis * t:Dot(axis)
					local pivot = flat / 2 + axis:Cross(flat) / (2 * math.tan(angle / 2))
					local share = math.clamp((1 - math.cos(angle)) * 1.15, 0, 1)
					drop = math.max(drop, (bone.at[2] * rig.scale - pivot.Y) * share)
				end
			end
		end
		out[i] = home
	end
	return trunk.now * CFrame.new(0, -drop, 0)
end
local function place(rig: Rig, parts: { BasePart }, frames: { CFrame })
	local pose = rig.pose
	rig.scale = rig.born * grown(rig.model)
	local base = led(rig)
	if base then
		for i, master in rig.masters do
			local at = rig.frames[master.bone] * master.center
			table.insert(parts, rig.parts[i])
			table.insert(frames, base * CFrame.new(at.Position * rig.scale) * at.Rotation)
		end
		return
	end
	base = rig.root.CFrame * frame(rig, pose)
	local k = rig.scale * pose.root[7]
	local wide, tall = k * pose.wide, k * pose.tall
	-- New sizes cost more than new places, so only what can be seen counts.
	local sized = math.abs(tall - rig.press) > 0.012 * k
	if sized then
		rig.press = tall
	end
	for i, master in rig.masters do
		local at = rig.frames[master.bone] * master.center
		local p = at.Position
		table.insert(parts, rig.parts[i])
		table.insert(frames, base * CFrame.new(p.X * wide, p.Y * tall, p.Z * wide) * at.Rotation)
		local own = pose.bones[rig.figure.bones[master.bone].name]
		local small = if own then own[7] else 1
		if sized or small ~= 1 then
			rig.parts[i].Size = master.size * Vector3.new(wide, tall, wide) * math.max(0.02, small)
		end
	end
end

function S:Act(thing: any, act: string?)
	local rig: Rig? = if typeof(thing) == "Instance" then rigs[thing] else thing
	if not rig then
		return
	end
	local now = os.clock()
	if act == nil or act == "" then
		rig.own = ""
		act = "idle"
	elseif not S.rules.once[act] then
		rig.own = act
	elseif rig.act == act and now - rig.since < 0.12 then
		return
	end
	if rig.act ~= act or S.rules.once[act :: string] then
		rig.act, rig.since = act :: string, now
		rig.from, rig.turned = rig.pose, now
	end
end
-- Whoever is spoken to or handed something shows that it noticed.
function S:Nod(at: Vector3)
	local best: Rig?, near = nil, 6
	for _, rig in rigs do
		local far = (rig.root.Position - at).Magnitude - rig.tall * rig.scale * 0.5
		if far < near and not rig.driven and not rig.figure.stiff and S.rules.minds[rig.act] then
			best, near = rig, far
		end
	end
	if best then
		best.nod = os.clock()
	end
end
function S:Rig(model: Instance): Rig?
	return rigs[model]
end
-- A game fades things for its own reasons and gives them back with zero. What lies
-- under a mesh stays under it.
local dressed: { [BasePart]: Rig } = setmetatable({}, { __mode = "k" }) :: any
-- The meshes that stand for a part nobody sees any more.
function S:Dressed(part: BasePart): { BasePart }
	local rig = dressed[part]
	return if rig then rig.parts :: any else {}
end
function S.keep(part: BasePart)
	part:GetPropertyChangedSignal("LocalTransparencyModifier"):Connect(function()
		if part.LocalTransparencyModifier ~= 1 then
			part.LocalTransparencyModifier = 1
		end
	end)
end
function S:Hide(rig: Rig, amount: number)
	if rig.hidden ~= amount then
		rig.hidden = amount
		for _, part in rig.parts do
			part.LocalTransparencyModifier = amount
		end
	end
end
-- How far the head turns to somebody who stands there.
local function regard(rig: Rig, dt: number, me: Vector3?)
	local tall = rig.tall * rig.scale
	local front = if rig.led and rig.lead then rig.lead[rig.trunk].now else rig.root.CFrame
	local yaw, pitch = 0, 0
	if me then
		local to = front:PointToObjectSpace(me)
		yaw, pitch = S.rules.regard(rig.act, to.X, to.Y + 1.5 - tall * 0.85, to.Z, 14 + tall)
	end
	local ease = math.min(1, dt * 5)
	rig.yaw += (yaw - rig.yaw) * ease
	rig.pitch += (pitch - rig.pitch) * ease
end
-- What a figure does right now and how it is held.
local habits = { "look", "look", "shake", "jump", "cheer", "spin" }
local function live(rig: Rig, now: number, dt: number, me: Vector3?)
	if rig.led then
		regard(rig, dt, me)
		return
	end
	local at = rig.root.Position
	if #rig.wheels > 0 and (at - rig.last).Magnitude < 12 * math.max(1, rig.scale) then
		rig.gone += (at - rig.last):Dot(rig.root.CFrame.LookVector) / math.max(0.05, rig.scale)
	end
	if rig.figure.stiff and rig.own == "" and not S.rules.once[rig.act] then
		rig.last = at
		if #rig.figure.moves > 0 or #rig.wheels > 0 then
			rig.pose = S.rules.stiff(rig.figure.bones)
			S.rules.habits(rig.pose, rig.figure.moves, now)
			for _, bone in rig.wheels do
				rig.pose.bones[bone.name][4] += S.rules.roll(rig.gone, bone.at[2])
			end
		end
		return
	end
	local moved = ((at - rig.last) * Vector3.new(1, 0, 1)).Magnitude
	rig.last = at
	-- Somebody put it elsewhere, that was no walk.
	if moved > 12 * math.max(1, rig.scale) then
		moved = 0
	end
	local tall = rig.tall * rig.scale
	-- Who turns on the spot sets the feet round.
	local look = rig.root.CFrame.LookVector
	local face = math.atan2(-look.X, -look.Z)
	local turned = math.abs((face - rig.faced + math.pi) % (2 * math.pi) - math.pi)
	rig.faced = face
	if rig.way == "walk" and turned < 1 then
		moved = math.max(moved, turned * tall * 0.22)
	end
	local speed = if dt > 0 then moved / dt else 0
	local way, fast = S.rules.guess(rig.way, speed, tall)
	rig.fast += (fast - rig.fast) * math.min(1, dt * 6)
	rig.step += if rig.way == "hop" then (if speed > 0.1 * tall then dt * 7 else 0) else moved / math.max(0.05, rig.scale) * S.rules.rate(rig.figure.bones, rig.act, rig.fast, rig.tall)
	local long = S.rules.once[rig.act]
	if long then
		if now - rig.since >= long and rig.act ~= "die" then
			S:Act(rig, if rig.own ~= "" then rig.own else way)
			if rig.figure.stiff and rig.own == "" then
				rig.pose, rig.from = S.rules.stiff(rig.figure.bones), nil
				return
			end
		end
	elseif rig.own == "" and rig.act ~= way then
		rig.act, rig.since = way, now
		rig.from, rig.turned = rig.pose, now
	end
	if S.cfg.lively and not rig.driven and rig.own == "" and rig.act == (if speed < 0.1 then way else "") and now > rig.nextTry then
		rig.count += 1
		rig.nextTry = now + 6 + (rig.seed * 7 + rig.count * 3) % 9
		if me and (me - at).Magnitude < 12 + tall and now - rig.met > 25 then
			rig.met = now
			S:Act(rig, if rig.count % 2 == 0 then "wave" else "cheer")
		else
			S:Act(rig, habits[math.floor(rig.seed + rig.count * 5) % #habits + 1])
		end
	end
	local pose = S.rules.pose(rig.figure.bones, rig.figure.moves, {
		act = rig.act, t = now + rig.seed, since = now - rig.since, step = rig.step, fast = rig.fast, gone = rig.gone,
	})
	local share = (now - rig.turned) / (if S.rules.once[rig.act] then 0.09 else 0.2)
	rig.pose = S.rules.mix(rig.from, pose, share)
	if share >= 1 then
		rig.from = nil
	end
	-- It has seen you: the head follows, and it nods when you talk to it.
	if not rig.driven then
		regard(rig, dt, me)
		S.rules.heed(rig.pose, rig.figure.bones, rig.yaw, rig.pitch, now - rig.nod)
	end
end

-- Whoever is far away gets the light version of a mesh, it has the same box.
local function small(name: string, scale: number, at: Vector3, already: boolean): boolean
	if not S:Has(name .. "_far") then
		return false
	end
	local camera = workspace.CurrentCamera
	local far = if camera then (at - camera.CFrame.Position).Magnitude else 0
	-- A little slack, or it would swap back and forth on the border.
	return S:Span(name) * scale / math.max(1, far) < S.cfg.light * (if already then 1.2 else 1)
end
local function swap(rig: Rig)
	local wants = small(rig.name, rig.scale, rig.root.Position, rig.light)
	if wants == rig.light then
		return
	end
	rig.light = wants
	local list = mastersOf(rig.name .. (if wants then "_far" else ""), rig.coat)
	for i, part in if list then rig.parts else {} do
		local size = part.Size
		part:ApplyMesh((list :: { Master })[i].part)
		part.Size = size
	end
end
-- Shows a figure in place of the parts of a model.
-- options: coat, scale, root, old (parts to hide), still (never moves), rest (where
-- each old part was drawn, so the figure follows a game that moves them one by one)
function S:Dress(model: Instance, name: string, options: any): Rig?
	local o = options or {}
	since = os.clock()
	local root = o.root or (model :: any).PrimaryPart
	-- What is far away right now does not load its large mesh at all.
	local light = root ~= nil and not o.loose and small(name, (o.scale or 1) * grown(model), root.Position, false)
	local own = name .. (if light then "_far" else "")
	local list = mastersOf(own, o.coat)
	if not list or not root or not model.Parent and not o.loose or rigs[o.key or model] then
		return nil
	end
	local figure = figures[own]
	local seed = (math.abs(root.Position.X * 1.7 + root.Position.Z * 0.9) + #name) % 20
	local rig: Rig = {
		model = model, root = root, name = name, figure = figure, way = S.rules.way(figure.bones),
		parts = {}, frames = {}, masters = list, old = o.old or {}, scale = (o.scale or 1) * grown(model), born = o.scale or 1, tall = figure.tall,
		act = "idle", own = "", since = os.clock(), step = seed, fast = 0, last = root.Position, gone = 0, wheels = {}, faced = 0, seed = seed,
		from = nil, pose = nil, turned = 0, press = 0, still = o.still == true, driven = o.driven == true,
		light = light, coat = o.coat, hidden = 0, nextTry = os.clock() + 2 + seed / 4, met = 0, count = 0,
		yaw = 0, pitch = 0, nod = -10,
		lead = nil, trunk = 0, led = false,
	}
	rig.act = if rig.way == "walk" or rig.way == "hop" or rig.way == "rest" then "idle" else rig.way
	rig.pose = S.rules.stiff(figure.bones)
	for _, bone in figure.bones do
		if bone.role == "wheel" then
			table.insert(rig.wheels, bone)
		end
	end
	if figure.stiff and #figure.moves == 0 and #rig.wheels == 0 and o.fixed then
		rig.still = true
	end
	if o.rest and not rig.driven and not rig.still and rig.way == "walk" then
		local spots, from = {}, {}
		for _, part in rig.old do
			local home: CFrame? = o.rest[part]
			if home then
				table.insert(spots, { home.X, home.Y, home.Z })
				table.insert(from, part)
			end
		end
		for i, bone in figure.bones do
			rig.trunk = if bone.role == "body" then i else rig.trunk
		end
		local lead: { [number]: Lead } = {}
		for bone, i in S.rules.leaders(figure.bones, figure.meshes, spots) do
			local home = o.rest[from[i]]
			lead[bone] = { part = from[i], back = (CFrame.new(home.Position * rig.scale) * home.Rotation):Inverse(), now = CFrame.identity }
		end
		rig.lead = if lead[rig.trunk] then lead else nil
	end
	for i, master in list do
		rig.parts[i] = master.part:Clone()
	end
	local parts: { BasePart }, frames: { CFrame } = {}, {}
	place(rig, parts, frames)
	-- A ceiling that lets the sun in stays one.
	local airy = #rig.old > 0
	for _, part in rig.old do
		airy = airy and not part.CastShadow
	end
	for i, part in parts do
		part.CFrame = frames[i]
		if airy then
			part.CastShadow = false
		end
		part.Parent = model
	end
	for _, part in rig.old do
		part.LocalTransparencyModifier = 1
		dressed[part] = rig
		part:SetAttribute("Covered", true)
		part.CastShadow = false
		S.keep(part)
		-- Words on it stand in front of the mesh, not inside of it.
		local words = part:FindFirstChildWhichIsA("SurfaceGui")
		if words then
			words.ZOffset = 0.2
		end
	end
	if not o.loose then
		table.insert(all, rig)
	end
	if not rig.still then
		rigs[o.key or model] = rig
		local function told()
			local act = model:GetAttribute("Act")
			if type(act) == "string" and (act == "" or S.rules.once[act] or table.find(S.rules.always, act)) then
				S:Act(rig, act)
			end
		end
		model:GetAttributeChangedSignal("Act"):Connect(told)
		model:GetAttributeChangedSignal("Acted"):Connect(told)
		told()
	end
	return rig
end
-- One figure in a pose of its own, for scenes that know every frame.
function S:Draw(rig: Rig, pose: any)
	rig.pose = pose
	local parts: { BasePart }, frames: { CFrame } = {}, {}
	place(rig, parts, frames)
	workspace:BulkMoveTo(parts, frames, Enum.BulkMoveMode.FireCFrameChanged)
end
-- The pose somebody of a scene has in this moment.
function S:Posed(rig: Rig, a: any, t: number): any
	return S.rules.posed(rig.figure, rig.way, rig.tall * a.scale, a, t)
end
function S:Drop(key: Instance)
	local rig = rigs[key]
	rigs[key] = nil
	for _, part in if rig then rig.parts else {} do
		part:Destroy()
	end
end

function S:Start()
	if not store then
		return
	end
	task.spawn(function()
		while true do
			for i = #all, 1, -1 do
				local rig = all[i]
				if not rig.model.Parent or not rig.root.Parent then
					table.remove(all, i)
					continue
				end
				since = os.clock()
				local ok, why = pcall(swap, rig)
				if not ok then
					S.reason = tostring(why)
				end
				if i % 40 == 0 then
					task.wait()
				end
			end
			task.wait(0.4)
		end
	end)
	game:GetService("ProximityPromptService").PromptTriggered:Connect(function(prompt)
		local spot = prompt.Parent
		if spot and spot:IsA("BasePart") then
			S:Nod(spot.Position)
		elseif spot and spot:IsA("Attachment") then
			S:Nod(spot.WorldPosition)
		end
	end)
	local tick = 0
	RunService.PreRender:Connect(function(dt)
		tick += 1
		local camera = workspace.CurrentCamera
		if not camera then
			return
		end
		local eye, look = camera.CFrame.Position, camera.CFrame.LookVector
		local character = Players.LocalPlayer.Character
		local body = character and character.PrimaryPart
		local me = if body then body.Position else nil
		local now = os.clock()
		local calm = GuiService.ReducedMotionEnabled
		local parts: { BasePart }, frames: { CFrame } = {}, {}
		for key, rig in rigs do
			if not rig.model.Parent or not rig.root.Parent then
				rigs[key] = nil
				continue
			end
			local to = rig.root.Position - eye
			local far = to.Magnitude
			local size = math.max(rig.tall, rig.figure.wide or 0) * rig.scale
			local behind = to:Dot(look) < -size * 1.5
			-- Every so often is enough for what nobody looks at.
			local every = if behind then 12 elseif far < S.cfg.near + size * 4 then (if calm then 2 else 1) elseif far < S.cfg.far + size * 6 then 3 else 12
			if (tick + math.floor(rig.seed * 3)) % every == 0 then
				if behind or far > S.cfg.far + size * 6 then
					rig.last = rig.root.Position
				else
					live(rig, now, dt * every, me)
				end
				place(rig, parts, frames)
			end
		end
		if #parts > 0 then
			workspace:BulkMoveTo(parts, frames, Enum.BulkMoveMode.FireCFrameChanged)
		end
	end)
end
return S
