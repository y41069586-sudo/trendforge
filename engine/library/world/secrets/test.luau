--!strict
local M = require("./shared")
return function(t: any)
	t.test("each thing is found once and counted once", function()
		local d: any = {}
		local finds: any = { { name = "Key", tier = 1 }, { name = "Map", tier = 1 } }
		t.expect(M.count(d, finds)).toBe(0)
		t.expect(M.take(d, "Key")).toBe(true)
		t.expect(M.take(d, "Key")).toBe(false)
		t.expect(M.count(d, finds)).toBe(1)
	end)
	t.test("the next tier waits for the last find of the one before", function()
		local d: any = {}
		local finds: any = { { name = "Key", tier = 1 }, { name = "Map", tier = 1 }, { name = "Silver key", tier = 2 } }
		t.expect((M.tier(d, finds))).toBe(1)
		M.take(d, "Key")
		t.expect((M.tier(d, finds))).toBe(1)
		M.take(d, "Map")
		local tier, have, all = M.tier(d, finds)
		t.expect(tier).toBe(2)
		t.expect(have).toBe(0)
		t.expect(all).toBe(1)
		M.take(d, "Silver key")
		t.expect((M.tier(d, finds))).toBe(2)
	end)
	t.test("a first visit counts once", function()
		local d: any = {}
		t.expect(M.visit(d, "Cave")).toBe(true)
		t.expect(M.visit(d, "Cave")).toBe(false)
	end)
	t.test("it gets hotter on the way, never from far away", function()
		t.expect((M.warmth(80))).toBeNil()
		t.expect((M.warmth(30))).toBe("Warm")
		t.expect((M.warmth(15))).toBe("Hot")
		t.expect((M.warmth(4))).toBe("Very close")
	end)
	t.test("the next step follows from what somebody has seen", function()
		local s: any = { place = "Cave", hint = "Behind a rock", inside = false, found = 1, total = 8, need = 5, enough = false, sealed = "Vault", open = false, treasure = true, word = "secrets" }
		t.expect((select(3, M.goal(s)))).toBe("place")
		s.inside = true
		t.expect((select(3, M.goal(s)))).toBe("find")
		s.found, s.enough = 5, true
		t.expect((select(3, M.goal(s)))).toBe("gate")
		s.open = true
		t.expect((select(3, M.goal(s)))).toBe("treasure")
		s.treasure, s.inside, s.place = false, false, nil
		t.expect((select(3, M.goal(s)))).toBe("find")
		s.hint = nil
		t.expect((select(3, M.goal(s)))).toBe("none")
		s.back = 31
		local title, hint, kind = M.goal(s)
		t.expect(title:find("treasure") ~= nil).toBe(true)
		t.expect(hint).toBe("Back in 35 seconds")
		t.expect(kind).toBe("gate")
	end)
end
