--!strict
-- Bodies built of blocks that walk, threaten, strike, stagger and fall apart.
-- Whoever makes one says where it is and what it does, the limbs follow alone.
local TweenService = game:GetService("TweenService")
local Debris = game:GetService("Debris")
local Players = game:GetService("Players")
local S = {} :: any
type Piece = { part: BasePart, offset: CFrame, limb: number, color: Color3 }
export type Body = {
	model: Model, pieces: { Piece }, limbs: { any }, tall: number, legs: boolean, scale: number, big: boolean, role: string,
	at: Vector3, face: number, phase: number, since: number, state: string, flash: number,
	lit: boolean, shown: boolean, veiled: boolean, rig: any, acting: string, glow: Highlight?,
}
local books: { [string]: { any } } = {}
local ground: Folder

-- `kind` has model, limbs and scale. `big` bodies turn to glass when they stand
-- between the camera and the player, and fall apart in larger pieces.
function S:Make(kind: any, at: Vector3, big: boolean): Body
	local model = S.models:Make(kind.model, { plain = true, scale = kind.scale })
	model.Name = kind.name
	local limbs = books[kind.model] or S.rules.limbs(kind.limbs)
	books[kind.model] = limbs
	local home = (model.PrimaryPart :: BasePart).CFrame:Inverse()
	local pieces: { Piece } = {}
	local tall, legs = 3, false
	local glowing: { { index: number, size: number } } = {}
	for i, limb in limbs do
		legs = legs or limb.name:match("^Leg") ~= nil
		for n = limb.from, limb.to do
			local part = model:FindFirstChild("P" .. n)
			if part and part:IsA("BasePart") then
				table.insert(pieces, { part = part, offset = home * part.CFrame, limb = i, color = part.Color })
				if part.Material == Enum.Material.Neon then
					table.insert(glowing, { index = #pieces, size = math.max(part.Size.X, part.Size.Y, part.Size.Z) })
				end
				tall = math.max(tall, part.Position.Y + part.Size.Y / 2)
			end
		end
	end
	-- What glows on it lights the ground around it and goes along with it.
	local lamp = S.rules.lamp(glowing)
	if lamp then
		local piece = pieces[lamp.index]
		local holder = Instance.new("Attachment")
		holder.Name = "Lamp"
		holder.Position = piece.offset.Position
		local light = Instance.new("PointLight")
		light.Color, light.Range, light.Brightness = piece.color, lamp.range, 1.7
		light.Parent = holder
		holder.Parent = model.PrimaryPart
	end
	model.Parent = ground
	local v: Body = {
		model = model, pieces = pieces, limbs = limbs, tall = tall, legs = legs, scale = kind.scale or 1, big = big, role = kind.model,
		at = at, face = 0, phase = at.X, since = os.clock(), state = "rest", flash = 0,
		lit = false, shown = true, veiled = false, rig = nil, acting = "", glow = nil,
	}
	if S.figures and S.figures:Has(kind.model) then
		-- The sculpted figure takes over as soon as it is loaded.
		task.spawn(function()
			local old = {}
			for _, piece in pieces do
				table.insert(old, piece.part)
			end
			local ok, rig = pcall(S.figures.Dress, S.figures, model, kind.model, { scale = kind.scale, old = old, driven = true })
			if ok and rig then
				v.rig = rig
				S.figures:Hide(rig, if not v.shown then 1 elseif v.veiled then 0.75 else 0)
			end
		end)
	end
	return v
end
local acts = { warn = "guard", recover = "attack", hurt = "hurt", rest = "", walk = "" }
local function act(v: Body, base: CFrame, now: number)
	(v.model.PrimaryPart :: BasePart).CFrame = base
	if v.acting ~= v.state then
		-- Giants do not just strike, they come down with everything. Whoever has the
		-- size of a person stays on the ground and grabs.
		local before = v.acting
		v.acting = v.state
		if v.state == "recover" and v.big and v.tall * v.scale > 13 then
			S.figures:Act(v.rig, "slam")
		elseif not (v.state == "rest" and before == "recover") then
			S.figures:Act(v.rig, acts[v.state] or "")
		end
	end
	local lit = now < v.flash
	if lit ~= v.lit then
		v.lit = lit
		local glow = v.glow
		if not glow then
			glow = Instance.new("Highlight")
			glow.FillColor, glow.FillTransparency, glow.OutlineTransparency = Color3.new(1, 1, 1), 0.25, 1
			glow.DepthMode = Enum.HighlightDepthMode.Occluded
			glow.Parent = v.model
			v.glow = glow
		end
		(glow :: Highlight).Enabled = lit
	end
end
-- Turns of each limb in degrees and the pose of the whole body.
local function pose(v: Body, now: number): (CFrame, (string) -> CFrame)
	local t = now - v.since
	local boss = v.big
	local swing = math.sin(v.phase)
	local moving = v.state == "walk"
	local lift, lean, squash = 0, 0, 0
	local arms, spread = 0, 0
	if moving then
		lift = if v.legs then math.abs(swing) * 0.18 else math.abs(math.sin(v.phase * 0.6)) * 1.1
		lean = -6
	elseif v.state == "warn" then
		-- Drawing back, faster and faster, tells everybody what comes.
		local k = math.min(1, t / 0.7)
		lean = 16 * k
		arms = 165 * k
		spread = 14 * k
		squash = 0.05 * k
		lift = math.sin(t * (18 + 22 * k)) * 0.06 * k
	elseif v.state == "recover" then
		local k = math.max(0, 1 - t / 0.5)
		lean = -26 * k
		arms = 70 * k
		squash = -0.08 * k
	elseif v.state == "hurt" then
		local k = math.max(0, 1 - t / 0.3)
		lean = 24 * k
		arms = 40 * k
		spread = 50 * k
		lift = 0.7 * math.sin(math.min(1, t / 0.3) * math.pi)
	else
		lift = math.sin(now * 2 + v.phase) * 0.06
	end
	local scale = v.scale
	local base = CFrame.new(v.at + Vector3.new(0, (lift + squash) * scale, 0)) * CFrame.Angles(0, v.face, 0) * CFrame.Angles(math.rad(lean), 0, 0)
	return base, function(name: string): CFrame
		local side = if name:sub(-1) == "L" then -1 else 1
		local group = name:sub(1, -2)
		if group == "Leg" then
			local go = if moving then swing * side * 42 else 0
			return CFrame.Angles(math.rad(go), 0, 0)
		elseif group == "Arm" then
			local go = if moving then -swing * side * 34 else math.sin(now * 2 + v.phase) * 4
			return CFrame.Angles(math.rad(arms + go), 0, math.rad(spread * side))
		elseif group == "Wing" then
			return CFrame.Angles(0, math.rad(side * (18 + math.sin(now * (if moving then 13 else 7) + v.phase) * 32)), 0)
		elseif name == "Head" then
			return CFrame.Angles(math.rad(-lean * 0.6), math.rad(if moving then 0 else math.sin(now * 0.8 + v.phase) * 16), 0)
		elseif name == "Tail" then
			return CFrame.Angles(0, math.rad(math.sin(now * 4 + v.phase) * (if boss then 16 else 24)), 0)
		end
		return CFrame.identity
	end
end
function S:Draw(v: Body, now: number)
	if v.rig then
		act(v, CFrame.new(v.at) * CFrame.Angles(0, v.face, 0), now)
		return
	end
	local base, turn = pose(v, now)
	local scale = v.scale
	local places: { CFrame } = {}
	for i, limb in v.limbs do
		local joint = CFrame.new(limb.x * scale, limb.y * scale, limb.z * scale)
		places[i] = base * joint * turn(limb.name) * joint:Inverse()
	end
	local parts, frames = {}, {}
	for i, piece in v.pieces do
		parts[i] = piece.part
		frames[i] = places[piece.limb] * piece.offset
	end
	table.insert(parts, v.model.PrimaryPart :: BasePart)
	table.insert(frames, base)
	workspace:BulkMoveTo(parts, frames, Enum.BulkMoveMode.FireCFrameChanged)
	local lit = now < v.flash
	if lit ~= v.lit then
		v.lit = lit
		for _, piece in v.pieces do
			piece.part.Color = if lit then piece.color:Lerp(Color3.new(1, 1, 1), 0.8) else piece.color
		end
	end
end
-- Beaten enemies fall apart into their own blocks.
function S:Shatter(v: Body)
	local n = 0
	for _, piece in v.pieces do
		if piece.part.Transparency < 1 and n < (if v.big then 40 else 14) then
			n += 1
			local bit = piece.part:Clone()
			bit.Color = piece.color
			bit.LocalTransparencyModifier = 0
			bit.Parent = ground
			-- Parts under a sculpted figure rest until they are needed.
			local from = if v.rig then (v.model.PrimaryPart :: BasePart).CFrame * piece.offset else piece.part.CFrame
			bit.CFrame = from
			local away = (from.Position - v.at) * Vector3.new(1, 0, 1)
			away = if away.Magnitude > 0.1 then away.Unit else Vector3.new(math.sin(n), 0, math.cos(n))
			local far = (3 + n % 4) * (if v.big then 2.4 else 1)
			local seconds = 0.55 + n % 3 * 0.1
			TweenService:Create(bit, TweenInfo.new(seconds, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), {
				CFrame = from * CFrame.Angles(n, n * 2, 0) + away * far + Vector3.new(0, 2.5 - n % 5, 0),
				Size = piece.part.Size * 0.25,
				Transparency = 1,
			}):Play()
			Debris:AddItem(bit, seconds + 0.05)
		end
	end
end
local muted: Vector3?, wide = nil, 0
local played: { [string]: boolean } = {}
-- Bodies at this place are away while somebody plays their role, and so is
-- whoever plays it themselves, wherever they stand: there is only one of them.
function S:Mute(at: Vector3?, radius: number, roles: { [string]: boolean }?)
	muted, wide, played = at, radius, roles or {}
end
function S:Hide(v: Body, hidden: boolean)
	hidden = hidden or muted ~= nil and v.big and (played[v.role] == true or (v.at - muted :: Vector3).Magnitude < wide)
	if v.shown == not hidden then
		return
	end
	v.shown = not hidden
	v.veiled = false
	if v.rig then
		S.figures:Hide(v.rig, if hidden then 1 else 0)
		return
	end
	for _, piece in v.pieces do
		piece.part.LocalTransparencyModifier = if hidden then 1 else 0
	end
end

-- A giant between the camera and the player turns to glass, or nobody sees a thing.
function S:Veil(v: Body, size: number)
	local camera = workspace.CurrentCamera
	local root = Players.LocalPlayer.Character and Players.LocalPlayer.Character.PrimaryPart
	local me = root and root.Position
	if not v.big or not camera or not me then
		return
	end
	local from, way = camera.CFrame.Position, me - camera.CFrame.Position
	local tall = math.max(way.Magnitude, 0.1)
	local along = math.clamp((v.at + Vector3.new(0, 6, 0) - from):Dot(way.Unit), 0, tall)
	local gap = ((from + way.Unit * along) - v.at) * Vector3.new(1, 0, 1)
	local veiled = along < tall - 3 and gap.Magnitude < size * 1.25
	if veiled ~= v.veiled then
		v.veiled = veiled
		if v.rig then
			S.figures:Hide(v.rig, if veiled then 0.75 else 0)
			return
		end
		for _, piece in v.pieces do
			piece.part.LocalTransparencyModifier = if veiled then 0.75 else 0
		end
	end
end
-- One step of a body towards where the server says it is. Returns how far it went.
function S:Move(v: Body, at: Vector3, step: number, quick: number): Vector3
	local before = v.at
	v.at = v.at:Lerp(at, 1 - math.exp(-step * quick))
	local moved = (v.at - before) * Vector3.new(1, 0, 1)
	v.phase += moved.Magnitude * 1.5 / v.scale
	return moved
end
function S:Turn(v: Body, look: Vector3, step: number)
	if Vector3.new(look.X, 0, look.Z).Magnitude > 0.05 then
		local face = math.atan2(-look.X, -look.Z)
		local turn = (face - v.face + math.pi) % (2 * math.pi) - math.pi
		v.face += turn * math.min(1, step * 9)
	end
end
function S:Init(_: any, ctx: any)
	S.rules = ctx.shared["npc/body"]
	S.models = ctx.systems["world/models"]
	S.figures = ctx.systems["world/figures"]
	ground = Instance.new("Folder")
	ground.Name = "Bodies"
	ground.Parent = workspace
end
return S
