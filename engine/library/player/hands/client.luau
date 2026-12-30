--!strict
-- The own hands before the own eyes, square like every Roblox character.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local player = Players.LocalPlayer
local S = {} :: any
type Act = { way: string, at: Vector3, normal: Vector3, begin: number, hit: number?, from: number, pace: number, slip: boolean }
type Arm = {
	side: number,
	sleeve: BasePart,
	fore: BasePart,
	upper: BasePart,
	cuff: BasePart,
	palm: BasePart,
	fingers: { { BasePart } },
	thumb: { BasePart },
	act: Act?,
	near: number,
	held: BasePart?,
}
local arms: { Arm } = {}
local folder: Folder? = nil
local carry: number? = nil
local last, lastAt, lastSide = -100, Vector3.zero, 1

local function part(name: string, size: Vector3, color: Color3): BasePart
	local p = Instance.new("Part")
	p.Name = name
	p.Size = size
	p.Color = color
	p.Material = Enum.Material.SmoothPlastic
	p.Anchored, p.CanCollide, p.CanQuery, p.CanTouch, p.CastShadow = true, false, false, false, false
	p.Parent = folder
	return p
end
local function hex(text: string): Color3?
	return if #text == 6 then Color3.fromHex(text) else nil
end
local function skin(): Color3
	local body = player.Character
	for _, name in { "RightHand", "Right Arm", "Head" } do
		local p = body and body:FindFirstChild(name)
		if p and p:IsA("BasePart") and p.Color ~= Color3.fromRGB(163, 162, 165) then
			return p.Color
		end
	end
	return Color3.fromHex("e3b08a")
end
-- What the player wears in this game, put on by player/outfit.
local function worn(limb: string): Color3?
	local body = player.Character
	local outfit = body and body:FindFirstChild("Outfit")
	for _, cloth in if outfit then outfit:GetChildren() else {} do
		if cloth:IsA("BasePart") and cloth:GetAttribute("Of") == limb then
			return cloth.Color
		end
	end
	return nil
end
local function build()
	if folder then
		folder:Destroy()
	end
	arms = {}
	local f = Instance.new("Folder")
	f.Name = "OwnHands"
	folder = f
	local bare = skin()
	local hand = hex(S.cfg.glove) or worn("RightHand") or bare
	local cloth = hex(S.cfg.sleeve) or worn("RightLowerArm") or Color3.fromHex("3d6fb8")
	for _, side in { 1, -1 } do
		local fingers = {}
		for i = 1, 3 do
			fingers[i] = {
				part("Finger", Vector3.new(0.17, 0.18, 0.3), hand),
				part("Finger", Vector3.new(0.165, 0.165, 0.26), hand),
			}
		end
		table.insert(arms, {
			side = side,
			sleeve = part("Sleeve", Vector3.new(0.78, 0.78, 1), cloth),
			fore = part("Arm", Vector3.new(0.68, 0.68, 1.05), bare),
			upper = part("Sleeve", Vector3.new(0.8, 0.8, 1), cloth),
			cuff = part("Cuff", Vector3.new(0.66, 0.64, 0.14), cloth:Lerp(Color3.new(1, 1, 1), 0.18)),
			palm = part("Palm", Vector3.new(0.58, 0.28, 0.48), hand),
			fingers = fingers,
			thumb = { part("Thumb", Vector3.new(0.19, 0.2, 0.32), hand) },
			near = 0,
		})
	end
	f.Parent = workspace.CurrentCamera
end
-- Only who looks out of their own head sees hands, and only people have them.
local function eyes(): CFrame?
	local camera = workspace.CurrentCamera
	local body = player.Character
	local root = body and body.PrimaryPart
	if not camera or not body or not root or player:GetAttribute("Creature") or player:GetAttribute("Watching") ~= nil then
		return nil
	end
	if S.seq and S.seq:IsPlaying() or S.modes and S.modes:Showing() then
		return nil
	end
	local skull = body:FindFirstChild("Head")
	local head = if skull and skull:IsA("BasePart") then skull.Position else root.Position + Vector3.new(0, 1.5, 0)
	-- Whoever steers looks out of their seat, the body behind it may stand elsewhere.
	local far = if player:GetAttribute("EyesAhead") == true then 8 else 2
	return if (camera.CFrame.Position - head).Magnitude < far then camera.CFrame else nil
