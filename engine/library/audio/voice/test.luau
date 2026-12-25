--!strict
local M = require("./shared")

return function(t: any)
	t.test("long lines take longer, a slow voice too", function()
		local short, long = M.long("Run.", 1), M.long("Go to the counter and take the key before the lights go out.", 1)
		t.expect(short >= 1.3).toBe(true)
		t.expect(long > short * 2).toBe(true)
		t.expect(M.long("Go to the counter and take the key.", 0.6) > M.long("Go to the counter and take the key.", 1)).toBe(true)
	end)
	t.test("an important line throws out what waits", function()
		local queue = {}
		M.push(queue, "a", false)
		M.push(queue, "b", false)
		M.push(queue, "c", true)
		t.expect(queue).toEqual({ "c" })
	end)
	t.test("murmuring follows the words and stays the same", function()
		local one, two = M.murmur("Hold still, please.", 0), M.murmur("Hold still, please.", 0)
		t.expect(one).toEqual(two)
		t.expect(#one >= 4).toBe(true)
		for i = 2, #one do
			t.expect(one[i].at > one[i - 1].at).toBe(true)
		end
	end)
end
