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
end
