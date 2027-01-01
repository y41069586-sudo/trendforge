--!strict
local M = {}
--- Points that are free: what levels and prizes gave, without what was spent.
function M.free(nodes: { any }, at: { [string]: number }, all: number): number
	local spent = 0
	for _, node in nodes do
		spent += (at[node.key] or 0) * node.cost
	end
	return all - spent
end
--- Why a node cannot be learned: full, needs, points. Nil when it can.
function M.why(nodes: { any }, at: { [string]: number }, key: string, free: number): string?
	for _, node in nodes do
		if node.key == key then
			if (at[key] or 0) >= node.most then
				return "full"
			end
			for _, need in node.needs do
				if (at[need] or 0) <= 0 then
					return "needs"
				end
			end
			return if free < node.cost then "points" else nil
		end
	end
	return "full"
end
--- Factors of everything learned, each step adds the same again.
function M.total(nodes: { any }, at: { [string]: number }): { [string]: number }
	local out: { [string]: number } = {}
	for _, node in nodes do
		local n = at[node.key] or 0
		if n > 0 then
			for stat, f in node.stats do
				out[stat] = (out[stat] or 1) * math.max(0.1, 1 + (f - 1) * n)
			end
		end
	end
	return out
end
return M
