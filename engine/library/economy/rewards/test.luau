--!strict
local M = require("./shared")
return function(t: any)
	t.test("a goal pays once and only when reached", function()
		local goal = { stat = "Runs", count = 3, coins = 5, label = "" }
		local d: any = {}
		t.expect(M.claim(d, goal)).toBe(false)
		M.add(d, { Runs = 2 })
		M.add(d, { Runs = 1 })
		t.expect(M.claim(d, goal)).toBe(true)
		t.expect(M.claim(d, goal)).toBe(false)
	end)
	t.test("daily gifts follow each other and restart after a gap", function()
		local d: any = {}
		t.expect(M.take(d, 100, 3)).toBe(true)
		t.expect(M.take(d, 100, 3)).toBe(false)
		t.expect((M.gift(d, 101, 3))).toBe(2)
		M.take(d, 101, 3)
		M.take(d, 102, 3)
		t.expect((M.gift(d, 103, 3))).toBe(1)
		t.expect(M.take(d, 103, 3)).toBe(true)
		t.expect((M.gift(d, 110, 3))).toBe(1)
		-- A clock that runs backwards gives nothing.
		t.expect(M.take(d, 90, 3)).toBe(false)
	end)
	t.test("codes ignore case and blanks and work once", function()
		t.expect(M.clean(" new-Game 1")).toBe("NEWGAME1")
		local d: any = {}
		t.expect(M.redeem(d, "A")).toBe(true)
		t.expect(M.redeem(d, "A")).toBe(false)
	end)
end
