--!strict
local M = require("./shared")

return function(t: any)
	t.test("expired lease cannot overwrite takeover", function()
		local a = M.claim(nil, "a", 0, 10, 1, {})
		t.expect(M.claim(a, "b", 9, 10, 1, {})).toBeNil()
		local b = M.claim(a, "b", 10, 10, 1, {})
		t.expect(M.write(b, "a", 11, 10, {}, false)).toBeNil()
		t.expect(M.write(a, "a", 10, 10, {}, false)).toBeNil()
		local row = M.write(b, "b", 11, 10, { coins = 4 }, true)
		t.expect(M.claim(row, "c", 12, 10, 1, {}).data.coins).toBe(4)
	end)
	t.test("migration is isolated and fails closed", function()
		local row = { version = 1, data = { bag = {} } }
		t.expect(M.claim(row, "a", 0, 10, 2, {})).toBeNil()
		local s = M.claim(row, "a", 0, 10, 2, {
			function(d)
				d.bag.item = true
				return d
			end,
		})
		t.expect(row.data.bag.item).toBeNil()
		t.expect(s.data.bag.item).toBe(true)
		t.expect(M.claim(s, "a", 0, 10, 1, {})).toBeNil()
	end)
	t.test("invalid values cannot enter a save", function()
		t.expect(function()
			M.copy({ cash = math.huge })
		end).toThrow("invalid")
	end)
end
