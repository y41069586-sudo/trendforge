--!strict
local M = require("./shared")

return function(t: any)
	local vars: any = { world = { Power = 2 }, player = { Keys = 1 } }
	local function read(of: string, what: string): number
		return vars[of][what] or 0
	end
	t.test("every condition must hold and unknown values count as zero", function()
		local when = { { of = "world", what = "Power", op = "min", value = 2 }, { of = "player", what = "Keys", op = "is", value = 1 } }
		t.expect(M.holds(when, read)).toBe(true)
		table.insert(when, { of = "player", what = "Badges", op = "min", value = 1 })
		t.expect(M.holds(when, read)).toBe(false)
		t.expect(M.holds({ { of = "world", what = "Power", op = "max", value = 1 } }, read)).toBe(false)
	end)
	t.test("cooldowns are personal for use and shared for standing", function()
		local g = M.gate()
		local use = { effects = {}, id = "a", on = "use", limit = "none", cooldown = 2 }
		g.mark(use, "p1", 0)
		t.expect(g.ready(use, "p1", 1)).toBe(false)
		t.expect(g.ready(use, "p2", 1)).toBe(true)
		t.expect(g.ready(use, "p1", 2)).toBe(true)
		local stand = { effects = { { act = "open" } }, count = 1, id = "b", on = "stand", limit = "none", cooldown = 2 }
		g.mark(stand, "p1", 0)
		t.expect(g.ready(stand, "p2", 1)).toBe(false)
	end)
	t.test("a pad works for each player, a scale for the group", function()
		local pad = { on = "stand", count = 1, effects = { { act = "launch", of = "player" } } }
		t.expect(M.personal(pad)).toBe(true)
		t.expect(M.repeats(pad)).toBe(false)
		t.expect(M.personal({ on = "stand", count = 2, effects = pad.effects })).toBe(false)
		t.expect(M.personal({ on = "stand", count = 1, effects = { { act = "add", of = "world" } } })).toBe(false)
		t.expect(M.repeats({ effects = { { act = "hurt" } } })).toBe(true)
	end)
	t.test("one-time rules stay spent", function()
		local g = M.gate()
		local once = { effects = {}, count = 2, id = "c", on = "stand", limit = "world", cooldown = 0 }
		g.mark(once, "p1", 0)
		t.expect(g.spent(once)).toBe(true)
		t.expect(g.ready(once, "p2", 99)).toBe(false)
		local own = { effects = {}, id = "d", on = "use", limit = "player", cooldown = 0 }
		g.mark(own, "p1", 0)
		t.expect(g.ready(own, "p1", 99)).toBe(false)
		t.expect(g.ready(own, "p2", 99)).toBe(true)
	end)
	t.test("zero means everybody, but never nobody", function()
		t.expect(M.enough(0, 0, 0)).toBe(false)
		t.expect(M.enough(2, 0, 3)).toBe(false)
		t.expect(M.enough(3, 0, 3)).toBe(true)
		t.expect(M.enough(2, 3, 5)).toBe(false)
	end)
	t.test("standing covers the slab and the air right above it", function()
		local size = { X = 8, Y = 0.5, Z = 8 }
		t.expect(M.over(0, 3.2, 0, size)).toBe(true)
		t.expect(M.over(6, 3.2, 0, size)).toBe(false)
		t.expect(M.over(0, 12, 0, size)).toBe(false)
	end)
end
