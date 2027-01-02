--!strict
local M = require("./shared") :: any
return function(t: any)
	t.test("parts are read", function()
		local p = M.parts("3-5,8")
		assert(#p == 4 and p[1] == 3 and p[4] == 8, "A range and a single one")
	end)
	t.test("it runs up and runs down without a jump", function()
		assert(M.ran(0, true, 0, 1) == 0 and M.ran(0, true, 1, 1) == 0.5 and M.ran(0, true, 3, 1) == 2.5, "It runs up")
		assert(M.ran(2, false, 0, 1) == 2 and M.ran(2, false, 1, 1) == 2.5 and M.ran(2, false, 9, 1) == 2.5, "It comes to rest")
		assert(M.open(0, true, 1, 2) == 0.5 and M.open(0.5, false, 9, 2) == 0 and M.open(0.5, true, 9, 2) == 1, "It can turn back half open")
	end)
	t.test("movements go where they should", function()
		local function move(kind: string, amount: number): any
			return { kind = kind, axis = { 0, 1, 0 }, pivot = { 2, 0, 0 }, amount = amount, seconds = 4, phase = 0 }
		end
		local half = M.move(move("turn", 1), 2, 0) * Vector3.new(0, 0, 0)
		assert((half - Vector3.new(4, 0, 0)).Magnitude < 1e-3, "Half a round is the other side")
		assert((M.move(move("pump", 6), 2, 0).Position - Vector3.new(0, 6, 0)).Magnitude < 1e-3, "At half time it is at the top")
		assert(M.move(move("slide", 6), 99, 0).Position.Magnitude == 0 and math.abs(M.move(move("slide", 6), 0, 1).Position.Y - 6) < 1e-6, "Only the switch opens it")
		assert(M.lit(move("blink", 1), 1) and not M.lit(move("blink", 1), 3), "On and off")
	end)
	t.test("a chain of needs", function()
		local on: { [string]: boolean } = { a = true, b = true, c = false, x = true, y = true }
		local needs: { [string]: { string } } = { a = { "b" }, b = {}, c = {}, d = { "c" }, x = { "y" }, y = { "x" } }
		local function is(k: string): boolean
			return M.runs(k, function(key: string)
				return on[key] == true
			end, function(key: string)
				return needs[key]
			end)
		end
		assert(is("a") and not is("d") and not is("x"), "Only when all run, a circle never does")
	end)
end
