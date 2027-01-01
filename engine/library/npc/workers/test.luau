--!strict
local M = require("./shared") :: any
return function(t: any)
	local cfg = { train = 80, harder = 1.5, more = 0.25, faster = 0.05, away = 2, share = 0.5 }
	t.test("prices grow", function()
		assert(M.price(100, 2, 0) == 100 and M.price(100, 2, 3) == 800 and M.train(cfg, 1) == 80 and M.train(cfg, 2) == 120, "Wrong prices")
		assert(M.more(cfg, 1) == 1 and M.more(cfg, 5) == 2 and math.abs(M.quick(cfg, 3) - 1.1) < 1e-9, "Wrong levels")
	end)
	t.test("a round and being away", function()
		local round = M.round({ Vector3.new(0, 0, 0), Vector3.new(0, 9, 20) }, { 2, 4 }, 10)
		assert(round == 10, "There, back and the work")
		assert(M.away(cfg, 100, 10) == 5 and M.away(cfg, 999999, 10) == 360 and M.away(cfg, -5, 10) == 0, "Not longer than allowed")
	end)
end
