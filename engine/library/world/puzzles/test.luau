--!strict
local M = require("./shared") :: any
return function(t: any)
	local seed = 7
	local function roll(): number
		seed = (seed * 16807) % 2147483647
		return seed / 2147483647
	end
	t.test("an order uses every piece before one comes again", function()
		for _ = 1, 50 do
			local seen = {}
			for _, i in M.order(4, 4, roll) do
				assert(not seen[i] and i >= 1 and i <= 4, "Twice the same")
				seen[i] = true
			end
			assert(#M.order(3, 7, roll) == 7, "Too short")
		end
	end)
	t.test("a memory never shows the same twice in a row", function()
		for _ = 1, 50 do
			local list = M.echo(3, 8, roll)
			for i = 2, 8 do
				assert(list[i] ~= list[i - 1], "Nobody sees a light that stays on")
			end
		end
	end)
	t.test("lights can always be solved and never are from the start", function()
		for n = 1, 7 do
			for _ = 1, 20 do
				local start = M.lights(n, roll)
				assert(table.find(start, false), "Solved before anybody came")
				local found = false
				for mask = 0, 2 ^ n - 1 do
					local lit = table.clone(start)
					for i = 1, n do
						if bit32.extract(mask, i - 1) == 1 then
							M.switch(lit, i)
						end
					end
					found = found or not table.find(lit, false)
				end
				assert(found, "Nobody can solve it")
			end
		end
	end)
	t.test("codes and turns", function()
		for _ = 1, 50 do
			assert(string.match(M.code(5, roll), "^%d%d%d%d%d$"), "No code")
			assert(M.turns(3, roll)[1] ~= 0, "Solved before anybody came")
		end
	end)
end