end
local function three(v: Vector3): { number }
	return { v.X, v.Y, v.Z }
end
-- Where a hand lies on a thing: fingers along -Z, the palm looks along -Y.
local function touch(eye: CFrame, act: Act, arm: Arm): CFrame
	local w = S.rules.ways[act.way] or S.rules.ways.press
	local at, n = act.at, act.normal
	if at.Y < eye.Position.Y - 0.6 and n.Y > -0.5 then
		-- What lies on a table is touched from above.
		n = (n * 0.15 + Vector3.yAxis).Unit
	end
	local ahead = (at - eye.Position).Unit
	local right = eye.RightVector
	if w.both then
		at += right * arm.side * (if w.palm == "inward" then 0.75 elseif w.palm == "over" then 0.62 else 0.42)
	end
	if w.palm == "finger" then
		return CFrame.lookAlong(at - ahead * 0.78, ahead, -(-eye.UpVector * 0.4 - right * arm.side * 0.5).Unit)
	elseif w.palm == "at" then
		-- Flat on it: the fingers go on from the arm, along its surface.
		local along = ahead - n * ahead:Dot(n)
		along = if along.Magnitude > 0.25 then along.Unit else (eye.UpVector - n * eye.UpVector:Dot(n)).Unit
		return CFrame.lookAlong(at + n * 0.16 - along * 0.2, (along - right * arm.side * 0.18).Unit, n)
	elseif w.palm == "over" then
		-- From both sides under an edge, thumbs above.
		local along = ahead - n * ahead:Dot(n)
		along = if along.Magnitude > 0.25 then along.Unit else (eye.UpVector - n * eye.UpVector:Dot(n)).Unit
		return CFrame.lookAlong(at + n * 0.2 - along * 0.25, (along - right * arm.side * 0.75 - n * 0.1).Unit, (n + right * arm.side * 0.55).Unit)
	elseif w.palm == "inward" then
		return CFrame.lookAlong(at - ahead * 0.25, (ahead - right * arm.side * 0.15).Unit, right * arm.side)
	end
	return CFrame.lookAlong(at - ahead * 0.4, (ahead - eye.UpVector * 0.15).Unit, (right * arm.side + eye.UpVector * 0.5).Unit)
