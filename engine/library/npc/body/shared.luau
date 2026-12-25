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
return M
