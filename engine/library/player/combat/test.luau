--!strict
local M = require("./shared")

return function(t: any)
	t.test("no friendly, blocked, early or distant tags", function()
		t.expect(M.allowed("a", "b", 3, 1, true, 1, 1, 4)).toBe(true)
		t.expect(M.allowed("a", "a", 3, 1, true, 1, 1, 4)).toBe(false)
		t.expect(M.allowed("a", "b", 3, 1, false, 1, 1, 4)).toBe(false)
		t.expect(M.allowed("a", "b", 3, 1, true, 2, 1, 4)).toBe(false)
		t.expect(M.allowed("a", "b", 5, 1, true, 1, 1, 4)).toBe(false)
	end)
	t.test("swing picks the nearest enemy in front, NPCs count without a team", function()
		local list = {
			{ team = "npc", npc = true, distance = 5, dot = 1, clear = true },
			{ team = "npc", npc = true, distance = 3, dot = 0.2, clear = true },
			{ team = "npc", npc = true, distance = 2, dot = 1, clear = false },
			{ team = "red", distance = 4, dot = 1, clear = true },
		}
		t.expect(M.pick(nil, list, 6)).toBe(1)
		t.expect(M.pick("blue", list, 6)).toBe(4)
		t.expect(M.pick("red", list, 6)).toBe(1)
		t.expect(M.pick(nil, list, 4)).toBeNil()
		t.expect(M.pick("npc", { list[1] }, 6)).toBeNil()
	end)
end
