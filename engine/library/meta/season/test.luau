--!strict
local M = require("./shared")
return function(t: any)
	t.test("the last day counts as a whole", function()
		local a = M.ends("2027-03-31") :: number
		t.expect(a - (M.ends("2027-03-30") :: number)).toBe(86400)
		t.expect(M.ends("soon")).toBeNil()
	end)
	t.test("levels stop at the last one", function()
		local level, more = M.level(250, 100, 10)
		t.expect(level).toBe(2)
		t.expect(more).toBe(50)
		t.expect(M.level(99999, 100, 10)).toBe(10)
	end)
end
