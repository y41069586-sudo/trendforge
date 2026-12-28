--!strict
-- Draws the creature each player is, in the place of their avatar. The body hangs on
-- the middle of the avatar with everything it does: it leans, climbs and turns along.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local S = {} :: any
type Piece = { part: BasePart, offset: CFrame, limb: number }
type Body = {
	kind: any, model: Model, pieces: { Piece }, limbs: { any }, beats: { number }, rig: any,
	last: Vector3?, step: number, fast: number, up: number, seen: boolean,
}
local bodies: { [Player]: Body } = {}
local ground: Folder

local function build(kind: any): Body
	local model = S.models:Make(kind.model, { plain = true, scale = kind.scale }) :: Model
	model.Name = "Creature"
	local limbs = S.joints.limbs(kind.limbs)
	local names: { string } = {}
	for i, limb in limbs do
		names[i] = limb.name
	end
	local home = (model.PrimaryPart :: BasePart).CFrame:Inverse()
	local whose: { [string]: number } = {}
	for i, limb in limbs do
		for n = limb.from, limb.to do
			whose["P" .. n] = i
		end
	end
	local pieces: { Piece } = {}
	for _, part in model:GetDescendants() do
		if part:IsA("BasePart") and part ~= model.PrimaryPart then
			part.Anchored = true
			part.CanCollide, part.CanTouch, part.CanQuery = false, false, false
			table.insert(pieces, { part = part, offset = home * part.CFrame, limb = whose[part.Name] or 0 })
		end
	end
	model.Parent = ground
	local v: Body = {
		kind = kind, model = model, pieces = pieces, limbs = limbs, beats = S.rules.beats(names), rig = nil,
		last = nil, step = 0, fast = 0, up = 0, seen = true,
	}
	if S.figures and S.figures:Has(kind.model) then
		-- The sculpted body takes over as soon as it is loaded.
		task.spawn(function()
			local old = {}
			for _, piece in pieces do
				table.insert(old, piece.part)
			end
			local ok, rig = pcall(S.figures.Dress, S.figures, model, kind.model, { scale = kind.scale, old = old, driven = true })
			if ok then
				v.rig = rig
			end
		end)
	end
	return v
end
local function show(v: Body, seen: boolean)
	if v.seen == seen then
		return
	end
	v.seen = seen
	if v.rig then
		S.figures:Hide(v.rig, if seen then 0 else 1)
		return
	end
	for _, piece in v.pieces do
		piece.part.LocalTransparencyModifier = if seen then 0 else 1
	end
end
local function draw(p: Player, v: Body, dt: number, now: number)
	local character = p.Character
	local root = character and character:FindFirstChild("HumanoidRootPart")
	local human = character and character:FindFirstChildOfClass("Humanoid")
	if not root or not root:IsA("BasePart") or not human then
		show(v, false)
		return
	end
	local at = root.Position
	local moved = if v.last then (at - v.last).Magnitude else 0
	v.last = at
	-- Somebody was put elsewhere, that was no walk.
	if moved > 9 then
		moved = 0
	end
	local scale = v.kind.scale
	local speed = if dt > 0 then moved / dt else 0
	v.fast += (math.min(1, speed / 7) - v.fast) * math.min(1, dt * 9)
	v.step += moved / math.max(0.5, v.kind.stride * scale)
	local holds = p:GetAttribute("Holding") == true
	v.up += ((if holds then 1 else 0) - v.up) * math.min(1, dt * 8)
	local camera = workspace.CurrentCamera
	-- Whoever looks out of its own eyes does not see it.
	show(v, not (p == Players.LocalPlayer and camera and (camera.CFrame.Position - at).Magnitude < 2.6 * scale))
	local bob = math.abs(math.sin(v.step * math.pi * 2)) * 0.1 * v.fast * scale
	local base = root.CFrame * CFrame.new(0, bob - S.rules.ground(human.HipHeight, root.Size.Y), 0)
	if v.rig then
		(v.model.PrimaryPart :: BasePart).CFrame = base
		-- On a wall it goes up and down, the figure only counts what is level.
		v.rig.step += math.abs(moved) * 1.2 / math.max(1, scale)
		local act = if v.up > 0.5 then "guard" elseif v.fast > 0.15 then "walk" else ""
		if v.rig.own ~= act then
			S.figures:Act(v.rig, act)
		end
		return
	end
	local places: { CFrame } = {}
	for i, limb in v.limbs do
		local joint = CFrame.new(limb.x * scale, limb.y * scale, limb.z * scale)
		local x, y, z = S.rules.turn(limb.name, v.beats[i], v.step, v.fast, v.up, now)
		places[i] = base * joint * CFrame.fromOrientation(math.rad(x), math.rad(y), math.rad(z)) * joint:Inverse()
	end
	local parts, frames = {}, {}
	for i, piece in v.pieces do
		parts[i] = piece.part
		frames[i] = (places[piece.limb] or base) * piece.offset
	end
	table.insert(parts, v.model.PrimaryPart :: BasePart)
	table.insert(frames, base)
	workspace:BulkMoveTo(parts, frames, Enum.BulkMoveMode.FireCFrameChanged)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/creature"]
	S.joints = ctx.shared["npc/body"]
	S.models = ctx.systems["world/models"]
	S.figures = ctx.systems["world/figures"]
	ground = Instance.new("Folder")
	ground.Name = "Creatures"
	ground.Parent = workspace
end
-- The body of somebody, for things that hang on it.
function S:Body(p: Player): Model?
	local v = bodies[p]
	return if v then v.model else nil
end
function S:Start()
	Players.PlayerRemoving:Connect(function(p)
		local v = bodies[p]
		bodies[p] = nil
		if v then
			v.model:Destroy()
		end
	end)
	RunService.PreRender:Connect(function(dt)
		local now = os.clock()
		for _, p in Players:GetPlayers() do
			local name = p:GetAttribute("Creature")
			local v = bodies[p]
			if v and v.kind.name ~= name then
				v.model:Destroy()
				bodies[p] = nil
				v = nil :: any
			end
			if not v and type(name) == "string" then
				local kind = S.rules.find(S.cfg.kinds, name)
				if kind then
					v = build(kind)
					bodies[p] = v
				end
			end
			if v then
				draw(p, v, dt, now)
			end
		end
	end)
end
return S
