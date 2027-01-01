--!strict
-- What each element looks like: two colours, how it moves, how it glows.
local M = {}
export type Look = { main: string, second: string, glow: number, rise: number, spin: boolean, spark: string }
M.looks = {
	fire = { main = "#ff7a1a", second = "#ffd23f", glow = 1, rise = 9, spin = false, spark = "fire" },
	ice = { main = "#a8ecff", second = "#ffffff", glow = 0.6, rise = -2, spin = true, spark = "sparkles" },
	lightning = { main = "#fff38a", second = "#8fd3ff", glow = 1, rise = 0, spin = true, spark = "sparkles" },
	water = { main = "#3fa9f5", second = "#c9efff", glow = 0.2, rise = -8, spin = false, spark = "smoke" },
	earth = { main = "#8a623d", second = "#c9a06a", glow = 0, rise = -14, spin = true, spark = "smoke" },
	wind = { main = "#dff6ee", second = "#ffffff", glow = 0.3, rise = 3, spin = true, spark = "smoke" },
	poison = { main = "#6fce3c", second = "#d6ff6b", glow = 0.4, rise = 4, spin = false, spark = "smoke" },
	light = { main = "#fff2b0", second = "#ffffff", glow = 1, rise = 5, spin = false, spark = "sparkles" },
	dark = { main = "#5b2a86", second = "#1c0f2b", glow = 0.1, rise = 2, spin = true, spark = "smoke" },
	magic = { main = "#c86bff", second = "#6bd5ff", glow = 1, rise = 3, spin = true, spark = "sparkles" },
	slime = { main = "#57d957", second = "#b6ff8a", glow = 0.1, rise = -10, spin = false, spark = "smoke" },
	heart = { main = "#ff6fa5", second = "#ffd1e3", glow = 0.5, rise = 4, spin = false, spark = "sparkles" },
	confetti = { main = "#ffcc33", second = "#33ccff", glow = 0.2, rise = -12, spin = true, spark = "sparkles" },
} :: { [string]: Look }
function M.names(): { string }
	local out = {}
	for name in M.looks do
		table.insert(out, name)
	end
	table.sort(out)
	return out
end
--- Corners of a bolt: it leaves the straight line and always arrives.
function M.zigzag(from: Vector3, to: Vector3, steps: number, width: number, roll: () -> number): { Vector3 }
	local out = { from }
	for i = 1, steps - 1 do
		local k = i / steps
		local off = Vector3.new(roll() - 0.5, roll() - 0.5, roll() - 0.5) * 2 * width * math.sin(k * math.pi)
		table.insert(out, from + (to - from) * k + off)
	end
	table.insert(out, to)
	return out
end
return M
