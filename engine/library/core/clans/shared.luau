--!strict
local M = {}
local letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
--- A code without letters that look alike.
function M.code(roll: () -> number): string
	local out = ""
	for _ = 1, 6 do
		local i = math.min(#letters, 1 + math.floor(roll() * #letters))
		out ..= string.sub(letters, i, i)
	end
	return out
end
--- What somebody typed, as a code or nil.
function M.read(text: string): string?
	local plain = string.gsub(string.upper(text), "[^%w]", "")
	return if #plain == 6 then plain else nil
end
--- Points a level needs altogether, level one needs none.
function M.need(level: number, first: number, growth: number): number
	local sum = 0
	for i = 2, level do
		sum += math.floor(first * growth ^ (i - 2))
	end
	return sum
end
function M.level(points: number, c: any): number
	local level = 1
	while level < c.levels and points >= M.need(level + 1, c.level, c.growth) do
		level += 1
	end
	return level
end
-- A shared record: name, tag, color, points, count, lead (number of a member), shut, out (numbers sent away).
-- Members are numbers somebody rolled, never players. All return false when nothing may change.
function M.found(d: any, name: string, tag: string, color: string, no: string): boolean
	if d.name then
		return false
	end
	d.name, d.tag, d.color, d.points, d.count, d.lead, d.out = name, tag, color, 0, 1, no, {}
	return true
end
function M.join(d: any, most: number): boolean
	if not d.name or d.shut or d.count >= most then
		return false
	end
	d.count += 1
	return true
end
--- Somebody goes. The last one takes the club along.
function M.leave(d: any, no: string): boolean
	if not d.name then
		return false
	end
	d.count -= 1
	if d.count <= 0 then
		for key in table.clone(d) do
			d[key] = nil
		end
		return true
	end
	if d.lead == no then
		d.lead = nil
	end
	return true
end
--- The leader sends somebody away.
function M.kick(d: any, by: string, no: string): boolean
	if not d.name or d.lead ~= by or by == no or d.out[no] then
		return false
	end
	d.out[no] = true
	d.count -= 1
	return true
end
--- A member comes: says whether they still belong to it, and leads when nobody does.
function M.come(d: any, no: string): (boolean, boolean)
	if not d.name then
		return false, false
	elseif d.out[no] then
		d.out[no] = nil
		return false, true
	elseif not d.lead then
		d.lead = no
		return true, true
	end
	return true, false
end
return M
