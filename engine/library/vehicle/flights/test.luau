--!strict
local M = require("./shared")
local cfg: any = { base = 20, perHundred = 10 }
return function(t: any)
	t.test("jobs lead to the next strip and back", function()
		t.expect(M.target(1, 2) == 2 and M.target(2, 2) == 1 and M.target(1, 1) == 1).toBe(true)
		t.expect(M.job(1, 2, 4, 500, { "a", "b", "c" }).goods == "b").toBe(true)
	end)
	t.test("something new comes with almost every early flight", function()
		local goods, ranks = { "a", "b", "c", "d", "e", "f" }, { "1", "2", "3", "4", "5" }
		local quiet, longest = 0, 0
		for done = 1, 12 do
			local fresh = M.known(done, #goods) > M.known(done - 1, #goods)
			local up = (M.rank(done, ranks)) > (M.rank(done - 1, ranks))
			local first = done == 3
			quiet = if fresh or up or first then 0 else quiet + 1
			longest = math.max(longest, quiet)
		end
		t.expect(longest <= 1).toBe(true)
		t.expect(M.job(1, 2, 4, 500, goods).goods).toBe("d")
	end)
	t.test("a flight in a hurry pays double in time and normal when late", function()
		t.expect(M.limit(2, 900, 80) == nil and M.limit(4, 900, 80) == nil).toBe(true)
		t.expect((M.limit(3, 900, 80) :: number) > 900 / 80 + 30).toBe(true)
		t.expect(M.pay(460, cfg, 1, true) == 120 and M.pay(460, cfg, 1, false) == 60 and M.pay(460, cfg, 3) == 90).toBe(true)
	end)
	t.test("only a gentle landing on the right strip counts", function()
		local job = M.job(1, 2, 0, 500, { "a" })
		t.expect(M.arrived(job, 2, true)).toBe(true)
		t.expect(not M.arrived(job, 1, true) and not M.arrived(job, nil, true)).toBe(true)
		local ok, why = M.arrived(job, 2, false)
		t.expect(not ok and why == "rough").toBe(true)
	end)
	t.test("a round trip has to leave the field", function()
		local job = M.job(1, 1, 0, 0, { "a" })
		t.expect(not M.arrived(job, 1, true)).toBe(true)
		job.away = true
		t.expect(M.arrived(job, 1, true)).toBe(true)
	end)
	t.test("longer flights pay more", function()
		t.expect(M.pay(0, cfg) == 20 and M.pay(460, cfg) == 60).toBe(true)
	end)
	t.test("the hint follows the flight", function()
		t.expect(M.hint("taxi", 12.7, 900, 45):find("12") ~= nil and M.hint("climb", 80, 900, 45):find("252 m") ~= nil).toBe(true)
		t.expect(M.hint("descent", 60, 100, 45):find("touch down") ~= nil).toBe(true)
	end)
end
