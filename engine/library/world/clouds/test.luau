--!strict
local M = require("./shared")
return function(t: any)
	local low: any = { models = {}, from = 100, to = 160, much = 0.7, small = 2, large = 5, near = 200, reach = 900 }
	local high: any = { models = {}, from = 300, to = 380, much = 0.3, small = 4, large = 9, near = 0, reach = 1500 }
	t.test("a sky is full, the same for everybody and within its banks", function()
		local a, b = M.fill({ low, high }, 60, 4, { 3, 1 }), M.fill({ low, high }, 60, 4, { 3, 1 })
		t.expect(#a).toBe(60)
		for i, c in a do
			t.expect(c.x).toBe(b[i].x)
			local bank = if c.bank == 1 then low else high
			t.expect(c.y >= bank.from and c.y <= bank.to and c.scale >= bank.small and c.scale <= bank.large).toBe(true)
			t.expect(c.model >= 1 and c.model <= (if c.bank == 1 then 3 else 1)).toBe(true)
		end
	end)
	t.test("nowhere in the sky is a large hole", function()
		local all = M.fill({ low }, 60, 9, { 1 })
		for x = -5000, 5000, 1250 do
			for z = -5000, 5000, 1250 do
				local near = 0
				for _, c in all do
					local cx, cz = M.where(c, { 3, 1 }, 100, x, z)
					near += if (Vector3.new(cx - x, 0, cz - z)).Magnitude < 500 then 1 else 0
				end
				t.expect(near >= 3).toBe(true)
			end
		end
	end)
	t.test("a cloud drifts and comes back on the other side, out of sight", function()
		local c = M.fill({ low }, 9, 2, { 1 })[1]
		local x0 = M.where(c, { 4, 0 }, 0, c.x, c.z)
		local x1 = M.where(c, { 4, 0 }, 10, c.x, c.z)
		t.expect(math.abs(x1 - x0 - 40) < 0.01).toBe(true)
		t.expect(M.shown(low, 900, 900)).toBe(0)
		t.expect(M.shown(low, 500, 900)).toBe(1)
		t.expect(M.shown(low, 100, 150)).toBe(0)
	end)
	t.test("mist is thickest in the middle", function()
		local half = Vector3.new(40, 20, 30)
		t.expect(M.depth(0, 0, 0, half)).toBe(1)
		t.expect(M.depth(39, 0, 0, half) < 0.1).toBe(true)
		t.expect(M.depth(41, 0, 0, half)).toBe(0)
	end)
end
