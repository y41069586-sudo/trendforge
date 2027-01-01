--!strict
-- Which machine runs, who switched it, what it does to people. The devices draw it.
local CollectionService = game:GetService("CollectionService")
local Players = game:GetService("Players")
local S = {} :: any
type Machine = { key: string, cfg: any, model: Model, at: CFrame, needs: { string }, on: boolean, runs: boolean, since: number, ran: number, open: number, by: Player?, stops: number, worked: number, gates: { BasePart }, danger: { any }, wide: number, switch: BasePart?, label: any }
local all: { [string]: Machine } = {}
local ramp = 1.2
local function find(key: string): Machine
	return assert(all[key], "There is no machine " .. key)
end
local function slowest(m: Machine): number
	local seconds = 0.05
	for _, move in m.cfg.moves do
		if S.rules.opens(move.kind) then
			seconds = math.max(seconds, move.seconds)
		end
	end
	return seconds
end
local function settle(m: Machine, runs: boolean)
	local now = workspace:GetServerTimeNow()
	m.ran = S.rules.ran(m.ran, m.runs, now - m.since, ramp)
	m.open = S.rules.open(m.open, m.runs, now - m.since, slowest(m))
	m.runs, m.since = runs, now
	m.worked = os.clock()
	-- Set together, the device waits for Since.
	m.model:SetAttribute("Ran", m.ran)
	m.model:SetAttribute("Open", m.open)
	m.model:SetAttribute("Runs", runs)
	m.model:SetAttribute("Since", now)
	for _, part in m.gates do
		part.CanCollide = m.cfg.solid and not runs
	end
end
-- One machine can be what three others wait for, so all are looked at again.
local function again(by: Player?)
	local function on(key: string): boolean
		return find(key).on
	end
	local function needs(key: string): { string }
		return find(key).needs
	end
	for key, m in all do
		local runs = S.rules.runs(key, on, needs)
		if runs ~= m.runs then
			settle(m, runs)
			if runs then
				S.Started:Fire(key, m.by or by)
			else
				S.Stopped:Fire(key)
			end
		end
	end
end
--- Switches one on or off. by gets what it makes.
function S:Set(key: string, on: boolean, by: Player?)
	local m = find(key)
	if m.on == on then
		return
	end
	m.on = on
	if on then
		m.by = by
		m.stops = if m.cfg.seconds > 0 then os.clock() + m.cfg.seconds else math.huge
	end
	if m.label then
		m.label.ActionText = if on then m.cfg.switch.off else m.cfg.switch.label
	end
	again(by)
end
function S:Toggle(key: string, by: Player?): boolean
	S:Set(key, not find(key).on, by)
	return find(key).on
end
--- Switched on. It runs only when all it needs run too.
function S:On(key: string): boolean
	return find(key).on
end
function S:Running(key: string): boolean
	return find(key).runs
end
function S:Model(key: string): Model
	return find(key).model
