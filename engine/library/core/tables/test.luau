--!strict
local M = require("./shared")
return function(t: any)
	local function play(kind: string, o: any, keys: { string }): any
		local rules = M.games[kind]
		local s, seat = rules.new(o, 2, math.random), 1
		for _, key in keys do
			assert(table.find(rules.moves(s, seat), key), key .. " is not allowed")
			seat = M.next(s, seat, 2, rules.act(s, seat, key, math.random))
		end
		return rules.over(s), s
	end
	t.test("three in a row, a draw, four that fall", function()
		local small = { columns = 3, rows = 3, need = 3, drop = false }
		t.expect(play("line", small, { "1", "4", "2", "5", "3" })).toBe(1)
		t.expect(play("line", small, { "3", "1", "5", "4", "7" })).toBe(1)
		t.expect(play("line", small, { "1", "2", "3", "5", "4", "6", "8", "7", "9" })).toBe(0)
		t.expect(play("line", small, { "1", "2" })).toBe(nil)
		local big = { columns = 7, rows = 6, need = 4, drop = true }
		t.expect(play("line", big, { "36", "37", "29", "30", "22", "23", "15" })).toBe(1)
		t.expect(#M.games.line.moves(M.games.line.new(big, 2, math.random), 1)).toBe(7)
	end)
	t.test("the machine wins when it can and blocks when it must", function()
		local s = M.games.line.new({ columns = 3, rows = 3, need = 3, drop = false }, 2, math.random)
		s.grid = { 1, 1, 0, 2, 2, 0, 0, 0, 0 }
		t.expect(M.think("line", s, 2, 2, math.random)).toBe("6")
		s.grid = { 1, 1, 0, 2, 0, 0, 0, 0, 0 }
		t.expect(M.think("line", s, 2, 2, math.random)).toBe("3")
	end)
	t.test("a found pair gives another turn", function()
		local s = M.games.pairs.new({ columns = 4, rows = 3 }, 2, math.random)
		t.expect({ #s.cards, s.left }).toEqual({ 12, 12 })
		local a = 1
		local b = table.find(s.cards, s.cards[1], 2) :: number
		t.expect({ M.games.pairs.act(s, 1, tostring(a), math.random), M.games.pairs.act(s, 1, tostring(b), math.random), s.got[1] == 1 }).toEqual({ true, true, true })
	end)
	t.test("every game comes to an end when machines play it", function()
		for kind, o in { line = { columns = 7, rows = 6, need = 4, drop = true }, pairs = { columns = 4, rows = 4 }, shed = { hand = 5 }, dice = { goal = 50 } } :: { [string]: any } do
			for seats = 2, if kind == "line" then 2 else 4 do
				local rules = M.games[kind]
				local s, seat, n = rules.new(o, seats, math.random), 1, 0
				while rules.over(s) == nil do
					local key = M.think(kind, s, seat, seats, math.random)
					assert(table.find(rules.moves(s, seat), key), kind)
					rules.view(s, seat)
					seat = M.next(s, seat, seats, rules.act(s, seat, key, math.random))
					n += 1
					assert(n < 20000, kind .. " never ends")
				end
			end
		end
	end)
	t.test("nobody reads the cards of somebody else", function()
		local s = M.games.shed.new({ hand = 5 }, 3, math.random)
		local view = M.games.shed.view(s, 2)
		t.expect({ #view.choices, view.scores }).toEqual({ 6, { 5, 5, 5 } })
	end)
end
