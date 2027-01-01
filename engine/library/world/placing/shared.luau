--!strict
-- What fits where on a plot. The device asks it for the preview and the server
-- asks it again before anything stands, so both always say the same.
local M = {}
-- x and z are the cell of the corner, turn is 0 to 3 quarters.
export type Item = { kind: string, x: number, z: number, turn: number }
export type Kind = { key: string, wide: number, deep: number, flat: boolean, most: number, price: number }
export type Kinds = { [string]: Kind }
export type Home = { things: { [string]: Item }, has: { [string]: number }, next: number }
export type Plot = { wide: number, deep: number, most: number }

function M.new(): Home
	return { things = {}, has = {}, next = 1 }
end
--- Cells it covers, turned a quarter it lies the other way.
function M.size(kind: Kind, turn: number): (number, number)
	if turn % 2 == 1 then
		return kind.deep, kind.wide
	end
	return kind.wide, kind.deep
end
local function whole(n: any): boolean
	return type(n) == "number" and n == n and n % 1 == 0
end
--- Whether it may stand there, and if not, why. `id` is the thing that moves.
function M.fits(home: Home, kinds: Kinds, plot: Plot, item: Item, id: string?): (boolean, string?)
	local kind = kinds[item.kind]
	if not kind or not whole(item.x) or not whole(item.z) or not whole(item.turn) or item.turn < 0 or item.turn > 3 then
		return false, "unknown"
	end
	local w, d = M.size(kind, item.turn)
	if item.x < 0 or item.z < 0 or item.x + w > plot.wide or item.z + d > plot.deep then
		return false, "outside"
	end
	for key, other in home.things do
		local k = kinds[other.kind]
		-- A rug lies under a table. Two rugs or two tables do not share a place.
		if key == id or not k or k.flat ~= kind.flat then
			continue
		end
		local ow, od = M.size(k, other.turn)
		if item.x < other.x + ow and other.x < item.x + w and item.z < other.z + od and other.z < item.z + d then
			return false, "taken"
		end
	end
	return true, nil
end
local function count(home: Home, key: string?): number
	local n = 0
	for _, item in home.things do
		n += if not key or item.kind == key then 1 else 0
	end
	return n
end
M.count = count
function M.give(home: Home, kinds: Kinds, key: string, n: number): boolean
	local kind = kinds[key]
	if not kind or not whole(n) or n < 1 then
		return false
	end
	if (home.has[key] or 0) + count(home, key) + n > kind.most then
		return false
	end
	home.has[key] = (home.has[key] or 0) + n
	return true
end
--- Out of the box and onto the plot. Returns its id, or nil and why not.
function M.place(home: Home, kinds: Kinds, plot: Plot, item: Item): (string?, string?)
	if (home.has[item.kind] or 0) < 1 then
		return nil, "none"
	end
	if count(home) >= plot.most then
		return nil, "full"
	end
	local ok, why = M.fits(home, kinds, plot, item)
	if not ok then
		return nil, why
	end
	local id = tostring(home.next)
	home.next += 1
	home.has[item.kind] -= 1
	if home.has[item.kind] == 0 then
		home.has[item.kind] = nil :: any
	end
	home.things[id] = { kind = item.kind, x = item.x, z = item.z, turn = item.turn }
	return id, nil
end
function M.move(home: Home, kinds: Kinds, plot: Plot, id: string, x: number, z: number, turn: number): (boolean, string?)
	local old = home.things[id]
	if not old then
		return false, "unknown"
	end
	local item = { kind = old.kind, x = x, z = z, turn = turn }
	local ok, why = M.fits(home, kinds, plot, item, id)
	if ok then
		home.things[id] = item
	end
	return ok, why
end
--- Back into the box. Nothing anybody owns is ever lost.
function M.take(home: Home, id: string): boolean
	local item = home.things[id]
	if not item then
		return false
	end
	home.things[id] = nil
	home.has[item.kind] = (home.has[item.kind] or 0) + 1
	return true
end
--- After an update a thing may be larger or the plot smaller: what does not fit
--- any more goes back into the box. Kinds that are gone stay in the save, unseen.
function M.mend(home: Home, kinds: Kinds, plot: Plot): number
	local ids = {}
	for id in home.things do
		table.insert(ids, id)
	end
	table.sort(ids, function(a, b)
		return (tonumber(a) or 0) < (tonumber(b) or 0)
	end)
	local good: Home = { things = {}, has = home.has, next = home.next }
	local moved = 0
	for _, id in ids do
		local item = home.things[id]
		if not kinds[item.kind] or M.fits(good, kinds, plot, item) then
			good.things[id] = item
		else
			home.has[item.kind] = (home.has[item.kind] or 0) + 1
			moved += 1
		end
	end
	home.things = good.things
	return moved
end
--- The corner cell for a thing whose middle is at x,z, in cells from the corner.
function M.snap(kind: Kind, turn: number, x: number, z: number, plot: Plot): (number, number)
	local w, d = M.size(kind, turn)
	return math.clamp(math.round(x - w / 2), 0, math.max(0, plot.wide - w)), math.clamp(math.round(z - d / 2), 0, math.max(0, plot.deep - d))
end
--- Its middle in studs, seen from the middle of the plot.
function M.middle(kind: Kind, item: Item, plot: Plot, cell: number): (number, number)
	local w, d = M.size(kind, item.turn)
	return (item.x + w / 2 - plot.wide / 2) * cell, (item.z + d / 2 - plot.deep / 2) * cell
end
return M
