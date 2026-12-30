--!strict
-- One clock for the whole server: which phase it is, its sky and what it does.
local Players = game:GetService("Players")
local S = {} :: any
local since = 0
local index = 0
local told = false
local outside: { [Player]: number } = {}
local root: Instance

local function put(phase: any, on: boolean)
	if S.money then
		S.money:Boost("all", "cycle", if on then phase.coins else 1)
	end
	if S.foes then
		S.foes:Rage(if on then phase.danger else 1)
	end
end
-- Nothing between the head and the sky.
function S:Open(p: Player): boolean
	local character = p.Character
	local head = character and character:FindFirstChild("HumanoidRootPart")
	if not character or not head or not head:IsA("BasePart") then
		return false
	end
	local rays = RaycastParams.new()
	rays.FilterType = Enum.RaycastFilterType.Exclude
	rays.FilterDescendantsInstances = { character }
	return workspace:Raycast(head.Position, Vector3.new(0, 220, 0), rays) == nil
end
function S:Now(): any
	return S.cfg.phases[index]
end
function S:Left(): number
	return S.rules.at(since, S.cfg.phases).left
end
function S:Skip()
	since += S:Left()
end
local function weather(dt: number)
	local phase = S:Now()
	for _, p in Players:GetPlayers() do
		local human = p.Character and p.Character:FindFirstChildOfClass("Humanoid")
		if phase.hurts <= 0 or not human or human.Health <= 0 or not S:Open(p) then
			outside[p] = nil
			p:SetAttribute("Outside", nil)
			continue
		end
		local long = (outside[p] or 0) + dt
		outside[p] = long
		-- The screen of whoever stands there shows it before it costs anything.
		p:SetAttribute("Outside", true)
		local cost = S.rules.cost(long, phase.hurts, dt)
		if cost > 0 then
			human:TakeDamage(cost)
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/cycle"]
	S.sky = ctx.systems["world/atmosphere"]
	S.money = ctx.systems["economy/currency"]
	S.foes = ctx.systems["npc/foes"]
	local signal = ctx.shared["core/signal"]
	S.Soon, S.Began, S.Ended = signal.new(), signal.new(), signal.new()
	Players.PlayerRemoving:Connect(function(p)
		outside[p] = nil
	end)
end
function S:Start()
	root = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge")
	local phases = S.cfg.phases
	local before: any = nil
	local settled = true
	while true do
		local at = S.rules.at(since, phases)
		local phase = phases[at.index]
		if at.index ~= index then
			before = phases[index]
			index = at.index
			told = false
			settled = false
			root:SetAttribute("Phase", phase.name)
			root:SetAttribute("PhaseNumber", index)
			root:SetAttribute("PhaseWeather", phase.weather)
			root:SetAttribute("PhaseSays", nil)
			root:SetAttribute("PhaseNext", phases[at.next].name)
			root:SetAttribute("PhaseEnds", workspace:GetServerTimeNow() + at.left)
			if before then
				S.Ended:Fire(before)
			end
			put(phase, true)
			S.Began:Fire(phase)
		end
		if not settled then
			local share = if before then S.rules.share(at.into, S.cfg.pass) else 1
			S.sky:Blend(if before then before.look else phase.look, phase.look, share)
			settled = share >= 1
		end
		if not told and S.rules.warns(at.left, phase.seconds, S.cfg.warn) then
			told = true
			local coming = phases[at.next]
			root:SetAttribute("PhaseSays", coming.says)
			S.Soon:Fire(coming, at.left)
		end
		local step = if settled then 0.5 else 0.1
		weather(step)
		task.wait(step)
		since += step
	end
end
return S
