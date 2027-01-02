--!strict
local M = require("./shared")
return function(t: any)
	t.test("speed grows with every step and never passes the top", function()
		local last = 0
		for _, power in { 0, 1, 5, 40, 1000, 1e6 } do
			local v = M.walk(power, 8, 0.138, 90)
			t.expect(v > last).toBe(true)
			last = v
		end
		t.expect(M.walk(0, 8, 0.138, 90)).toBe(16)
		t.expect(M.walk(1e15, 8, 0.138, 90)).toBe(90)
	end)
	t.test("only walked ground counts", function()
		t.expect(M.walked(3, 16, 0.2)).toBe(3)
		t.expect(M.walked(80, 16, 0.2)).toBe(0)
	end)
	t.test("steps keep their remainder", function()
		local sum, rest = 0, 0
		for _ = 1, 10 do
			local n
			n, rest = M.steps(rest, 3, 4)
			sum += n
		end
		t.expect(sum).toBe(7)
		t.expect(rest).toBe(2)
	end)
	t.test("the goal follows speed, stages and the new start", function()
		local s: any = { stages = { { need = 0, coins = 5 }, { need = 40, coins = 9 } }, next = 1, power = 0, word = "Speed", short = tostring }
		local function kind(): string
			local _, _, k = M.goal(s)
			return k
		end
		t.expect(kind()).toBe("run")
		s.next = 2
		t.expect(kind()).toBe("train")
		s.better = { name = "Belt", gain = 8 }
		t.expect(kind()).toBe("buy")
		s.power = 50
		t.expect(kind()).toBe("run")
		s.next = 3
		t.expect(kind()).toBe("run")
		s.rebirth = { need = 45, factor = "2" }
		t.expect(kind()).toBe("rebirth")
	end)
	t.test("notes climb and start again", function()
		t.expect(M.note(2) > M.note(1)).toBe(true)
		t.expect(M.note(16)).toBe(M.note(1))
		t.expect(M.note(6) - M.note(1)).toBe(12)
	end)
end
