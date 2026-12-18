--!strict
local M = require("./shared")

return function(t: any)
	t.test("cap survives cooldown", function()
		local s, c = {}, { cooldown = 10, limit = 2 }
		for _, v in { { 0, true }, { 1, false }, { 10, true }, { 20, false } } do
			t.expect(M.take(s, c, v[1])).toBe(v[2])
		end
	end)
	t.test("no implicit effect or unverified asset on fallback", function()
		local assets = { Yell = { type = "sound", id = 1, verified = false } }
		t.expect(M.effect(assets, "Face", "Yell", nil, 1)).toBeNil()
		t.expect(M.effect(assets, "Face", "Yell", "invalid cue", 1)).toBeNil()
		t.expect(M.effect(assets, "Face", "Yell", "Pulse", 1)).toEqual({ cue = "Pulse", duration = 1 })
	end)
	t.test("only approved media replace the procedural effect", function()
		local assets: any = { Yell = { type = "sound", id = 1, verified = true } }
		t.expect(M.effect(assets, "Face", "Yell", "Pulse", 1)).toEqual({ cue = "Pulse", duration = 1, sound = "Yell" })
		assets.Face = { type = "image", id = 2, verified = true }
		t.expect(M.effect(assets, "Face", "Yell", "Pulse", 1)).toEqual({ image = "Face", sound = "Yell" })
	end)
end
