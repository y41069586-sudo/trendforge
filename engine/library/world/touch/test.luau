--!strict
local M = require("./shared")

return function(t: any)
	t.test("a button says one verb and keeps the price", function()
		for label, want in {
			["Open the door"] = "Open|",
			["Put it down"] = "Put down|",
			["Hide / Exit"] = "Hide|",
			["Switch off"] = "Switch off|",
			["Empty your pockets"] = "Empty|",
			["Open for 500 coins"] = "Open|for 500 coins",
			["Lamp: brighter for 10 s"] = "Lamp|brighter for 10 s",
			["Bigger bag"] = "Bigger bag|",
		} do
			local verb, more = M.short(label)
			t.expect(verb .. "|" .. more).toBe(want)
		end
	end)
	t.test("every verb moves its thing in its own way", function()
		t.expect(M.motion("Take")).toBe("take")
		t.expect(M.motion("Turn")).toBe("turn")
		t.expect(M.motion("Switch off")).toBe("turn")
		t.expect(M.motion("Cut the last thread")).toBe("cut")
		t.expect(M.motion("Read")).toBe("read")
		t.expect(M.motion("Something else")).toBe("press")
		t.expect(math.abs(M.swing(1)) < 1e-6).toBe(true)
		t.expect(M.swing(0.4) > 0.9).toBe(true)
	end)
	t.test("small things wear the button above, large ones at hand height", function()
		-- A fuse on a table 3.4 high.
		t.expect(M.height(3.4, 4, 1.9, 0)).toBe(4.55)
		t.expect(M.height(0, 0.25, 1.9, 0)).toBe(1.2)
		-- A thread from the floor to the ceiling, and a high cupboard.
		t.expect(M.height(0, 16, 16, 0)).toBe(3.7)
		t.expect(M.height(5, 9, 4, 0)).toBe(5.3)
		t.expect(M.height(0, 2.4, 6, 0)).toBe(2.1)
	end)
	t.test("a planned height is kept within reach of a hand", function()
		t.expect(M.planned(3.4, 0, 9, 0)).toBe(3.4)
		t.expect(M.planned(1, 0, 9, 0)).toBe(2.6)
		t.expect(M.planned(12, 0, 16, 0)).toBe(5.6)
		t.expect(M.planned(1, 0, 2, 0)).toBe(2)
		t.expect(M.height(0, 0.5, 5, 0)).toBe(1.4)
	end)
	t.test("the nearest point of a box", function()
		local p, d = M.nearest({ 1, 2, 3 }, { 4, 0, 0 })
		t.expect(d).toBe(3)
		t.expect(p[1]).toBe(1)
		local _, inside = M.nearest({ 1, 1, 1 }, { 0.5, 0, 0 })
		t.expect(inside).toBe(0)
	end)
	t.test("pieces and names", function()
		t.expect(M.piece("Set12_P3")).toBe("Set12_")
		t.expect(M.piece("Door_Red_L1_Panel0A")).toBe("Door_Red_")
		t.expect(M.piece("Floor")).toBeNil()
		t.expect(M.like("WardrobeOak", "Get dressed Spot_Wardrobe")).toBe(true)
		t.expect(M.like("CoffeeMachine", "Brew Coffee machine")).toBe(true)
		t.expect(M.like("Chair", "Take Flight bag")).toBe(false)
		t.expect(M.slab(40, 1, 40)).toBe(true)
		t.expect(M.slab(7, 14, 0.4)).toBe(false)
	end)
	t.test("one key, and what the game asks for gets it", function()
		local function offer(aside: boolean, called: boolean, far: number, on: boolean?): any
			return { aside = aside, called = called, far = far, reach = 9, on = on ~= false }
		end
		local note, main = offer(true, false, 1), offer(false, false, 5)
		t.expect(M.waits(note, { note }, false)).toBe(false)
		t.expect(M.waits(note, { note }, true)).toBe(true)
		t.expect(M.waits(note, { note, main }, false)).toBe(true)
		t.expect(M.waits(main, { note, main }, true)).toBe(false)
		t.expect(M.waits(note, { note, offer(false, false, 5, false) }, false)).toBe(false)
		t.expect(M.waits(note, { note, offer(false, false, 12) }, false)).toBe(false)
		-- The fuse that is out against the cup beside it.
		local fuse = offer(false, true, 6)
		t.expect(M.waits(main, { main, fuse }, false)).toBe(true)
		t.expect(M.waits(fuse, { main, fuse }, false)).toBe(false)
		t.expect(M.waits(main, { main, offer(false, true, 30) }, false)).toBe(false)
	end)
end
