--!strict
-- Rules of a fight against enemies: who may be fought, what a hit does, how an
-- enemy moves and announces an attack. Plain numbers on the ground, no Roblox.
local M = {}
export type Shape = {
	kind: string, -- "disc" or "lane"
	x: number,
	z: number,
	size: number, -- radius, or half the width of a lane
	dx: number,
	dz: number,
	long: number,
}
export type Style = { reach: number, wide: number, pace: number, power: number, many: number, push: number }

-- How the three ways to fight differ. `wide` is the lowest dot product with the
-- view that still counts, -1 hits all around.
M.styles = {
	blade = { reach = 10, wide = 0.1, pace = 0.42, power = 1, many = 3, push = 3 },
	heavy = { reach = 11, wide = -1, pace = 0.8, power = 1.65, many = 6, push = 7 },
	ranged = { reach = 38, wide = 0.35, pace = 0.5, power = 0.85, many = 1, push = 1.5 },
} :: { [string]: Style }
-- The strong move, once in a while.
M.specials = {
	blade = { reach = 15, wide = -1, pace = 0.7, power = 3, many = 12, push = 8 },
	heavy = { reach = 19, wide = -1, pace = 0.9, power = 3.2, many = 12, push = 12 },
	ranged = { reach = 44, wide = -0.2, pace = 0.7, power = 1.7, many = 5, push = 3 },
} :: { [string]: Style }
M.combo = 1.3

-- Models are drawn once and their limbs are ranges of parts: "ArmR 12-18 1,3,0;…"
export type Limb = { name: string, from: number, to: number, x: number, y: number, z: number }
function M.limbs(text: string): { Limb }
	local out = {}
	for part in text:gmatch("[^;]+") do
		local name, from, to, x, y, z = part:match("^%s*(%a+) (%d+)%-(%d+) ([%d%.%-]+),([%d%.%-]+),([%d%.%-]+)$")
		assert(name, "Bad limb " .. part)
		table.insert(out, {
			name = name :: string,
			from = tonumber(from) :: number,
			to = tonumber(to) :: number,
			x = tonumber(x) :: number,
			y = tonumber(y) :: number,
			z = tonumber(z) :: number,
		})
	end
	return out
end

-- Progress ----------------------------------------------------------------
function M.count(d: any, name: string): number
	return d.foes and d.foes[name] or 0
end
-- The first kind somebody still has to beat often enough, and what is open.
function M.stage(d: any, kinds: { any }): number
	for i, kind in kinds do
		if M.count(d, kind.name) < kind.need then
			return i
		end
	end
	return #kinds
end
function M.open(d: any, kinds: { any }, area: string): boolean
	local stage = M.stage(d, kinds)
	for i = 1, stage do
		if kinds[i].area == area then
			return true
		end
	end
	return false
end

-- Hitting -----------------------------------------------------------------
function M.damage(power: number, style: Style, class: number, level: number, perLevel: number, chain: number): number
	local strong = if chain > 0 and chain % 3 == 0 then 1.6 else 1
	return math.max(1, math.floor(power * style.power * class * (1 + perLevel * (level - 1)) * strong + 0.5))
end
-- Who is hit: the nearest ones in front. The nearest within reach always counts,
-- so nobody misses because the view was a little off.
export type Mark = { index: number, x: number, z: number, size: number }
function M.struck(x: number, z: number, lx: number, lz: number, style: Style, marks: { Mark }): { number }
	type Near = { index: number, far: number, dot: number }
	local near: { Near } = {}
	for _, m in marks do
		local dx, dz = m.x - x, m.z - z
		local far = math.sqrt(dx * dx + dz * dz)
		if far - m.size <= style.reach then
			local dot = if far < 0.5 + m.size then 1 else (dx * lx + dz * lz) / far
			table.insert(near, { index = m.index, far = far - m.size, dot = dot })
		end
	end
	table.sort(near, function(a: Near, b: Near)
		return if a.far == b.far then a.index < b.index else a.far < b.far
	end)
	local out = {}
	for i, n in near do
		if #out < style.many and (n.dot >= style.wide or i == 1) then
			table.insert(out, n.index)
		end
	end
	return out
end

-- Attacks -----------------------------------------------------------------
function M.inside(shape: Shape, x: number, z: number, slack: number): boolean
	local dx, dz = x - shape.x, z - shape.z
	if shape.kind == "disc" then
		return dx * dx + dz * dz <= math.max(0, shape.size - slack) ^ 2
	end
	local along = dx * shape.dx + dz * shape.dz
	local aside = math.abs(dx * shape.dz - dz * shape.dx)
	return along >= -1 and along <= shape.long and aside <= shape.size - slack
end
local function disc(x: number, z: number, size: number): Shape
	return { kind = "disc", x = x, z = z, size = size, dx = 0, dz = 1, long = 0 }
end
local function lane(x: number, z: number, dx: number, dz: number, long: number, size: number): Shape
	return { kind = "lane", x = x, z = z, size = size, dx = dx, dz = dz, long = long }
