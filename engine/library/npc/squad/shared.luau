--!strict
local M = {}
M.orders = { "follow", "hold", "attack", "go" }
--- Where the i-th of n stands, seen from who leads: rows of five behind, or in front of a place.
function M.place(i: number, n: number, gap: number): Vector3
	local row = (i - 1) // 5
	local wide = math.min(5, n - row * 5)
	return Vector3.new(((i - 1) % 5 - (wide - 1) / 2) * gap, 0, (row + 1) * gap)
end
--- How far an order lets somebody go from where they belong.
function M.leash(order: string, leash: number, sight: number): number
	return if order == "attack" then math.huge elseif order == "go" then sight else leash
end
--- Room the units take together.
function M.room(units: { [string]: number }, size: (string) -> number): number
	local all = 0
	for key, n in units do
		all += size(key) * n
	end
	return all
end
return M
