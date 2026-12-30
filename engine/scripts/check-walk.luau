--!strict
-- Everything with legs walks: the bodies of the players and whoever comes after them.
-- What is drawn counts, not what was planned. No body slides along in one piece, a
-- foot on the ground stays where it stands, and it comes along with the others.
-- Args: place.
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local clients = require("./client")
local world = emulator.open(process.args[1])
local r = emulator.roblox
local V, C = r.Vector3, r.CFrame
world.boot()
local p = world.join(world.workspace:FindFirstChild("SpawnLocation").CFrame + V.new(0, 3, 0))
local client = clients.attach(world, p)
local shared = world.game:GetService("ReplicatedStorage"):FindFirstChild("Trendforge")
local systems = world.require(shared:FindFirstChild("Config")).systems
world.run(1)
local evidence = { bodies = 0, legs = 0, slide = 0, steps = 0 }
local flat = V.new(1, 0, 1)

type Seen = { low: any, high: any, was: any, name: string }
-- Looks at one body in every frame of a walk and says afterwards what was wrong.
local function watch(name: string, limbs: string): ((v: any, root: any) -> (), (v: any) -> ())
	local legs: { [number]: Seen } = {}
	local turned: { [string]: { number } } = {}
	local frames = 0
	local wants = limbs:match("Leg") ~= nil
	return function(v: any, root: any)
		frames += 1
		if v.rig then
			for i, bone in v.rig.figure.bones do
				if bone.role == "leg" and v.rig.frames[i] then
					local x = math.deg((v.rig.frames[i]:ToOrientation()))
					local t = turned[bone.name] or { x, x }
					t[1], t[2] = math.min(t[1], x), math.max(t[2], x)
					turned[bone.name] = t
				end
			end
			return
		end
		for i, leg in if v.gait then v.gait.legs else {} do
			local last = nil
			for _, piece in leg.pieces do
				if piece.segment == #leg.points - 1 or #leg.points == 2 then
					last = v.pieces[piece.index]
				end
			end
			if not last then
				continue
			end
			-- Where the drawn piece carries the foot, seen from the world and from the body.
			local foot = last.part.CFrame * last.offset:Inverse() * leg.foot
			local own = root:PointToObjectSpace(foot)
			local seen = legs[i]
			if not seen then
				legs[i] = { low = own, high = own, was = nil, name = v.limbs[i] and v.limbs[i].name or "Leg" }
				continue
			end
			seen.low, seen.high = seen.low:Min(own), seen.high:Max(own)
			local stands = v.gait.feet[i].swing < 0
			if stands and seen.was and frames > 10 then
				evidence.slide = math.max(evidence.slide, ((foot - seen.was) * flat).Magnitude / leg.length)
			end
			if not stands and seen.was then
				evidence.steps += 1
			end
			seen.was = if stands then foot else nil
		end
	end, function(v: any)
		evidence.bodies += 1
		if v.rig then
			assert(not (wants and v.rig.figure.stiff), `{name} slides along in one piece, its legs cannot move`)
			for bone, t in turned do
				evidence.legs += 1
				assert(t[2] - t[1] > 8, `{name}: {bone} does not move while it walks`)
			end
			return
		end
		for i, leg in if v.gait then v.gait.legs else {} do
			local seen = legs[i]
			assert(seen, `{name}: nothing is drawn for one of its legs`)
			evidence.legs += 1
			local span = (seen.high - seen.low) * flat
			assert(span.Magnitude > leg.length * 0.15, `{name}: a leg does not step while it walks`)
		end
		assert(evidence.slide < 0.05, `{name}: a foot slides over the ground while it stands on it`)
	end
end
local dt = 1 / 30
local function near(at: any)
	world.workspace.CurrentCamera.CFrame = C.lookAt(at + V.new(12, 5, 0), at)
end

-- Who one is, in every shape there is to choose.
if systems["player/creature"] then
	local creature = client.system("player/creature")
	for _, kind in systems["player/creature"].kinds do
		p:SetAttribute("Creature", kind.name)
		world.run(4)
		local root = p.Character.PrimaryPart
		local at, face = root.Position, 0
		local see, judge = watch(kind.name, kind.limbs or "")
		for i = 1, 90 do
			face += if i > 45 then dt else 0
			local turn = C.Angles(0, face, 0)
			at += turn.LookVector * (if i < 30 then 6 else 14) * dt
			world.move(p, C.new(at) * turn)
			near(at)
			world.run(dt)
			local v = creature.bodies[p]
			assert(v, `{kind.name} has no body`)
			see(v, root.CFrame)
		end
		judge(creature.bodies[p])
		-- What frees the view of the camera must not take one's own body for a wall.
		-- From near by it fades on purpose, from where a camera stands it is there.
		local v = creature.bodies[p]
		for _, way in { V.new(0, 0.3, 1), V.new(1, 0.1, 0.4) } do
			world.workspace.CurrentCamera.CFrame = C.lookAt(at + way.Unit * (v.reach * 2 + 6), at)
			world.run(0.4)
			for _, part in v.model:GetDescendants() do
				local veil = if part:IsA("BasePart") then part.LocalTransparencyModifier or 0 else 0
				assert(veil < 0.05 or veil == 1, `{kind.name}: its own body turns to glass before the camera`)
			end
		end
	end
end
-- Whoever walks around by themselves: every body named in the settings of a system.
if systems["npc/body"] then
	local body = client.system("npc/body")
	local kinds: { [string]: any } = {}
	local function find(value: any)
		if type(value) ~= "table" then
			return
		end
		if type(value.model) == "string" and type(value.limbs) == "string" and value.limbs ~= "" then
			kinds[value.model] = { name = value.name or value.model, model = value.model, limbs = value.limbs, scale = value.scale or 1 }
		end
		for _, inner in value do
			find(inner)
		end
	end
	for id, config in systems do
		if id ~= "player/creature" then
			find(config)
		end
	end
	for _, kind in kinds do
		local at = V.new(0, 60, 0)
		local v = body:Make(kind, at, false)
		near(at)
		world.run(4)
		v.state = "walk"
		local see, judge = watch(kind.name, kind.limbs)
		for _ = 1, 90 do
			at += V.new(0, 0, -7 * dt)
			near(at)
			body:Turn(v, V.new(0, 0, -1), dt)
			body:Move(v, at, dt, 12)
			body:Draw(v, world.now)
			world.run(dt)
			see(v, C.new(v.at) * C.Angles(0, v.face, 0))
		end
		judge(v)
		v.model:Destroy()
	end
end
assert(#world.errors == 0, tostring(world.errors[1]))
evidence.slide = math.round(evidence.slide * 1000) / 1000
print("RISEBRICK_WALK " .. serde.encode("json", evidence))
