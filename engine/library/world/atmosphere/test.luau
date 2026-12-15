--!strict
local M = require("./shared")
return function(t: any)
	t.test("fog preserves presets and clamps extremes", function()
		t.expect({ M.fog(0.5, 4, 0.5) }).toEqual({ 0.5, 4 })
		t.expect({ M.fog(0.8, 8, 1) }).toEqual({ 1, 10 })
	end)
end
