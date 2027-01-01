--!strict
local M = {}
--- Different cards that still can be had, each as likely as its weight.
function M.draw(cards: { any }, have: { [string]: number }, n: number, pick: ({ any }, (any) -> number, number) -> (any, number), roll: () -> number): { any }
	local rest = {}
	for _, card in cards do
		if (have[card.key] or 0) < card.most and (card.needs == "" or (have[card.needs] or 0) > 0) then
			table.insert(rest, card)
		end
	end
	local out = {}
	while #out < n and #rest > 0 do
		local card, i = pick(rest, function(one: any): number
			return one.weight
		end, roll())
		if not card then
			break
		end
		table.insert(out, card)
		table.remove(rest, i)
	end
	return out
end
function M.total(cards: { any }, have: { [string]: number }): { [string]: number }
	local out: { [string]: number } = {}
	for _, card in cards do
		for stat, f in card.stats do
			if (have[card.key] or 0) > 0 and f ~= 1 then
				out[stat] = (out[stat] or 1) * f ^ have[card.key]
			end
		end
	end
	return out
end
return M
