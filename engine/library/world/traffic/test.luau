--!strict
local M = require("./shared") :: any

return function(t: any)
	t.test("everybody keeps to their way around a block", function()
		local city = { at = { 0, 0 }, columns = { 100, 80 }, rows = { 90 }, street = 40 }
		local blocks = M.blocks(city, 8)
		assert(#blocks == 2 and blocks[1][1] == 40 and blocks[1][2] == 140 and blocks[2][1] == 180, "Blocks lie where src/city.ts builds them")
		for _, back in { false, true } do
			local loop = M.loop(blocks[1], 14, 9, back)
			local px, pz = M.at(loop, 0)
			local all = 0
			for s = 1, math.floor(loop.long) do
				local x, z, yaw = M.at(loop, s)
				local dx, dz = x - px, z - pz
				local far = math.sqrt(dx * dx + dz * dz)
				assert(far > 0.95 and far < 1.02, `A smooth way, {far} at {s}`)
				assert(dx * math.sin(yaw) - dz * math.cos(yaw) > 0.95, "They look where they go")
				-- Never over the block they drive around.
				assert(x < 40 or x > 140 or z < 40 or z > 130, "A car on the pavement")
				px, pz = x, z
				all += far
			end
			assert(math.abs(all - loop.long) < 2, "The length of a loop")
		end
		-- The lanes of neighbours lie beside each other.
		local a, b = M.loop(blocks[1], 12, 9, false), M.loop(blocks[2], 12, 9, false)
		assert(b.x0 - a.x1 == 16, "Two lanes in one street")
		assert(M.pace(5, 20) == 0 and M.pace(80, 20) == 20, "They stop in time")
	end)
end
