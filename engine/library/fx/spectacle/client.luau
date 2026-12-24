--!strict
-- Draws the five strengths with parts, so they look the same everywhere. All
-- moving things run in one loop and live in the folder of whoever called.
local GuiService = game:GetService("GuiService")
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local player = Players.LocalPlayer
local S = {} :: any
type Mover = { part: Part, step: (number, number) -> boolean, age: number, late: number }
local movers: { Mover } = {}
local running: RBXScriptConnection? = nil
local shake, seed = 0, Random.new(11)
local ui: any = {}
local white, black = Color3.new(1, 1, 1), Color3.new(0, 0, 0)
local hues = { white, Color3.fromHex("ffd21f"), Color3.fromHex("ff5fa8"), Color3.fromHex("3ddcff"), Color3.fromHex("7dff5a"), Color3.fromHex("a45bff") }
local neon, smooth = Enum.Material.Neon, Enum.Material.SmoothPlastic

local function loop(dt: number)
	shake = math.max(0, shake - dt * (1.2 + shake * 1.6))
	for i = #movers, 1, -1 do
		local m = movers[i]
		m.age += dt
		if not m.part.Parent then
			table.remove(movers, i)
		elseif m.age >= m.late and m.step(m.age - m.late, dt) then
			m.part:Destroy()
			table.remove(movers, i)
		end
	end
	if #movers == 0 and shake <= 0 and running then
		running:Disconnect()
		running = nil
	end
end
local function wake()
	running = running or RunService.PreRender:Connect(function(dt: number)
		loop(math.min(dt, 0.05))
	end)
end
local function piece(parent: Instance, name: string, size: Vector3, at: CFrame, color: Color3, material: Enum.Material, shape: Enum.PartType?): Part
	local part = Instance.new("Part")
	part.Name = name
	part.Anchored = true
	part.CanCollide, part.CanQuery, part.CanTouch, part.CastShadow = false, false, false, false
	part.Shape = shape or Enum.PartType.Block
	part.Size, part.CFrame = size, at
	part.Color, part.Material = color, material
	part.Parent = parent
	return part
end
-- `step` gets the age and returns true when the part may go.
local function move(part: Part, late: number, step: (number, number) -> boolean)
	table.insert(movers, { part = part, step = step, age = 0, late = late })
	if late > 0 then
		part.Transparency = 1
	end
	wake()
end
local function many(n: number): number
	return math.floor(n * S.force * (if S.calm then 0.4 else 1) + 0.5)
end
local function spin(): CFrame
	return CFrame.Angles(seed:NextNumber(0, 6), seed:NextNumber(0, 6), seed:NextNumber(0, 6))
end

-- Screen ------------------------------------------------------------------
local function screen()
	local gui = Instance.new("ScreenGui")
	gui.Name = "Spectacle"
	gui.ResetOnSpawn = false
	gui.IgnoreGuiInset = true
	gui.DisplayOrder = 40
	local flash = Instance.new("Frame")
	flash.Name = "Flash"
	flash.Size = UDim2.fromScale(1, 1)
	flash.BackgroundTransparency = 1
	flash.BorderSizePixel = 0
	flash.Parent = gui
	local function words(name: string, y: number, high: number, size: number): TextLabel
		local l = Instance.new("TextLabel")
		l.Name = name
		l.AnchorPoint = Vector2.new(0.5, 0.5)
		l.Position = UDim2.fromScale(0.5, y)
		l.Size = UDim2.new(0.9, 0, 0, high)
		l.BackgroundTransparency = 1
		S.style:Loose(l, "title")
		l.TextSize = size
		l.Text = ""
		l.Parent = gui
		return l
	end
	ui.flash = flash
	ui.chance = words("Chance", 0.13, 70, 58)
	ui.word = words("Shout", 0.235, 44, 34)
	ui.gui = gui
	gui.Parent = player:WaitForChild("PlayerGui")
