--!strict
local M = {}
export type Find = { name: string, hint: string, area: string, coins: number, tier: number }
function M.found(d: any, name: string): boolean
	return d.secrets ~= nil and d.secrets[name] == true
end
function M.count(d: any, finds: { Find }): number
	local n = 0
	for _, f in finds do
		n += if M.found(d, f.name) then 1 else 0
	end
	return n
end
-- The tier somebody searches in now, what they have of it and how large it is.
-- After the last find it stays the last tier.
function M.tier(d: any, finds: { Find }): (number, number, number)
	local last = 1
	for _, f in finds do
		last = math.max(last, f.tier)
	end
	for tier = 1, last do
		local have, all = 0, 0
		for _, f in finds do
			if f.tier == tier then
				all += 1
				have += if M.found(d, f.name) then 1 else 0
			end
		end
		if have < all or tier == last then
			return tier, have, all
		end
	end
	return 1, 0, 0
end
-- Marks a thing as found. False when it already was.
function M.take(d: any, name: string): boolean
	if M.found(d, name) then
		return false
	end
	d.secrets = d.secrets or {}
	d.secrets[name] = true
	return true
end
-- Marks a first visit. False when the player has been there before.
function M.visit(d: any, id: string): boolean
	d.visited = d.visited or {}
	if d.visited[id] then
		return false
	end
	d.visited[id] = true
	return true
end
-- How close somebody is, in words. Nothing from far away.
function M.warmth(distance: number): (string?, number)
	if distance < 10 then
		return "Very close", 3
	elseif distance < 20 then
		return "Hot", 2
	elseif distance < 34 then
		return "Warm", 1
	end
	return nil, 0
end
export type State = {
	-- Where the next place is that a player has never been to.
	place: string?,
	-- The hint of the nearest thing somebody has not found yet.
	hint: string?,
	inside: boolean,
	found: number,
	total: number,
	need: number,
	enough: boolean,
	sealed: string?,
	open: boolean,
	treasure: boolean,
	-- Seconds until the next treasure, once everything else is done.
	back: number?,
	word: string,
}
-- One clear next step. Kinds: place, find, gate, treasure or none.
function M.goal(s: State): (string, string, string)
	if s.sealed and not s.open and s.enough then
		return "Open " .. s.sealed, "You found enough, it lets you in now", "gate"
	end
	if s.sealed and s.open and s.treasure then
		return "Take the treasure", "It comes back after a while", "treasure"
	end
	if s.hint and s.inside then
		return `Something is hidden here ({s.found}/{s.total})`, s.hint, "find"
	end
	if s.place then
		local hint = if s.sealed and not s.open
			then `{math.max(0, s.need - s.found)} more {s.word} open {s.sealed}`
			else `{s.total - s.found} {s.word} are still hidden`
		return "Explore " .. s.place, hint, "place"
	end
	if s.hint then
		return `Find all {s.word} ({s.found}/{s.total})`, s.hint, "find"
	end
	if s.back then
		return "Be there when the treasure returns", `Back in {math.ceil(s.back / 5) * 5} seconds`, "gate"
	end
	return `You found all {s.total} {s.word}`, "Nobody knows this place better than you", "none"
end
return M
