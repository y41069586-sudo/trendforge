--!strict
-- Which parts of a model belong together and where they turn.
local M = {}

-- Models are drawn once and their limbs are ranges of parts: "ArmR 12-18 1,3,0;…"
export type Limb = { name: string, from: number, to: number, x: number, y: number, z: number }
function M.limbs(text: string): { Limb }
	local out = {}
	for part in text:gmatch("[^;]+") do
		local name, from, to, x, y, z = part:match("^%s*(%a+) (%d+)%-(%d+) ([%d%.%-]+),([%d%.%-]+),([%d%.%-]+)$")
		assert(name, "Bad limb " .. part)
		table.insert(out, {
			name = name :: string,
			from = tonumber(from) :: number,
			to = tonumber(to) :: number,
			x = tonumber(x) :: number,
			y = tonumber(y) :: number,
			z = tonumber(z) :: number,
		})
	end
	return out
end
-- The one thing on a body that lights its surroundings, a lantern or a burning
-- heart: the largest that glows. Eyes and buttons are too small for it.
function M.lamp(glowing: { { index: number, size: number } }): { index: number, range: number }?
	local best: { index: number, size: number }? = nil
	for _, one in glowing do
		if one.size >= 0.5 and (not best or one.size > best.size) then
			best = one
		end
	end
	return if best then { index = best.index, range = math.clamp(16 + best.size * 5, 18, 34) } else nil
end
return M
