--!strict
-- One creature that walks through the buildings of the map and looks for players.
-- Everything it knows it has seen or heard. The story puts it somewhere, sends it
-- on a round or lets it hunt, the rest is up to it.
local Players = game:GetService("Players")
local S = {} :: any
local node: Folder
local at, face = Vector3.zero, Vector3.new(0, 0, 1)
local state, till, begun = "away", 0, 0
local path: { Vector3 } = {}
local route: { Vector3 }? = nil
local prey: Player? = nil
local seen, last = 0, Vector3.zero
local blind, calm = 0, 0
local sure: { [Player]: number } = {}
local grace: { [Player]: number } = {}
local hunted: { [Player]: boolean }? = nil
local places = 0
-- Where on its round it is.
local stop = 0
local stubborn = false
-- When it saw somebody slip into a hiding place, 0 if it did not.
local into: number? = nil
local passing: (() -> ())? = nil
-- What it learned from coming in vain, and in which place it nearly found whom.
local vain = 0
local knows: { [string]: boolean } = {}
local close: { [Player]: any } = {}
local memory: { [Player]: any } = {}
local opening = 0
local flat = Vector3.new(1, 0, 1)

local function body(p: Player): (BasePart?, Humanoid?)
	local character = p.Character
	local human = character and character:FindFirstChildOfClass("Humanoid")
	local root = character and character:FindFirstChild("HumanoidRootPart")
	if human and human.Health > 0 and root and root:IsA("BasePart") then
		return root, human
	end
	return nil, nil
end
local function counts(p: Player): boolean
	return (not hunted or hunted[p] == true) and not p:GetAttribute("Held") and not p:GetAttribute("Covered")
end
local function hidden(p: Player): boolean
	return S.hiding ~= nil and S.hiding:Hidden(p) == true
end
local function publish()
	node:SetAttribute("At", if state == "away" then nil else at)
	node:SetAttribute("Face", face)
	node:SetAttribute("State", state)
	node:SetAttribute("Prey", if prey then prey.UserId else nil)
end
-- The hiding place somebody sits in.
local function seat(p: Player): any
	local root = body(p)
	if not root or not hidden(p) then
		return nil
	end
	local best, least = nil :: any, 4
	for _, h in S.house:Hides() do
		local far = (h.inside - root.Position).Magnitude
		if far < least then
			best, least = h, far
		end
	end
	return best
end
-- It came for nothing. The next time it is a little wiser.
local function wiser()
	for _, p in Players:GetPlayers() do
		local h = seat(p)
		if h and (h.front - at).Magnitude < 60 then
			close[p] = h
		end
	end
	local before = vain
	vain += 1
	local all, new = S.rules.learned(S.cfg.learn, before, vain)
	knows = all
	for _, l in new do
		S.Learned:Fire(l.what)
		if S.feel then
			S.feel:Cue("all", "alert", { at = at, text = (l.text:gsub("{name}", S.cfg.kind.name)) })
		end
	end
end
-- Whoever sits where it nearly found them the last time. With only one place far
-- and wide nobody has a choice, then it does not count.
local function known(): (Player?, any)
	if not knows.remember then
		return nil, nil
	end
	for p, old in memory do
		local h = if counts(p) then seat(p) else nil
		if h and h == old and (h.front - last).Magnitude < 60 then
			for _, other in S.house:Hides() do
				if other ~= h and (other.front - h.front).Magnitude < 90 then
					return p, h
				end
			end
		end
	end
	return nil, nil
end
local function become(new: string, seconds: number?)
	if state ~= new then
		begun = os.clock()
	end
	state, till = new, os.clock() + (seconds or 0)
	if new ~= "warn" and new ~= "hunt" then
		prey = nil
	end
	publish()
end
local function head(to: Vector3): boolean
	local way = S.house:Way(at, to)
	if not way and not S.house:At(at) and not S.house:At(to) then
		-- Outside there is no floor plan, there it walks straight on.
		way = { Vector3.new(to.X, at.Y, to.Z) }
	end
	path = way or {}
	return way ~= nil
end
local function sees(to: Vector3): boolean
	if S.house:At(at) or S.house:At(to) then
		return S.house:Sees(at, to)
	end
	local rays = RaycastParams.new()
	rays.FilterType = Enum.RaycastFilterType.Include
	rays.FilterDescendantsInstances = { workspace:FindFirstChild("Map") :: any }
	return workspace:Raycast(at + Vector3.new(0, 6, 0), (to - at) - Vector3.new(0, 4, 0), rays) == nil
