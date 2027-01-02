--!strict
-- The way is the same for everybody and only built where somebody is.
local Players = game:GetService("Players")
local S = {} :: any
type Piece = { cfg: any, at: CFrame, from: number }
type Built = { folder: Folder, things: { any } }
type Run = { i: number, far: number, now: number, told: number, chaser: number, hits: { [string]: number } }
local way: { Piece } = {}
local built: { [number]: Built } = {}
local taken: { [string]: number } = {}
local runs: { [Player]: Run } = {}
local pace = 1
local seed = 1
--- The i-th piece: {cfg, at, from}. The way is thought out as far as anybody asks.
function S:Piece(i: number): Piece
	while #way < i do
		local last = way[#way]
		local from = last.from + last.cfg.long
		local cfg = S.rules.pick(S.cfg.pieces, from, S.rules.roll(seed, #way + 1, 1))
		table.insert(way, { cfg = cfg, at = S.rules.next(last.at, last.cfg), from = from })
	end
	return way[i]
end
local function index(far: number): number
	local i = 1
	while S:Piece(i + 1).from <= far do
		i += 1
	end
	return i
end
--- Where the way is after so many studs.
function S:At(far: number): CFrame
	local piece = S:Piece(index(math.max(0, far)))
	local along = far - piece.from
	return piece.at * CFrame.new(0, piece.cfg.rise * along / piece.cfg.long, -along)
end
function S:Distance(p: Player): number
	return if runs[p] then math.floor(runs[p].far) else 0
end
function S:Best(p: Player): number
	local d = S.save:Get(p)
	return if d and d.way then d.way.best or 0 else 0
end
--- How quick the chaser is, 1 as set.
function S:Pace(factor: number)
	pace = factor
end
local function build(i: number)
	local piece = S:Piece(i)
	local folder = Instance.new("Folder")
	folder.Name = "Piece" .. i
	folder.Parent = S.folder
	local cfg, things = piece.cfg, {}
	if cfg.model ~= "" then
		S.kit:Make(cfg.model, piece.at, 1, true, folder)
	else
		local goal = (piece.at * CFrame.new(0, cfg.rise, -cfg.long)).Position
		local middle = CFrame.lookAt(piece.at.Position:Lerp(goal, 0.5), goal)
		local floor = S.kit:Part("Floor", Vector3.new(cfg.wide, 1, (goal - piece.at.Position).Magnitude + 0.3), middle * CFrame.new(0, -0.5, 0), Color3.fromHex(cfg.color), folder)
		floor.CanCollide, floor.CanQuery = true, true
		if cfg.turn ~= 0 then
			-- Fills the gap a turn leaves at its outer side.
			local joint = S.kit:Part("Joint", Vector3.new(1, cfg.wide, cfg.wide), CFrame.new(goal - Vector3.new(0, 0.52, 0)) * CFrame.Angles(0, 0, math.pi / 2), Color3.fromHex(cfg.color), folder)
			joint.Shape = Enum.PartType.Cylinder
			joint.CanCollide, joint.CanQuery = true, true
		end
	end
	if i > 1 then
		for k, one in S.rules.things(cfg, piece.from, function(salt: number)
			return S.rules.roll(seed, i, salt)
		end) do
			local id = `{i}_{k}`
			if (taken[id] or 0) <= os.clock() then
				local at = piece.at * CFrame.new(one.at)
				local model = S.kit:Make(one.thing.model, at, one.thing.scale, one.thing.does == "look", folder)
				table.insert(things, { id = id, cfg = one.thing, at = at.Position, model = model })
			end
		end
	end
	built[i] = { folder = folder, things = things }
end
local function tell(p: Player, run: Run)
	S.card:Show(p, "way", { place = "top", title = `{math.floor(run.far)} {S.cfg.word}`, about = `{S.cfg.bestWord}: {math.max(S:Best(p), math.floor(run.far))}` })
end
local function over(p: Player, why: string)
	local run = runs[p]
	if not run then
		return
	end
	runs[p] = nil
	S.card:Hide(p, "way")
	S.net:Send(p, "chaser", { on = false })
	local far = math.floor(run.far)
	if far > S:Best(p) then
		S.save:Update(p, function(d: any): boolean
			d.way = { best = far }
			return true
		end)
	end
	S.Over:Fire(p, far, why)
end
--- Back to the start with a new count.
function S:Restart(p: Player)
	over(p, "restart")
	if S.kit:Body(p) then
		S.kit:Put(p, S.home * CFrame.new(0, 3.2, -2))
	end
end
local function meet(p: Player, run: Run, i: number, at: Vector3)
	local one = built[i]
	for k = if one then #one.things else 0, 1, -1 do
		local thing = one.things[k]
		local cfg, off = thing.cfg, at - thing.at
		if cfg.does == "look" or math.abs(off.Y) > 7 or Vector3.new(off.X, 0, off.Z).Magnitude > cfg.size then
			continue
		end
		if cfg.does == "take" then
			table.remove(one.things, k)
			taken[thing.id] = os.clock() + 60
			thing.model:Destroy()
			S.prizes:Give(p, cfg.gives, false)
			S.Took:Fire(p, cfg.key, i)
		elseif (run.hits[thing.id] or 0) <= os.clock() then
			run.hits[thing.id] = os.clock() + 1.2
			if cfg.does == "hurt" then
				S.targets:Hurt(p, cfg.amount, { kind = cfg.key })
			end
			S.Met:Fire(p, cfg.key, i)
		end
	end
end
-- Follows one player along the way. Returns nil when they are not on it.
local function follow(p: Player, dt: number): number?
	local root = S.kit:Body(p)
	local run = runs[p]
	if not root then
		over(p, "fell")
		return nil
	end
	local i = if run then run.i else 1
	local off = S:Piece(i).at:PointToObjectSpace(root.Position)
	for _ = 1, 60 do
		if -off.Z > S:Piece(i).cfg.long then
			i += 1
		elseif off.Z > 0.5 and i > 1 then
			i -= 1
		else
			break
		end
		off = S:Piece(i).at:PointToObjectSpace(root.Position)
	end
	local piece = S:Piece(i)
	local aside = math.abs(off.X) > piece.cfg.wide / 2 + 25 or math.abs(off.Y) > 90 or off.Z > 30
	if not run then
		-- A run begins on the first piece, nobody starts in the middle.
		if aside or i > 1 or off.Z > 0 or math.abs(off.Y) > 12 or math.abs(off.X) > piece.cfg.wide / 2 then
			return nil
		end
		run = { i = 1, far = 0, now = 0, told = -99, chaser = -S.cfg.chaser.lead, hits = {} }
		runs[p] = run
	elseif aside then
		over(p, "left")
		return nil
	end
	local mine = run :: Run
	mine.i = i
	mine.now = piece.from + math.clamp(-off.Z, 0, piece.cfg.long)
	local before = mine.far
	mine.far = math.max(before, mine.now)
	if mine.far - mine.told >= 10 then
		if mine.told >= 0 then
			S.rewards:Count(p, "Distance", math.floor(mine.far - mine.told))
		end
		mine.told = mine.far
		tell(p, mine)
		S.Further:Fire(p, math.floor(mine.far))
	end
	for _ = 1, S.rules.stones(before, mine.far, S.cfg.every) do
		S.prizes:Give(p, S.cfg.gives, false)
		S.Milestone:Fire(p, math.floor(mine.far))
	end
	meet(p, mine, i, root.Position)
	local speed = S.rules.speed(S.cfg.chaser, mine.far) * pace
	if S.cfg.chaser.speed > 0 then
		mine.chaser += speed * dt
		S.net:Send(p, "chaser", { on = true, at = if mine.chaser >= 0 then S:At(mine.chaser) else S.home * CFrame.new(0, 0, -mine.chaser), speed = speed })
		if mine.chaser >= mine.now then
			S.targets:Hurt(p, S.cfg.chaser.damage, { kind = "chaser" })
			-- Who lives through it gets a little lead again.
			mine.chaser = mine.now - S.cfg.chaser.lead / 2
			S.Caught:Fire(p)
		end
	end
	return mine.now
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/endless"]
	S.kit = ctx.systems["core/kit"]
	S.net = ctx.systems["core/net"]
	S.save = ctx.systems["core/save"]
	S.targets = ctx.systems["core/targets"]
	S.prizes = ctx.systems["economy/prizes"]
	S.rewards = ctx.systems["economy/rewards"]
	S.card = ctx.systems["ui/card"]
	local signal = ctx.shared["core/signal"]
	S.Further, S.Took, S.Met, S.Milestone, S.Caught, S.Over = signal.new(), signal.new(), signal.new(), signal.new(), signal.new(), signal.new()
	assert(#cfg.pieces > 0, "An endless way needs pieces")
	assert(cfg.pieces[1].start == 0, "The first piece must come from the beginning on")
	S.rewards:Track("Distance")
	Players.PlayerRemoving:Connect(function(p)
		over(p, "gone")
	end)
end
function S:Start()
	seed = if S.cfg.seed > 0 then S.cfg.seed else Random.new():NextInteger(1, 1000000)
	S.home = S.kit:Spot(S.cfg.spot) * CFrame.Angles(0, -math.rad(S.cfg.turn), 0) * CFrame.new(0, S.cfg.high, 0)
	local folder = Instance.new("Folder")
	folder.Name = "Way"
	folder.Parent = workspace:WaitForChild("Map")
	S.folder = folder
	way[1] = { cfg = S.cfg.pieces[1], at = S.home, from = 0 }
	S.kit:Every(0.1, function(dt: number)
		-- The start always stands, the rest where somebody is.
		local spans = { { 0, S.cfg.ahead } }
		for _, p in Players:GetPlayers() do
			local far = follow(p, dt)
			if far then
				table.insert(spans, { far - S.cfg.behind, far + S.cfg.ahead })
			end
		end
		local need: { [number]: boolean } = {}
		for _, span in spans do
			local i = index(math.max(0, span[1]))
			while S:Piece(i).from <= span[2] do
				need[i] = true
				i += 1
			end
		end
		for i in need do
			if not built[i] then
				build(i)
			end
		end
		for i, one in table.clone(built) do
			if not need[i] then
				one.folder:Destroy()
				built[i] = nil
			end
		end
	end)
end
--- What stands on the i-th piece now: {cfg, at, model}. Empty when it is not built.
function S:Things(i: number): { any }
	return if built[i] then built[i].things else {}
end
return S
