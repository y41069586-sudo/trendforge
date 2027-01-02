--!strict
local M = require("./shared")

return function(t: any)
	local cfg = { delay = 20, first = true }
	t.test("the first goal is shown at once and not up close", function()
		local track = M.follow(nil, 50, 0, 0, 50, 0)
		t.expect(M.shown(track, 50, 0, cfg)).toBe(true)
		t.expect(M.shown(track, 5, 0, cfg)).toBe(false)
		t.expect(M.shown(track, 50, 0, { delay = 20, first = false })).toBe(false)
	end)
	t.test("later goals wait until somebody is stuck", function()
		local track = M.follow(M.follow(nil, 50, 0, 0, 50, 0), 0, 0, 90, 90, 10)
		t.expect(M.shown(track, 90, 12, cfg)).toBe(false)
		t.expect(M.shown(track, 90, 31, cfg)).toBe(true)
		-- Walking towards it restarts the wait.
		track = M.follow(track, 0, 0, 90, 70, 31)
		t.expect(M.shown(track, 70, 32, cfg)).toBe(false)
	end)
	t.test("the trail follows the way around corners and stays short", function()
		local v = function(x: number, z: number)
			return { X = x, Y = 0, Z = z }
		end
		local list = M.spread({ v(0, 0), v(10, 0), v(10, 100) }, 4, 6)
		t.expect(#list).toBe(6)
		t.expect(math.abs(list[1][1] - 4.8) < 1e-6).toBe(true)
		-- Behind the corner it turns with the way.
		t.expect(list[3][4]).toBe(0)
		t.expect(list[3][5]).toBe(1)
		t.expect(math.abs(list[3][3] - 2.8) < 1e-6).toBe(true)
		t.expect(#M.spread({}, 4, 6)).toBe(0)
		t.expect(M.fade(1, 0.12 / 1.4) < 0.3).toBe(true)
		t.expect(M.fade(1, 1.2) == 1).toBe(true)
	end)
	t.test("what nobody has found calls, one at a time and never twice in a row", function()
		local calls = { { spot = "B", after = 200 }, { spot = "A", after = 100 } }
		t.expect(M.due(calls, {}, 90, 999)).toBe(nil)
		t.expect(M.due(calls, {}, 120, 999)).toBe(2)
		-- Both are due: the one whose time came first.
		t.expect(M.due(calls, {}, 300, 999)).toBe(2)
		t.expect(M.due(calls, { [2] = true }, 300, 999)).toBe(1)
		t.expect(M.due(calls, { [2] = true }, 120, 999)).toBe(nil)
		-- Somebody who just had one is left alone for a while.
		t.expect(M.due(calls, {}, 300, 10)).toBe(nil)
		t.expect(M.due({}, {}, 300, 999)).toBe(nil)
	end)
	t.test("nothing on the ground calls somebody who is in the air", function()
		local function busy(player: any, ride: any): boolean
			return M.busy(function(name)
				return player[name]
			end, function(name)
				return ride[name]
			end)
		end
		t.expect(busy({ Aboard = true }, { Flight = "flying", Progress = 0 })).toBe(true)
		t.expect(busy({ Aboard = true }, { Flight = "parked", Progress = 48 })).toBe(true)
		t.expect(busy({ Aboard = true }, { Flight = "parked", Progress = 0 })).toBe(false)
		t.expect(busy({}, { Flight = "flying", Progress = 30 })).toBe(false)
		t.expect(busy({ Hidden = true }, {})).toBe(true)
	end)
end
