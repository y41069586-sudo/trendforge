--!strict
local M = require("./shared")
local function kind(key: string, wide: number, deep: number, flat: boolean?, most: number?): any
	return { key = key, wide = wide, deep = deep, flat = flat == true, most = most or 20, price = 0 }
end
local kinds: any = { Bed = kind("Bed", 2, 3), Lamp = kind("Lamp", 1, 1, false, 3), Rug = kind("Rug", 3, 3, true) }
local plot = { wide = 8, deep = 6, most = 5 }
local function home(): any
	local h = M.new()
	M.give(h, kinds, "Bed", 2)
	M.give(h, kinds, "Lamp", 2)
	M.give(h, kinds, "Rug", 2)
	return h
end
return function(t: any)
	t.test("nothing stands in something else, outside or turned out of the plot", function()
		local h = home()
		t.expect((M.place(h, kinds, plot, { kind = "Bed", x = 0, z = 0, turn = 0 }))).toBe("1")
		local id, why = M.place(h, kinds, plot, { kind = "Lamp", x = 1, z = 2, turn = 0 })
		t.expect(id).toBeNil()
		t.expect(why).toBe("taken")
		t.expect((M.place(h, kinds, plot, { kind = "Lamp", x = 2, z = 2, turn = 0 }))).toBe("2")
		t.expect(select(2, M.place(h, kinds, plot, { kind = "Bed", x = 6, z = 4, turn = 0 }))).toBe("outside")
		-- Turned a quarter it is three wide and two deep.
		t.expect((M.place(h, kinds, plot, { kind = "Bed", x = 5, z = 4, turn = 1 }))).toBe("3")
	end)
	t.test("a rug lies under a table and not under a rug", function()
		local h = home()
		M.place(h, kinds, plot, { kind = "Bed", x = 0, z = 0, turn = 0 })
		t.expect((M.place(h, kinds, plot, { kind = "Rug", x = 0, z = 0, turn = 0 }))).toBe("2")
		t.expect(select(2, M.place(h, kinds, plot, { kind = "Rug", x = 2, z = 2, turn = 0 }))).toBe("taken")
	end)
	t.test("nobody places what they do not have, and broken numbers are refused", function()
		local h = home()
		t.expect(select(2, M.place(h, kinds, plot, { kind = "Sofa", x = 0, z = 0, turn = 0 }))).toBe("none")
		for _, bad in { 0 / 0, 1.5, math.huge } do
			t.expect(select(2, M.place(h, kinds, plot, { kind = "Lamp", x = bad, z = 0, turn = 0 }))).toBe("unknown")
		end
		t.expect(select(2, M.place(h, kinds, plot, { kind = "Lamp", x = 0, z = 0, turn = 4 }))).toBe("unknown")
		t.expect(h.has.Lamp).toBe(2)
	end)
	t.test("what one owns stays the same through placing, moving and taking back", function()
		local h = home()
		local function owns(key: string): number
			return (h.has[key] or 0) + M.count(h, key)
		end
		local roll = 7
		for _ = 1, 400 do
			roll = (roll * 75 + 74) % 65537
			local x, z, turn, what = roll % 9 - 1, math.floor(roll / 9) % 7, math.floor(roll / 63) % 4, math.floor(roll / 252) % 3
			if what == 0 then
				M.place(h, kinds, plot, { kind = ({ "Bed", "Lamp", "Rug" })[roll % 3 + 1], x = x, z = z, turn = turn })
			else
				local id = next(h.things)
				if id then
					if what == 1 then
						M.move(h, kinds, plot, id, x, z, turn)
					else
						M.take(h, id)
					end
				end
			end
			t.expect(owns("Bed") == 2 and owns("Lamp") == 2 and owns("Rug") == 2).toBe(true)
			t.expect(M.count(h) <= plot.most).toBe(true)
			for id, item in h.things do
				t.expect((M.fits(h, kinds, plot, item, id))).toBe(true)
			end
		end
	end)
	t.test("a thing may move over its own place", function()
		local h = home()
		M.place(h, kinds, plot, { kind = "Bed", x = 0, z = 0, turn = 0 })
		t.expect((M.move(h, kinds, plot, "1", 1, 0, 0))).toBe(true)
		t.expect((M.move(h, kinds, plot, "9", 1, 0, 0))).toBe(false)
	end)
	t.test("no more than the limit, counting what stands", function()
		local h = M.new()
		t.expect(M.give(h, kinds, "Lamp", 3)).toBe(true)
		M.place(h, kinds, plot, { kind = "Lamp", x = 0, z = 0, turn = 0 })
		t.expect(M.give(h, kinds, "Lamp", 1)).toBe(false)
	end)
	t.test("after an update what no longer fits is back in the box", function()
		local h = home()
		M.place(h, kinds, plot, { kind = "Bed", x = 0, z = 0, turn = 0 })
		M.place(h, kinds, plot, { kind = "Lamp", x = 2, z = 0, turn = 0 })
		h.things["8"] = { kind = "Gone", x = 0, z = 0, turn = 0 }
		local larger: any = table.clone(kinds)
		larger.Bed = kind("Bed", 3, 3)
		t.expect(M.mend(h, larger, plot)).toBe(1)
		t.expect(h.has.Lamp).toBe(2)
		t.expect(h.things["8"].kind).toBe("Gone")
		t.expect(M.mend(h, larger, plot)).toBe(0)
	end)
	t.test("the middle of a thing and the cell under a finger agree", function()
		for turn = 0, 3 do
			local item = { kind = "Bed", x = 3, z = 2, turn = turn }
			local x, z = M.middle(kinds.Bed, item, plot, 4)
			local cx, cz = M.snap(kinds.Bed, turn, x / 4 + plot.wide / 2, z / 4 + plot.deep / 2, plot)
			t.expect(cx).toBe(3)
			t.expect(cz).toBe(2)
		end
	end)
end
