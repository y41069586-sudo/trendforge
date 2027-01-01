--!strict
-- The server knows the solution, a device only ever sees what it may see.
local Players = game:GetService("Players")
local S = {} :: any
type Piece = { spot: CFrame, base: BasePart, model: Model?, color: Color3, prompt: any, till: number, down: boolean }
type Puzzle = { key: string, cfg: any, pieces: { Piece }, signs: { BasePart }, gate: { part: Instance, at: CFrame }?, answer: { number }, code: string, lit: { boolean }, turns: { number }, at: number, round: number, state: string, helped: { [Player]: boolean }, mark: number }
local all: { [string]: Puzzle } = {}
local dice = Random.new()
local function roll(): number
	return dice:NextNumber()
end
local function find(key: string): Puzzle
	return assert(all[key], "There is no puzzle " .. key)
end
local function glow(piece: Piece, on: boolean)
	piece.base.Material = if on then Enum.Material.Neon else Enum.Material.SmoothPlastic
	piece.base.Color = if on then piece.color else piece.color:Lerp(Color3.new(0.1, 0.1, 0.12), 0.55)
end
local function blink(p: Puzzle, i: number, seconds: number)
	local mark = p.mark
	glow(p.pieces[i], true)
	task.delay(seconds, function()
		if p.mark == mark and p.state ~= "solved" and p.cfg.kind ~= "lights" then
			glow(p.pieces[i], p.cfg.kind == "order" and table.find(p.answer, i) ~= nil and (table.find(p.answer, i) :: number) < p.at)
		end
	end)
end
--- What a hint says: the i-th step of an order, the i-th digit of a code. nil for the others.
function S:Hint(key: string, i: number): string?
	local p = find(key)
	local is = nil
	if p.cfg.kind == "order" and p.answer[i] then
		is = string.sub(S.rules.letters, p.answer[i], p.answer[i])
	elseif p.cfg.kind == "code" and i <= #p.code then
		is = string.sub(p.code, i, i)
	end
	if not is then
		return nil
	end
	local text = string.gsub(S.cfg.hint, "{n}", S.cfg.colorNames[i] or tostring(i))
	return (string.gsub(text, "{is}", is))
end
local function gate(p: Puzzle, open: boolean)
	local g = p.gate
	if not g then
		return
	end
	local mark = p.mark
	for _, one in { g.part, table.unpack(g.part:GetDescendants()) } do
		if one:IsA("BasePart") then
			one.CanCollide = not open
		end
	end
	local down = CFrame.new(0, if open then -p.cfg.high - 1 else 0, 0)
	local from = (g.part :: any):GetPivot()
	task.spawn(function()
		for i = 1, 12 do
			if p.mark ~= mark then
				return
			end
			(g.part :: any):PivotTo(from:Lerp(g.at * down, i / 12))
			task.wait(0.05)
		end
	end)
end
local function names(p: Puzzle)
	for i, piece in p.pieces do
		local kind = p.cfg.kind
		local text = if kind == "turn" then S.cfg.turn elseif kind == "code" then S.cfg.look elseif kind == "memory" and p.state == "idle" then S.cfg.start else S.cfg.press
		if piece.prompt then
			piece.prompt.ActionText = text
			piece.prompt.Enabled = p.state ~= "solved" and p.state ~= "shows"
		end
		if kind == "order" then
			S.labels:Set(piece.base, { title = string.sub(S.rules.letters, i, i), tone = "#" .. piece.color:ToHex(), height = 4 })
		end
	end
	for i, sign in p.signs do
		local text = S:Hint(p.key, i)
		S.labels:Set(sign, if text then { title = text, height = 1.6 } else nil)
		local step = p.answer[i]
		if p.cfg.kind == "order" and step then
			sign.Color = p.pieces[step].color
		end
	end
end
--- Draws a new solution and closes its gate.
function S:Reset(key: string)
	local p = find(key)
	local was = p.state
	p.mark += 1
	p.state, p.at, p.round, p.helped = "idle", 1, 1, {}
	local n = #p.pieces
	if p.cfg.kind == "order" then
		p.answer = S.rules.order(n, p.cfg.length, roll)
	elseif p.cfg.kind == "memory" then
		p.answer = S.rules.echo(n, p.cfg.length, roll)
		p.round = math.min(2, p.cfg.length)
	elseif p.cfg.kind == "code" then
		p.code = S.rules.code(p.cfg.length, roll)
	elseif p.cfg.kind == "lights" then
		p.lit = S.rules.lights(n, roll)
	elseif p.cfg.kind == "turn" then
		p.turns = S.rules.turns(n, roll)
	end
	for i, piece in p.pieces do
		piece.down, piece.till = false, 0
		glow(piece, p.cfg.kind == "lights" and p.lit[i])
		if p.cfg.kind == "turn" and piece.model then
			piece.model:PivotTo(piece.spot * CFrame.Angles(0, -p.turns[i] * math.pi / 2, 0))
		end
	end
	if was == "solved" then
		gate(p, false)
	end
	names(p)
