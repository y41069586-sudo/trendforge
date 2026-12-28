--!strict
local M = require("./shared")
return function(t: any)
	t.test("fog preserves presets and clamps extremes", function()
		t.expect({ M.fog(0.5, 4, 0.5) }).toEqual({ 0.5, 4 })
		t.expect({ M.fog(0.8, 8, 1) }).toEqual({ 1, 10 })
	end)
	t.test("the own colour keeps the brightness of the preset", function()
		local night = { R = 0.1, G = 0.2, B = 0.2 }
		local violet = { R = 0.5, G = 0.25, B = 1 }
		local r, _, b = M.tone(night :: any, violet :: any, 1)
		t.expect(math.floor(b * 100 + 0.5)).toEqual(20)
		t.expect(math.floor(r * 100 + 0.5)).toEqual(10)
	end)
end
