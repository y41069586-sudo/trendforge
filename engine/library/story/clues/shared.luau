--!strict
local M = {}
--- How many clues somebody still needs for a case, needs are keys with spaces between.
function M.lacks(case: any, have: { [string]: boolean }): number
	local n = 0
	for _ in have do
		n += 1
	end
	local named = 0
	for key in string.gmatch(case.needs, "%S+") do
		if not have[key] then
			named += 1
		end
	end
	return math.max(named, case.need - n)
end
--- Typed and chosen answers: case, spaces and signs do not matter.
function M.same(a: string, b: string): boolean
	local function plain(s: string): string
		return (string.gsub(string.lower(s), "[%s%p]", ""))
	end
	return plain(a) == plain(b)
end
--- Seconds between two beeps, nil when nothing is in reach.
function M.beep(far: number, reach: number): number?
	return if far > reach then nil else 0.12 + 1.1 * (far / reach) ^ 1.4
end
--- Takes a place for each clue, no two at the same one as long as there are enough.
function M.hide(lists: { { string } }, roll: () -> number): { string }
	local used: { [string]: boolean } = {}
	local out = {}
	for i, list in lists do
		local free = {}
		for _, spot in list do
			if not used[spot] then
				table.insert(free, spot)
			end
		end
		local from = if #free > 0 then free else list
		local spot = from[math.min(#from, 1 + math.floor(roll() * #from))]
		used[spot or ""] = true
		out[i] = spot or ""
	end
	return out
end
return M
