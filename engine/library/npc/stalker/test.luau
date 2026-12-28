--!strict
local M = require("./shared")
return function(t: any)
	t.test("whoever crouches in the dark is seen late, a torch gives away", function()
		local sneak, plain, torch = M.reach(50, false, false, true, false), M.reach(50, false, false, false, false), M.reach(50, false, true, false, true)
		t.expect(sneak < plain and plain < torch).toBe(true)
	end)
	t.test("nobody is found in the blink of an eye", function()
		local sure = 0
		local steps = 0
		while sure < 1 and steps < 200 do
			sure = M.notice(sure, 0.1, 20, 40, 1)
			steps += 1
		end
		t.expect(steps >= 5 and steps <= 15).toBe(true)
		t.expect(M.notice(0.5, 0.1, 60, 40, 1) < 0.5).toBe(true)
		t.expect(M.notice(0.5, 0.1, 20, 40, -1) < 0.5).toBe(true)
		t.expect(M.notice(0.5, 0.1, 5, 40, -1) > 0.5).toBe(true)
	end)
	t.test("a chase catches up from afar and eases off right behind somebody", function()
		t.expect(M.pace(18, 50) > 18).toBe(true)
		t.expect(M.pace(18, 5) < 18).toBe(true)
	end)
	t.test("it learns one thing after the other and says each of them once", function()
		local lessons = { { after = 4, what = "remember", text = "a" }, { after = 9, what = "quick", text = "b" } }
		local knows, new = M.learned(lessons, 2, 3)
		t.expect(knows.remember).toBeNil()
		t.expect(#new).toBe(0)
		knows, new = M.learned(lessons, 3, 4)
		t.expect(knows.remember).toBe(true)
		t.expect(new[1].text).toBe("a")
		knows, new = M.learned(lessons, 4, 9)
		t.expect(knows.remember and knows.quick).toBe(true)
		t.expect(#new).toBe(1)
	end)
	t.test("a tune has notes and silence", function()
		t.expect(M.tune("0 . -5 12")).toEqual({ 0, false, -5, 12 })
	end)
	t.test("whoever is watched while hiding is not hidden, whoever broke away is", function()
		t.expect(M.slipped(0.2, 12)).toBe(true)
		t.expect(M.slipped(2, 12)).toBe(false)
		t.expect(M.slipped(0.2, 60)).toBe(false)
	end)
	t.test("danger is felt before it is seen", function()
		t.expect(M.dread(20, "roam", 0) > M.dread(45, "roam", 0)).toBe(true)
		t.expect(M.dread(200, "hunt", 0) >= 0.4).toBe(true)
		t.expect(M.dread(5, "away", 1)).toBe(0)
	end)
	t.test("keys ring with every step and never twice alike", function()
		local n = 0
		local function chance()
			n = (n * 0.37 + 0.29) % 1
			return n
		end
		local a, b = M.rings("keys", chance), M.rings("keys", chance)
		t.expect(#a).toBe(4)
		t.expect(a[1].tone == b[1].tone and a[2].tone == b[2].tone and a[3].tone == b[3].tone).toBe(false)
		t.expect(a[4].after < 0.4).toBe(true)
		t.expect(#M.rings("nothing", chance)).toBe(0)
	end)
end
