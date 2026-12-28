--!strict
-- The creature as players see and hear it: a body, steps, a tune it hums from
-- where it is, and the dread that comes before it.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local player = Players.LocalPlayer
local S = {} :: any
local view: any = nil
local beat, note = 0, 0

function S:Body(): any
	return view
end
local function drop()
	if view then
		S.figures:Drop(view.model)
		view.model:Destroy()
		view = nil
	end
end
local function step(node: Instance, now: number, dt: number)
	local at = node:GetAttribute("At") :: Vector3?
	local state = (node:GetAttribute("State") :: string?) or "away"
	if not at or state == "away" then
		drop()
		return
	end
	if not view then
		view = S.body:Make(S.cfg.kind, at, true)
		view.at = at
	end
	local body = view
	if (at - body.at).Magnitude > 30 then
		body.at = at
	end
	local before = math.floor(body.phase / math.pi)
	local moved = S.body:Move(body, at, dt, 10)
	local going = moved.Magnitude > 0.35
	-- The body knows walking, drawing back, striking and standing.
	local pose = if state == "warn" then "warn" elseif state == "recover" then "recover" elseif going then "walk" else "rest"
	if pose ~= body.state then
		body.state, body.since = pose, now
	end
	local face = (node:GetAttribute("Face") :: Vector3?) or Vector3.zAxis
	local prey = node:GetAttribute("Prey")
	local who = if type(prey) == "number" then Players:GetPlayerByUserId(prey) else nil
	local root = who and who.Character and who.Character.PrimaryPart
	if state == "warn" and root then
		face = root.Position - body.at
	elseif state == "search" and not going then
		-- It looks around, slowly.
		local a = math.sin(now * 1.3) * 1.2
		face = Vector3.new(face.X * math.cos(a) - face.Z * math.sin(a), 0, face.X * math.sin(a) + face.Z * math.cos(a))
	end
	S.body:Turn(body, face, dt)
	S.body:Draw(body, now)
	S.body:Hide(body, false)
	local me = player.Character and player.Character.PrimaryPart
	local far = if me then (me.Position - body.at).Magnitude else math.huge
	local mine = prey == player.UserId
	if going and far < 75 and math.floor(body.phase / math.pi) ~= before then
		S.feel:Press(body.at, { kind = "soft", body = "thud", note = -20, volume = if state == "hunt" then 1 else 0.6 })
	end
	if going and far < S.cfg.heard and math.floor(body.phase / math.pi) ~= before then
		local at_ = body.at + Vector3.new(0, body.tall * 0.45, 0)
		for _, ring in S.rules.rings(S.cfg.carries, math.random) do
			task.delay(ring.after, function()
				S.feel:Tone(ring.tone, ring.loud * S.cfg.loud * (if state == "hunt" then 1.4 else 1), at_)
			end)
		end
	end
	if far < 200 and not player:GetAttribute("Watching") then
		S.dread:Near(body.at, S.rules.dread(far, if mine or state == "roam" or state == "search" then state else "roam", (player:GetAttribute("Noticed") :: number?) or 0), mine)
	end
	-- Whoever hears the tune has time. When it stops, it has seen somebody.
	local hums = #S.tune > 0 and (state == "roam" or state == "still" or state == "search")
	if hums and now >= beat and far < S.cfg.heard then
		beat = now + S.cfg.beat
		note = note % #S.tune + 1
		local tone = S.tune[note]
		if tone then
			S.feel:Tone(tone, S.cfg.loud, body.at + Vector3.new(0, body.tall * 0.8, 0))
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["npc/stalker"]
	S.tune = S.rules.tune(cfg.tune)
	S.body = ctx.systems["npc/body"]
	S.figures = ctx.systems["world/figures"]
	S.feel = ctx.systems["fx/feel"]
	S.dread = ctx.systems["fx/dread"]
end
function S:Start()
	local node = workspace:WaitForChild("Stalker")
	local passed = 0
	RunService.Heartbeat:Connect(function(dt)
		passed += dt
		if passed < 1 / 40 then
			return
		end
		local now = passed
		passed = 0
		step(node, os.clock(), now)
	end)
end
return S