end
local function walk(far: number)
	while far > 0 and path[1] do
		local to = (path[1] - at) * flat
		local n = to.Magnitude
		if n > 0.05 then
			face = to.Unit
		end
		if n <= far then
			at = Vector3.new(path[1].X, at.Y, path[1].Z)
			far -= n
			table.remove(path, 1)
		else
			at += to.Unit * far
			return
		end
	end
end

-- What others may ask of it --------------------------------------------------
function S:Prey(list: { Player }?)
	if list then
		local set: { [Player]: boolean } = {}
		for _, p in list do
			set[p] = true
		end
		hunted = set
	else
		hunted = nil
	end
end
function S:Where(): Vector3?
	return if state == "away" then nil else at
end
function S:State(): string
	return state
end
-- It is gone, as if it had never been there.
function S:Away()
	path, route, passing, stubborn = {}, nil, nil, false
	table.clear(sure)
	become("away")
end
-- It stands or walks at a place. mood: still, roam or hunt.
function S:Put(where: Vector3, mood: string, look: Vector3?)
	at = where
	if S.house:At(where) then
		at = S.house:Free(where)
	end
	if look and ((look - at) * flat).Magnitude > 0.1 then
		face = ((look - at) * flat).Unit
	end
	path, route, passing, stubborn = {}, nil, nil, false
	blind = 0
	become(if mood == "hunt" then "search" else mood)
	if mood == "hunt" then
		S:Chase()
	end
end
-- From now on it knows where they are, whatever they do.
function S:Chase(keep: boolean?)
	local best, least = nil :: Player?, math.huge
	for _, p in Players:GetPlayers() do
		local root = body(p)
		if root and counts(p) and not hidden(p) then
			local far = (root.Position - at).Magnitude
			if far < least then
				best, least = p, far
			end
		end
	end
	stubborn = keep ~= false
	if best then
		prey, seen, last = best, os.clock(), (body(best) :: BasePart).Position
		state, till, begun = "warn", os.clock() + S.cfg.warn, os.clock()
		publish()
		S.Spotted:Fire(best)
	end
end
-- It walks along these places and is gone at the end. done says that it passed.
function S:Pass(list: { Vector3 }, done: (() -> ())?)
	at = S.house:Free(list[1])
	route = table.clone(list)
	table.remove(route :: any, 1)
	passing = done
	path, stubborn = {}, false
	become("roam")
end
-- Something was loud. It comes to look if it is close enough.
function S:Noise(where: Vector3, loud: number)
	if state == "away" or state == "still" or state == "warn" or state == "hunt" or state == "recover" then
		return
	end
	if S.rules.hears((where - at).Magnitude, loud * S.cfg.hearing) and head(where) then
		last = where
		for p, h in close do
			memory[p] = h
		end
		table.clear(close)
		state, begun, till = "listen", os.clock(), os.clock() + 14
		publish()
		S.Heard:Fire(where)
	end
end
function S:Spare(p: Player, seconds: number)
	grace[p] = math.max(grace[p] or 0, os.clock() + seconds)
	sure[p] = 0
end

-- What it does on its own ----------------------------------------------------
local function caught(p: Player, root: BasePart)
	local n = ((p:GetAttribute("Strikes") :: number?) or 0) + 1
	p:SetAttribute("Strikes", n)
	S:Spare(p, S.cfg.grace)
	if S.hiding then
		S.hiding:Expose(p)
	end
	blind = os.clock() + 9
	path = {}
	become("recover", 2.4)
	p:SetAttribute("Gripped", ((p:GetAttribute("Gripped") :: number?) or 0) + 1)
	S.Caught:Fire(p, S.cfg.kind.name, n, root.Position)
end
local function look(dt: number): Player?
	local best, most = nil :: Player?, 0
	for _, p in Players:GetPlayers() do
		local root, human = body(p)
		if not root or not human or not counts(p) or hidden(p) or os.clock() < (grace[p] or 0) then
			sure[p] = math.max(0, (sure[p] or 0) - dt)
			p:SetAttribute("Noticed", if (sure[p] or 0) > 0 then math.floor(sure[p] * 20) / 20 else nil)
			continue
		end
		local to = (root.Position - at) * flat
		local far = to.Magnitude
		local ahead = if far > 0.1 then to.Unit:Dot(face) else 1
		local fast = human.WalkSpeed > 17 and human.MoveDirection.Magnitude > 0.1
		local reach = S.rules.reach(S.cfg.sight, S.house:Lit(root.Position), p:GetAttribute("Light") == true, p:GetAttribute("Crouching") == true, fast)
		local open = far < reach and sees(root.Position)
		local now = S.rules.notice(sure[p] or 0, dt, if open then far else math.huge, reach, ahead)
		sure[p] = now
		p:SetAttribute("Noticed", if now > 0 then math.floor(now * 20) / 20 else nil)
		if now >= 1 and far < reach and now >= most then
			best, most = p, now
		end
		if fast and far < 34 * S.cfg.hearing and (state == "roam" or state == "search") then
			S:Noise(root.Position, 34)
		end
	end
	return best