end
-- The marked ground of an attack. `bulk` is the radius of the enemy itself.
function M.attack(move: string, x: number, z: number, tx: number, tz: number, bulk: number, roll: () -> number): { Shape }
	local dx, dz = tx - x, tz - z
	local far = math.max(0.01, math.sqrt(dx * dx + dz * dz))
	dx, dz = dx / far, dz / far
	if move == "leap" then
		return { disc(tx, tz, 4.5 + bulk * 0.7) }
	elseif move == "slam" then
		return { disc(x, z, 7 + bulk * 1.9) }
	elseif move == "spit" then
		return { lane(x, z, dx, dz, 34, 2.4 + bulk * 0.4) }
	elseif move == "charge" then
		return { lane(x, z, dx, dz, math.min(far + 9, 34), 2.6 + bulk * 0.8) }
	elseif move == "rain" then
		local out = { disc(tx, tz, 7) }
		for i = 1, 5 do
			local a = (i + roll() * 0.6) * math.pi * 2 / 5
			local r = 13 + roll() * 8
			table.insert(out, disc(tx + math.sin(a) * r, tz + math.cos(a) * r, 6))
		end
		return out
	end
	-- star: lanes in all directions, the gaps between them are safe.
	local out = {}
	local first = math.atan2(dx, dz)
	for i = 0, 5 do
		local a = first + i * math.pi / 3
		table.insert(out, lane(x, z, math.sin(a), math.cos(a), 52, 3.4 + bulk * 0.2))
	end
	return out
end
-- What a boss can do grows while it loses strength.
local phases = { { "slam", "charge" }, { "rain", "charge", "slam" }, { "star", "rain", "charge", "slam" } }
function M.phase(share: number): number
	return if share > 0.66 then 1 elseif share > 0.33 then 2 else 3
end
function M.move(kind: any, share: number, turn: number): string
	if not kind.boss then
		return kind.attack
	end
	local list = phases[M.phase(share)]
	return list[(turn - 1) % #list + 1]
end
function M.warning(kind: any, share: number): number
	return if kind.boss then 1.55 - M.phase(share) * 0.15 else 0.95
end

-- Moving ------------------------------------------------------------------
export type Field = { x: number, z: number, w: number, d: number, stones: { { x: number, z: number, r: number } } }
-- Keeps a body on its field and out of what stands there.
function M.settle(field: Field, x: number, z: number, bulk: number): (number, number)
	for _, s in field.stones do
		local dx, dz = x - s.x, z - s.z
		local far = math.sqrt(dx * dx + dz * dz)
		local least = s.r + bulk
		if far < least then
			if far < 0.01 then
				dx, dz, far = 1, 0, 1
			end
			x, z = s.x + dx / far * least, s.z + dz / far * least
		end
	end
	local w, d = math.max(1, field.w - bulk - 2), math.max(1, field.d - bulk - 2)
	return math.clamp(x, field.x - w, field.x + w), math.clamp(z, field.z - d, field.z + d)
end
-- One step towards a point. A stone in between is walked around on the side
-- that is shorter.
function M.step(field: Field, x: number, z: number, tx: number, tz: number, bulk: number, way: number): (number, number)
	local dx, dz = tx - x, tz - z
	local far = math.sqrt(dx * dx + dz * dz)
	if far < 0.05 then
		return x, z
	end
	dx, dz = dx / far, dz / far
	for _, s in field.stones do
		local ox, oz = s.x - x, s.z - z
		local along = ox * dx + oz * dz
		local aside = ox * dz - oz * dx
		local need = s.r + bulk + 0.6
		if along > 0 and along < math.min(far, need + way + 3) and math.abs(aside) < need then
			local side = if aside > 0 then -1 else 1
			local out = 1 - math.clamp((along - need) / 4, 0, 1)
			local nx, nz = dx + side * dz * (0.6 + out * 2), dz - side * dx * (0.6 + out * 2)
			local n = math.sqrt(nx * nx + nz * nz)
			dx, dz = nx / n, nz / n
			break
		end
	end
	local go = math.min(way, far)
	return M.settle(field, x + dx * go, z + dz * go, bulk)
end
-- Where enemies live: spread over the back of a field, away from the entrance.
function M.homes(field: Field, n: number, bulk: number, ox: number, oz: number): { { x: number, z: number } }
	local out = {}
	for i = 1, n do
		local a = i * 2.39996
		local r = math.sqrt((i - 0.3) / n) * 0.68
		local x = field.x - ox * field.w * 0.22 + math.sin(a) * field.w * r
		local z = field.z - oz * field.d * 0.22 + math.cos(a) * field.d * r
		if n == 1 then
			x, z = field.x - ox * field.w * 0.25, field.z - oz * field.d * 0.25
		end
		x, z = M.settle(field, x, z, bulk + 1)
		table.insert(out, { x = x, z = z })
	end
	return out
end

-- Rewards -----------------------------------------------------------------
-- A boss comes back stronger and richer each time it was beaten.
function M.health(kind: any, stars: number, people: number): number
	local group = if kind.boss then 1 + 0.6 * math.max(0, people - 1) else 1
	return math.floor(kind.health * 1.3 ^ stars * group + 0.5)
end
function M.coins(kind: any, stars: number): number
	return math.floor(kind.coins * 1.6 ^ stars + 0.5)
end
function M.goal(s: any): (string, string, string)
	local kind = s.kind
	if s.weapon and s.coins >= s.weapon.price then
		return `Buy the {s.weapon.name}`, `It hits with {s.weapon.power} instead of {s.power}`, "shop"
	elseif kind.boss then
		if s.down then
			return `{kind.name} is back in {math.max(1, math.ceil(s.down))} seconds`, "Earn coins for a better weapon until then", "grind"
		elseif s.stars > 0 then
			return `Beat {kind.name} with {s.stars} {if s.stars == 1 then "star" else "stars"}`, "It is stronger now and pays more", "boss"
		end
		return `Beat {kind.name}`, "Leave the marked ground before it strikes", "boss"
	end
	return `Defeat {kind.need} {kind.many} ({s.have}/{kind.need})`,
		if s.have == 0 then "Tap or click to strike, step off the marked ground" else `Then the way to {s.next} opens`,
		"foe"
end
return M
