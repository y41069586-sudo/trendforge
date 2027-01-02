--!strict
-- Enemies live on their fields and only there. This side owns positions, health,
-- hits and rewards. Clients draw the bodies from the attributes of Workspace.Foes.
local Players = game:GetService("Players")
local S = {} :: any
type Foe = {
	index: number,
	kind: any,
	node: Folder,
	field: any,
	home: { x: number, z: number },
	x: number,
	z: number,
	state: string,
	till: number,
	ready: number,
	hp: number,
	max: number,
	turn: number,
	target: Player?,
	shapes: { any },
	move: string,
	aim: Vector3?,
	hurt: { [Player]: number },
	quiet: number,
}
local foes: { Foe } = {}
type Fighter = { health: number, ready: number, special: number, chain: number, last: number, hit: number, safe: number, told: number, met: { [string]: number } }
local fighters: { [Player]: Fighter } = {}
local fields: { [string]: any } = {}
local shop: BasePart? = nil
local dice = Random.new()
local function roll(): number
	return dice:NextNumber()
end

local function body(p: Player): (BasePart?, Humanoid?)
	local character = p.Character
	local human = character and character:FindFirstChildOfClass("Humanoid")
	local root = character and character:FindFirstChild("HumanoidRootPart")
	if human and human.Health > 0 and root and root:IsA("BasePart") then
		return root, human
	end
	return nil, nil
end
local function fighter(p: Player): Fighter
	local f = fighters[p]
	if not f then
		f = { health = 0, ready = 0, special = 0, chain = 0, last = 0, hit = 0, safe = 0, told = 0, met = {} }
		fighters[p] = f
	end
	return f
end
local function fieldAt(at: Vector3): any
	for _, f in fields do
		if math.abs(at.X - f.x) <= f.w and math.abs(at.Z - f.z) <= f.d and at.Y > f.y - 4 and at.Y < f.y + 26 then
			return f
		end
	end
	return nil
