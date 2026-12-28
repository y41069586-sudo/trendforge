--!strict
local M = require("./shared")

return function(t: any)
	t.test("grid slots never overlap and stay behind the line", function()
		for _, width in { 14, 26, 40 } do
			local rows = {}
			for i = 1, 12 do
				local x, z = M.slot(i, width, 12)
				t.expect(z >= 14).toBe(true)
				for _, r in rows do
					t.expect(math.abs(r.x - x) >= 6 or math.abs(r.z - z) >= 12).toBe(true)
				end
				table.insert(rows, { x = x, z = z })
			end
		end
	end)
	t.test("every vehicle stands on a solid piece and is symmetric", function()
		for kind, pieces in M.models do
			t.expect(M.rest(kind) > 0.5).toBe(true)
			local lean = 0
			for _, p in pieces do
				lean += p.x * p.w * p.h * p.d
			end
			t.expect(math.abs(lean) < 1e-6).toBe(true)
		end
	end)
	-- One sits in a cockpit and not on a box with a seat.
	t.test("every vehicle has a door, something to steer with and dials to read", function()
		for kind in M.models do
			t.expect(#M.doors[kind] >= 1).toBe(true)
			t.expect(#M.moving[kind] >= 1).toBe(true)
			t.expect(#M.needles[kind] >= 2).toBe(true)
			t.expect(M.beside[kind] > 2 and M.behind[kind] ~= nil).toBe(true)
		end
	end)
	t.test("whoever steers sees out and sees the dials", function()
		-- Whether a sight line meets a piece, in the turned box of the piece.
		local function meets(v: any, eye: { number }, to: { number }): boolean
			if v.c == "glass" then
				return false
			end
			local a = math.rad(-(v.rx or 0))
			local function into(at: { number }): { number }
				local x, y, z = at[1] - v.x, at[2] - v.y, at[3] - v.z
				y, z = y * math.cos(a) - z * math.sin(a), y * math.sin(a) + z * math.cos(a)
				if v.ry == 90 then
					x, z = z, x
				end
				return { x, y, z }
			end
			local from, goal, half = into(eye), into(to), { v.w / 2, v.h / 2, v.d / 2 }
			local low, high = 0, 1
			for k = 1, 3 do
				local d = goal[k] - from[k]
				if math.abs(d) < 1e-6 then
					if math.abs(from[k]) > half[k] then
						return false
					end
				else
					local p1, p2 = (-half[k] - from[k]) / d, (half[k] - from[k]) / d
					low, high = math.max(low, math.min(p1, p2)), math.min(high, math.max(p1, p2))
				end
			end
			return low < high
		end
		for kind, pieces in M.models do
			local eye = M.eyes[kind]
			local function free(to: { number }): boolean
				for _, v in pieces do
					if meets(v, eye, to) then
						return false
					end
				end
				return true
			end
			for _, x in { -6, 0, 6 } do
				t.expect(free({ x, eye[2] - 1, eye[3] - 40 })).toBe(true)
			end
			for _, n in M.needles[kind] do
				t.expect(free({ n.x, n.y, n.z })).toBe(true)
			end
		end
	end)
	t.test("needles run from the lower left over the top to the lower right", function()
		local row = { shows = "speed", x = 0, y = 0, z = 0, long = 1, from = 0, to = 100 }
		t.expect(M.turn(row, 0)).toBe(-130)
		t.expect(M.turn(row, 50)).toBe(0)
		t.expect(M.turn(row, 900)).toBe(130)
	end)
end