end
function S:Solved(key: string): boolean
	return find(key).state == "solved"
end
--- Solved, by hand of the game or because it is. Pays whoever helped.
function S:Solve(key: string)
	local p = find(key)
	if p.state == "solved" then
		return
	end
	p.mark += 1
	p.state = "solved"
	local mark, who = p.mark, {}
	for player in p.helped do
		if player.Parent then
			table.insert(who, player)
			S.rewards:Count(player, "PuzzlesSolved", 1)
			S.prizes:Give(player, p.cfg.gives, S.cfg.solved)
		end
	end
	for _, piece in p.pieces do
		glow(piece, true)
	end
	gate(p, true)
	names(p)
	S.Finished:Fire(key, who)
	if p.cfg.again > 0 then
		task.delay(p.cfg.again, function()
			if p.mark == mark then
				S:Reset(key)
			end
		end)
	end
end
local function wrong(p: Puzzle, by: Player)
	p.at = 1
	S.kit:Say(by, S.cfg.wrong)
	S.Wrong:Fire(by, p.key)
	p.mark += 1
	local mark = p.mark
	for _, piece in p.pieces do
		piece.base.Material = Enum.Material.Neon
		piece.base.Color = Color3.fromRGB(215, 60, 50)
	end
	task.delay(0.6, function()
		if p.mark == mark then
			for _, piece in p.pieces do
				glow(piece, false)
			end
		end
	end)
end
-- Plays the first steps of a memory for everybody who looks.
local function show(p: Puzzle)
	p.state, p.at = "shows", 1
	p.mark += 1
	local mark = p.mark
	names(p)
	task.spawn(function()
		task.wait(0.4)
		for _, piece in if p.mark == mark then p.pieces else {} do
			glow(piece, false)
		end
		task.wait(0.4)
		for k = 1, p.round do
			if p.mark ~= mark then
				return
			end
			blink(p, p.answer[k], 0.45)
			task.wait(0.7)
		end
		if p.mark == mark then
			p.state = "listens"
			names(p)
		end
	end)