end
local function wander()
	-- It goes where somebody is, never straight at them.
	local fixed = S.cfg.round
	if #fixed > 0 then
		-- Only what lies in the place it is in, the next chapter has a round of its own.
		local here = S.house:At(at)
		for _ = 1, #fixed do
			stop = stop % #fixed + 1
			local spot = S.house:Spot(fixed[stop])
			if spot and S.house:At(spot.Position) == here then
				head(S.house:Free(spot.Position))
				break
			end
		end
		till = os.clock() + 0.4 + S.dice:NextNumber()
		return
	end
	local near: { Vector3 } = {}
	for _, p in Players:GetPlayers() do
		local root = body(p)
		if root and counts(p) and S.house:At(root.Position) == S.house:At(at) then
			table.insert(near, root.Position)
		end
	end
	local around = if #near > 0 then near[S.dice:NextInteger(1, #near)] else at
	local free = os.clock() < calm
	local to = S.house:Somewhere(around, if free then 40 else 12, if free then 120 else 46)
	if to then
		head(to)
	end
	till = os.clock() + 0.8 + S.dice:NextNumber() * 2.2
end
-- In front of hiding places it stops, and one holds one's breath.
local function sniff(): boolean
	local best, least = nil :: any, 34
	for _, h in S.house:Hides() do
		local far = (h.front - last).Magnitude
		if far < least and S.house:At(h.front) == S.house:At(at) then
			best, least = h, far
		end
	end
	if best and head(best.front) then
		face = ((best.inside - best.front) * flat).Unit
		return true
	end
	return false
end
-- Whoever sits in a cupboard and breathes while it stands before it is heard.
local function listenIn(dt: number)
	if not S.hiding then
		return
	end
	for _, p in Players:GetPlayers() do
		local h = if hidden(p) and counts(p) then seat(p) else nil
		if h then
			-- What only stands there as a statue does not listen.
			local far = if state == "away" or state == "still" then math.huge else ((h.front - at) * flat).Magnitude
			local said = S.hiding:Listen(p, far, dt, S.cfg.kind.name)
			local root = body(p)
			if said == "heard" then
				local to = (h.inside - at) * flat
				if to.Magnitude > 0.1 then
					face = to.Unit
				end
				S:Noise(h.front, 60)
			elseif said == "found" and root and state ~= "warn" and state ~= "recover" then
				S.Dragged:Fire(p)
				caught(p, root)
				return
			end
		end
	end
