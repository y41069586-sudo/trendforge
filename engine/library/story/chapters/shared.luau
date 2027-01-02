--!strict
-- The rules of a story: which step is open, what is still missing, where a group
-- begins and what stands on the card.
local M = {}
-- "Ada: Run." is a line of Ada. Without a speaker it belongs to nobody.
function M.line(text: string): (string, string)
	local who, words = text:match("^([^:]+):%s*(.+)$")
	return who or "", words or text
end
-- How many of its places a step wants, 0 stands for all of them.
function M.wanted(step: any): number
	return if step.count > 0 then math.min(step.count, #step.spots) else #step.spots
end
function M.progress(done: { [number]: boolean }): number
	local n = 0
	for _ in done do
		n += 1
	end
	return n
end
-- A group begins where the one who came least far has to go on.
function M.first(reached: { number }, chapters: number): number
	local least = chapters
	for _, v in reached do
		least = math.min(least, v)
	end
	return if #reached == 0 then 1 else math.clamp(least, 1, chapters)
end
-- Digits that are never all the same, so nobody guesses them.
function M.digits(n: number, roll: (number, number) -> number): { number }
	local out: { number } = {}
	for i = 1, n do
		out[i] = roll(1, 9)
	end
	if n > 1 then
		local same = true
		for i = 2, n do
			same = same and out[i] == out[1]
		end
		if same then
			out[n] = out[n] % 9 + 1
		end
	end
	return out
end
function M.clock(seconds: number): string
	local s = math.max(0, math.floor(seconds + 0.5))
	return string.format("%d:%02d", s // 60, s % 60)
end
-- What stands on the card: the task and how far it is.
function M.card(step: any, done: number, left: number?): string
	if step.text == "" then
		return ""
	elseif left then
		return `{step.text}   {M.clock(left)}`
	elseif (step.kind == "use" or step.kind == "gather" or step.kind == "code") and M.wanted(step) > 1 then
		return `{step.text}   {math.min(done, M.wanted(step))}/{M.wanted(step)}`
	end
	return step.text
end
-- Whether what a signal brought is what a step waits for: a word, a number, or
-- something with that id, name or kind.
function M.meant(only: string, brought: { any }): boolean
	if only == "" then
		return true
	end
	for _, v in brought do
		if type(v) == "table" then
			local kind = v.kind
			if v.id == only or v.name == only or kind == only or type(kind) == "table" and kind.id == only then
				return true
			end
		elseif tostring(v) == only then
			return true
		end
	end
	return false
end
-- Whoever walks on puts the paper away, it must not cover what comes next.
function M.walked(studs: number?): boolean
	return studs ~= nil and studs > 9
end
return M
