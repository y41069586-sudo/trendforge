--!strict
local M = require("./shared") :: any

return function(t: any)
	t.test("clothes fit every body", function()
		assert(M.fit("body", { 2, 2, 1 }) == 1, "A usual body needs no other size")
		assert(M.fit("body", { 1, 1, 0.6 }) == 0.5, "A small body gets small things")
		assert(M.fit("head", { 2, 1.2, 1 }) == 1, "The wide box of an old head makes a cap no larger")
		assert(M.find({ { name = "pilot" } }, "pilot").name == "pilot" and M.find({}, "x") == nil, "An outfit is found by its name")
		-- Old and new avatars both have a place for everything.
		for place, names in M.places do
			assert(#names >= 1 and M.drawn[place], place)
		end
	end)
end
