--!strict
-- Where a button belongs and what a thing does when it is used. Pure numbers.
local M = {}
-- Small things carry their button just above them, or it would cover them.
M.small = 2.2
M.above = 0.55
-- Hands of somebody who stands.
M.hand = 3.7

-- "Open the door" is "Open". Prices and names of wares stay below as a second line.
function M.short(label: string): (string, string)
	local head, tail = label:match("^(.-):%s*(.+)$")
	if head and tail then
		return head, tail
	end
	local verb, price = label:match("^(%a+) ([^%a]*for .*%d.*)$")
	if not verb then
		verb, price = label:match("^(%a+) (with .*%d.*)$")
	end
	if verb and price then
		return verb, price
	end
	local words = label:gsub("%s*/.*$", "")
	local first = words:match("^(%a[%a%-]*) ")
	if first then
		local rest = words:sub(#first + 2)
		local lower = rest:lower()
		for _, it in { "it ", "them ", "yourself " } do
			if lower:sub(1, #it) == it then
				return first .. " " .. rest:sub(#it + 1), ""
			end
		end
		for _, article in { "the ", "a ", "an ", "your ", "my ", "on the ", "to the " } do
			if lower:sub(1, #article) == article then
				return first, ""
			end
		end
	end
	return words, ""
end
local ways = {
	take = "take grab pick collect steal catch keep eat drink",
	turn = "turn switch pull crank flip shut reset lift start lower raise activate ring",
	open = "open close hide climb get enter search look",
	press = "push press enter call buy pay choose knock check",
	read = "read sign write show",
	cut = "cut break smash free",
}
function M.motion(label: string): string
	local first = (label:lower():match("^%a+") or "")
	for _, way in { "take", "turn", "cut", "read", "press", "open" } do
		if (" " .. (ways :: any)[way] .. " "):find(" " .. first .. " ", 1, true) then
			return way
		end
	end
	return "press"
end
-- Out and back again, 0 at both ends.
function M.swing(t: number): number
	return math.sin(math.clamp(t, 0, 1) ^ 0.7 * math.pi)
end
-- Nearest point of a box around zero, and how far away it is.
function M.nearest(half: { number }, p: { number }): ({ number }, number)
	local out, sum = {}, 0
	for i = 1, 3 do
		out[i] = math.clamp(p[i], -half[i], half[i])
		sum += (p[i] - out[i]) ^ 2
	end
	return out, math.sqrt(sum)
end
-- Which side of a box a point lies before.
function M.face(half: { number }, p: { number }): { number }
	local best, most = 2, -math.huge
	for i = 1, 3 do
		local out = math.abs(p[i]) - half[i]
		if out > most then
			best, most = i, out
		end
	end
	local n = { 0, 0, 0 }
	n[best] = if p[best] < 0 then -1 else 1
	return n
end
-- Floors, walls and ceilings carry things, nobody uses them.
function M.slab(x: number, y: number, z: number): boolean
	local long = { x, y, z }
	table.sort(long)
	return long[2] >= 9
end
-- All parts of one piece of furniture begin alike.
function M.piece(name: string): string?
	return name:match("^(.*_)P%d+$") or name:match("^(Door_[^_]+_)")
end
local function words(text: string): { string }
	local out = {}
	for word in text:gsub("(%l)(%u)", "%1 %2"):gmatch("%a+") do
		if #word >= 3 then
			table.insert(out, (word:lower():gsub("s$", "")))
		end
	end
	return out
end
-- Does the name of a model speak of the same thing as a label?
function M.like(model: string, label: string): boolean
	local list = words(model)
	for _, word in words(label) do
		for _, other in list do
			if word == other or #word >= 4 and other:find(word, 1, true) or #other >= 4 and word:find(other, 1, true) then
				return true
			end
		end
	end
	return false
end
-- Where the button of a thing sits: `low` and `high` are its ends, `ground` is
-- where people stand, as far as it is known.
function M.height(low: number, high: number, long: number, ground: number?): number
	local floor = ground or low
	if long < M.small then
		-- What lies at the feet has it a little higher, there one looks down.
		return high + (if high - floor < 1.5 then 0.95 else M.above)
	end
	if high - low < 0.6 or high - floor < 1.6 then
		-- A rug, a trap door, a low crate: just above it, not in it.
		return high + 0.9
	end
	return math.clamp(floor + M.hand, low + 0.3, high - 0.3)
end
-- How high the button sits on a large piece when the plan names a height: where
-- the plan says, but never at the feet or above the head.
function M.planned(at: number, low: number, high: number, ground: number): number
	return math.clamp(math.clamp(at, ground + 2.6, ground + 5.6), low, math.max(low, high))
end
-- Roblox offers one thing per key, the nearest. What the game has just asked for
-- (`called`) wins over all others in reach. Things at the side (a note, a chair) also
-- wait while the hands are at the controls or something else is in reach.
export type Offer = { aside: boolean, called: boolean, far: number, reach: number, on: boolean }
function M.waits(one: Offer, offers: { Offer }, steering: boolean): boolean
	if one.called then
		return false
	elseif one.aside and steering then
		return true
	end
	for _, o in offers do
		if o ~= one and o.on and o.far <= o.reach and (o.called or one.aside and not o.aside) then
			return true
		end
	end
	return false
end
return M
