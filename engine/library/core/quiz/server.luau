--!strict
-- Questions to all at once as a show, or to one at a gate. Choosing, typing, sums, typing races.
local Players = game:GetService("Players")
local S = {} :: any
local phase, till = "Waiting", 0
local number = 0
local order: { any } = {}
local now: any = nil
local answers: { [Player]: { right: boolean, used: number } } = {}
local points: { [Player]: number } = {}
local dice = Random.new()
local function roll(): number
	return dice:NextNumber()
end
local function choicesOf(q: any): { any }?
	if q.kind ~= "choose" then
		return nil
	end
	local list = { { key = q.right[1], text = q.right[1] } }
	for _, one in q.wrong do
		table.insert(list, { key = one, text = one })
	end
	list = S.shuffle(list, roll)
	for i, one in list do
		one.color = ({ "#e2574c", "#3f8cff", "#f2b33c", "#4fb85a", "#a067e0", "#e07ab0" })[(i - 1) % 6 + 1]
	end
	return list
end
--- A question out of the config, a sum, or a text to type as fast as one can.
function S:Make(): any
	if #S.cfg.questions == 0 or roll() < S.cfg.sums then
		return S.rules.sum(S.cfg.level, roll)
	end
	if #order == 0 then
		order = S.shuffle(S.cfg.questions, roll)
	end
	return table.remove(order)
end
--- Asks one player, done(right, answer) is told once. For doors, shops, riddles.
function S:Ask(p: Player, question: any?, done: (boolean, string) -> ())
	local q = question or S:Make()
	local open = true
	S.card:Show(p, "question", { place = "middle", title = q.ask, about = q.about, choices = choicesOf(q), field = if q.kind == "choose" then nil else S.cfg.write, close = true }, function(_, key: string): boolean
		if not open then
			return false
		end
		open = false
		local right = S.rules.right(q, key)
		S.card:Hide(p, "question")
		if S.feel then
			S.feel:Cue(p, if right then "reward" else "deny", {})
		end
		done(right, key)
		return right
	end)
end
local function reveal()
	phase, till = "Reveal", os.clock() + S.cfg.reveal
	for _, p in Players:GetPlayers() do
		local mine = answers[p]
		S.card:Show(p, "quiz", { place = "middle", title = `{S.cfg.answer} {now.right[1]}`, about = if not mine then S.cfg.late elseif mine.right then S.cfg.right else S.cfg.wrong, seconds = S.cfg.reveal })
	end
	S.Asked:Fire(now, answers)
end
local function ask()
	number += 1
	now = S:Make()
	table.clear(answers)
	phase, till = "Asking", os.clock() + S.cfg.seconds
	local q, from = now, os.clock()
	S.card:Show("all", "quiz", { place = "middle", title = q.ask, about = `{number} / {S.cfg.rounds}`, choices = choicesOf(q), field = if q.kind == "choose" then nil else S.cfg.write, seconds = S.cfg.seconds }, function(p: Player, key: string): boolean
		if now ~= q or phase ~= "Asking" or (answers[p] and (q.kind == "choose" or answers[p].right)) then
			return false
		end
		local used = os.clock() - from
		local right = S.rules.right(q, key)
		answers[p] = { right = right, used = used }
		points[p] = (points[p] or 0) + (if right then S.rules.points(S.cfg.points, used, S.cfg.seconds) else 0)
		p:SetAttribute("QuizPoints", points[p])
		if right then
			S.rewards:Count(p, "Answered", 1)
		end
		if q.kind == "choose" or right then
			S.card:Show(p, "quiz", { place = "middle", title = q.ask, about = S.cfg.given, seconds = math.max(0.5, till - os.clock()) })
		end
		S.Answered:Fire(p, right, used)
		local all = true
		for _, other in Players:GetPlayers() do
			all = all and answers[other] ~= nil and (q.kind == "choose" or answers[other].right)
		end
		if all then
			till = math.min(till, os.clock() + 0.6)
		end
		return right or q.kind == "choose"
	end)
end
--- Starts a show of questions for everybody on the server.
function S:Begin(): boolean
	if phase == "Asking" or phase == "Reveal" then
		return false
	end
	number = 0
	table.clear(points)
	for _, p in Players:GetPlayers() do
		points[p] = 0
	end
	S.Began:Fire()
	ask()
	return true
end
function S:Phase(): (string, number)
	return phase, number
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["core/quiz"]
	S.shuffle = ctx.shared["core/kit"].shuffle
	S.kit = ctx.systems["core/kit"]
	S.card = ctx.systems["ui/card"]
	S.results = ctx.systems["ui/results"]
	S.rewards = ctx.systems["economy/rewards"]
	S.zones = ctx.systems["world/triggers"]
	S.doors = ctx.systems["world/doors"]
	S.feel = ctx.systems["fx/feel"]
	local signal = ctx.shared["core/signal"]
	S.Began, S.Asked, S.Answered, S.Passed, S.Over = signal.new(), signal.new(), signal.new(), signal.new(), signal.new()
	Players.PlayerRemoving:Connect(function(p)
		answers[p], points[p] = nil, nil
	end)
end
function S:Start()
	till = os.clock() + 5
	for _, gate in S.cfg.gates do
		local at = S.kit:Spot(gate.spot)
		local wall = S.kit:Part("Gate_" .. gate.key, Vector3.new(gate.width, 9, 1), at * CFrame.new(0, 4.5, 0), Color3.fromHex(gate.color))
		wall.CanCollide = true
		wall.Transparency = 0.25
		S.zones:Prompt(wall, S.cfg.open, function(p: Player)
			S:Ask(p, if gate.ask ~= "" then { ask = gate.ask, kind = "say", right = string.split(gate.right, "|"), wrong = {} } else nil, function(right: boolean)
				if right and wall.CanCollide then
					S.Passed:Fire(p, gate.key)
					S.rewards:Count(p, "Gates", 1)
					wall.CanCollide, wall.Transparency = false, 0.9
					task.delay(gate.open, function()
						wall.CanCollide, wall.Transparency = true, 0.25
					end)
				end
			end)
		end, 10, 0)
	end
	S.kit:Every(0.2, function()
		if os.clock() < till then
			return
		end
		if phase == "Asking" then
			reveal()
		elseif phase == "Reveal" then
			if number < S.cfg.rounds then
				ask()
				return
			end
			phase, till = "Over", os.clock() + S.cfg.pause
			local list = {}
			for p, n in points do
				table.insert(list, { who = p, name = p.DisplayName, value = n })
			end
			S.Over:Fire(S.results:Show(list, { title = S.cfg.title }))
		elseif S.cfg.auto and #Players:GetPlayers() >= S.cfg.minimum then
			S:Begin()
		end
	end)
end
return S