end
local function place(arm: Arm, eye: CFrame, wrist: CFrame, curl: number, spread: number, points: boolean)
	local palm = wrist * CFrame.new(0, 0, -0.24)
	arm.palm.CFrame = palm
	for i, finger in arm.fingers do
		local x = (i - 2) * 0.2
		-- One finger points, the one beside the thumb.
		local a = if points then (if (i - 2) == -arm.side then 0.08 else 1.25) else curl * 1.15
		local base = palm * CFrame.new(x, 0.02, -0.22) * CFrame.Angles(0, -(i - 2) * spread * 0.35, 0)
		local one = base * CFrame.Angles(-a, 0, 0)
		finger[1].CFrame = one * CFrame.new(0, 0, -0.13)
		finger[2].CFrame = one * CFrame.new(0, 0, -0.26) * CFrame.Angles(-a * 1.1, 0, 0) * CFrame.new(0, 0, -0.1)
	end
	-- The thumb lies on the inner side and closes against the fingers.
	local s = -arm.side
	arm.thumb[1].CFrame = palm * CFrame.new(s * 0.3, -0.03, -0.02) * CFrame.Angles(-curl * 0.5, -s * (0.75 + spread * 0.4 - curl * 0.7), 0) * CFrame.new(s * 0.04, -curl * 0.1, -0.14)
	local shoulder = eye * Vector3.new(arm.side * 1.35, -2.1, 0.35)
	local out = eye:VectorToWorldSpace(Vector3.new(arm.side * 0.8, -1, 0.1))
	local e = S.rules.elbow(three(shoulder), three(wrist.Position), 1.12, three(out))
	local elbow = Vector3.new(e[1], e[2], e[3])
	local up = wrist.UpVector
	local fore = wrist.Position - elbow
	arm.fore.Size = Vector3.new(0.5, 0.48, fore.Magnitude)
	arm.fore.CFrame = CFrame.lookAlong((elbow + wrist.Position) / 2, fore.Unit, up)
	-- Far away things need the whole arm, it comes from outside of the picture.
	local above = elbow - shoulder
	arm.upper.Size = Vector3.new(0.6, 0.58, above.Magnitude + 0.4)
	arm.upper.CFrame = CFrame.lookAlong((elbow + shoulder) / 2, above.Unit, up)
	-- Half of the forearm is sleeve, its edge a cuff.
	arm.cuff.CFrame = CFrame.lookAlong(elbow + fore * 0.52, fore.Unit, up)
	arm.sleeve.Size = Vector3.new(0.6, 0.58, math.max(0.4, fore.Magnitude * 0.5 + 0.5))
	arm.sleeve.CFrame = CFrame.lookAlong(elbow + fore.Unit * (fore.Magnitude * 0.25 - 0.25), fore.Unit, up)
end
local function hide(arm: Arm, on: boolean)
	local clear = if on then 1 else 0
	if arm.palm.LocalTransparencyModifier == clear then
		return
	end
	for _, p in { arm.sleeve, arm.upper, arm.fore, arm.cuff, arm.palm, arm.thumb[1] } do
		p.LocalTransparencyModifier = clear
	end
	for _, finger in arm.fingers do
		finger[1].LocalTransparencyModifier, finger[2].LocalTransparencyModifier = clear, clear
	end
end
local function step(dt: number)
	local eye = eyes()
	local busy = carry ~= nil
	for _, arm in arms do
		busy = busy or arm.act ~= nil or arm.held ~= nil
	end
	S.Seen = eye ~= nil and busy
	if #arms == 0 then
		if not eye or not busy then
			return
		end
		build()
	end
	for _, arm in arms do
		local act = arm.act
		if not eye or not busy then
			hide(arm, true)
			arm.near = 0
			if act and act.hit then
				arm.act = nil
			end
			continue
		end
		local rest = eye * CFrame.new(arm.side * 0.95, -1.75, -0.9) * CFrame.Angles(0.5, arm.side * 0.25, 0)
		local goal, near, curl, spread, points = rest, 0, 0.3, 0, false
		-- Who holds on to the crank already does not reach for its button too.
		if act and arm.held and (arm.held.Position - act.at).Magnitude < 3 then
			arm.act, act = nil, nil
		end
		if act then
			local t = os.clock() - act.begin
			local k = if act.slip then S.rules.slip(t) else S.rules.stroke(act.way, t, act.hit, act.from, act.pace)
			-- Two hands that knead go in turn, one down while the other comes back.
			local w = S.rules.ways[act.way]
			local deep = if act.way == "knead" and not act.hit and arm.side < 0 then 0.24 - k.deep else k.deep
			local on = touch(eye, act, arm)
			local ahead = (act.at - eye.Position).Unit
			local into = if w and (w.palm == "at" or w.palm == "over") then -act.normal else ahead
			on = on.Rotation + on.Position + into * deep - ahead * k.back + eye.UpVector * k.up + eye.RightVector * k.side * (if w and w.both then arm.side else 1)
			on *= CFrame.Angles(0, 0, math.rad(k.twist) * -arm.side)
			goal, near, curl, spread = on, k.near, k.curl, k.spread
			points = act.way == "press" and not act.slip
			if t > 0.4 and near <= 0.01 then
				arm.act = nil
			end
		elseif arm.held then
			local bar = arm.held :: BasePart
			if bar.Parent then
				local ahead = (bar.Position - eye.Position).Unit
				goal = CFrame.lookAlong(bar.Position - ahead * 0.42, (ahead - eye.UpVector * 0.1).Unit, (eye.UpVector + eye.RightVector * arm.side * 0.15).Unit)
				near, curl = math.min(1, arm.near + dt * 5), 1
			else
				arm.held = nil
			end
		elseif carry then
			local sway = math.sin(os.clock() * 7) * (if (player.Character :: Model).PrimaryPart and ((player.Character :: Model).PrimaryPart :: BasePart).AssemblyLinearVelocity.Magnitude > 2 then 0.05 else 0.012)
			goal = eye * CFrame.new(arm.side * (carry / 2 + 0.12), -0.95 + sway, -1.7) * CFrame.Angles(0.1, arm.side * 0.12, -arm.side * 1.35)
			near, curl = math.min(1, arm.near + dt * 5), 0.45
		end
		arm.near = near
		hide(arm, near <= 0.01)
		if near > 0.01 then
			place(arm, eye, rest:Lerp(goal, near), curl, spread, points)
		end
	end
