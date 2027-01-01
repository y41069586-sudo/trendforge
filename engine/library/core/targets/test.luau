--!strict
local M = require("./shared")
return function(t: any)
	local function who(team: string?, player: boolean): any
		return { team = team, player = player }
	end
	t.test("players fight only when the game says so", function()
		t.expect(M.hostile("none", who("red", true), who("blue", true))).toBe(false)
		t.expect(M.hostile("teams", who("red", true), who("red", true))).toBe(false)
		t.expect(M.hostile("teams", who("red", true), who("blue", true))).toBe(true)
		t.expect(M.hostile("teams", who(nil, true), who(nil, true))).toBe(true)
		t.expect(M.hostile("all", who("red", true), who("red", true))).toBe(true)
		t.expect(M.hostile("none", who(nil, true), who("wild", false))).toBe(true)
		t.expect(M.hostile("all", who(nil, false), who(nil, true))).toBe(false)
	end)
	t.test("a line meets the nearest ball, not the one behind", function()
		local balls = { { at = Vector3.new(0, 0, -20), r = 2 }, { at = Vector3.new(0, 1, -10), r = 2 }, { at = Vector3.new(0, 0, 5), r = 1 } }
		local way, i = M.struck(Vector3.zero, Vector3.new(0, 0, -1), 50, balls)
		t.expect(i).toBe(2)
		t.expect(way).toBeCloseTo(10 - math.sqrt(3), 0.001)
		t.expect((M.struck(Vector3.zero, Vector3.new(0, 0, -1), 5, balls))).toBeNil()
		t.expect(M.fade(40, 10, 10)).toBe(10)
	end)
end
