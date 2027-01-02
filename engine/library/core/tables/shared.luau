--!strict
-- The rules of games at a table. Each is {new, moves, act, over, view}; seats count from 1.
-- over returns nil while it goes on, 0 for a draw, else the seat that has won.
local M = {}
type Roll = () -> number
export type Game = { new: (any, number, Roll) -> any, moves: (any, number) -> { string }, act: (any, number, string, Roll) -> boolean, over: (any) -> number?, view: (any, number) -> any }
local games: { [string]: Game } = {}
M.games = games
local red, blue, plain = "#e2574c", "#3f8cff", "#8a93a3"
local tones = { red, blue, "#f2b33c", "#4fb85a", "#a067e0", "#e07ab0" }
local function shuffle(list: { any }, roll: Roll)
	for i = #list, 2, -1 do
		local k = math.min(i, 1 + math.floor(roll() * i))
		list[i], list[k] = list[k], list[i]
	end
end
-- ---------------------------------------------------------------- lines
-- So many of one's own in a row. With drop a piece falls to the bottom of its column.
games.line = {
	new = function(o: any): any
		local grid = {}
		for i = 1, o.columns * o.rows do
			grid[i] = 0
		end
		return { grid = grid, columns = o.columns, rows = o.rows, need = o.need, drop = o.drop, last = 0 }
	end,
	moves = function(s: any): { string }
		local out = {}
		for i, v in s.grid do
			if v == 0 and (not s.drop or i > s.columns * (s.rows - 1) or s.grid[i + s.columns] ~= 0) then
				table.insert(out, tostring(i))
			end
		end
		return out
	end,
	act = function(s: any, seat: number, key: string): boolean
		local i = tonumber(key)
		if not i or s.grid[i] ~= 0 then
			return false
		end
		if s.drop then
			while i + s.columns <= #s.grid and s.grid[i + s.columns] == 0 do
				i += s.columns
			end
		end
		s.grid[i], s.last = seat, i
		return false
	end,
	over = function(s: any): number?
		local full = true
		for i, seat in s.grid do
			if seat == 0 then
				full = false
				continue
			end
			local x, y = (i - 1) % s.columns, (i - 1) // s.columns
			for _, way in { { 1, 0 }, { 0, 1 }, { 1, 1 }, { 1, -1 } } do
				local n = 1
				while n < s.need do
					local a, b = x + way[1] * n, y + way[2] * n
					if a < 0 or a >= s.columns or b < 0 or b >= s.rows or s.grid[b * s.columns + a + 1] ~= seat then
						break
					end
					n += 1
				end
				if n >= s.need then
					return seat
				end
			end
		end
		return if full then 0 else nil
	end,
	view = function(s: any): any
		local cells = {}
		for i, v in s.grid do
			cells[i] = { key = tostring(i), text = if v == 0 then "" elseif v == 1 then "X" else "O", color = if v == 0 then plain else tones[v] }
		end
		return { cells = cells, columns = s.columns }
	end,
}
-- ---------------------------------------------------------------- pairs
-- Cards face down; two alike are kept and give another turn.
local faces = { "star", "heart", "gem", "key", "crown", "bolt", "shell", "flower", "egg", "apple", "paw", "fish", "shield", "rocket", "book", "torch", "ring", "bag" }
games.pairs = {
	new = function(o: any, seats: number, roll: Roll): any
		local cards = {}
		for i = 1, math.min(#faces, o.columns * o.rows // 2) do
			table.insert(cards, i)
			table.insert(cards, i)
		end
		shuffle(cards, roll)
		local got = {}
		for i = 1, seats do
			got[i] = 0
		end
		return { cards = cards, columns = o.columns, shown = {}, got = got, left = #cards }
	end,
	moves = function(s: any): { string }
		local out = {}
		for i, v in s.cards do
			if v ~= 0 and not (#s.shown == 1 and s.shown[1] == i) then
				table.insert(out, tostring(i))
			end
		end
		return out
	end,
	act = function(s: any, seat: number, key: string): boolean
		local i = tonumber(key) :: number
		if #s.shown >= 2 then
			s.shown = {}
		end
		table.insert(s.shown, i)
		if #s.shown < 2 then
			return true
		end
		local a = s.shown[1]
		if s.cards[a] == s.cards[i] then
			s.cards[a], s.cards[i] = 0, 0
			s.shown = {}
			s.got[seat] += 1
			s.left -= 2
			return true
		end
		return false
	end,
	over = function(s: any): number?
		if s.left > 0 then
			return nil
		end
		local best, who = -1, 0
		for seat, n in s.got do
			if n > best then
				best, who = n, seat
			elseif n == best then
				who = 0
			end
		end
		return who
	end,
	view = function(s: any): any
		local cells = {}
		for i, v in s.cards do
			local open = table.find(s.shown, i) ~= nil
			cells[i] = { key = tostring(i), icon = if open then faces[v] else nil, text = "", color = if v == 0 then "#3a4150" elseif open then "#f4f1e6" else blue, off = v == 0 }
		end
		return { cells = cells, columns = s.columns, scores = s.got }
	end,
}
-- ---------------------------------------------------------------- shed
-- A card of the same colour or number goes on the pile, else one draws. First empty hand wins.
local function fits(s: any, card: any): boolean
	return card.c == s.top.c or card.n == s.top.n
end
local function draw(s: any, seat: number, roll: Roll)
	if #s.deck == 0 then
		s.deck, s.pile = s.pile, {}
		shuffle(s.deck, roll)
	end
	local card = table.remove(s.deck)
	if card then
		table.insert(s.hands[seat], card)
	end
end
games.shed = {
	new = function(o: any, seats: number, roll: Roll): any
		local deck = {}
		for c = 1, 4 do
			for n = 0, 9 do
				table.insert(deck, { c = c, n = n })
				table.insert(deck, { c = c, n = n })
			end
			-- 10 makes the next one wait, 11 lets them draw two.
			table.insert(deck, { c = c, n = 10 })
			table.insert(deck, { c = c, n = 11 })
		end
		shuffle(deck, roll)
		local s: any = { deck = deck, pile = {}, hands = {}, seats = seats, top = nil, skip = false, two = false, dry = 0 }
		for seat = 1, seats do
			s.hands[seat] = {}
			for _ = 1, o.hand do
				table.insert(s.hands[seat], table.remove(deck))
			end
		end
		for i, card in deck do
			if card.n < 10 then
				s.top = table.remove(deck, i)
				break
			end
		end
		return s
	end,
	moves = function(s: any, seat: number): { string }
		local out = {}
		for i, card in s.hands[seat] do
			if fits(s, card) then
				table.insert(out, "c" .. i)
			end
		end
		return if #out > 0 then out else { "draw" }
	end,
	act = function(s: any, seat: number, key: string, roll: Roll): boolean
		if key == "draw" then
			draw(s, seat, roll)
			s.dry += 1
			return false
		end
		s.dry = 0
		local card = table.remove(s.hands[seat], tonumber(string.sub(key, 2)) :: number)
		table.insert(s.pile, s.top)
		s.top = card
		if card.n >= 10 then
			if card.n == 11 then
				local other = seat % s.seats + 1
				draw(s, other, roll)
				draw(s, other, roll)
			end
			s.skip = true
		end
		return false
	end,
	over = function(s: any): number?
		for seat, hand in s.hands do
			if #hand == 0 then
				return seat
			end
		end
		return if s.dry > 60 then 0 else nil
	end,
	view = function(s: any, seat: number): any
		local function face(card: any): string
			return if card.n == 10 then "Skip" elseif card.n == 11 then "+2" else tostring(card.n)
		end
		local hand, moves = {}, games.shed.moves(s, seat)
		for i, card in s.hands[seat] or {} do
			table.insert(hand, { key = "c" .. i, text = face(card), color = tones[card.c], off = not table.find(moves, "c" .. i) })
		end
		table.insert(hand, { key = "draw", text = "Draw", color = plain, off = moves[1] ~= "draw" })
		local scores = {}
		for i, other in s.hands do
			scores[i] = #other
		end
		return { cells = { { key = "top", text = face(s.top), color = tones[s.top.c], off = true } }, columns = 1, choices = hand, scores = scores }
	end,
}
-- ---------------------------------------------------------------- dice
-- Roll as often as one dares: a one loses what this turn has brought.
games.dice = {
	new = function(o: any, seats: number): any
		local got = {}
		for i = 1, seats do
			got[i] = 0
		end
		return { got = got, now = 0, last = 0, goal = o.goal }
	end,
	moves = function(s: any): { string }
		return if s.now > 0 then { "roll", "hold" } else { "roll" }
	end,
	act = function(s: any, seat: number, key: string, roll: Roll): boolean
		if key == "hold" then
			s.got[seat] += s.now
			s.now = 0
			return false
		end
		s.last = math.min(6, 1 + math.floor(roll() * 6))
		if s.last == 1 then
			s.now = 0
			return false
		end
		s.now += s.last
		return true
	end,
	over = function(s: any): number?
		for seat, n in s.got do
			if n >= s.goal then
				return seat
			end
		end
		return nil
	end,
	view = function(s: any): any
		return { about = `{if s.last > 0 then s.last else "-"}   +{s.now}   / {s.goal}`, choices = { { key = "roll", text = "Roll", color = "#4fb85a" }, { key = "hold", text = "Hold", color = "#f2b33c", off = s.now == 0 } }, scores = s.got }
	end,
}
local function copy(v: any): any
	if type(v) ~= "table" then
		return v
	end
	local out = {}
	for k, one in v do
		out[k] = copy(one)
	end
	return out
end
--- Whose turn comes after this one.
function M.next(s: any, seat: number, seats: number, again: boolean): number
	if again then
		return seat
	end
	local step = if s.skip then 2 else 1
	s.skip = false
	return (seat - 1 + step) % seats + 1
end
--- What a machine plays: it wins when it can, stops somebody from winning, else what comes.
function M.think(kind: string, s: any, seat: number, seats: number, roll: Roll): string
	local rules = M.games[kind]
	local all = rules.moves(s, seat)
	if kind == "line" then
		for _, who in { seat, seat % seats + 1 } do
			for _, key in all do
				local try = copy(s)
				rules.act(try, who, key, roll)
				if rules.over(try) == who then
					return key
				end
			end
		end
	elseif kind == "dice" then
		return if s.now >= 15 or s.got[seat] + s.now >= s.goal then "hold" else "roll"
	end
	return all[math.min(#all, 1 + math.floor(roll() * #all))]
end
return M
