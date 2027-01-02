--!strict
-- What goes wrong when, how bad it gets and what helps. Pure numbers.
local M = {}
export type Kind = {
	id: string, name: string, spots: { string }, tool: string, way: string, hold: number, grows: number, from: number, often: number,
	lift: number, drag: number, roll: number, pitch: number, leak: number, engine: boolean, jams: string, fades: number, spreads: number, tears: string, kick: number?, bends: { string }?,
}
export type Trouble = { id: number, kind: Kind, spot: string, age: number, worst: number, held: boolean, torn: boolean }
export type State = { open: { Trouble }, count: number, wait: number, time: number, last: { string }, done: { [number]: boolean }, mended: number }

function M.new(quiet: number): State
	return { open = {}, count = 0, wait = quiet, time = 0, last = {}, done = {}, mended = 0 }
end
-- How many at once. Alone it must stay possible to fly as well.
function M.most(level: number, people: number): number
	return math.max(1, level + (if people <= 1 then -1 elseif people >= 4 then 1 else 0))
end
-- Whether somebody may stand on something until the end. One who steers and one who
-- runs have to stay free, or whatever breaks next stays broken.
function M.spares(people: number, standing: number): boolean
	return people - standing >= 2
end
-- How bad one is, 0.25 right away and 1 at its worst.
function M.bad(t: Trouble): number
	if t.held then
		return 0
	end
	return math.min(1, 0.25 + 0.75 * t.age / t.kind.grows)
end
function M.find(list: { Kind }, id: string): Kind?
	for _, k in list do
		if k.id == id then
			return k
		end
	end
	return nil
end
local function taken(s: State, spot: string): boolean
	for _, t in s.open do
		if t.spot == spot then
			return true
		end
	end
	return false
end
function M.free(s: State, kind: Kind): { string }
	local out = {}
	for _, spot in kind.spots do
		if not taken(s, spot) then
			table.insert(out, spot)
		end
	end
	return out
end
function M.open(s: State, kind: Kind, spot: string): Trouble
	s.count += 1
	local t = { id = s.count, kind = kind, spot = spot, age = 0, worst = 0, held = false, torn = false }
	table.insert(s.open, t)
	table.insert(s.last, 1, kind.id)
	s.last[3] = nil
	return t
end
-- The next one: possible at this point of the way, free, not the same again.
-- `dice` gives numbers from 0 to 1.
function M.choose(s: State, kinds: { Kind }, way: number, dice: () -> number): (Kind?, string?)
	local list, sum = {}, 0
	for _, k in kinds do
		if k.often > 0 and way >= k.from and #M.free(s, k) > 0 then
			local weight = k.often * (if s.last[1] == k.id then 0.1 elseif s.last[2] == k.id then 0.5 else 1)
			table.insert(list, { k = k, weight = weight })
			sum += weight
		end
	end
	local at = dice() * sum
	for _, row in list do
		at -= row.weight
		if at <= 0 then
			local free = M.free(s, row.k)
			return row.k, free[math.min(#free, math.floor(dice() * #free) + 1)]
		end
	end
	return nil, nil
end
export type Plan = { at: number, kind: string, spot: string, flight: number }
-- Moments that are due. Each happens once.
function M.behind(s: State, script: { Plan }, way: number)
	for i, m in script do
		if m.at < way - 1 then
			s.done[i] = true
		end
	end
end
function M.due(s: State, script: { Plan }, way: number, flight: number): { Plan }
	local out = {}
	for i, m in script do
		if not s.done[i] and way >= m.at and (m.flight == 0 or m.flight == flight) then
			s.done[i] = true
			table.insert(out, m)
		end
	end
	return out
end
export type Change = { what: string, trouble: Trouble }
-- Time passes for everything that is open.
function M.step(s: State, dt: number): { Change }
	local out: { Change } = {}
	s.time += dt
	for i = #s.open, 1, -1 do
		local t = s.open[i]
		local k = t.kind
		if t.held then
			-- Calms down while somebody holds it.
			t.age = math.max(0, t.age - dt * 2)
			t.worst = 0
			continue
		end
		local before = t.age
		t.age += dt
		if k.fades > 0 and t.age >= k.fades then
			table.remove(s.open, i)
			table.insert(out, { what = "faded", trouble = t })
		elseif t.age >= k.grows then
			if before < k.grows then
				table.insert(out, { what = "worst", trouble = t })
			end
			t.worst += dt
			if k.spreads > 0 and t.worst >= k.spreads then
				t.worst = 0
				table.insert(out, { what = "spreads", trouble = t })
			end
		end
	end
	return out
end
-- Whether it is time for a new one. Towards the end they come faster.
-- Easy (1) and hard (3) change how much comes at once and how soon.
function M.hard(cfg: any, level: any): any
	if level == 1 then
		return { level = math.max(1, cfg.level - 1), every = cfg.every * 1.5 }
	elseif level == 3 then
		return { level = cfg.level + 1, every = cfg.every * 0.7 }
	end
	return cfg
end
function M.next(s: State, dt: number, people: number, way: number, cfg: any): boolean
	s.wait -= dt
	local loud = 0
	for _, t in s.open do
		-- What somebody holds down does not count against the crew, and what nobody
		-- cares about does not keep the next one away.
		loud += if t.held or M.bad(t) >= 1 then 0 else 1
	end
	if s.wait > 0 or loud >= M.most(cfg.level, people) then
		return false
	end
	s.wait = cfg.every * (1.15 - 0.45 * math.clamp(way / 100, 0, 1))
	return true
end
-- Why somebody cannot help here, nil if they can.
function M.refuse(kind: Kind, tool: string?): string?
	if kind.tool ~= "" and kind.tool ~= tool then
		return kind.tool
	end
	return nil
end
function M.fix(s: State, id: number): Trouble?
	for i, t in s.open do
		if t.id == id then
			table.remove(s.open, i)
			s.mended += 1
			-- A moment to breathe.
			s.wait = math.max(s.wait, 1.5)
			return t
		end
	end
	return nil
end
-- What one does to the vehicle. `side` is -1 left of the middle, 1 right of it.
function M.effect(t: Trouble, side: number): any
	local bad = M.bad(t)
	local k = t.kind
	return { lift = k.lift * bad, drag = k.drag * bad, roll = k.roll * bad * side, pitch = k.pitch * bad, leak = k.leak * bad }
end
-- The one somebody should run to: bad, close, and with the tool in their hand.
function M.best(s: State, tool: string?, near: (string) -> number, elsewhere: { [number]: boolean }?): Trouble?
	local best: Trouble?, most = nil, -math.huge
	for _, t in s.open do
		if t.held or elsewhere and elsewhere[t.id] then
			continue
		end
		local worth = M.bad(t) * 40 - near(t.spot) * 0.5 + (if t.kind.tool ~= "" and t.kind.tool == tool then 14 else 0)
		-- What stops by itself can wait.
		worth -= if t.kind.fades > 0 then 30 else 0
		if worth > most then
			best, most = t, worth
		end
	end
	return best
end
return M
