--!strict
local M = require("./shared")
return function(t: any)
	t.test("failed trades preserve goods, partial recipes and upgrade eligibility", function()
		local account = {
			sell = function(_key: string, _n: number)
				return -1
			end,
			invest = function(_key: string, _n: number)
				return -1
			end,
		}
		local r = M.production({ goal = 20, upgradeCost = 3 }, function(n: number)
			return n * 3
		end, account)
		for _, i in { 3, 4, 5, 0, 1.5, 6 } do
			t.expect(r.advance(i)).toBe(false)
		end
		for _, i in { 2, 1, 3, 1 } do
			t.expect(r.advance(i)).toBe(true)
		end
		t.expect(r.advance(1)).toBe(false)
		t.expect(r.advance(4)).toBe(false)
		t.expect(r.snapshot().batch).toBe(1)
		t.expect(r.snapshot().score).toBe(0)
		account.sell = function(_key: string, n: number)
			return n
		end
		t.expect(r.advance(4)).toBe(true)
		t.expect(r.advance(4)).toBe(false)
		t.expect(r.snapshot().first).toBe(true)
		t.expect(r.advance(5)).toBe(false)
		t.expect(r.snapshot().boosted).toBe(false)
		t.expect(r.snapshot().score).toBe(3)
		t.expect(r.enabled(5)).toBe(true)
	end)
	t.test("only unloading credits the batch payout once", function()
		local r = M.new({ goal = 9, upgrade = false, required = false }, 3, function(n: number)
			return n * 2 - 1
		end)
		for _, i in { 1, 2 } do
			t.expect(r.advance(i)).toBe(true)
		end
		t.expect(r.snapshot().score).toBe(0)
		t.expect(r.advance(3)).toBe(true)
		t.expect(r.advance(3)).toBe(false)
		t.expect(r.snapshot().score).toBe(3)
		t.expect(r.advance(1)).toBe(true)
		t.expect(r.advance(3)).toBe(true)
		t.expect(r.snapshot().score).toBe(4)
	end)
	t.test("optional processing, investment and terminal state", function()
		local r = M.new({ goal = 5, upgrade = true, required = false }, 5)
		for _, i in { 0, 2, 4, 5, 6, 1.5 } do
			t.expect(r.advance(i)).toBe(false)
		end
		for _, i in { 1, 4, 1, 3 } do
			t.expect(r.advance(i)).toBe(true)
		end
		t.expect(r.advance(3)).toBe(false)
		t.expect(r.advance(5)).toBe(false)
		t.expect(r.advance(4)).toBe(true)
		t.expect(r.snapshot().score).toBe(3)
		t.expect(r.advance(5)).toBe(true)
		t.expect(r.snapshot().score).toBe(1)
		t.expect(r.advance(5)).toBe(false)
		for _, i in { 1, 3, 2, 4 } do
			t.expect(r.advance(i)).toBe(true)
		end
		t.expect(r.snapshot().done).toBe(true)
		for i = 1, 5 do
			t.expect(r.advance(i)).toBe(false)
		end
	end)
	t.test("required stops cannot be skipped or farmed and reset between trips", function()
		local r = M.new({ goal = 5, upgrade = false, required = true }, 4)
		for _ = 1, 2 do
			t.expect(r.advance(1)).toBe(true)
			t.expect(r.advance(3)).toBe(false)
			t.expect(r.advance(4)).toBe(false)
			t.expect(r.advance(2)).toBe(true)
			t.expect(r.advance(2)).toBe(false)
			t.expect(r.advance(3)).toBe(true)
			t.expect(r.advance(4)).toBe(true)
		end
		t.expect(r.snapshot().score).toBe(5)
	end)
end
