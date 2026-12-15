--!strict
local M = require("./shared")

return function(t: any)
	t.test("missing targets rejected and default frees camera", function()
		t.expect(M.valid("fixed", nil)).toBe(false)
		t.expect(M.scripted("default")).toBe(false)
		t.expect(M.valid("overhead", nil)).toBe(true)
	end)
end
