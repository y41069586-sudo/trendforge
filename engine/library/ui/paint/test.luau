--!strict
local M = require("./shared")

return function(t: any)
	local look = { panel = M.hue("26282c"), ink = M.hue("ffffff"), accent = M.hue("e0a030"), second = M.hue("5fd0ff"), edge = M.hue("101010"), corner = 7 }
	local function at(s: any, x: number, y: number): (number, number, number, number)
		local i = (y * s.w + x) * 4
		return buffer.readu8(s.px, i), buffer.readu8(s.px, i + 1), buffer.readu8(s.px, i + 2), buffer.readu8(s.px, i + 3)
	end
	t.test("every plate is closed in the middle, clear outside and keeps its colour", function()
		for name in M.plates do
			local s = M.plate(name, look)
			local r, g, b, a = at(s, s.w // 2, s.h // 2 + 9)
			t.expect(a > 150).toBe(true)
			-- Words lie there, so it may not differ much from the colour of the panel.
			t.expect(math.abs(r - 38) + math.abs(g - 40) + math.abs(b - 44) < 60).toBe(true)
			t.expect(select(4, at(s, 0, 0)) < 30).toBe(true)
		end
	end)
	t.test("the middle of a plate can be stretched", function()
		t.expect(M.slice * 2 < M.side).toBe(true)
		t.expect(M.keySlice * 2 < M.keySide).toBe(true)
	end)
	t.test("a needle sweeps from lower left to lower right", function()
		t.expect(M.angle(0)).toBe(-128)
		t.expect(M.angle(0.5)).toBe(0)
		t.expect(M.angle(7)).toBe(128)
	end)
	t.test("the horizon shows sky above, sinks when the nose rises and turns against a bank", function()
		local s = M.new(120, 120)
		local function sky(x: number, y: number): boolean
			local r, _, b = at(s, x, y)
			return b > r
		end
		M.horizon(s, 0, 0, look.accent)
		t.expect(sky(36, 32)).toBe(true)
		t.expect(sky(36, 88)).toBe(false)
		M.horizon(s, 20, 0, look.accent)
		t.expect(sky(36, 78)).toBe(true)
		-- Banked to the right, the land comes up on the right side.
		M.horizon(s, 0, 40, look.accent)
		t.expect(sky(28, 70)).toBe(true)
		t.expect(sky(92, 50)).toBe(false)
	end)
	t.test("every sign can be painted into a badge", function()
		for name in M.signs do
			local s = M.badge(64, name, 0.5, look.accent)
			t.expect(select(4, at(s, 32, 32))).toBe(255)
		end
	end)
	t.test("a plan shows parts from above, the highest on top, and marks what is gone", function()
		local slabs = {
			{ x = 0, z = 0, wide = 10, deep = 40, turn = 0, y = 1, color = { 1, 0, 0 } },
			{ x = 0, z = 0, wide = 40, deep = 8, turn = 0, y = 2, color = { 0, 1, 0 } },
		}
		local k, mx, mz = M.scale(100, 100, slabs)
		local s = M.plan(100, 100, slabs, { 0, 0, 0 })
		t.expect(k > 2 and mx == 0 and mz == 0).toBe(true)
		local r, g = at(s, 50, 50)
		t.expect(g > r).toBe(true)
		r, g = at(s, 50, 20)
		t.expect(r > g).toBe(true)
		t.expect(select(4, at(s, 10, 10))).toBe(0)
	end)
end
