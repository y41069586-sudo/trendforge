--!strict
local Players = game:GetService("Players")
local S = {} :: any
type Route = { id: string, course: boolean, closed: boolean, gates: { BasePart } }
local routes: { Route } = {}
local runs: { [Player]: { [string]: any } } = {}
local before: { [Player]: Vector3 } = {}
local paid: { [Player]: { [string]: number } } = {}
local rescued: { [Player]: number } = {}

function S:Progress(p: Player, id: string)
	local run = runs[p] and runs[p][id]
	return if run then table.clone(run) else nil
end

local function publish(p: Player, route: Route, run: any)
	p:SetAttribute("Route", route.id)
	p:SetAttribute("Gate", run.next)
	p:SetAttribute("Gates", run.gates)
	p:SetAttribute("Lap", run.lap)
	p:SetAttribute("Laps", if route.closed then run.laps else 1)
	p:SetAttribute("RunStart", run.started)
	p:SetAttribute("RunLast", run.seconds)
end

local function finish(p: Player, route: Route, run: any, now: number)
	local best = p:GetAttribute("Best_" .. route.id)
	if type(best) ~= "number" or run.seconds < best then
		p:SetAttribute("Best_" .. route.id, run.seconds)
	end
	paid[p] = paid[p] or {}
	local money = S.systems["economy/currency"]
	if money and S.cfg.reward > 0 and now - (paid[p][route.id] or -1e9) >= S.cfg.cooldown then
		paid[p][route.id] = now
		money:Earn(p, "Coins", S.cfg.reward)
	end
	S.Finished:Fire(p, route.id, run.seconds)
end

-- Back to the last checkpoint of the course a player is running.
local function rescue(p: Player): boolean
	local now = os.clock()
	local character = p.Character
	if not character or now - (rescued[p] or -1) < 0.6 then
		return false
	end
	for _, route in routes do
		local run = runs[p] and runs[p][route.id]
		if route.course and run and run.started then
			rescued[p] = now
			before[p] = nil
			for _, part in character:GetDescendants() do
				if part:IsA("BasePart") then
					part.AssemblyLinearVelocity = Vector3.zero
				end
			end
			local gate = route.gates[run.last]
			character:PivotTo(gate.CFrame * CFrame.new(0, 3.5 - gate.Size.Y / 2, 0) * CFrame.Angles(0, math.pi, 0))
			S.Rescued:Fire(p, route.id, run.last)
			return true
		end
	end
	return false
end

-- For whatever sends a player back, without anything else being lost.
function S:Rescue(p: Player): boolean
	return rescue(p)
end

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.systems = ctx.systems
	S.rules = ctx.shared["world/checkpoints"]
	S.Passed = ctx.shared["core/signal"].new()
	S.Finished = ctx.shared["core/signal"].new()
	S.Rescued = ctx.shared["core/signal"].new()
	local site = ctx.world and ctx.world.site
	local map = workspace:WaitForChild("Map")
	for _, r in (if site then site.routes else {}) do
		local model = map:WaitForChild(r.id)
		if r.gates > 0 then
			local gates: { BasePart } = {}
			for i = 1, r.gates do
				table.insert(gates, model:WaitForChild("Gate" .. i) :: BasePart)
			end
			table.insert(routes, { id = r.id, course = r.kind == "course", closed = r.closed, gates = gates })
		end
		for _, part in model:GetChildren() do
			if not part:IsA("BasePart") then
				continue
			end
			if part.Name:match("_Kill$") then
				part.Touched:Connect(function(hit)
					local p = hit.Parent and Players:GetPlayerFromCharacter(hit.Parent :: Model)
					if p then
						rescue(p)
					end
				end)
			elseif part.Name:match("_Mover$") then
				local goal = model:FindFirstChild((part.Name:gsub("_Mover$", "_Goal")))
				if goal and goal:IsA("BasePart") then
					S.systems["world/movers"]:Platform(part, goal.CFrame, cfg.moverSeconds)
				end
			end
		end
	end
	Players.PlayerRemoving:Connect(function(p)
		runs[p], before[p], paid[p], rescued[p] = nil, nil, nil, nil
	end)
end

function S:Step(p: Player, now: number)
	local character = p.Character
	local root = character and character:FindFirstChild("HumanoidRootPart")
	local h = character and character:FindFirstChildOfClass("Humanoid")
	if not root or not root:IsA("BasePart") or not h or h.Health <= 0 then
		before[p] = nil
		return
	end
	local at = root.Position
	local from = before[p] or at
	before[p] = at
	runs[p] = runs[p] or {}
	for _, route in routes do
		local run = runs[p][route.id] or S.rules.new(#route.gates, route.closed, S.cfg.laps)
		runs[p][route.id] = run
		for _, i in { run.next, 1 } do
			local gate = route.gates[i]
			local a = gate.CFrame:PointToObjectSpace(from)
			local b = gate.CFrame:PointToObjectSpace(at)
			local size = gate.Size
			if S.rules.crossed(a.X, a.Y, a.Z, b.X, b.Y, b.Z, size.X, size.Y, size.Z) then
				local event = S.rules.pass(run, i, now)
				if event then
					publish(p, route, run)
					S.Passed:Fire(p, route.id, i)
					if event == "finish" then
						finish(p, route, run, now)
					end
					break
				end
			end
		end
		if
			route.course
			and run.started
			and not h.SeatPart
			and at.Y < route.gates[run.last].Position.Y - route.gates[run.last].Size.Y / 2 - S.cfg.fall
		then
			rescue(p)
			return
		end
	end
end

function S:Start()
	while #routes > 0 do
		task.wait(0.1)
		for _, p in Players:GetPlayers() do
			S:Step(p, workspace:GetServerTimeNow())
		end
	end
end
return S
