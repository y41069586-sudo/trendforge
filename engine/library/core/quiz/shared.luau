--!strict
local M = {}
--- Typed answers are read kindly: no capitals, no accents of spacing, one slip in long words.
function M.plain(text: string): string
	return (string.gsub(string.lower(text), "[%s%p]+", ""))
end
local function slips(a: string, b: string): number
	local row: { [number]: number } = { [0] = 0 }
	for j = 1, #b do
		row[j] = j
	end
	for i = 1, #a do
		local before = row[0]
		row[0] = i
		for j = 1, #b do
			local old = row[j]
			row[j] = math.min(row[j] + 1, row[j - 1] + 1, before + (if string.byte(a, i) == string.byte(b, j) then 0 else 1))
			before = old
		end
	end
	return row[#b]
end
function M.right(question: any, answer: string): boolean
	local given = M.plain(answer)
	if given == "" then
		return false
	end
	for _, want in question.right do
		local good = M.plain(want)
		if given == good or (question.kind == "say" and #good >= 6 and math.abs(#given - #good) <= 1 and not tonumber(good) and slips(given, good) <= 1) then
			return true
		end
	end
	return false
end
--- Points for being quick: the full ones at once, half of them at the end.
function M.points(most: number, used: number, seconds: number): number
	return math.floor(most * (1 - 0.5 * math.clamp(used / math.max(0.1, seconds), 0, 1)) + 0.5)
end
--- A sum that fits the level, with wrong answers that look right.
function M.sum(level: number, roll: () -> number): any
	local function n(a: number, b: number): number
		return a + math.floor(roll() * (b - a + 1) * 0.999999)
	end
	local a, b, sign, result
	if level >= 3 and roll() < 0.5 then
		a, b, sign = n(3, 5 + level), n(3, 5 + level), "x"
		result = a * b
	elseif roll() < 0.5 then
		a, b, sign = n(level * 5, level * 15), n(1, level * 9), "-"
		result = a - b
	else
		a, b, sign = n(1, level * 12), n(1, level * 12), "+"
		result = a + b
	end
	local wrong, out = { 1, -1, 10, -10, 2, -2 }, {}
	local first = n(1, #wrong)
	for i = 0, 2 do
		table.insert(out, tostring(result + wrong[(first + i - 1) % #wrong + 1]))
	end
	return { ask = `{a} {sign} {b} = ?`, kind = "choose", right = { tostring(result) }, wrong = out }
end
return M
