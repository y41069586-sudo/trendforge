--!strict
local M = require("./shared")
return function(t: any)
	local up = {
		{ key = "a", effect = "speed", value = 1.2, color = "" },
		{ key = "b", effect = "speed", value = 1.4, color = "" },
		{ key = "c", effect = "trail", value = 1, color = "ff0000" },
	}
	local passes = { { key = "p", effect = "speed", value = 2, color = "" }, { key = "q", effect = "bag", value = 10, color = "" } }
	t.test("nothing bought changes nothing", function()
		local r = M.total(up, {}, passes, function()
			return false
		end)
		t.expect(r.speed).toBe(1)
		t.expect(r.coins).toBe(1)
		t.expect(r.trail).toBe(nil)
	end)
	t.test("upgrades replace each other and passes multiply", function()
		local r = M.total(up, { a = true, b = true, c = true }, passes, function()
			return true
		end)
		t.expect(r.speed).toBe(2.8)
		t.expect(r.bag).toBe(10)
		t.expect(r.trail).toBe("ff0000")
	end)
end
