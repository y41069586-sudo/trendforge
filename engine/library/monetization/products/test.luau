--!strict
local M = require("./shared")

return function(t: any)
	t.test("replayed receipt after spending does not restore a credit", function()
		local d = {}
		t.expect(M.credit(d, "1", "revive")).toBe(true)
		t.expect(M.credit(d, "1", "revive")).toBe(false)
		t.expect(M.spend(d, "revive")).toBe(true)
		t.expect(M.credit(d, "1", "revive")).toBe(false)
		t.expect(M.spend(d, "revive")).toBe(false)
		t.expect(function()
			M.credit(d, "1", "other")
		end).toThrow("conflict")
	end)
	t.test("reconciliation after unknown commit result", function()
		local Save = require("../../core/save/shared")
		local s = Save.claim(nil, "a", 0, 10, 1, {})
		M.credit(s.data, "2", "revive")
		local stored = Save.write(s, "a", 1, 10, s.data, false)
		local reconnect = Save.claim(stored, "b", 12, 10, 1, {})
		M.credit(reconnect.data, "2", "revive")
		t.expect(reconnect.data.credits.revive).toBe(1)
	end)
	t.test("receipt handler requires confirmed persistence and grants once", function()
		local data = {}
		local signals = 0
		local available = false
		local receive = M.receiptHandler({ [7] = "Revive" }, function(id)
			return id == 1
		end, function(_, update)
			return available and update(data)
		end, function()
			signals += 1
		end, "pending", "granted")
		local info = { PlayerId = 1, ProductId = 7, PurchaseId = "test" }
		t.expect(receive(info)).toBe("pending")
		t.expect(signals).toBe(0)
		available = true
		t.expect(receive({ PlayerId = 2, ProductId = 7 })).toBe("pending")
		t.expect(receive({ PlayerId = 1, ProductId = 8 })).toBe("pending")
		t.expect(receive(info)).toBe("granted")
		t.expect(receive(info)).toBe("granted")
		t.expect(M.spend(data, "Revive")).toBe(true)
		t.expect(receive(info)).toBe("granted")
		t.expect(M.spend(data, "Revive")).toBe(false)
		t.expect(signals).toBe(1)
	end)
end
