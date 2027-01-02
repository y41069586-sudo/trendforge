--!strict
local M = {}
--- What a blow with a tool does to a thing: nothing when it is too weak.
function M.blow(power: number, tier: number, needs: number, factor: number): number
	return if tier < needs then 0 else power * factor
end
--- How cracked a thing looks, in four steps.
function M.cracks(health: number, most: number): number
	local share = math.clamp(health / math.max(1, most), 0, 1)
	return if share > 0.99 then 0 else 3 - math.floor(share * 3.999)
end
--- Places around a middle, never on top of each other: a sunflower.
function M.place(i: number, n: number, radius: number): (number, number)
	local r = radius * math.sqrt((i - 0.5) / math.max(1, n))
	local a = i * 2.399963
	return math.cos(a) * r, math.sin(a) * r
end
return M
