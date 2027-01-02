--!strict
local M = require("./shared") :: any
return function(t: any)
	local function when(fact: string, least: number, most: number): any
		return { fact = fact, least = least, most = most }
	end
	local endings = { { key = "best", when = { when("helped", 3, 99), when("caught", 0, 0) } }, { key = "good", when = { when("helped", 1, 99) } }, { key = "rest", when = {} } }
	t.test("the first that fits comes, the last one always", function()
		assert(M.pick(endings, { helped = 3 }).key == "best", "All conditions are true")
		assert(M.pick(endings, { helped = 3, caught = 1 }).key == "good", "One is not")
		assert(M.pick(endings, {}).key == "rest", "Nothing was done")
		assert(M.pick({ endings[1] }, {}) == nil, "None fits")
	end)
	t.test("a group and its vote", function()
		local all = M.together({ { a = 1, b = -4 }, { a = 3, b = 2 } })
		assert(all.a == 3 and all.b == -4, "The strongest counts")
		assert(M.vote({ 2, 2, 1 }, 3) == 2 and M.vote({ 1, 2 }, 2) == 1 and M.vote({}, 2) == nil, "Wrong vote")
	end)
end