end
local function press(by: Player, p: Puzzle, i: number)
	local kind = p.cfg.kind
	if p.state == "solved" or p.state == "shows" then
		return
	end
	p.helped[by] = true
	if kind == "order" then
		if p.answer[p.at] ~= i then
			wrong(p, by)
			return
		end
		p.at += 1
		glow(p.pieces[i], true)
		S.Step:Fire(by, p.key, p.at - 1, #p.answer)
		if p.at > #p.answer then
			S:Solve(p.key)
		end
	elseif kind == "memory" then
		if p.state == "idle" then
			show(p)
			return
		end
		if p.answer[p.at] ~= i then
			wrong(p, by)
			p.state, p.round = "idle", math.min(2, #p.answer)
			names(p)
			return
		end
		blink(p, i, 0.3)
		p.at += 1
		S.Step:Fire(by, p.key, p.at - 1, #p.answer)
		if p.at > #p.answer then
			S:Solve(p.key)
		elseif p.at > p.round then
			p.round += 1
			show(p)
		end
	elseif kind == "lights" then
		S.rules.switch(p.lit, i)
		for k, piece in p.pieces do
			glow(piece, p.lit[k])
		end
		if not table.find(p.lit, false) then
			S:Solve(p.key)
		end
	elseif kind == "turn" then
		local piece = p.pieces[i]
		p.turns[i] = (p.turns[i] + 3) % 4
		glow(piece, p.turns[i] == 0)
		local model, goal, mark = piece.model, piece.spot * CFrame.Angles(0, -p.turns[i] * math.pi / 2, 0), p.mark
		if model then
			local from = model:GetPivot()
			task.spawn(function()
				for k = 1, 6 do
					if p.mark ~= mark and not S:Solved(p.key) then
						return
					end
					model:PivotTo(from:Lerp(goal, k / 6))
					task.wait(0.04)
				end
			end)
		end
		for _, turn in p.turns do
			if turn ~= 0 then
				return
			end
		end
		S:Solve(p.key)
	elseif kind == "code" then
		S.card:Show(by, "puzzle", { place = "middle", title = p.cfg.name, about = S.cfg.ask, field = string.rep("0", p.cfg.length), close = true }, function(who: Player, text: string): boolean
			if S:Solved(p.key) then
				S.card:Hide(who, "puzzle")
				return false
			end
			if (string.gsub(text, "%s", "")) ~= p.code then
				wrong(p, who)
				return false
			end
			S.card:Hide(who, "puzzle")
			S:Solve(p.key)
			return true
		end)
	end
end
-- A plate is down while somebody or something stands on it.
local function plates(p: Puzzle)
	local done, now = true, os.clock()
	for _, piece in p.pieces do
		local at, stands = piece.base.Position, false
		for _, player in Players:GetPlayers() do
			local root = S.kit:Body(player)
			local off = if root then root.Position - at else Vector3.new(99, 0, 0)
			if math.abs(off.X) < 2.6 and math.abs(off.Z) < 2.6 and off.Y > 0 and off.Y < 7 then
				stands = true
				p.helped[player] = true
			end
		end
		if not stands then
			for _, part in workspace:GetPartBoundsInRadius(at + Vector3.new(0, 1, 0), 2) do
				if not part.Anchored and part.CanCollide then
					stands = true
					break
				end
			end
		end
		if stands then
			piece.till = now + p.cfg.hold
		end
		local down = stands or now < piece.till
		if down ~= piece.down then
			piece.down = down
			glow(piece, down)
			piece.base.CFrame = piece.spot * CFrame.new(0, if down then 0.05 else 0.2, 0)
		end
		done = done and down
	end
	if done then
		S:Solve(p.key)
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/puzzles"]
	S.kit = ctx.systems["core/kit"]
	S.prizes = ctx.systems["economy/prizes"]
	S.rewards = ctx.systems["economy/rewards"]
	S.card = ctx.systems["ui/card"]
	S.labels = ctx.systems["ui/labels"]
	S.zones = ctx.systems["world/triggers"]
	local signal = ctx.shared["core/signal"]
	S.Finished, S.Wrong, S.Step = signal.new(), signal.new(), signal.new()
	S.rewards:Track("PuzzlesSolved")
	Players.PlayerRemoving:Connect(function(player)
		for _, p in all do
			p.helped[player] = nil
		end
	end)
end
function S:Start()
	for _, one in S.cfg.puzzles do
		local p: Puzzle = { key = one.key, cfg = one, pieces = {}, signs = {}, gate = nil, answer = {}, code = "", lit = {}, turns = {}, at = 1, round = 1, state = "idle", helped = {}, mark = 0 }
		all[one.key] = p
		for name in string.gmatch(one.spots, "%S+") do
			local i = #p.pieces + 1
			local spot = S.kit:Spot(name)
			local plate = one.kind == "plates"
			local color = Color3.fromHex(one.colors[(i - 1) % math.max(1, #one.colors) + 1] or "#e8b23a")
			local base = S.kit:Part(`{one.key}_{i}`, if plate then Vector3.new(5, 0.4, 5) elseif one.model ~= "" then Vector3.new(4, 0.3, 4) else Vector3.new(2, 2.6, 2), spot * CFrame.new(0, if plate then 0.2 elseif one.model ~= "" then 0.15 else 1.3, 0), color)
			base.CanQuery = true
			local piece: Piece = { spot = spot, base = base, model = nil, color = color, prompt = nil, till = 0, down = false }
			if one.model ~= "" or one.kind == "turn" then
				piece.model = S.kit:Make(if one.model ~= "" then one.model else "Table", spot * CFrame.new(0, 0.3, 0), 1, true)
				piece.spot = spot * CFrame.new(0, 0.3, 0)
				if one.kind == "turn" then
					-- The mark on the floor shows where its front belongs.
					local mark = S.kit:Part("Mark", Vector3.new(0.7, 0.35, 1.4), spot * CFrame.new(0, 0.18, -2.4), Color3.new(1, 1, 1))
					mark.Material = Enum.Material.Neon
				end
			end
			if not plate then
				piece.prompt = S.zones:Prompt(base, S.cfg.press, function(by: Player)
					press(by, p, i)
				end, 9, 0)
			end
			p.pieces[i] = piece
		end
		assert(#p.pieces > 0, `The puzzle {one.key} has no spots`)
		for name in string.gmatch(one.hints, "%S+") do
			local sign: BasePart = S.kit:Part("Hint", Vector3.new(3.4, 2, 0.3), S.kit:Spot(name) * CFrame.new(0, 2.4, 0), Color3.fromHex("#e9e2d0"))
			table.insert(p.signs, sign)
		end
		if one.gate ~= "" then
			local spot = S.kit:Spot(one.gate)
			if one.gateModel ~= "" then
				p.gate = { part = S.kit:Make(one.gateModel, spot, 1, true), at = spot }
			else
				local wall = S.kit:Part("Gate_" .. one.key, Vector3.new(one.wide, one.high, 1), spot * CFrame.new(0, one.high / 2, 0), Color3.fromHex(one.colors[1] or "#e8b23a"):Lerp(Color3.new(0.1, 0.1, 0.12), 0.5))
				wall.CanCollide, wall.CanQuery = true, true
				p.gate = { part = wall, at = wall.CFrame }
			end
		end
		S:Reset(one.key)
	end
	S.kit:Every(0.15, function()
		for _, p in all do
			if p.cfg.kind == "plates" and p.state ~= "solved" then
				plates(p)
			end
		end
	end)
end
--- The pieces of a puzzle, for own effects: {base, model, spot}.
function S:Pieces(key: string): { Piece }
	return find(key).pieces
end
return S