end
local function classOf(d: any): any
	return S.cfg.classes[math.clamp(d.class or 1, 1, #S.cfg.classes)]
end
local function weaponOf(d: any): (any, any)
	local at = math.clamp(d.arm or 1, 1, #S.cfg.weapons)
	return S.cfg.weapons[at], S.cfg.weapons[at + 1]
end
local function titled(weapon: any, class: any): string
	return `{weapon.name} {class.weapon}`
end
local function publish(p: Player)
	local d = S.save:Get(p)
	if not d then
		return
	end
	local class = classOf(d)
	p:SetAttribute("Arm", math.clamp(d.arm or 1, 1, #S.cfg.weapons))
	p:SetAttribute("Class", math.clamp(d.class or 1, 1, #S.cfg.classes))
	p:SetAttribute("Rung", S.rules.stage(d, S.cfg.kinds))
	p:SetAttribute("Style", class.style)
	for area in fields do
		p:SetAttribute("Open_" .. area, S.rules.open(d, S.cfg.kinds, area))
	end
end
-- The weapon in the hand, for everybody to see.
local function arm(p: Player)
	local character = p.Character
	local d = S.save:Get(p)
	local hand = character and (character:FindFirstChild("RightHand") or character:FindFirstChild("Right Arm"))
	if not character or not d or not hand or not hand:IsA("BasePart") then
		return
	end
	local class = classOf(d)
	local name = class.model .. math.clamp(d.arm or 1, 1, #S.cfg.weapons)
	local old = character:FindFirstChild("Weapon")
	if old then
		if old:GetAttribute("Name") == name then
			return
		end
		old:Destroy()
	end
	local model = S.models:Make(name, { loose = true, plain = true })
	model.Name = "Weapon"
	model:SetAttribute("Name", name)
	local root = model.PrimaryPart :: BasePart
	-- The grip lies in the fist, the blade points forward and up.
	model:PivotTo(hand.CFrame * CFrame.new(0, -0.15, 0) * CFrame.Angles(math.rad(-62), 0, 0))
	local weld = Instance.new("WeldConstraint")
	weld.Part0 = hand
	weld.Part1 = root
	weld.Parent = root
	for _, part in model:GetDescendants() do
		if part:IsA("BasePart") then
			part.Anchored = false
		end
	end
	model.Parent = character
end
local function level(p: Player): number
	return tonumber(p:GetAttribute("Level")) or 1
end

-- Enemies -----------------------------------------------------------------
local function show(f: Foe)
	local node = f.node
	node:SetAttribute("At", Vector3.new(f.x, f.field.y, f.z))
	node:SetAttribute("State", f.state)
	node:SetAttribute("Health", math.max(0, f.hp) / f.max)
end
local function stars(f: Foe): number
	return (f.node:GetAttribute("Stars") :: number?) or 0
end
-- Who stands on which field, looked up once per beat.
local crowd: { [any]: { Player } } = {}
local function gather()
	table.clear(crowd)
	for _, p in Players:GetPlayers() do
		local root = body(p)
		local field = root and fieldAt(root.Position)
		if field then
			crowd[field] = crowd[field] or {}
			table.insert(crowd[field], p)
		end
	end
end
local function wake(f: Foe)
	f.x, f.z = f.home.x, f.home.z
	f.state, f.target, f.shapes, f.hurt = "rest", nil, {}, {}
	f.max = S.rules.health(f.kind, stars(f), #(crowd[f.field] or {}))
	f.hp = f.max
	f.turn = 1
	f.ready = os.clock() + 1
	show(f)
end
-- Marked ground, for as long as there is time to leave it.
local function announce(f: Foe, seconds: number)
	S.net:Send("all", "warn", {
		foe = f.index,
		seconds = seconds,
		move = f.move,
		y = f.field.y,
		shapes = f.shapes,
	})
end
-- They all get faster and stronger, or calmer again: at night, in a storm.
function S:Rage(factor: number)
	S.rage = math.clamp(factor, 0.5, 2)
end
-- Nobody touches a player for a while, for example during a scene.
function S:Spare(p: Player, seconds: number)
	local me = fighter(p)
	me.safe = math.max(me.safe, os.clock() + seconds)
end
function S:Hurt(p: Player, amount: number, by: string)
	local root, human = body(p)
	local me = fighter(p)
	local t = os.clock()
	if not root or not human or t < me.safe then
		return
	end
	me.hit = t
	me.safe = t + 0.5
	local left = human.Health - amount
	if left > 0 then
		human.Health = left
		S.Hit:Fire(p, amount, by)
		return
	end
	-- Nobody dies. One stands in front of the field again and can go on.
	human.Health = human.MaxHealth
	me.safe = t + 3
	me.chain = 0
	local field = fieldAt(root.Position)
	if field then
		root.CFrame = CFrame.lookAt(field.entry, Vector3.new(field.x, field.entry.Y, field.z))
	end
	for _, f in foes do
		if f.target == p then
			f.target = nil
		end
	end
	S.Fell:Fire(p, by)
end
local function strike(f: Foe)
	for _, shape in f.shapes do
		for _, p in Players:GetPlayers() do
			local root = body(p)
			if
				root
				and math.abs(root.Position.Y - f.field.y) < 9
				and fieldAt(root.Position) == f.field
				and S.rules.inside(shape, root.Position.X, root.Position.Z, 0.7)
			then
				S:Hurt(p, f.kind.power * (S.rage or 1), f.kind.name)
			end
		end
	end
	-- A jump or a charge ends where it was aimed at.
	local s = f.shapes[1]
	if f.move == "leap" then
		f.x, f.z = S.rules.settle(f.field, s.x, s.z, f.kind.size)
	elseif f.move == "charge" then
		f.x, f.z = S.rules.settle(f.field, s.x + s.dx * (s.long - 3), s.z + s.dz * (s.long - 3), f.kind.size)
	end
	if f.kind.boss then
		S.Slam:Fire(Vector3.new(f.x, f.field.y, f.z))
	end
	f.shapes = {}
end
local function pays(f: Foe)
	local kind, star = f.kind, stars(f)
	for p, share in f.hurt do
		-- Everybody who helped gets all of it, a single scratch is no help.
		if p.Parent == Players and share >= f.max * 0.04 then
			local before, after = 0, 0
			local name: string = kind.name
			S.save:Update(p, function(d)
				before = S.rules.stage(d, S.cfg.kinds)
				d.foes = d.foes or {}
				local had: number = d.foes[name] or 0
				d.foes[name] = had + 1
				after = S.rules.stage(d, S.cfg.kinds)
				return true
			end)
			S.money:Earn(p, "Coins", S.rules.coins(kind, star))
			S.Defeated:Fire(p, kind.name, Vector3.new(f.x, f.field.y + 3, f.z), S.rules.coins(kind, star), kind.boss == true)
			if kind.boss then
				S.Beaten:Fire(p, kind.name, star + 1)
			end
			publish(p)
			if after > before then
				local new = ""
				for _, class in S.cfg.classes do
					new = if class.from == after then class.name else new
				end
				S.Opened:Fire(p, S.cfg.kinds[after].area, S.cfg.kinds[after].name, new)
			end
		end
	end
end
local function harm(f: Foe, p: Player?, amount: number, px: number, pz: number, push: number, stun: number)
	if f.state == "down" then
		return
	end
	local t = os.clock()
	f.hp -= amount
	f.quiet = t
	if p then
		f.hurt[p] = (f.hurt[p] or 0) + amount
		f.target = f.target or p
	end
	if f.hp <= 0 then
		f.state = "down"
		f.shapes = {}
		f.till = t + (if f.kind.boss then S.cfg.bossBack else S.cfg.back)
		show(f)
		pays(f)
		if f.kind.boss then
			f.node:SetAttribute("Stars", math.min(S.cfg.stars, stars(f) + 1))
			f.node:SetAttribute("Back", workspace:GetServerTimeNow() + S.cfg.bossBack)
		end
		return
	end
	local before = S.rules.phase((f.hp + amount) / f.max)
	if f.kind.boss and S.rules.phase(f.hp / f.max) > before then
		for q in f.hurt do
			if q.Parent == Players then
				S.Raged:Fire(q, f.kind.name, S.rules.phase(f.hp / f.max), Vector3.new(f.x, f.field.y, f.z))
			end
		end
	end
	-- Hits throw enemies back and interrupt them. A boss goes on.
	if not f.kind.boss then
		f.x, f.z = S.rules.settle(f.field, f.x + px * push, f.z + pz * push, f.kind.size)
		if f.state ~= "warn" or stun > 0 or push >= 6 then
			f.state = "hurt"
			f.shapes = {}
			f.till = t + math.max(0.32, stun)
		end
	end
	show(f)
end
local function choose(f: Foe): (Player?, number)
	local best: Player?, least = nil, math.huge
	for _, p in crowd[f.field] or {} do
		local root = body(p)
		local d = root and S.save:Get(p)
		if root and d and os.clock() >= fighter(p).safe - 0.5 and S.rules.open(d, S.cfg.kinds, f.kind.area) then
			local far = math.sqrt((root.Position.X - f.x) ^ 2 + (root.Position.Z - f.z) ^ 2)
			-- Whoever it hunts already seems closer, so it does not jump between two.
			local felt = far - (if f.target == p then 6 else 0)
			if felt < least and far <= (if f.kind.boss then 400 else S.cfg.sight + (if f.target == p then 14 else 0)) then
				best, least = p, felt
			end
		end
	end
	return best, least
end
-- At most two attacks at once are meant for the same player.
local function crowded(p: Player): boolean
	local n = 0
	for _, f in foes do
		n += if f.state == "warn" and f.target == p then 1 else 0
	end
	return n >= 2
end
local function think(f: Foe, dt: number)
	local t = os.clock()
	local kind = f.kind
	if f.state == "down" then
		if t >= f.till then
			wake(f)
		end
		return
	elseif f.state == "warn" then
		if t >= f.till then
			f.state, f.till = "recover", t + (if kind.boss then 1.1 else 0.8)
			strike(f)
			show(f)
		end
		return
	elseif f.state == "recover" or f.state == "hurt" then
		if t >= f.till then
			f.state = "walk"
		end
		return
	end
	if f.state == "rest" and not crowd[f.field] and f.hp >= f.max and not kind.boss then
		return
	end
	local p = choose(f)
	f.target = p
	if not p then
		if f.state ~= "rest" then
			f.x, f.z = S.rules.step(f.field, f.x, f.z, f.home.x, f.home.z, kind.size, kind.speed * dt)
			if math.abs(f.x - f.home.x) + math.abs(f.z - f.home.z) < 1 then
				f.state = "rest"
			end
			show(f)
		elseif f.hp < f.max and t - f.quiet > 6 then
			-- Nobody there: it is as strong again as before.
			f.hp = f.max
			f.hurt = {}
			show(f)
		elseif kind.boss and stars(f) > 0 and t - f.quiet > S.cfg.forget then
			f.node:SetAttribute("Stars", 0)
			wake(f)
		end
		return
	end
	local root = body(p)
	if not root then
		return
	end
	if kind.boss then
		-- The first time in a while that these two see each other.
		local met = fighter(p).met
		if t - (met[kind.name] or -1e9) > 240 then
			S.Met:Fire(p, kind.name, Vector3.new(f.x, f.field.y, f.z))
		end
		met[kind.name] = t
	end
	local px, pz = root.Position.X, root.Position.Z
	local far = math.sqrt((px - f.x) ^ 2 + (pz - f.z) ^ 2)
	local share = f.hp / f.max
	local move = S.rules.move(kind, share, f.turn)
	local near = kind.size + (if move == "spit" then 24 elseif move == "leap" or move == "charge" then 13 elseif move == "rain" or move == "star" then 60 else 5)
	if far <= near and t >= f.ready and not crowded(p) then
		local seconds = S.rules.warning(kind, share)
		f.state, f.till, f.move = "warn", t + seconds, move
		f.turn += 1
		f.ready = t + seconds + (if kind.boss then 2.4 - S.rules.phase(share) * 0.4 else kind.pause)
		f.shapes = S.rules.attack(move, f.x, f.z, px, pz, kind.size, roll)
		f.node:SetAttribute("Aim", Vector3.new(px, f.field.y, pz))
		show(f)
		announce(f, seconds)
		return
	end
	f.state = "walk"
	if far > kind.size + 3.4 then
		-- They come from different sides instead of standing in one spot.
		local a = f.index * 2.4
		local ring = if kind.boss then 0 else 3
		f.x, f.z = S.rules.step(f.field, f.x, f.z, px + math.sin(a) * ring, pz + math.cos(a) * ring, kind.size, kind.speed * (S.rage or 1) * dt)
		-- And keep apart from each other.
		for _, o in foes do
			if o ~= f and o.field == f.field and o.state ~= "down" then
				local dx, dz = f.x - o.x, f.z - o.z
				local gap = math.sqrt(dx * dx + dz * dz)
				local least = f.kind.size + o.kind.size
				if gap < least and gap > 0.01 then
					f.x, f.z = S.rules.settle(f.field, f.x + dx / gap * (least - gap) * 0.5, f.z + dz / gap * (least - gap) * 0.5, kind.size)
				end
			end
		end
	end
	f.node:SetAttribute("Aim", Vector3.new(px, f.field.y, pz))
	show(f)
end

-- Players -----------------------------------------------------------------
local function swing(p: Player, special: boolean): boolean
	local root, human = body(p)
	local d = S.save:Get(p)
	local me = fighter(p)
	local t = os.clock()
	if not root or not human or not d or human.SeatPart or t < (if special then me.special else me.ready) then
		return false
	end
	local class = classOf(d)
	local style = if special then S.rules.specials[class.style] else S.rules.styles[class.style]
	me.ready = t + style.pace
	if special then
		me.special = t + S.cfg.rest
		p:SetAttribute("SpecialAt", workspace:GetServerTimeNow() + S.cfg.rest)
	end
	me.chain = if t - me.last <= S.rules.combo then me.chain + 1 else 1
	me.last = t
	if S.motion then
		S.motion:Play(p, if special then "whirl" else if class.style == "heavy" then "smash" elseif class.style == "ranged" then "aim" elseif me.chain % 3 == 0 then "smash" elseif me.chain % 3 == 2 then "slashback" else "slash")
	end
	local at, look = root.Position, root.CFrame.LookVector
	local field = fieldAt(at)
	local marks, shut = {}, false
	for i, f in foes do
		if f.state ~= "down" and f.field == field and math.abs(at.Y - f.field.y) < 12 + f.kind.size * 2 then
			if S.rules.open(d, S.cfg.kinds, f.kind.area) then
				table.insert(marks, { index = i, x = f.x, z = f.z, size = f.kind.size })
			else
				shut = true
			end
		end
	end
	local weapon = weaponOf(d)
	local factor = 1
	for _, more in S.Factors do
		factor *= more(p)
	end
	local amount = S.rules.damage(weapon.power, style, class.power * factor, level(p), S.cfg.perLevel, if special then 0 else me.chain)
	local list = {}
	for _, i in S.rules.struck(at.X, at.Z, look.X, look.Z, style, marks) do
		local f = foes[i]
		local dx, dz = f.x - at.X, f.z - at.Z
		local n = math.max(0.01, math.sqrt(dx * dx + dz * dz))
		table.insert(list, { foe = i, at = Vector3.new(f.x, f.field.y, f.z) })
		harm(f, p, amount, dx / n, dz / n, style.push * (if me.chain % 3 == 0 then 1.8 else 1), if special and class.style == "heavy" then 1.6 else 0)
	end
	S.net:Send("all", "swing", {
		who = p.UserId,
		hits = list,
		amount = amount,
		strong = special or me.chain % 3 == 0,
		special = special,
		style = class.style,
	})
	if #list == 0 and shut and t - me.told > 3 then
		me.told = t
		local kind = S.cfg.kinds[S.rules.stage(d, S.cfg.kinds)]
		S.Shut:Fire(p, kind.need - S.rules.count(d, kind.name), kind.many)
	end
	return true
end
local function heal(p: Player, dt: number)
	local root, human = body(p)
	local d = S.save:Get(p)
	if not root or not human or not d then
		return
	end
	-- Whatever else hurts, nobody heals in the middle of it.
	local me = fighter(p)
	if human.Health < me.health - 0.01 then
		me.hit = math.max(me.hit, os.clock())
	end
	me.health = human.Health
	local most = S.cfg.health * classOf(d).health
	if human.MaxHealth ~= most then
		local share = human.Health / human.MaxHealth
		human.MaxHealth = most
		human.Health = most * share
	end
	if os.clock() - me.hit > 3.5 and human.Health < human.MaxHealth then
		human.Health = math.min(human.MaxHealth, human.Health + human.MaxHealth * 0.14 * dt)
	end
end
local function guide(p: Player)
	local d = S.save:Get(p)
	local root = body(p)
	if not d or not root then
		return
	end
	if S.cfg.share and not S.turns:Speaks(p, "foes", { here = fieldAt(root.Position) ~= nil, last = fighter(p).last, wait = S.cfg.turn }) then
		return
	end
	local stage = S.rules.stage(d, S.cfg.kinds)
	local kind = S.cfg.kinds[stage]
	local weapon, next_ = weaponOf(d)
	local class = classOf(d)
	local field = fields[kind.area]
	local best: Foe?, least = nil, math.huge
	local boss: Foe? = nil
	for _, f in foes do
		if f.kind == kind then
			boss = if kind.boss then f else boss
			local far = (Vector3.new(f.x, f.field.y, f.z) - root.Position).Magnitude
			if f.state ~= "down" and far < least then
				best, least = f, far
			end
		end
	end
	local back = if boss and boss.state == "down" then boss.till - os.clock() else nil
	local after = S.cfg.kinds[stage + 1]
	local title, hint, kindOf = S.rules.goal({
		kind = kind,
		have = S.rules.count(d, kind.name),
		next = if after then fields[after.area].name else "",
		weapon = next_ and { name = titled(next_, class), price = next_.price, power = next_.power },
		power = weapon.power,
		coins = p:GetAttribute("Coins") or 0,
		stars = if boss then stars(boss) else 0,
		down = back,
	})
	local goal: Vector3? = nil
	if kindOf == "shop" then
		goal = shop and shop.Position
	elseif kindOf == "grind" and stage > 1 then
		goal = Vector3.new(fields[S.cfg.kinds[stage - 1].area].x, field.y + 3, fields[S.cfg.kinds[stage - 1].area].z)
	elseif best and fieldAt(root.Position) == field then
		goal = Vector3.new(best.x, best.field.y + 3, best.z)
	elseif (root.Position - field.entry).Magnitude > 14 then
		goal = field.entry
	else
		goal = Vector3.new(field.x, field.y + 3, field.z)
	end
	p:SetAttribute("Objective", title)
	p:SetAttribute("Hint", hint)
	p:SetAttribute("GoalAt", goal)
end

function S:Next(p: Player): any
	local d = S.save:Get(p)
	if not d then
		return nil
	end
	local _, after = weaponOf(d)
	return after
end
function S:Upgrade(p: Player): boolean
	local d = S.save:Get(p)
	if not d then
		return false
	end
	local at = math.clamp(d.arm or 1, 1, #S.cfg.weapons)
	local offer = S.cfg.weapons[at + 1]
	if not offer then
		return false
	end
	local ok = S.money:Buy(p, "Coins", offer.price, function(draft)
		if (draft.arm or 1) ~= at then
			return false
		end
		draft.arm = at + 1
		return true
	end)
	if ok then
		publish(p)
		arm(p)
		S.Armed:Fire(p, titled(offer, classOf(S.save:Get(p))), at + 1)
	end
	return ok
end
function S:Choose(p: Player, index: number): boolean
	local class = S.cfg.classes[index]
	local d = S.save:Get(p)
	if not class or not d or S.rules.stage(d, S.cfg.kinds) < class.from or (d.class or 1) == index then
		return false
	end
	if S.save:Update(p, function(draft)
		draft.class = index
		return true
	end) then
		publish(p)
		arm(p)
		S.Became:Fire(p, class.name)
		return true
	end
	return false
end
--- Another weapon, a trap or a pet hits one of them. push is where to, in studs a second.
function S:Take(index: number, p: Player, amount: number, push: Vector3?): (boolean, boolean)
	local f = foes[index]
	local d = S.save:Get(p)
	if not f or f.state == "down" or not d or not S.rules.open(d, S.cfg.kinds, f.kind.area) then
		return false, false
	end
	local way = push or Vector3.zero
	local n = math.max(0.01, way.Magnitude)
	harm(f, p, math.max(1, math.floor(amount)), way.X / n, way.Z / n, way.Magnitude / 10, 0)
	-- The blow above may have changed it.
	return true, (f.state :: string) == "down"
end
-- For tests and custom code: every living enemy.
function S:List(): { any }
	local out = {}
	for _, f in foes do
		table.insert(out, { index = f.index, name = f.kind.name, area = f.kind.area, boss = f.kind.boss == true, state = f.state, at = Vector3.new(f.x, f.field.y, f.z), health = f.hp, max = f.max, stars = stars(f), shapes = f.shapes })
	end
	return out
end

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["npc/foes"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.turns = ctx.systems["core/turns"]
	S.net = ctx.systems["core/net"]
	S.models = ctx.systems["world/models"]
	S.motion = ctx.systems["player/motion"]
	S.Factors = {} :: { (Player) -> number }
	local signal = ctx.shared["core/signal"]
	for _, name in { "Hit", "Fell", "Slam", "Defeated", "Beaten", "Opened", "Armed", "Became", "Shut", "Raged", "Met" } do
		S[name] = signal.new()
	end
	local folder = Instance.new("Folder")
	folder.Name = "Foes"
	local map = workspace:WaitForChild("Map")
	local site = ctx.world and ctx.world.site
	assert(site, "Enemies need an open world with areas")
	local rooms: { [string]: any } = {}
	for _, r in ctx.world.rooms do
		rooms[r.id] = r
		if r.area and r.area.opens == "Weapons" then
			shop = map:WaitForChild(r.id):WaitForChild("Opens") :: BasePart
		end
	end
	local shapes = ctx.shared["world/models"]
	local out = { { 0, -1 }, { 1, 0 }, { 0, 1 }, { -1, 0 } }
	for _, kind in cfg.kinds do
		if fields[kind.area] then
			continue
		end
		local r = assert(rooms[kind.area], "No area for " .. kind.name)
		local a = r.area
		local x, z = r.x * site.step, r.z * site.step
		local o = out[a.turn + 1]
		local stones = {}
		for _, s in a.set or {} do
			-- What hangs in the air or is flat on the ground stops nobody.
			if s.y < 6 and not s.model:match("^Flat") then
				local wide = shapes.span(site.models[s.model]) * s.scale / 2
				local u, v = s.at[1], s.at[2]
				local px, pz = u, v
				-- Front is -z in the own axes of an area.
				if a.turn == 1 then
					px, pz = -v, u
				elseif a.turn == 2 then
					px, pz = -u, -v
				elseif a.turn == 3 then
					px, pz = v, -u
				end
				table.insert(stones, { x = x + px, z = z + pz, r = math.min(wide * 0.8, 9) })
			end
		end
		local deep = if a.turn % 2 == 1 then a.width / 2 else a.depth / 2
		fields[kind.area] = {
			name = r.sign or r.id,
			x = x,
			y = a.height + 0.3,
			z = z,
			w = a.width / 2,
			d = a.depth / 2,
			stones = stones,
			ox = o[1],
			oz = o[2],
			entry = Vector3.new(x + o[1] * (deep + 6), a.height + 3.6, z + o[2] * (deep + 6)),
		}
	end
	for _, kind in cfg.kinds do
		local field = fields[kind.area]
		for _, home in S.rules.homes(field, kind.count, kind.size, field.ox, field.oz) do
			local node = Instance.new("Folder")
			local index = #foes + 1
			node.Name = "Foe" .. index
			node:SetAttribute("Kind", table.find(cfg.kinds, kind))
			node:SetAttribute("Stars", 0)
			node.Parent = folder
			local foe: Foe = {
				index = index,
				kind = kind,
				node = node,
				field = field,
				home = home,
				x = home.x,
				z = home.z,
				state = "rest",
				till = 0,
				ready = 0,
				hp = 1,
				max = 1,
				turn = 1,
				target = nil,
				shapes = {},
				move = "",
				aim = nil,
				hurt = {},
				quiet = 0,
			}
			foes[index] = foe
			wake(foe)
		end
	end
	folder.Parent = workspace
	S.net:Bind("strike", { special = { kind = "boolean" } }, function(p: Player, data: any)
		return swing(p, data.special)
	end)
	S.net:Bind("arm", {}, function(p: Player)
		return S:Upgrade(p)
	end)
	S.net:Bind("class", { index = { kind = "integer", min = 1, max = 6 } }, function(p: Player, data: any)
		return S:Choose(p, data.index)
	end)
	S.save.Ready:Connect(function(p)
		publish(p)
		arm(p)
	end)
	Players.PlayerRemoving:Connect(function(p)
		fighters[p] = nil
		for _, f in foes do
			f.hurt[p] = nil
			f.target = if f.target == p then nil else f.target
		end
	end)
end
function S:Start()
	local beat, last = 0, os.clock()
	while true do
		task.wait(0.1)
		local t = os.clock()
		local dt = math.min(0.3, t - last)
		last = t
		beat += 1
		gather()
		for _, f in foes do
			think(f, dt)
		end
		for _, p in Players:GetPlayers() do
			heal(p, dt)
			if beat % 5 == 0 then
				if S.cfg.lead then
					guide(p)
				end
				arm(p)
			end
		end
	end
end
return S
