--!strict
local M = require("./shared")
local kinds = {
	{ zone = 1, tier = 1, income = 2 },
	{ zone = 1, tier = 2, income = 5 },
	{ zone = 1, tier = 4, income = 40 },
	{ zone = 2, tier = 1, income = 9 },
}
return function(t: any)
	t.test("rare finds are rare and luck helps", function()
		local function share(lift: number): number
			local hits = 0
			for i = 0, 999 do
				local f = M.pick(kinds, 1, lift, i / 1000, 0.999)
				hits += if f.kind == 3 then 1 else 0
			end
			return hits
		end
		t.expect(share(1) > 5 and share(1) < 40).toBe(true)
		t.expect(share(2) > share(1) * 3).toBe(true)
		t.expect(M.pick(kinds, 2, 1, 0.99, 0.999).kind).toBe(4)
	end)
	t.test("finishes multiply", function()
		local f = M.pick(kinds, 1, 1, 0, 0.0001)
		t.expect(f.coat).toBe("Prismatic")
		t.expect(M.value(kinds, f)).toBe(20)
	end)
	t.test("a full pen keeps the better find", function()
		local pen: { any } = {}
		t.expect(M.put(kinds, pen, 2, { kind = 1 })).toBe(1)
		t.expect(M.put(kinds, pen, 2, { kind = 2 })).toBe(2)
		local at, out = M.put(kinds, pen, 2, { kind = 3 })
		t.expect(at).toBe(1)
		t.expect((out :: any).kind).toBe(1)
		local none, back = M.put(kinds, pen, 2, { kind = 1 })
		t.expect(none).toBeNil()
		t.expect((back :: any).kind).toBe(1)
		t.expect(M.rate(kinds, pen, 2, 0.05)).toBe(49)
	end)
	t.test("a find grows up and earns more with it", function()
		local find = { kind = 2, born = 100 }
		t.expect(M.grown(kinds, find, 0, 100)).toBe(1)
		t.expect(M.grown(kinds, find, 30, 100)).toBe(0)
		-- Rarity 2 takes twice as long.
		t.expect(M.grown(kinds, find, 30, 130)).toBe(0.5)
		t.expect(M.grown(kinds, find, 30, 900)).toBe(1)
		local young, small = M.age(0)
		local old, tall = M.age(1)
		t.expect(young).toBe(0.25)
		t.expect(old).toBe(1)
		t.expect(small < tall).toBe(true)
		t.expect(M.rate(kinds, { find, find }, 0, 0, 30, 100)).toBe(2)
		t.expect(M.rate(kinds, { find, find }, 0, 0, 30, 900)).toBe(10)
		-- A quarter of one coin is still a coin, an empty pen earns nothing.
		t.expect(M.rate(kinds, { { kind = 1, born = 100 } }, 0, 0, 30, 100)).toBe(1)
		t.expect(M.rate(kinds, {}, 0, 0, 30, 100)).toBe(0)
	end)
	t.test("a pen survives saving", function()
		local pen = M.read(M.write({ { kind = 3, coat = "Golden" }, { kind = 1 } }))
		t.expect(#pen).toBe(2)
		t.expect(pen[1].coat).toBe("Golden")
		t.expect(#M.read(nil)).toBe(0)
	end)
	t.test("places get dearer and end, time away is capped", function()
		local cfg = { slots = 6, maxSlots = 8, slotPrice = 100, slotGrowth = 5, awayHours = 1, awayShare = 0.5 }
		t.expect(M.price(cfg, 6)).toBe(100)
		t.expect(M.price(cfg, 7)).toBe(500)
		t.expect(M.price(cfg, 8)).toBeNil()
		t.expect(M.away(cfg, 10, 1e9)).toBe(18000)
		t.expect(M.away(cfg, 10, -5)).toBe(0)
	end)
	t.test("rare ones are larger, giants keep to their place", function()
		t.expect(M.tall(1, 4)).toBe(1)
		t.expect(M.tall(3, 4) > M.tall(1, 4)).toBe(true)
		t.expect(M.tall(7, 26) * 26).toBe(M.widest)
	end)
end