end
local function think(dt: number)
	local now = os.clock()
	listenIn(dt)
	if state == "away" then
		return
	elseif state == "still" then
		-- It turns its head after whoever moves.
		local least = math.huge
		for _, p in Players:GetPlayers() do
			local root = body(p)
			local to = root and (root.Position - at) * flat
			if to and to.Magnitude < least and to.Magnitude > 1 and counts(p) then
				least, face = to.Magnitude, to.Unit
			end
		end
		return
	elseif state == "recover" then
		if now >= till then
			if stubborn then
				S:Chase()
			end
			if state == "recover" then
				calm = now + 16
				become("roam")
				wander()
			end
		end
		return
	end
	S.house:Push(at)
	local found = if now >= blind then look(dt) else nil
	if state == "warn" then
		if now >= till then
			state, begun, into = "hunt", now, nil
			seen = now
		end
		return
	elseif state == "hunt" then
		local p = prey
		local root = p and body(p)
		if not p or not root or not counts(p) then
			prey = nil
			if stubborn then
				S:Chase()
			end
			if not prey then
				become("search", 5)
			end
			return
		end
		local far = ((root.Position - at) * flat).Magnitude
		if hidden(p) then
			-- It saw where they went. A cupboard is no help then.
			local slip = into or if S.rules.slipped(now - seen, far) then now else 0
			if not into and slip > 0 then
				head(S.house:Free(root.Position))
			end
			into = slip
			if slip > 0 and now - slip < 6 then
				if far < S.cfg.reach + 5 then
					S.Dragged:Fire(p)
					caught(p, root)
					return
				end
			elseif not stubborn or now - seen > 1.5 then
				S.Lost:Fire(p)
				stubborn = false
				places = 0
				-- As long as one breath, then it looks once more and goes.
				become("search", 9.5)
				sniff()
				return
			end
		else
			into = nil
			if stubborn or sees(root.Position) then
				seen, last = now, root.Position
			end
			if now - seen > S.cfg.patience then
				S.Lost:Fire(p)
				places = 0
				become("search", 12)
				head(last)
				return
			end
			if far < S.cfg.reach and math.abs(root.Position.Y - at.Y) < 9 and sees(root.Position) then
				caught(p, root)
				return
			end
			if now >= till then
				till = now + 0.35
				head(if sees(root.Position) or now - seen < 1.4 then root.Position else last)
			end
		end
		walk(S.rules.pace(S.cfg.run, far) * dt)
		return
	end
	if found then
		prey, seen = found, now
		last = (body(found) :: BasePart).Position
		sure[found] = 1
		state, till, begun = "warn", now + S.cfg.warn, now
		publish()
		S.Spotted:Fire(found)
		return
	end
	if state == "listen" then
		walk(S.cfg.walk * (if knows.quick then 2 else 1.7) * dt)
		if #path == 0 or now >= till then
			places = 0
			opening = 0
			become("search", 6)
			wiser()
		end
	elseif state == "search" then
		walk(S.cfg.walk * 1.35 * (if knows.quick then 1.2 else 1) * dt)
		local who, h = known()
		if who then
			-- It goes straight there, stops, and opens. Climbing out in time still helps.
			local gap = ((h.front - at) * flat).Magnitude
			if gap < 5 then
				face = ((h.inside - h.front) * flat).Unit
				opening += dt
				local root = body(who)
				if opening > 1.6 and root then
					opening, memory[who] = 0, nil
					S.Dragged:Fire(who)
					caught(who, root)
				end
				return
			elseif #path == 0 and not head(S.house:Free(h.front)) then
				memory[who] = nil
			end
			return
		end
		if #path == 0 and begun > 0 then
			begun = 0
			places += 1
		end
		if #path == 0 and now >= till - 4 then
			if places <= (if knows.patient then 3 else 1) then
				local near = S.house:Somewhere(last, 4, 22)
				if near then
					head(near)
				end
				begun, till = now, now + 7
			else
				S.Gave:Fire(at)
				calm = now + 12
				become("roam")
			end
		end
	elseif state == "roam" then
		walk(S.cfg.walk * (if knows.quick then 1.2 else 1) * dt)
		local r = route
		if #path == 0 then
			if r then
				local to = table.remove(r, 1)
				if to then
					head(S.house:Free(to))
				else
					local done = passing
					S:Away()
					if done then
						done()
					end
				end
			elseif now >= till then
				wander()
			end
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["npc/stalker"]
	S.house = ctx.systems["world/building"]
	S.hiding = ctx.systems["world/hiding"]
	S.feel = ctx.systems["fx/feel"]
	S.dice = Random.new()
	local signal = ctx.shared["core/signal"]
	S.Spotted, S.Lost, S.Caught, S.Heard, S.Dragged, S.Gave, S.Learned = signal.new(), signal.new(), signal.new(), signal.new(), signal.new(), signal.new(), signal.new()
	node = Instance.new("Folder")
	node.Name = "Stalker"
	node.Parent = workspace
	publish()
	S.house.Used:Connect(function(_, _, where)
		S:Noise(where, 20)
	end)
	Players.PlayerRemoving:Connect(function(p)
		sure[p], grace[p], close[p], memory[p] = nil, nil, nil, nil
		if prey == p then
			prey = nil
		end
	end)
end
function S:Start()
	local lamps = 0
	while true do
		local dt = math.min(0.2, task.wait(0.05))
		think(dt)
		if state ~= "away" then
			publish()
			local h = S.house:At(at)
			if h and S.cfg.flicker and os.clock() > lamps then
				-- Lamps know it before anybody else does.
				lamps = os.clock() + 1.4
				S.house:Flicker(h.id, 0.7, at + Vector3.new(0, 9, 0), 20)
			end
		end
	end
end
return S