end
local function pop(l: TextLabel, from: number)
	local scale = l:FindFirstChildOfClass("UIScale") or Instance.new("UIScale")
	scale.Parent = l
	scale.Scale = if S.calm then 1 else from
	TweenService:Create(scale, TweenInfo.new(0.45, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = 1 }):Play()
end
function S:Flash(color: Color3, strength: number)
	if S.calm then
		strength *= 0.3
	end
	ui.flash.BackgroundColor3 = color
	ui.flash.BackgroundTransparency = 1 - math.clamp(strength, 0, 1)
	TweenService:Create(ui.flash, TweenInfo.new(0.3 + strength * 0.35, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { BackgroundTransparency = 1 }):Play()
end

-- Camera ------------------------------------------------------------------
function S:Kick(strength: number)
	shake = math.min(3, math.max(shake, if S.calm then 0 else strength * S.force))
	wake()
end
function S:Shaken(): CFrame
	if shake <= 0 then
		return CFrame.identity
	end
	local t = os.clock() * 31
	return CFrame.new(math.noise(t, 1) * shake, math.noise(t, 7) * shake, 0) * CFrame.Angles(0, 0, math.noise(t, 13) * shake * 0.05)
end

-- Pieces of a scene ---------------------------------------------------------
local function ring(parent: Instance, at: CFrame, color: Color3, wide: number, late: number, seconds: number)
	local part = piece(parent, "Shock", Vector3.new(0.35, 2, 2), at, color, neon, Enum.PartType.Cylinder)
	move(part, late, function(t)
		local k = 1 - (1 - math.min(1, t / seconds)) ^ 2
		part.Size = Vector3.new(0.35, 2 + wide * k, 2 + wide * k)
		part.Transparency = 0.25 + 0.75 * k
		return t >= seconds
	end)
end
local function thrown(part: Part, from: Vector3, floor: number, speed: Vector3, pull: number, life: number, stay: boolean)
	local turn, rate = spin(), Vector3.new(seed:NextNumber(-7, 7), seed:NextNumber(-7, 7), seed:NextNumber(-7, 7))
	local size, rest = part.Size, 0
	move(part, 0, function(t)
		local y, down = S.rules.fall(speed.Y, from.Y - floor, pull, t)
		if down and stay then
			return false
		end
		rest = t
		part.CFrame = CFrame.new(from.X + speed.X * rest, floor + y, from.Z + speed.Z * rest) * turn * CFrame.Angles(rate.X * rest, rate.Y * rest, rate.Z * rest)
		if not stay and t > life * 0.6 then
			part.Size = size * math.max(0.05, 1 - (t - life * 0.6) / (life * 0.4))
		end
		return not stay and (t >= life or down)
	end)
end
local function sparks(parent: Instance, at: Vector3, floor: number, colors: { Color3 }, n: number, speed: number, size: number)
	for i = 1, many(n) do
		local a, up = seed:NextNumber(0, math.pi * 2), seed:NextNumber(0.35, 1)
		local v = Vector3.new(math.cos(a) * speed * (1 - up * 0.5), up * speed, math.sin(a) * speed * (1 - up * 0.5)) * seed:NextNumber(0.5, 1)
		local s = size * seed:NextNumber(0.6, 1.4)
		thrown(piece(parent, "Spark", Vector3.new(s, s, s), CFrame.new(at), colors[(i - 1) % #colors + 1], neon), at, floor, v, 34, seed:NextNumber(0.7, 1.5), false)
	end
end
-- A triangle of light that starts at a point and grows wider. `at` looks at
-- the viewer from behind, `angle` goes around in the plane of the screen.
local function rayAt(at: CFrame, angle: number, long: number): CFrame
	local face = at * CFrame.Angles(0, 0, angle)
	return CFrame.fromMatrix(face * Vector3.new(0, long / 2 + 1, 0), face.LookVector * -1, face.RightVector, face.UpVector)
end
local function rays(parent: Instance, at: CFrame, colors: { Color3 }, n: number, long: number, clear: number, life: number, late: number)
	for i = 1, n do
		local reach = long * (if i % 2 == 0 then 0.72 else 1)
		local wide = reach * math.pi / n * (if i % 2 == 0 then 0.62 else 0.9)
		local part = piece(parent, "Beam", Vector3.new(0.15, wide, reach), rayAt(at, 0, reach), colors[(i - 1) % #colors + 1], neon, Enum.PartType.Wedge)
		move(part, late, function(t)
			local grow = 1 - (1 - math.min(1, t * 4)) ^ 3
			local angle = i / n * math.pi * 2 + t * (if S.calm then 0 else 0.35)
			local now = math.max(0.5, reach * grow)
			part.Size = Vector3.new(0.15, math.max(0.1, wide * grow), now)
			part.CFrame = rayAt(at, angle, now)
			part.Transparency = math.min(1, clear + math.max(0, t - life * 0.7) / (life * 0.3) * (1 - clear))
			return t >= life
		end)
	end
end
local function pillar(parent: Instance, floor: Vector3, color: Color3, wide: number, seconds: number, rise: number)
	for i, k in { 1, 0.5 } do
		local part = piece(parent, "Pillar", Vector3.new(1, wide * k, wide * k), CFrame.new(floor), if i == 1 then color else white, neon, Enum.PartType.Cylinder)
		move(part, 0, function(t)
			local up = 140 * (1 - (1 - math.min(1, t / rise)) ^ 2)
			local thin = wide * k * math.min(1, t * 5) * (1 - math.max(0, t - seconds * 0.6) / (seconds * 0.4)) * (1 + math.sin(t * 40) * 0.06)
			part.Size = Vector3.new(math.max(0.1, up), math.max(0.05, thin), math.max(0.05, thin))
			part.CFrame = CFrame.new(floor + Vector3.new(0, up / 2, 0)) * CFrame.Angles(0, 0, math.pi / 2)
			part.Transparency = if i == 1 then 0.55 else 0.15
			return t >= seconds
		end)
	end
end
local function bolt(parent: Instance, to: Vector3, color: Color3, late: number)
	local last = to + Vector3.new(seed:NextNumber(-14, 14), 62, seed:NextNumber(-10, 10))
	local top = last
	for i = 1, 7 do
		local goal = top:Lerp(to, i / 7) + (if i < 7 then Vector3.new(seed:NextNumber(-5, 5), 0, seed:NextNumber(-3, 3)) else Vector3.zero)
		local part = piece(parent, "Bolt", Vector3.new(0.7, 0.7, (goal - last).Magnitude + 0.5), CFrame.lookAt(last:Lerp(goal, 0.5), goal), if i % 2 == 0 then white else color, neon)
		move(part, late, function(t)
			part.Transparency = if t % 0.09 < 0.05 then 0 else 0.6
			return t > 0.28
		end)
		last = goal
	end
end

-- Scenes --------------------------------------------------------------------
function S:Grade(odds: number, tier: number?): number
	return S.rules.grade(odds, tier)
end
function S:Wait(grade: number): number
	return S.rules.scene(grade).wait
end
function S:Hold(grade: number): number
	return S.rules.scene(grade).hold
end
--- Something hits the ground at `ground`. `tones` are the colours of the ground.
function S:Impact(parent: Instance, ground: CFrame, color: Color3, grade: number, tones: { Color3 }?)
	local scene = S.rules.scene(grade)
	local at, floor = ground.Position, ground.Position.Y
	local flat = CFrame.new(at + Vector3.new(0, 0.25, 0)) * CFrame.Angles(0, 0, math.pi / 2)
	local earth: { Color3 } = tones or { Color3.fromHex("8a6a4a") }
	S:Kick(scene.shake)
	S:Flash(color:Lerp(white, 0.5), scene.flash * 0.6)
	for i = 1, scene.rings do
		ring(parent, flat, if i % 2 == 0 then white else color, 12 + grade * 13, (i - 1) * 0.1, 0.4 + grade * 0.09)
	end
	if scene.cracks > 0 then
		piece(parent, "Crater", Vector3.new(0.12, 5 + grade * 2.4, 5 + grade * 2.4), flat * CFrame.new(-0.16, 0, 0), black:Lerp(earth[1], 0.35), smooth, Enum.PartType.Cylinder)
		for i = 1, scene.cracks do
			-- Each crack bends once and burns in the colour of what is inside.
			local a, long = i / scene.cracks * math.pi * 2 + seed:NextNumber(-0.14, 0.14), seed:NextNumber(0.6, 1) * (3 + grade * 2.6)
			for part = 0, 1 do
				local turn = CFrame.new(at + Vector3.new(0, 0.2, 0)) * CFrame.Angles(0, a + part * seed:NextNumber(-0.18, 0.18), 0)
				local crack = piece(parent, "Crack", Vector3.new(0.75 - part * 0.4, 0.14, long / 2), turn * CFrame.new(0, 0, -long * (0.25 + part * 0.48) - 1), color, neon)
				move(crack, part * 0.06, function(t)
					crack.Transparency = 0.1 + 0.2 * math.sin(t * 7 + i)
					return false
				end)
			end
		end
	end
	for i = 1, many(scene.chunks) do
		local a, out = i * 2.4, seed:NextNumber(0.7, 1.25) * (5 + grade * 2.6)
		local s = seed:NextNumber(0.6, 1.1) * (0.7 + grade * 0.32)
		local up = seed:NextNumber(16, 26) + grade * 4
		local time = 2 * up / 70
		thrown(piece(parent, "Chunk", Vector3.new(s * 1.3, s, s * 1.1), CFrame.new(at), earth[(i - 1) % #earth + 1], Enum.Material.Plastic), at, floor + s * 0.3, Vector3.new(math.cos(a) * out / time, up, math.sin(a) * out / time), 70, 9, true)
	end
	for i = 1, many(scene.dust) do
		local a = i * 2.4
		local puff = piece(parent, "Dust", Vector3.new(1, 1, 1), CFrame.new(at), white:Lerp(earth[1], 0.25), smooth, Enum.PartType.Ball)
		local far, size = seed:NextNumber(4, 8) + grade * 2, seed:NextNumber(1.5, 3) + grade * 0.5
		move(puff, 0, function(t)
			local k = 1 - (1 - math.min(1, t / 0.7)) ^ 2
			local s = size * (0.3 + k)
			puff.Size = Vector3.new(s, s, s)
			puff.CFrame = CFrame.new(at + Vector3.new(math.cos(a) * far * k, 0.6 + k * 2, math.sin(a) * far * k))
			puff.Transparency = 0.25 + 0.75 * k
			return t >= 0.7
		end)
	end
	sparks(parent, at + Vector3.new(0, 1, 0), floor, { color, white, color:Lerp(white, 0.5) }, scene.sparks, 20 + grade * 7, 0.45 + grade * 0.09)
	if grade >= 3 then
		pillar(parent, at, color, grade * 1.5, 0.7 + grade * 0.1, 0.18)
	end
end
--- Tension before something shows itself. `at` stands on the ground and looks
--- away from the viewer.
function S:Charge(parent: Instance, at: CFrame, color: Color3, grade: number, seconds: number)
	local scene = S.rules.scene(grade)
	local base = at.Position
	local heart = base + Vector3.new(0, 4 + grade, 0)
	if grade >= 2 then
		rays(parent, at * CFrame.new(0, 4 + grade, -6 - grade), if grade >= 5 then { hues[6], color, hues[4], hues[3] } else { color, color:Lerp(black, 0.45) }, scene.rays, scene.reach * 0.75, 0.55, seconds, 0)
	end
	for i = 1, if grade >= 2 then many(6 + grade * 5) else 0 do
		-- Light is pulled in from all sides, faster and faster.
		local s = 0.35 + grade * 0.12
		local orb = piece(parent, "Orb", Vector3.new(s, s, s), CFrame.new(heart), if i % 3 == 0 then white else color, neon, Enum.PartType.Ball)
		local a, far, high, begin = i * 2.4, seed:NextNumber(9, 14) + grade * 2, seed:NextNumber(-3, 9), seed:NextNumber(0, 0.8)
		move(orb, 0, function(t)
			local k = ((t * (0.7 + t / seconds) + begin) % 1) ^ 2
			local r = far * (1 - k)
			local turn = a + k * 5
			orb.CFrame = CFrame.new(heart + Vector3.new(math.cos(turn) * r, high * (1 - k), math.sin(turn) * r))
			orb.Transparency = math.max(0, 1 - k * 4)
			return t >= seconds
		end)
	end
	for i = 1, if grade >= 3 then many(grade * 5) else 0 do
		-- Stones lose their weight.
		local s = seed:NextNumber(0.7, 1.4) * grade * 0.32
		local rock = piece(parent, "Rock", Vector3.new(s, s * 0.8, s), CFrame.new(base), color:Lerp(black, 0.75), smooth)
		local a, far, rate, own = i * 2.4, seed:NextNumber(5, 9) + grade * 1.6, seed:NextNumber(1.2, 3) * grade * 0.6, spin()
		move(rock, 0, function(t)
			rock.CFrame = CFrame.new(base + Vector3.new(math.cos(a + t * 0.4) * far, 0.5 + rate * t, math.sin(a + t * 0.4) * far)) * own * CFrame.Angles(t, t * 0.7, 0)
			return t >= seconds + 0.05
		end)
	end
	if grade >= 4 and not S.calm then
		for i = 1, math.floor(seconds * grade * 0.9) do
			local a = seed:NextNumber(0, math.pi * 2)
			bolt(parent, base + Vector3.new(math.cos(a) * 11, 0, math.sin(a) * 9), color, 0.2 + i / (grade * 0.9) * 0.9)
		end
	end
	if grade >= 5 then
		-- A hole in the sky with a wheel of light, everything turns towards it.
		local middle = at * CFrame.new(0, 30, -46)
		local hole = piece(parent, "Hole", Vector3.new(26, 26, 26), middle, black, neon, Enum.PartType.Ball)
		move(hole, 0, function(t)
			local s = 26 * math.min(1, t * 1.4)
			hole.Size = Vector3.new(s, s, s)
			return false
		end)
		for lane = 1, 4 do
			for i = 1, 22 do
				local r = 14.5 + lane * 3.4
				local arm = piece(parent, "Wheel", Vector3.new(r * 0.3, 1.5 - lane * 0.22, 0.5), middle, if (i + lane) % 4 == 0 then white elseif lane % 2 == 0 then color else color:Lerp(Color3.fromHex("8a2bff"), 0.6), neon)
				move(arm, 0, function(t)
					local a = i / 22 * math.pi * 2 + t * (2.6 - lane * 0.4)
					local open = r * math.min(1, t * 1.4)
					arm.CFrame = middle * CFrame.Angles(math.rad(-24), 0, 0.28) * CFrame.Angles(0, 0, a) * CFrame.new(0, open, 0) * CFrame.Angles(0, 0, 0.12)
					arm.Transparency = (lane - 1) * 0.16
					return false
				end)
			end
		end
	end
	task.spawn(function()
		-- The ground trembles more and more.
		local begin = os.clock()
		while parent.Parent and os.clock() - begin < seconds - 0.1 do
			S:Kick(scene.shake * 0.45 * (os.clock() - begin) / seconds)
			task.wait(0.05)
		end
	end)
end
--- It shows itself. The number counts up to `odds`.
function S:Burst(parent: Instance, at: CFrame, color: Color3, grade: number, odds: number, seconds: number)
	local scene = S.rules.scene(grade)
	local heart = at * CFrame.new(0, 4 + grade * 1.2, 0)
	local floor = at.Position.Y
	S:Kick(scene.shake * 1.2)
	S:Flash(if grade >= 4 then white else color:Lerp(white, 0.6), scene.flash)
	rays(parent, at * CFrame.new(0, 4 + grade, -5 - grade), if grade >= 5 then hues else { color, color:Lerp(white, 0.55) }, scene.rays, scene.reach, 0.35, seconds, 0)
	for i = 1, math.max(1, grade - 1) do
		-- Rings that open towards the viewer.
		ring(parent, heart * CFrame.new(0, 0, -2) * CFrame.Angles(0, math.pi / 2, 0), if i % 2 == 0 then white else color, scene.reach * 1.4, (i - 1) * 0.12, 0.5 + grade * 0.08)
	end
	sparks(parent, heart.Position, floor, { color, white }, scene.sparks, 22 + grade * 6, 0.5 + grade * 0.08)
	for i = 1, many(scene.paper) do
		local a, s = i * 2.4, seed:NextNumber(0.5, 0.95)
		local sheet = piece(parent, "Paper", Vector3.new(s, 0.08, s * 0.7), heart, hues[i % #hues + 1], smooth)
		local out, up = seed:NextNumber(3, 9 + grade * 3), seed:NextNumber(16, 26 + grade * 3)
		local from, own, rate = heart.Position, spin(), seed:NextNumber(3, 8)
		move(sheet, 0, function(t)
			-- Paper brakes in the air and then sails down.
			local k = 1 - math.exp(-t * 2.6)
			local y = from.Y + up * k * 0.5 - 5.5 * math.max(0, t - 0.35)
			sheet.CFrame = CFrame.new(from.X + math.cos(a) * out * k * 1.6 + math.sin(t * 3 + i) * 0.6, math.max(floor + 0.1, y), from.Z + math.sin(a) * out * k * 1.2) * own * CFrame.Angles(t * rate, t, 0)
			return t >= seconds + 1
		end)
	end
	for i = 1, scene.rockets do
		task.delay(0.25 + i * 0.28, function()
			if parent.Parent then
				local side = if i % 2 == 0 then 1 else -1
				local spot = (at * CFrame.new(side * seed:NextNumber(9, 20), seed:NextNumber(17, 28), -12)).Position
				sparks(parent, spot, floor, { hues[i % #hues + 1], white }, 20, 24, 0.8)
				S:Kick(0.4)
			end
		end)
	end
	if grade >= 2 then
		pillar(parent, (at * CFrame.new(0, 0, -4 - grade)).Position, color, grade * 1.3, math.min(seconds, 0.8 + grade * 0.3), 0.12)
	end
	-- The number belongs to rare things only, else nobody looks at it any more.
	-- What was earned and not drawn has no odds, its owner names it instead.
	if grade >= 2 and odds > 1 then
		ui.word.Text = S.cfg.words[grade] or ""
		ui.word.TextColor3 = color
		pop(ui.word, 2.2)
		pop(ui.chance, 0.4)
		ui.chance.TextColor3 = white
		local begin, long = os.clock(), 0.35 + grade * 0.16
		task.spawn(function()
			while parent.Parent do
				local t = (os.clock() - begin) / long
				ui.chance.Text = "1 in " .. S.rules.commas(S.rules.counted(odds, t))
				if t >= 1 then
					ui.chance.TextColor3 = color:Lerp(white, 0.25)
					pop(ui.chance, 1.35)
					break
				end
				RunService.PreRender:Wait()
			end
		end)
	end
end
function S:Clear()
	for _, m in movers do
		m.part:Destroy()
	end
	table.clear(movers)
	shake = 0
	ui.chance.Text, ui.word.Text = "", ""
	ui.flash.BackgroundTransparency = 1
end
function S:Dark(grade: number): number
	return S.rules.scene(grade).dark
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["fx/spectacle"]
	S.style = ctx.systems["ui/style"]
	S.calm = GuiService.ReducedMotionEnabled
	-- Quiet games stay quiet, whatever falls from the sky.
	S.force = cfg.force * math.max(0.35, math.min(1, S.style.cfg.motion))
	screen()
end
return S
