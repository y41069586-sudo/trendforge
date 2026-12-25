--!strict
-- Hunters live in their mazes and only there. This side owns where they are, what
-- they see, what lies on the ground and what somebody carries out of there.
local Players = game:GetService("Players")
local S = {} :: any
type Hunter = {
	index: number,
	field: any,
	kind: any,
	node: Folder,
	home: { c: number, r: number },
	x: number,
	z: number,
	state: string,
	till: number,
	path: { { c: number, r: number } },
	target: Player?,
	seen: number,
	begun: number,
	goal: { c: number, r: number }?,
	blind: number,
}
type Runner = { bag: { any }, field: any, safe: boolean, grace: number, last: number, sprint: number, till: number, set: number, quick: number, freed: number, wants: boolean }
local hunters: { Hunter } = {}
local fields: { any } = {}
local runners: { [Player]: Runner } = {}
local loot: { any } = {}
local shop: BasePart? = nil
local dice = Random.new()

local function body(p: Player): (BasePart?, Humanoid?)
	local character = p.Character
	local human = character and character:FindFirstChildOfClass("Humanoid")
	local root = character and character:FindFirstChild("HumanoidRootPart")
	if human and human.Health > 0 and root and root:IsA("BasePart") then
		return root, human
	end
	return nil, nil
end
local function runner(p: Player): Runner
	local r = runners[p]
	if not r then
		r = { bag = {}, field = nil, safe = true, grace = 0, last = 0, sprint = 0, till = 0, set = 0, quick = 0, freed = 0, wants = false }
		runners[p] = r
	end
	return r
end
-- Between the world and the own axes of a maze, whose front is -z.
local function inside(f: any, at: Vector3): (number, number)
	local x, z = at.X - f.x, at.Z - f.z
	return x * f.cos + z * f.sin, -x * f.sin + z * f.cos
end
local function outside(f: any, x: number, z: number): Vector3
	return Vector3.new(f.x + x * f.cos - z * f.sin, f.y, f.z + x * f.sin + z * f.cos)
end
local function fieldAt(at: Vector3): any
	for _, f in fields do
		local x, z = inside(f, at)
		if math.abs(x) <= f.maze.wide / 2 and math.abs(z) <= f.maze.deep / 2 and at.Y > f.y - 4 and at.Y < f.y + 20 then
			return f
		end
	end
	return nil
end
local function publish(p: Player)
	local d = S.save:Get(p)
	if not d then
		return
	end
	local carry = S.rules.worth(d, S.cfg.carry, 1)
	p:SetAttribute("Limit", carry)
	p:SetAttribute("Maze", S.rules.stage(d, S.cfg.mazes))
	p:SetAttribute("Danger", S.rules.danger(d, S.cfg.mazes))
	for _, item in S.cfg.gear do
		p:SetAttribute("Gear_" .. item.key, S.rules.level(d, item.key))
	end
	for i, maze in S.cfg.mazes do
		p:SetAttribute("Open_" .. maze.area, S.rules.unlocked(d, S.cfg.mazes, i))
	end
