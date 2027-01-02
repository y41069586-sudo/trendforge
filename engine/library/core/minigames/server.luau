--!strict
-- Runs the show on the server: who is in, where they stand, who won and what it
-- pays. A game itself is a few lines that say :Out, :Score or :Done.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local S = {} :: any
local books: { [string]: any } = {}
local spots: { [number]: BasePart } = {}
local back: { [Player]: CFrame } = {}
local links: { [Player]: RBXScriptConnection } = {}

local function body(p: Player): BasePart?
	local character = p.Character
	local h = character and character:FindFirstChildOfClass("Humanoid")
	local root = character and character:FindFirstChild("HumanoidRootPart")
	return if h and h.Health > 0 and root and root:IsA("BasePart") then root else nil
end
-- Everybody who has a body and is not in the middle of something else.
local function present(): { Player }
	local list: { Player } = {}
	for _, p in Players:GetPlayers() do
		local busy = p:GetAttribute("Busy")
		if body(p) and (busy == nil or busy == "minigame") then
			table.insert(list, p)
		end
	end
	return list
end
local function rule(): any
	return S.cfg.games[S.show.game]
end
local function names(list: { Player }): { string }
	local out = {}
	for _, p in list do
		table.insert(out, p.DisplayName)
	end
	return out
end
local function state(): any
	local s = S.show
	return {
		phase = s.phase,
		choices = if s.phase == "Voting" then s.choices else {},
		counts = if s.phase == "Voting" then S.rules.counted(s) else {},
		game = if s.phase == "Waiting" or s.phase == "Voting" then 0 else s.game,
		winners = if s.phase == "Results" then names(s.winners) else {},
		missing = math.max(0, S.cfg.minimum - #present()),
	}
end
local function tell(to: any)
	S.net:Send(to, "show", state())
end
local function publish()
	local s = S.show
	local root = ReplicatedStorage:WaitForChild("Trendforge")
	root:SetAttribute("RoundNumber", if s.phase == "Waiting" then nil else math.max(1, s.round))
	root:SetAttribute("RoundState", if s.phase == "Playing" then "Playing" elseif s.phase == "Ready" then "Intro" else "Intermission")
	root:SetAttribute("RoundTimeLeft", math.ceil(s.left))
end
local function seat(p: Player, i: number, n: number)
	local spot, character = spots[S.show.game], p.Character
	if not spot or not character then
		return
	end
	-- In a ring that faces the middle, with room between two players.
	local r = if n < 2 then 0 else math.clamp(n * 4 / (math.pi * 2), 5, math.max(5, rule().ring))
	local a = i / math.max(1, n) * math.pi * 2
	local at = spot.Position + Vector3.new(math.cos(a) * r, 0.5, math.sin(a) * r)
	character:PivotTo(if r > 0 then CFrame.lookAt(at, Vector3.new(spot.Position.X, at.Y, spot.Position.Z)) else CFrame.new(at))
end
local function home(p: Player)
	if p:GetAttribute("Busy") == "minigame" then
		p:SetAttribute("Busy", nil)
	end
	p:SetAttribute("InGame", nil)
	local to, character = back[p], p.Character
	back[p] = nil
	if to and character and body(p) then
		character:PivotTo(to)
	end
end
-- Somebody who lost the body. In a race or for points they begin again, where
-- staying alive is the game they are out.
local function gone(p: Player)
	if S.show.phase ~= "Playing" or S.show.roles[p] ~= "in" then
		return
	end
	local win = rule().win
	if win == "last" or win == "survive" then
		S:Out(p)
	end
end
--- What a game does when it begins and when it is over, and what it does all the
--- time in between. Without one it only has its place and its clock.
function S:Add(key: string, book: { begin: (({ Player }) -> ())?, step: ((number, { Player }) -> ())?, finish: (({ Player }) -> ())? })
	local known = false
	for _, row in S.cfg.games do
		known = known or row.key == key
	end
	assert(known, "core/minigames has no game " .. key)
	assert(not books[key], "core/minigames: " .. key .. " is there twice")
	books[key] = book
end
function S:Out(p: Player): boolean
	if not S.rules.out(S.show, p) then
		return false
	end
	S.Fell:Fire(p)
	home(p)
	return true
end
function S:Done(p: Player): boolean
	if not S.rules.finish(S.show, p) then
		return false
	end
	home(p)
	return true
end
function S:Score(p: Player, n: number?): boolean
	if not S.rules.score(S.show, p, n or 1) then
		return false
	end
	p:SetAttribute("Points", S.show.scores[p])
	return true
end
--- Ends the round now, with these winners.
function S:Stop(winners: { Player }?)
	if S.rules.stop(S.show, S.cfg, winners or {}) then
		S:Enter("Results")
	end
end
function S:Playing(): { Player }
	return S.rules.playing(S.show)
end
function S:Phase(): string
	return S.show.phase
end
function S:Game(): string?
	local row = rule()
	return if row and S.show.phase ~= "Waiting" and S.show.phase ~= "Voting" then row.key else nil
end
-- A broken game must not stop the show for everybody: it ends without a winner
-- and the next vote begins.
local function call(name: string, ...: any)
	local book = books[rule().key]
	local fn = book and book[name]
	if fn then
		local ok, problem = pcall(fn, ...)
		if not ok then
			warn(`core/minigames: {rule().key}.{name} failed: {problem}`)
			if name ~= "finish" and S.show.phase == "Playing" then
				S:Stop({})
			end
		end
	end
end
function S:Enter(phase: string)
	if phase == "Playing" then
		local list = S:Playing()
		for i, p in list do
			local character = p.Character
			back[p] = if character then character:GetPivot() else nil
			p:SetAttribute("Busy", "minigame")
			p:SetAttribute("InGame", rule().key)
			p:SetAttribute("Points", if rule().win == "points" then 0 else nil)
			seat(p, i, #list)
		end
		publish()
		tell("all")
		S.Began:Fire(rule().key, list)
		call("begin", list)
		return
	elseif phase == "Results" then
		local winners = S.show.winners
		for p, role in S.show.roles do
			if S.money then
				if table.find(winners, p) and S.cfg.prize > 0 then
					S.money:Earn(p, "Coins", S.cfg.prize)
				elseif S.cfg.consolation > 0 then
					S.money:Earn(p, "Coins", S.cfg.consolation)
				end
			end
			if role == "in" then
				home(p)
			end
			p:SetAttribute("Points", nil)
		end
		call("finish", winners)
		S.Ended:Fire(rule().key, winners)
	end
	publish()
	tell("all")
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["core/minigames"]
	S.net = ctx.systems["core/net"]
	S.money = ctx.systems["economy/currency"]
	S.show = S.rules.new()
	S.vary = Random.new()
	local signal = ctx.shared["core/signal"]
	S.Began, S.Ended, S.Fell = signal.new(), signal.new(), signal.new()
	S.net:Bind("minivote", { choice = { kind = "integer", min = 1, max = 5 } }, function(p: Player, data: any)
		local ok = S.rules.vote(S.show, p, data.choice)
		if ok then
			tell("all")
		end
		return ok
	end, true)
	S.net:Bind("show", {}, function(p: Player)
		tell(p)
		return true
	end, true)
	Players.PlayerRemoving:Connect(function(p: Player)
		S.rules.leave(S.show, p)
		back[p] = nil
		if links[p] then
			links[p]:Disconnect()
			links[p] = nil
		end
	end)
end
function S:Start()
	local map = workspace:WaitForChild("Map")
	for i, row in S.cfg.games do
		if row.spot ~= "" then
			local spot = map:FindFirstChild("Spot_" .. row.spot, true)
			assert(spot and spot:IsA("BasePart"), "core/minigames needs the spot " .. row.spot)
			spots[i] = spot
		end
	end
	local function watch(p: Player)
		links[p] = p.CharacterAdded:Connect(function()
			-- Whoever began again in a race or for points goes back into the arena.
			task.wait(0.2)
			if S.show.phase == "Playing" and S.show.roles[p] == "in" then
				seat(p, 1, 1)
			end
		end)
	end
	Players.PlayerAdded:Connect(watch)
	for _, p in Players:GetPlayers() do
		watch(p)
	end
	local function roll(): number
		return S.vary:NextNumber()
	end
	local waited, second = 0, -1
	RunService.Heartbeat:Connect(function(dt: number)
		waited += dt
		if waited < 0.1 then
			return
		end
		local passed = waited
		waited = 0
		if S.show.phase == "Playing" then
			local row, spot = rule(), spots[S.show.game]
			for _, p in S:Playing() do
				local root = body(p)
				if not root then
					gone(p)
				elseif spot and row.falls > 0 and root.Position.Y < spot.Position.Y - row.falls then
					if row.win == "last" or row.win == "survive" then
						S:Out(p)
					else
						seat(p, 1, 1)
					end
				end
			end
			call("step", passed, S:Playing())
		end
		local phase = S.rules.step(S.show, S.cfg, passed, present(), roll)
		if phase then
			S:Enter(phase)
		elseif math.ceil(S.show.left) ~= second then
			publish()
		end
		second = math.ceil(S.show.left)
	end)
end
return S