end
local function set(way: string, at: Vector3, normal: Vector3?, hit: boolean)
	local eye = eyes()
	if not eye or (at - eye.Position).Magnitude < 0.3 or (at - eye.Position).Magnitude > 9 then
		return
	end
	if #arms == 0 then
		build()
	end
	local now = os.clock()
	local again = now - last < S.rules.stay and (at - lastAt).Magnitude < 1.5
	local side = S.rules.hand(eye:PointToObjectSpace(at).X, lastSide, again, way)
	local both = S.rules.ways[way] and S.rules.ways[way].both
	for _, arm in arms do
		if both or arm.side == side then
			local old = arm.act
			if hit and old and not old.hit and old.way == way then
				-- What was held is done now.
				old.hit = now - old.begin
			else
				arm.act = {
					way = way,
					at = at,
					normal = normal or (eye.Position - at).Unit,
					begin = now,
					hit = if hit then 0 else nil,
					from = arm.near,
					pace = if again then now - last else 1,
					slip = false,
				}
			end
		end
	end
	last, lastAt, lastSide = now, at, side
end
-- One stroke at a place, a hold begins and is let go before it was done.
function S:Hit(way: string, at: Vector3, normal: Vector3?)
	set(way, at, normal, true)
end
function S:Begin(way: string, at: Vector3, normal: Vector3?)
	set(way, at, normal, false)
end
function S:Let()
	for _, arm in arms do
		local act = arm.act
		if act and not act.hit then
			act.hit = os.clock() - act.begin
		end
	end
end
-- Too late, too early, wrong: the hand slides off.
function S:Slip()
	for _, arm in arms do
		local act = arm.act
		if act then
			act.slip, act.begin, act.hit = true, os.clock(), 0
		end
	end
end
function S:Carry(wide: number?)
	carry = wide
end
function S:Grip(left: BasePart?, right: BasePart?)
	if #arms == 0 and (left or right) then
		build()
	end
	for _, arm in arms do
		arm.held = if arm.side < 0 then left else right
	end
end
-- `long` is how large the thing is: nobody pushes a button with both hands.
function S:Way(label: string, long: number?): string
	return S.rules.way(label, long)
end
function S:Shown(): boolean
	return S.Seen == true
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/hands"]
	S.modes = ctx.systems["camera/modes"]
	S.seq = ctx.systems["camera/sequence"]
end
function S:Start()
	RunService.RenderStepped:Connect(step)
	-- Another body may have another skin, another role other sleeves.
	local function fresh()
		if folder then
			folder:Destroy()
			folder, arms = nil, {}
		end
	end
	player.CharacterAdded:Connect(fresh)
	player:GetAttributeChangedSignal("Outfit"):Connect(function()
		task.wait(0.6)
		fresh()
	end)
end
return S