end
local function place(cfg: any)
	local at = S.kit:Spot(cfg.spot) * CFrame.new(0, cfg.height, 0) * CFrame.Angles(0, math.rad(cfg.turn), 0)
	local model = S.kit:Make(cfg.model, at, cfg.scale, cfg.solid)
	model.Name = "Machine_" .. cfg.key
	model:SetAttribute("Machine", cfg.key)
	local m: Machine = { key = cfg.key, cfg = cfg, model = model, at = at, needs = string.split(cfg.needs, " "), on = false, runs = false, since = workspace:GetServerTimeNow(), ran = 0, open = 0, by = nil, stops = math.huge, worked = os.clock(), gates = {}, danger = {}, wide = 0, switch = nil, label = nil }
	if cfg.needs == "" then
		m.needs = {}
	end
	for _, move in cfg.moves do
		for _, i in S.rules.parts(move.parts) do
			local part = assert(model:FindFirstChild("P" .. i), `The machine {cfg.key} has no part {i}`) :: BasePart
			if S.rules.opens(move.kind) then
				table.insert(m.gates, part)
			elseif move.kind ~= "blink" then
				-- It moves on the devices only. Somebody would bump into where it was.
				part.CanCollide = false
				if cfg.hurt > 0 then
					table.insert(m.danger, { move = move, rest = at:ToObjectSpace(part.CFrame), r = part.Size.Magnitude / 2 })
				end
			end
		end
	end
	all[cfg.key] = m
	settle(m, false)
	CollectionService:AddTag(model, "RisebrickMachine")
	local switch = cfg.switch
	if switch.kind == "button" or switch.kind == "lever" then
		local where = if switch.spot ~= "" then S.kit:Spot(switch.spot) else at * CFrame.new(0, 0, -model:GetExtentsSize().Z / 2 - 1.4)
		local foot = S.kit:Part("Post", Vector3.new(0.6, 2.6, 0.6), where * CFrame.new(0, 1.3, 0), Color3.fromHex("#4a525b"))
		foot.CanCollide = true
		local knob = S.kit:Part("Switch" .. cfg.key, if switch.kind == "button" then Vector3.new(1, 0.5, 1) else Vector3.new(0.3, 1.5, 0.3), where * CFrame.new(0, 2.8, 0), Color3.fromHex("#e5484d"))
		m.switch = knob
		m.label = S.zones:Prompt(knob, switch.label, function(p: Player)
			S:Toggle(cfg.key, p)
			if m.on and not m.runs then
				S.kit:Say(p, S.cfg.idle)
			end
		end, 9, 0)
		S.labels:Set(knob, { title = cfg.name, height = 2 })
	elseif switch.kind == "plate" then
		local where = if switch.spot ~= "" then S.kit:Spot(switch.spot) else at * CFrame.new(0, 0, -model:GetExtentsSize().Z / 2 - 3)
		m.switch = S.kit:Part("Plate" .. cfg.key, Vector3.new(switch.radius, 0.3, switch.radius), where * CFrame.new(0, 0.15, 0), Color3.fromHex("#e5c04d"))
	end
end
local function whoever(m: Machine): Player?
	-- Whoever is at a plate or in front of a door that opens by itself.
	local switch = m.cfg.switch
	local plate = m.switch
	for _, p in Players:GetPlayers() do
		local root = S.kit:Body(p)
		if root and plate then
			local off = plate.CFrame:PointToObjectSpace(root.Position)
			if math.abs(off.X) <= plate.Size.X / 2 + 0.5 and math.abs(off.Z) <= plate.Size.Z / 2 + 0.5 and off.Y > -1 and off.Y < 7 then
				return p
			end
		elseif root and (root.Position - m.at.Position).Magnitude <= switch.radius then
			return p
		end
	end
	return nil
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/machines"]
	S.kit = ctx.systems["core/kit"]
	S.targets = ctx.systems["core/targets"]
	S.prizes = ctx.systems["economy/prizes"]
	S.labels = ctx.systems["ui/labels"]
	S.zones = ctx.systems["world/triggers"]
	local signal = ctx.shared["core/signal"]
	S.Started, S.Stopped, S.Worked = signal.new(), signal.new(), signal.new()
end
function S:Start()
	for _, one in S.cfg.machines do
		place(one)
	end
	for _, m in all do
		for _, other in m.needs do
			assert(all[other], `The machine {m.key} needs {other}, which is not there`)
		end
	end
	for _, one in S.cfg.machines do
		if one.on and one.switch.kind ~= "plate" and one.switch.kind ~= "near" then
			S:Set(one.key, true)
		end
	end
	S.kit:Every(0.2, function(dt: number)
		for key, m in all do
			local kind = m.cfg.switch.kind
			if kind == "plate" or kind == "near" then
				local who = whoever(m)
				S:Set(key, who ~= nil, who)
			elseif m.on and os.clock() >= m.stops then
				S:Set(key, false)
			end
			if not m.runs then
				continue
			end
			if m.cfg.every > 0 and os.clock() - m.worked >= m.cfg.every then
				m.worked += m.cfg.every
				if m.by and m.by.Parent then
					S.prizes:Give(m.by, m.cfg.gives, false)
				end
				S.Worked:Fire(key, m.by)
			end
			if #m.danger > 0 then
				local ran = S.rules.ran(m.ran, true, workspace:GetServerTimeNow() - m.since, ramp)
				for _, p in Players:GetPlayers() do
					local root = S.kit:Body(p)
					for _, one in if root then m.danger else {} do
						local where = m.at * S.rules.move(one.move, ran, 0) * one.rest
						if ((root :: BasePart).Position - where.Position).Magnitude < one.r + 1.5 then
							S.targets:Hurt(p, m.cfg.hurt * dt, { kind = "machine" })
							break
						end
					end
				end
			end
		end
	end)
end
return S