end
local function carry(p: Player)
	p:SetAttribute("Carried", #runner(p).bag)
end

-- Things on the ground --------------------------------------------------------
local function lay(item: any)
	local free = {}
	for _, spot in item.field.spots do
		local taken = false
		for _, other in loot do
			taken = taken or other.spot == spot
		end
		if not taken then
			table.insert(free, spot)
		end
	end
	if #free == 0 then
		return
	end
	item.spot = free[dice:NextInteger(1, #free)]
	local f = item.field
	item.at = outside(f, f.maze.xs[item.spot.c], f.maze.zs[item.spot.r])
	item.node:SetAttribute("At", item.at)
	item.node:SetAttribute("Shown", true)
end
local function pick(p: Player, r: Runner, root: BasePart)
	if #r.bag >= (p:GetAttribute("Limit") or S.cfg.carry) then
		return
	end
	for _, item in loot do
		if item.field == r.field and item.spot and ((item.at - root.Position) * Vector3.new(1, 0, 1)).Magnitude < 5 then
			item.spot, item.till = nil, os.clock() + S.cfg.back
			item.node:SetAttribute("Shown", false)
			table.insert(r.bag, item.field)
			carry(p)
			S.Took:Fire(p, #r.bag, item.at + Vector3.new(0, 3, 0), #r.bag >= (p:GetAttribute("Limit") or S.cfg.carry))
			return
		end
	end
end
-- Everything carried is safe now and is paid, several at once pay better.
local function bank(p: Player, r: Runner, root: BasePart)
	local n = #r.bag
	if n == 0 then
		return
	end
	local field = r.bag[1]
	r.bag = {}
	local before, after = 0, 0
	local best: number = 0
	local calm, danger = 0, 0
	S.save:Update(p, function(d)
		before = S.rules.stage(d, S.cfg.mazes)
		calm = S.rules.danger(d, S.cfg.mazes)
		d.out = d.out or {}
		local had: number = d.out[field.area] or 0
		d.out[field.area] = had + n
		best = d.outBest or 0
		d.outBest = math.max(best, n)
		after = S.rules.stage(d, S.cfg.mazes)
		danger = S.rules.danger(d, S.cfg.mazes)
		return true
	end)
	carry(p)
	publish(p)
	local _, _, more = S.rules.harder(if field.index == #S.cfg.mazes then calm else 0)
	local coins = S.rules.pay(field.value * more, n)
	S.money:Earn(p, "Coins", coins)
	S.Banked:Fire(p, n, coins, root.Position)
	if n > best and best > 0 then
		S.Record:Fire(p, n)
	end
	if after > before then
		S.Opened:Fire(p, S.cfg.mazes[after].area, fields[after].name)
	elseif r.freed > 0 and os.clock() - r.freed < 8 then
		S.Escaped:Fire(p, field.kind.name)
	end
	if danger > calm then
		S.Danger:Fire(p, danger)
	end
	r.freed = 0
end

-- Hunters ---------------------------------------------------------------------
local function show(h: Hunter)
	h.node:SetAttribute("At", outside(h.field, h.x, h.z))
	h.node:SetAttribute("State", h.state)
	h.node:SetAttribute("Prey", if h.target then h.target.UserId else nil)
end
local function become(h: Hunter, state: string, seconds: number?)
	h.state, h.till = state, os.clock() + (seconds or 0)
	if state == "roam" or state == "rest" then
		h.target = nil
	end
end
local function cell(h: Hunter): (number, number)
	return S.rules.cell(h.field.maze, h.x, h.z)
end
local function head(h: Hunter, c: number, r: number): boolean
	local from, row = cell(h)
	local path = S.rules.way(h.field.maze, from, row, c, r)
	h.path = path or {}
	h.goal = { c = c, r = r }
	return path ~= nil
end
local function walk(h: Hunter, far: number)
	while far > 0 and h.path[1] do
		local maze, goal = h.field.maze, h.path[1]
		local dx, dz = maze.xs[goal.c] - h.x, maze.zs[goal.r] - h.z
		local n = math.sqrt(dx * dx + dz * dz)
		if n <= far then
			h.x, h.z = maze.xs[goal.c], maze.zs[goal.r]
			far -= n
			table.remove(h.path, 1)
		else
			h.x += dx / n * far
			h.z += dz / n * far
			return
		end
	end
end
-- Whom it can see right now, the closest one.
local function look(h: Hunter): (Player?, number)
	local best: Player?, least = nil, math.huge
	for p, r in runners do
		if r.field ~= h.field or r.safe or os.clock() < r.grace then
			continue
		end
		local root = body(p)
		local d = root and S.save:Get(p)
		if root and d then
			local x, z = inside(h.field, root.Position)
			local far = math.sqrt((x - h.x) ^ 2 + (z - h.z) ^ 2)
			local _, soft = S.rules.worth(d, 1, 1)
			-- Who sprints is heard, whom it hunts already it does not lose so easily.
			local _, keen = S.rules.harder(if h.field.index == #S.cfg.mazes then S.rules.danger(d, S.cfg.mazes) else 0)
			local sight = h.kind.sight * keen * soft * (if os.clock() < r.till then 1.4 else 1) * (if h.target == p then 1.6 else 1)
			if far < least and S.rules.sees(h.field.maze, h.x, h.z, x, z, sight) then
				best, least = p, far
			end
		end
	end
	return best, least
end
local function hunted(p: Player): boolean
	for _, h in hunters do
		if h.target == p and (h.state == "warn" or h.state == "hunt") then
			return true
		end
	end
	return false
end
local function caught(h: Hunter, p: Player, root: BasePart)
	local r = runner(p)
	local lost = #r.bag
	r.bag = {}
	r.grace = os.clock() + 4
	r.freed = 0
	carry(p)
	root.CFrame = CFrame.lookAt(h.field.entry, Vector3.new(h.field.x, h.field.entry.Y, h.field.z))
	root.AssemblyLinearVelocity = Vector3.zero
	for _, other in hunters do
		if other.target == p then
			become(other, "recover", if other == h then 2.6 else 1)
			other.path = {}
			other.target = nil
			show(other)
		end
	end
	S.Caught:Fire(p, h.kind.name, lost)
end
local function wander(h: Hunter)
	-- It roams where somebody is, close enough to be met, never straight at them.
	local maze = h.field.maze
	local near: { any } = {}
	for p, r in runners do
		local root = r.field == h.field and body(p)
		if root then
			table.insert(near, { S.rules.cell(maze, inside(h.field, root.Position)) })
		end
	end
	for _ = 1, 12 do
		local spot = h.field.floor[dice:NextInteger(1, #h.field.floor)]
		local who = near[dice:NextInteger(1, math.max(1, #near))]
		local far = if who then math.abs(spot.c - who[1]) + math.abs(spot.r - who[2]) else 4
		if far >= 2 and far <= 8 and head(h, spot.c, spot.r) then
			return
		end
	end
	head(h, h.home.c, h.home.r)
end
-- To a corridor far from where it is.
local function away(h: Hunter)
	local c, r = cell(h)
	local best, most = h.home, -1
	for _ = 1, 10 do
		local spot = h.field.floor[dice:NextInteger(1, #h.field.floor)]
		local far = math.abs(spot.c - c) + math.abs(spot.r - r)
		if far > most then
			best, most = spot, far
		end
	end
	head(h, best.c, best.r)
end
local function think(h: Hunter, dt: number)
	local now = os.clock()
	local somebody = false
	for _, r in runners do
		somebody = somebody or r.field == h.field
	end
	if not somebody then
		if h.state ~= "rest" then
			become(h, "rest")
			h.path = {}
			show(h)
		end
		return
	elseif h.state == "rest" then
		-- Whoever comes in finds it at home and not behind the door.
		h.x, h.z = h.field.maze.xs[h.home.c], h.field.maze.zs[h.home.r]
		become(h, "roam")
	end
	local prey, far = look(h)
	if now < h.blind and h.state ~= "hunt" then
		prey = nil
	end
	if h.state == "recover" or h.state == "search" then
		if now >= h.till then
			become(h, "roam")
		end
	elseif h.state == "warn" then
		if now >= h.till then
			h.state, h.begun, h.seen = "hunt", now, now
		end
	elseif h.state == "hunt" then
		local p = h.target
		local root = p and body(p)
		local r = p and runners[p]
		if not p or not root or not r or r.safe or r.field ~= h.field then
			if p and r and r.field == h.field then
				S.Lost:Fire(p, h.kind.name)
			end
			-- It does not lie in wait in front of a safe place, that would be no game.
			become(h, "search", 1.6)
			h.blind = now + 7
			away(h)
			h.target = nil
		else
			local x, z = inside(h.field, root.Position)
			local gap = math.sqrt((x - h.x) ^ 2 + (z - h.z) ^ 2)
			if gap < h.kind.size / 2 + 2.2 and math.abs(root.Position.Y - h.field.y) < 9 and now >= r.grace then
				caught(h, p, root)
				return
			end
			if prey == p then
				h.seen = now
			end
			if now - h.seen > S.cfg.memory or now - h.begun > S.cfg.breath then
				-- Out of sight for long enough, or out of breath.
				S.Lost:Fire(p, h.kind.name)
				h.path = {}
				become(h, if now - h.begun > S.cfg.breath then "recover" else "search", if now - h.begun > S.cfg.breath then 4 else 2)
				h.target = nil
			else
				local c, row = S.rules.cell(h.field.maze, x, z)
				if now - h.seen < 0.6 and (not h.goal or h.goal.c ~= c or h.goal.r ~= row) then
					head(h, c, row)
				end
				local _, human = body(p)
				-- Bought speed helps a little, it never makes the hunt a joke.
				local quick = 1 + math.max(0, (if human and now > r.till then human.WalkSpeed / 16 else 1) - 1) * 0.6
				local fast = S.rules.harder(if h.field.index == #S.cfg.mazes then (p:GetAttribute("Danger") :: number?) or 0 else 0)
				local step = h.kind.speed * quick * fast * dt
				if #h.path > 0 then
					walk(h, step)
				elseif now - h.seen < 0.6 and gap > 0.1 then
					h.x += (x - h.x) / gap * math.min(step, gap)
					h.z += (z - h.z) / gap * math.min(step, gap)
				end
			end
		end
	else
		if #h.path == 0 then
			wander(h)
		end
		walk(h, h.kind.speed * 0.55 * dt)
	end
	if prey and (h.state == "roam" or h.state == "search") and far > 0 then
		-- It stops, roars and only then runs. That is the moment to turn around.
		h.target = prey
		h.path = {}
		h.state, h.till = "warn", now + S.cfg.warning
		runner(prey).freed = now
		S.Spotted:Fire(prey, h.kind.name)
	end
	show(h)
end

-- Players ---------------------------------------------------------------------
local function pace(p: Player, r: Runner, human: Humanoid)
	-- Only what the sprint itself added is taken away again.
	if r.set > 0 and os.clock() >= r.till then
		if math.abs(human.WalkSpeed - r.quick) < 0.01 then
			human.WalkSpeed = r.set
		end
		r.set = 0
		p:SetAttribute("Sprint", nil)
	end
end
function S:Sprint(p: Player): boolean
	local r = runner(p)
	local _, human = body(p)
	local d = S.save:Get(p)
	if not human or not d or os.clock() < r.sprint or r.set > 0 then
		return false
	end
	local _, _, seconds = S.rules.worth(d, 1, S.cfg.sprint)
	r.till, r.sprint = os.clock() + seconds, os.clock() + seconds + S.cfg.rest
	r.set, r.quick = human.WalkSpeed, human.WalkSpeed * S.cfg.boost
	human.WalkSpeed = r.quick
	p:SetAttribute("Sprint", true)
	p:SetAttribute("SprintAt", workspace:GetServerTimeNow() + seconds + S.cfg.rest)
	return true
end
function S:Buy(p: Player, key: string): boolean
	for _, item in S.cfg.gear do
		if item.key == key then
			local d = S.save:Get(p)
			local at = d and S.rules.level(d, key) or 0
			local price = item.prices[at + 1]
			if not d or not price then
				return false
			end
			local ok = S.money:Buy(p, "Coins", price, function(draft)
				if S.rules.level(draft, key) ~= at then
					return false
				end
				draft.gear = draft.gear or {}
				draft.gear[key] = at + 1
				return true
			end)
			if ok then
				publish(p)
				S.Geared:Fire(p, item.name, at + 1)
			end
			return ok
		end
	end
	return false
end
local function guide(p: Player)
	local d = S.save:Get(p)
	local root = body(p)
	local r = runner(p)
	if not d or not root then
		return
	end
	local here = fieldAt(root.Position) ~= nil or (shop ~= nil and (shop.Position - root.Position).Magnitude < 24)
	-- Whoever is on the way to the stand is told until they are there.
	here = here or r.wants and p:GetAttribute("Led") == "hunter" and os.clock() - r.last < 45
	if S.cfg.share and not S.turns:Speaks(p, "hunter", { here = here, last = r.last, wait = S.cfg.turn }) then
		return
	end
	local stage = S.rules.stage(d, S.cfg.mazes)
	local maze, field = S.cfg.mazes[stage], fields[stage]
	local goal: Vector3? = nil
	local now = hunted(p)
	local mine = r.field
	if mine and (#r.bag > 0 or now) then
		-- To the closest safe place the hunter does not stand in front of.
		local least = math.huge
		for _, spot in mine.safe do
			local at = outside(mine, mine.maze.xs[spot.c], mine.maze.zs[spot.r])
			local far = (at - root.Position).Magnitude
			if far < least then
				goal, least = at + Vector3.new(0, 3, 0), far
			end
		end
	elseif mine == field then
		local least = math.huge
		for _, item in loot do
			local far = if item.field == field and item.spot then (item.at - root.Position).Magnitude else math.huge
			if far < least then
				goal, least = item.at + Vector3.new(0, 3, 0), far
			end
		end
	else
		goal = field.entry
	end
	local offer = nil
	for _, item in S.cfg.gear do
		local price = item.prices[S.rules.level(d, item.key) + 1]
		if price and (p:GetAttribute("Coins") or 0) >= price and (not offer or price < offer.price) then
			offer = { name = item.name, price = price }
		end
	end
	-- Suggested on a pad or outside, and until somebody takes the next thing.
	r.wants = offer ~= nil and #r.bag == 0 and (r.wants or mine ~= field or r.safe)
	if not r.wants then
		offer = nil
	end
	local title, hint = S.rules.goal({
		have = S.rules.count(d, maze.area),
		need = maze.need,
		carried = #r.bag,
		hunted = now,
		many = S.cfg.goods.many,
		one = S.cfg.goods.one,
		hunter = (if mine then S.cfg.mazes[mine.index] else maze).hunter.name,
		best = d.outBest or 0,
		danger = S.rules.danger(d, S.cfg.mazes),
		last = stage == #S.cfg.mazes,
		place = field.name,
		inside = mine == field,
		offer = offer,
		limit = p:GetAttribute("Limit") or S.cfg.carry,
	})
	if offer and shop and not now then
		goal = shop.Position
	end
	if mine and goal and fieldAt(goal) ~= mine then
		-- Out through the door first, whatever comes after it.
		local first = mine.safe[1]
		local c, row = S.rules.cell(mine.maze, inside(mine, root.Position))
		if c == first.c and row <= first.r then
			p:SetAttribute("Objective", title)
			p:SetAttribute("Hint", hint)
			p:SetAttribute("GoalAt", mine.door)
			return
		end
	end
	if mine and goal then
		-- Nobody walks through walls, so the way shows the last corner one can see.
		local x, z = inside(mine, root.Position)
		local c, row = S.rules.cell(mine.maze, x, z)
		local tc, tr = S.rules.cell(mine.maze, inside(mine, goal))
		if fieldAt(goal) ~= mine then
			local first = mine.safe[1]
			tc, tr = first.c, first.r
		end
		for _, step in S.rules.way(mine.maze, c, row, tc, tr, true) or {} do
			local sx, sz = mine.maze.xs[step.c], mine.maze.zs[step.r]
			if S.rules.sees(mine.maze, x, z, sx, sz, 400) then
				goal = outside(mine, sx, sz) + Vector3.new(0, 3, 0)
			else
				break
			end
		end
	end
	p:SetAttribute("Objective", title)
	p:SetAttribute("Hint", hint)
	p:SetAttribute("GoalAt", goal)
end
local function beat(p: Player, slow: boolean)
	local r = runner(p)
	local root, human = body(p)
	if not root or not human then
		if #r.bag > 0 then
			r.bag = {}
			carry(p)
		end
		r.field, r.set, r.till = nil, 0, 0
		return
	end
	pace(p, r, human)
	local field = fieldAt(root.Position)
	local d = S.save:Get(p)
	-- Behind a shut gate nothing counts.
	if field and (not d or not S.rules.unlocked(d, S.cfg.mazes, field.index)) then
		field = nil
	end
	r.field = field
	local safe = field == nil
	if field then
		r.last = os.clock()
		local c, row = S.rules.cell(field.maze, inside(field, root.Position))
		safe = field.maze.cells[row][c] == "s" or field.maze.cells[row][c] == "d"
	end
	r.safe = safe
	if safe then
		bank(p, r, root)
	else
		pick(p, r, root)
	end
	p:SetAttribute("Hunted", hunted(p) or nil)
	if slow and S.cfg.lead then
		guide(p)
	end
end
-- For tests and custom code.
function S:List(): { any }
	local out = {}
	for _, h in hunters do
		table.insert(out, { area = h.field.area, name = h.kind.name, state = h.state, at = outside(h.field, h.x, h.z), target = h.target })
	end
	return out
end
function S:Things(): { any }
	local out = {}
	for _, item in loot do
		if item.spot then
			table.insert(out, { area = item.field.area, at = item.at })
		end
	end
	return out
end
function S:Safe(area: string): { Vector3 }
	local out = {}
	for _, f in fields do
		for _, spot in if f.area == area then f.safe else {} do
			table.insert(out, outside(f, f.maze.xs[spot.c], f.maze.zs[spot.r]))
		end
	end
	return out
end
-- Where one stands in front of the door of a maze.
function S:Door(area: string): Vector3?
	for _, f in fields do
		if f.area == area then
			return f.door
		end
	end
	return nil
end
-- The way on foot between two places of a maze, as points.
function S:Way(area: string, from: Vector3, to: Vector3): { Vector3 }
	for _, f in fields do
		if f.area == area then
			local c, r = S.rules.cell(f.maze, inside(f, from))
			local tc, tr = S.rules.cell(f.maze, inside(f, to))
			local out = {}
			for _, step in S.rules.way(f.maze, c, r, tc, tr, true) or {} do
				table.insert(out, outside(f, f.maze.xs[step.c], f.maze.zs[step.r]))
			end
			return out
		end
	end
	return {}
end

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["npc/hunter"]
	S.save = ctx.systems["core/save"]
	S.turns = ctx.systems["core/turns"]
	S.money = ctx.systems["economy/currency"]
	S.net = ctx.systems["core/net"]
	local signal = ctx.shared["core/signal"]
	for _, name in { "Spotted", "Caught", "Lost", "Escaped", "Took", "Banked", "Record", "Opened", "Geared", "Danger" } do
		S[name] = signal.new()
	end
	local site = ctx.world and ctx.world.site
	assert(site, "A hunt needs an open world with areas")
	local map = workspace:WaitForChild("Map")
	local rooms: { [string]: any } = {}
	for _, r in ctx.world.rooms do
		rooms[r.id] = r
		if r.area and r.area.opens == "Gear" then
			shop = map:WaitForChild(r.id):WaitForChild("Opens") :: BasePart
		end
	end
	local folder = Instance.new("Folder")
	folder.Name = "Hunters"
	local ground = Instance.new("Folder")
	ground.Name = "Loot"
	for i, plan in cfg.mazes do
		local room = assert(rooms[plan.area], "No area for the maze " .. plan.area)
		local a = room.area
		local maze = S.rules.maze(assert(a.maze, "No maze on " .. plan.area).rows)
		local turn = math.rad(a.turn * 90)
		local field: any = {
			index = i,
			area = plan.area,
			name = room.sign or room.id,
			maze = maze,
			kind = plan.hunter,
			value = plan.value,
			x = room.x * site.step,
			z = room.z * site.step,
			y = a.height + 0.3,
			cos = math.round(math.cos(turn)),
			sin = math.round(math.sin(turn)),
			spots = S.rules.list(maze, "o"),
			safe = S.rules.list(maze, "s"),
			homes = S.rules.list(maze, "h"),
			floor = {},
		}
		for _, letter in { ".", "o", "h" } do
			for _, spot in S.rules.list(maze, letter) do
				-- The gaps in thin walls are no place to stop.
				if spot.c % 2 == 0 and spot.r % 2 == 0 then
					table.insert(field.floor, spot)
				end
			end
		end
		field.door = outside(field, maze.xs[field.safe[1].c], -maze.deep / 2 - 8) + Vector3.new(0, 3, 0)
		field.entry = outside(field, maze.xs[field.safe[1].c], maze.zs[field.safe[1].r]) + Vector3.new(0, 3.3, 0)
		fields[i] = field
		for n, home in field.homes do
			local node = Instance.new("Folder")
			node.Name = "Hunter" .. (#hunters + 1)
			node:SetAttribute("Maze", i)
			node.Parent = folder
			local hunter: Hunter = {
				index = #hunters + 1,
				field = field,
				kind = plan.hunter,
				node = node,
				home = home,
				x = maze.xs[home.c],
				z = maze.zs[home.r],
				state = "rest",
				till = n,
				path = {},
				target = nil,
				seen = 0,
				begun = 0,
				goal = nil,
				blind = 0,
			}
			table.insert(hunters, hunter)
			show(hunter)
		end
		for n = 1, math.max(3, math.floor(#field.spots * 0.6)) do
			local node = Instance.new("Folder")
			node.Name = `Item{i}_{n}`
			node:SetAttribute("Maze", i)
			node.Parent = ground
			local item = { field = field, node = node, spot = nil, at = Vector3.zero, till = 0 }
			table.insert(loot, item)
			lay(item)
		end
	end
	folder.Parent = workspace
	ground.Parent = workspace
	S.net:Bind("sprint", {}, function(p: Player)
		return S:Sprint(p)
	end)
	S.net:Bind("gear", { key = { kind = "string", max = 12 } }, function(p: Player, data: any)
		return S:Buy(p, data.key)
	end)
	S.save.Ready:Connect(function(p)
		publish(p)
		carry(p)
	end)
	Players.PlayerRemoving:Connect(function(p)
		runners[p] = nil
		for _, h in hunters do
			h.target = if h.target == p then nil else h.target
		end
	end)
end
function S:Start()
	local n, last = 0, os.clock()
	while true do
		task.wait(0.1)
		local now = os.clock()
		local dt = math.min(0.3, now - last)
		last = now
		n += 1
		for _, p in Players:GetPlayers() do
			beat(p, n % 5 == 0)
		end
		for _, h in hunters do
			think(h, dt)
		end
		for _, item in loot do
			if not item.spot and now >= item.till then
				lay(item)
			end
		end
	end
end
return S
