--!strict
--[[
	Plays one version of a core action before anything is drawn (Lune).

	  lune run scripts/takes.luau <file.json>    { "code": "…" }

	The code is a small plain module, see src/takes.ts. Five players try it: one
	who does nothing, one who presses at random, a beginner, somebody with practice
	and one who has it in the hands. What they get back is counted, not judged.
]]
local fs = require("@lune/fs")
local process = require("@lune/process")
local serde = require("@lune/serde")
local luau = require("@lune/luau")
local source = serde.decode("json", fs.readFile(process.args[1])).code
local environment = {
	math = table.freeze(table.clone(math)),
	table = table.freeze(table.clone(table)),
	string = table.freeze({ format = string.format }),
	ipairs = ipairs,
	pairs = pairs,
	next = next,
	type = type,
	tostring = tostring,
	tonumber = tonumber,
	select = select,
	error = error,
	assert = assert,
}
local take = luau.load(source, { debugName = "take", environment = environment, injectGlobals = false, codegenEnabled = false })()
for _, name in { "start", "step", "best", "score", "over" } do
	assert(type(take[name]) == "function", name .. " is missing")
end
local tick, tries = 1 / 30, 20
local longest = 75
-- Delay before a hand follows the eye, how often it slips, how far off it is.
local players = {
	{ name = "idle" },
	{ name = "random" },
	{ name = "beginner", late = 0.42, slips = 0.2, off = 0.4 },
	{ name = "practised", late = 0.2, slips = 0.06, off = 0.16 },
	{ name = "master", late = 0.08, slips = 0.01, off = 0.04 },
}
local none = { x = 0, y = 0, act = false }
local function plain(input: any): any
	assert(type(input) == "table", "best has to return an input")
	return { x = math.clamp(input.x or 0, -1, 1), y = math.clamp(input.y or 0, -1, 1), act = input.act == true }
end
local clock = os.clock()
local out = {}
for _, player in players do
	local rounds = {}
	for seed = 1, tries do
		local dice = Random and Random.new(seed) or nil
		local state = seed * 7919
		local function chance(): number
			if dice then
				return dice:NextNumber()
			end
			state = (state * 1103515245 + 12345) % 2147483648
			return state / 2147483648
		end
		local s = take.start(seed)
		assert(type(s) == "table", "start has to return a table")
		local at, said, queue = 0, {}, {}
		local input, hold = none, 0
		local function say(event: string, value: number?)
			assert(type(event) == "string" and #event <= 24, "say takes a short word")
			assert(#said < 4000, "say speaks without an end")
			table.insert(said, { at = at, what = event, value = value })
		end
		local silent, lastAct = 0, 0
		local firstAct: number?, firstAnswer: number? = nil, nil
		while at < longest and not take.over(s) do
			if player.late then
				-- What the eye sees now reaches the hand a moment later.
				table.insert(queue, { at = at + player.late, input = plain(take.best(s)) })
				while queue[1] and queue[1].at <= at do
					input = queue[1].input
					if hold <= 0 and chance() < player.slips * tick * 6 then
						input, hold = { x = -input.x, y = input.y, act = not input.act }, 0.3
					end
					input = { x = math.clamp(input.x + (chance() * 2 - 1) * player.off, -1, 1), y = math.clamp(input.y + (chance() * 2 - 1) * player.off, -1, 1), act = input.act }
					table.remove(queue, 1)
				end
				hold -= tick
			elseif player.name == "random" and hold <= 0 then
				input, hold = { x = chance() * 2 - 1, y = chance() * 2 - 1, act = chance() < 0.5 }, 0.2 + chance() * 0.8
			else
				hold -= tick
			end
			local before = #said
			if not firstAct and (input.act or math.abs(input.x) + math.abs(input.y) > 0.3) then
				firstAct = at
			end
			take.step(s, input, tick, say)
			assert(os.clock() - clock < 40, "the take runs too long")
			at += tick
			if #said > before then
				lastAct = at
				if firstAct and not firstAnswer then
					firstAnswer = at - firstAct
				end
			end
			silent = math.max(silent, at - lastAct)
		end
		local score = take.score(s)
		assert(type(score) == "number" and score == score and math.abs(score) < 1e9, "score has to be a number")
		table.insert(rounds, { score = score, seconds = at, silent = silent, answer = firstAnswer, said = said })
	end
	table.insert(out, { name = player.name, rounds = rounds })
end
print("RISEBRICK_TAKE " .. serde.encode("json", out))
