--!strict
local Players = game:GetService("Players")
local S = {} :: any
type Strip = { id: string, name: string, decks: { BasePart }, at: Vector3 }
local strips: { Strip } = {}
local jobs: { [Player]: any } = {}
local done: { [Player]: number } = {}
local kept: { [Player]: { [string]: any } } = {}
local fields = { "Objective", "Hint", "GoalAt" }

function S:Strip(at: Vector3): number?
	for i, strip in strips do
		for _, deck in strip.decks do
			local p = deck.CFrame:PointToObjectSpace(at)
			if math.abs(p.X) < deck.Size.X / 2 + 2 and math.abs(p.Z) < deck.Size.Z / 2 + 2 and p.Y > 0 and p.Y < 30 then
				return i
			end
		end
	end
	return nil
end
local function seatOf(p: Player): Seat?
	local h = p.Character and p.Character:FindFirstChildOfClass("Humanoid")
	local seat = h and h.SeatPart
	return if seat and seat:GetAttribute("Flight") then seat :: Seat else nil
end
local function assign(p: Player, from: number)
	local to = S.rules.target(from, #strips)
	jobs[p] = S.rules.job(from, #strips, done[p] or 0, (strips[to].at - strips[from].at).Magnitude, S.cfg.cargo, S.air.cfg.speed)
	jobs[p].since = os.clock()
	return jobs[p]
end
local function write(p: Player, objective: string?, hint: string?, at: Vector3?)
	-- On the ground a new place may be more interesting than the next job.
	if p:GetAttribute("Led") then
		return
	end
	p:SetAttribute("Objective", objective)
	p:SetAttribute("Hint", hint)
	p:SetAttribute("GoalAt", at)
end
-- Shown as the level of the player, with its own name.
local function rank_(p: Player): number
	local rank, inside, need = S.rules.rank(done[p] or 0, S.cfg.ranks)
	p:SetAttribute("LevelName", S.cfg.ranks[rank])
	p:SetAttribute("Level", rank)
	p:SetAttribute("LevelPoints", if need then inside else 1)
	p:SetAttribute("LevelMax", need or 1)
	return rank
end
local function freePlane(at: Vector3): BasePart?
	local best, reach = nil :: BasePart?, math.huge
	for _, seat in S.garage:Seats("plane") do
		local distance = (seat.Position - at).Magnitude
		if not seat.Occupant and distance < reach then
			best, reach = seat, distance
		end
	end
	return best
end
local function refresh(p: Player)
	local seat = seatOf(p)
	local body = p.Character and p.Character:FindFirstChild("HumanoidRootPart")
	if not seat then
		jobs[p] = nil
		if kept[p] then
			-- Another system leads on foot, so its goal comes back.
			for _, name in fields do
				p:SetAttribute(name, kept[p][name])
			end
			kept[p] = nil
		elseif S.leads and body and body:IsA("BasePart") then
			local plane = freePlane(body.Position)
			write(p, "Board a plane", "Cargo is waiting on the runway", if plane then plane.Position else nil)
		end
		return
	end
	if not S.leads and not kept[p] then
		kept[p] = {}
		for _, name in fields do
			kept[p][name] = p:GetAttribute(name)
		end
	end
	if done[p] == nil then
		done[p] = 0
		rank_(p)
	end
	local job = jobs[p] or assign(p, S:Strip(seat.Position) or 1)
	local to = strips[job.to]
	local left = (to.at - seat.Position).Magnitude
	if left > 150 then
		job.away = true
	end
	local phase = seat:GetAttribute("Flight") :: string
	local hurry = job.limit and math.ceil(job.limit - (os.clock() - job.since))
	write(
		p,
		(if job.limit then "Hurry! " else "")
			.. (if job.from == job.to then `Fly a round and land {job.goods} at {to.name}` else `Fly {job.goods} to {to.name}`),
		(if hurry and hurry > 0 then `Double pay for {hurry} s. ` else "") .. S.rules.hint(phase, seat.AssemblyLinearVelocity.Magnitude, left, S.takeoff),
		to.at
	)
end

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["vehicle/flights"]
	S.garage = ctx.systems["vehicle/garage"]
	S.air = ctx.systems["vehicle/aircraft"]
	S.takeoff = S.air.cfg.takeoff
	S.money = ctx.systems["economy/currency"]
	S.routes = if ctx.world and ctx.world.site then ctx.world.site.routes else {}
	S.leads = not (ctx.systems["world/areas"] or ctx.systems["core/rules"] or ctx.systems["story/objectives"])
	S.Delivered = ctx.shared["core/signal"].new()
	-- A new rank pays a quarter more for every flight.
	S.Promoted = ctx.shared["core/signal"].new()
	S.Rough = ctx.shared["core/signal"].new()
	S.air.Landed:Connect(function(seat: Seat, safe: boolean)
		local h = seat.Occupant
		local p = h and h.Parent and Players:GetPlayerFromCharacter(h.Parent :: Model)
		local job = p and jobs[p]
		if not p or not job then
			return
		end
		local strip = S:Strip(seat.Position)
		local ok, why = S.rules.arrived(job, strip, safe)
		if ok then
			local rank = S.rules.rank(done[p] or 0, S.cfg.ranks)
			local pay = S.rules.pay(job.distance, S.cfg, rank, job.limit ~= nil and os.clock() - job.since <= job.limit)
			done[p] = (done[p] or 0) + 1
			local now = rank_(p)
			if now > rank then
				S.Promoted:Fire(p, S.cfg.ranks[now])
			end
			S.money:Earn(p, "Coins", pay)
			p:SetAttribute("Flights", done[p])
			assign(p, job.to)
			S.Delivered:Fire(p, pay, strips[job.to].id)
			refresh(p)
		elseif why then
			S.Rough:Fire(p)
		end
	end)
	Players.PlayerRemoving:Connect(function(p)
		jobs[p], done[p], kept[p] = nil, nil, nil
	end)
end
function S:Start()
	local map = workspace:WaitForChild("Map")
	for _, route in S.routes do
		if route.kind ~= "runway" then
			continue
		end
		local decks: { BasePart } = {}
		local sum = Vector3.zero
		for _, part in map:WaitForChild(route.id):GetChildren() do
			if part:IsA("BasePart") and part.Name:match("^S%d+_Deck$") then
				table.insert(decks, part)
				sum += part.Position + Vector3.new(0, part.Size.Y / 2, 0)
			end
		end
		if #decks > 0 then
			local name = S.cfg.names[#strips + 1] or `runway {#strips + 1}`
			table.insert(strips, { id = route.id, name = name, decks = decks, at = sum / #decks })
		end
	end
	while #strips > 0 do
		for _, p in Players:GetPlayers() do
			refresh(p)
		end
		task.wait(0.5)
	end
end
return S
