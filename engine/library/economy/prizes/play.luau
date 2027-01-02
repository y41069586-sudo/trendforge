return function(t: any)
	local S, p = t.it, t.p
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil
	end)
	local coins, given = t.coins(p), t.hear(S.Given)
	local list = { { kind = "coins", key = "", amount = 40 }, { kind = "item", key = "ProofItem", amount = 2 }, { kind = "effect", key = "haste", amount = 20 } }
	local function once(d: any): boolean
		if d.proofTaken then
			return false
		end
		d.proofTaken = true
		return true
	end
	assert(S:Give(p, list, "Found", once), "It gives nothing")
	t.run(0.5)
	assert(t.coins(p) == coins + 40 and t.saved(p).items.ProofItem == 2 and t.server("core/effects"):Has(p, "haste"), "Something of it is missing")
	assert(t.client.gui:FindFirstChild("Prizes"), "Nobody sees what it was")
	assert(not S:Give(p, list, "Found", once) and t.coins(p) == coins + 40, "One prize is given twice")
	local own = 0
	S:Kind("proof", function(_who, _key, n)
		own += n
		return true
	end)
	S:Give(p, { { kind = "proof", key = "x", amount = 3 } }, false)
	assert(own == 3 and given.n == 2, "An own kind is not given")
	t.run(8)
	assert(not t.client.gui:FindFirstChild("Prizes"), "The cards never go away")
end
