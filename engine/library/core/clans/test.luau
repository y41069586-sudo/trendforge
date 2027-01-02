--!strict
local M = require("./shared") :: any
return function(t: any)
	t.test("codes are six clear letters, typed in any way", function()
		local code = M.code(math.random)
		assert(#code == 6 and not string.find(code, "[01IO]"), code)
		assert(M.read(" ab-cd 23 ") == "ABCD23" and M.read("abc") == nil, "Wrong reading")
	end)
	t.test("levels need more and more, and end", function()
		local c = { level = 100, growth = 2, levels = 4 }
		assert(M.level(0, c) == 1 and M.level(99, c) == 1 and M.level(100, c) == 2 and M.level(299, c) == 2 and M.level(300, c) == 3, "Wrong level")
		assert(M.level(1e9, c) == 4, "No end")
	end)
	t.test("a club is founded, filled, led on and closed", function()
		local d: any = {}
		assert(M.found(d, "Brave Foxes", "BF", "#fff", "a") and not M.found(d, "X", "X", "#fff", "b"), "Founded twice")
		assert(M.join(d, 2) and not M.join(d, 2) and d.count == 2, "Too many")
		assert(not M.kick(d, "b", "a"), "Somebody else sends the leader away")
		assert(M.leave(d, "a") and d.lead == nil and d.count == 1, "The leader stays")
		local stays, change = M.come(d, "b")
		assert(stays and change and d.lead == "b", "Nobody leads")
		assert(M.leave(d, "b") and d.name == nil, "An empty club stays")
		assert(not M.join(d, 9) and M.come(d, "b") == false, "One joins nothing")
	end)
	t.test("who was sent away learns it when they come", function()
		local d: any = {}
		M.found(d, "Brave Foxes", "BF", "#fff", "a")
		M.join(d, 9)
		assert(M.kick(d, "a", "b") and not M.kick(d, "a", "b") and d.count == 1, "Sent away twice")
		local stays, change = M.come(d, "b")
		assert(not stays and change and next(d.out) == nil, "They stay, or the mark does")
	end)
end
