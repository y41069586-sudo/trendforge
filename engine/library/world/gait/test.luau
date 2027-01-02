--!strict
local M = require("./shared") :: any

-- One leg like that of an insect: up to the knee, down to the sole.
local function leg(name: string, x: number, z: number): any
	local hip, knee, sole = Vector3.new(x * 0.3, 1.6, z * 0.4), Vector3.new(x * 1.4, 2.4, z), Vector3.new(x * 2.4, 0, z * 1.3)
	local parts = {}
	for i, ends in { { hip, knee }, { knee, sole } } do
		local way = ends[2] - ends[1]
		parts[i] = { index = i, offset = CFrame.lookAt((ends[1] + ends[2]) / 2, ends[2]), size = Vector3.new(0.05, 0.05, way.Magnitude) }
	end
	return M.leg(name, hip, parts)
end
local function insect(): { any }
	return { leg("LegL", -1, -2), leg("LegR", 1, -2), leg("LegL", -1, 0.1), leg("LegR", 1, 0.1), leg("LegL", -1, 2), leg("LegR", 1, 2) }
end
-- Walks for some seconds and says how far standing feet slid and how often they stepped.
local function walk(legs: { any }, speed: number, turn: number, seconds: number, ways: any?): any
	local g = M.new(legs)
	local out = { slid = 0, steps = 0, fewest = #legs, gap = 0, g = g }
	local base = CFrame.new()
	M.step(g, base, 1 / 60, ways or {})
	for i = 1, seconds * 60 do
		base = base * CFrame.Angles(0, turn / 60, 0) * CFrame.new(0, 0, -speed / 60)
		local before = {}
		for k, f in g.feet do
			before[k] = if f.swing < 0 then f.at else nil
		end
		local held = base * M.step(g, base, 1 / 60, ways or {})
		out.steps += g.landed
		local down = 0
		for k, f in g.feet do
			if f.swing < 0 then
				down += 1
				out.slid += if before[k] then (f.at - before[k]).Magnitude else 0
				local joints = M.bend(legs[k], held, f.at)
				out.gap = math.max(out.gap, (joints[#joints] - f.at).Magnitude)
			end
		end
		-- The first round sorts the feet.
		if i > 150 then
			out.fewest = math.min(out.fewest, down)
		end
	end
	return out
end

return function(t: any)
	t.test("a leg drawn as two long parts has a knee, one block has none", function()
		t.expect(#leg("LegL", -1, 0).points).toBe(3)
		local block = M.leg("LegR", Vector3.new(0.5, 2, 0), { { index = 4, offset = CFrame.new(0.5, 1, 0), size = Vector3.new(1, 2, 1) } })
		t.expect(#block.points).toBe(2)
		t.expect(M.stands(block)).toBe(true)
		local arm = M.leg("ArmR", Vector3.new(1, 3, 0), { { index = 1, offset = CFrame.new(1, 2.4, 0), size = Vector3.new(0.4, 1.2, 0.4) } })
		t.expect(M.stands(arm)).toBe(false)
	end)
	t.test("a foot that stands does not slide, straight on, in a curve and on the spot", function()
		for _, way in { { 4, 0 }, { 16, 0 }, { 10, 1.5 }, { 0, 2 } } do
			local w = walk(insect(), way[1], way[2], 3)
			t.expect(w.slid < 1e-3).toBe(true)
			t.expect(w.steps > 6).toBe(true)
			t.expect(w.gap < 0.12).toBe(true)
		end
	end)
	t.test("faster means longer steps, not more trampling", function()
		local slow, quick = walk(insect(), 5, 0, 4), walk(insect(), 15, 0, 4)
		t.expect(quick.steps < slow.steps * 1.8).toBe(true)
		t.expect(quick.steps / 4 / 6 < 4).toBe(true)
	end)
	t.test("whoever goes slowly always stands on at least three of six legs", function()
		t.expect(walk(insect(), 2, 0, 7).fewest >= 3).toBe(true)
	end)
	t.test("neighbours never leave the ground together", function()
		local order = M.order(insect(), 1)
		t.expect(order[1]).toBeCloseTo(order[4], 1e-6)
		t.expect(order[1]).toBeCloseTo(order[5], 1e-6)
		t.expect(math.abs(order[1] - order[2])).toBeCloseTo(0.5, 1e-6)
		t.expect(math.abs(order[1] - order[3])).toBeCloseTo(0.5, 1e-6)
	end)
	t.test("after a stop the feet come home and then rest", function()
		local legs = insect()
		local w = walk(legs, 12, 0, 2)
		local base = w.g.last
		for _ = 1, 180 do
			M.step(w.g, base, 1 / 60, {})
		end
		for i, one in legs do
			t.expect(w.g.feet[i].swing).toBe(-1)
			t.expect((w.g.feet[i].at - base * one.foot).Magnitude < w.g.reach * 0.35).toBe(true)
		end
		t.expect(math.abs(w.g.dip) < 0.02).toBe(true)
	end)
	t.test("a colossus steps slower than an insect of its size", function()
		t.expect(walk(insect(), 12, 0, 4, { weight = 1 }).steps <= walk(insect(), 12, 0, 4, { weight = 0 }).steps).toBe(true)
	end)
	t.test("what has no legs jumps while it goes and lies still after", function()
		local g = M.new({}, 2)
		local base, top = CFrame.new(), 0
		for _ = 1, 90 do
			base *= CFrame.new(0, 0, -8 / 60)
			top = math.max(top, M.step(g, base, 1 / 60, { hop = true }).Y)
		end
		t.expect(top > 0.3).toBe(true)
		local last = 0
		for _ = 1, 150 do
			last = M.step(g, base, 1 / 60, { hop = true }).Y
		end
		t.expect(math.abs(last) < 0.03).toBe(true)
	end)
	t.test("somebody put elsewhere stands there at once", function()
		local legs = insect()
		local g = M.new(legs)
		M.step(g, CFrame.new(), 1 / 60, {})
		M.step(g, CFrame.new(200, 0, 0), 1 / 60, {})
		t.expect((g.feet[1].at - (CFrame.new(200, 0, 0) * legs[1].foot)).Magnitude < 1e-4).toBe(true)
	end)
end
