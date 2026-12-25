--!strict
-- Plays team contests and survival rounds of an exported world to the end.
local emulator = require("./emulator")
local Vector3, CFrame = emulator.roblox.Vector3, emulator.roblox.CFrame
local M = {}

function M.contest(world: any, config: any, map: any, spawn: any, evidence: any)
	local state = world.game:GetService("ReplicatedStorage").Trendforge
	local cfg = world.system("core/contest").cfg
	local arena = nil
	for _, room in config.world.rooms do
		if room.area.role == "arena" then
			arena = map:FindFirstChild(room.id)
			break
		end
	end
	local home = spawn.Position + Vector3.new(0, 3, 0)
	local function hold(who: any, i: number)
		world.move(who, arena:FindFirstChild("Hold" .. i).Position + Vector3.new(0, 3, 0))
	end
	world.run(3)
	assert(state:GetAttribute("RoundState") ~= "Playing", "The contest runs without players")
	local one, two = world.join(CFrame.new(home)), world.join(CFrame.new(home + Vector3.new(4, 0, 0)))
	hold(one, 1)
	world.run(1)
	hold(two, 2)
	world.run(1)
	assert(state:GetAttribute("RoundState") == "Playing", "Entering the arena starts no round")
	assert(one:GetAttribute("Team") ~= two:GetAttribute("Team"), "Two players end up in the same team")
	world.run(cfg.capture + 6)
	local mine, other = state:GetAttribute("Score1"), state:GetAttribute("Score2")
	assert(mine > 0 and other > 0, `Held rings do not score: {mine} to {other}`)
	-- While both teams stand in a ring, it does not change hands.
	hold(two, 1)
	local color = arena:FindFirstChild("Hold1").Color
	world.run(cfg.capture + 3)
	assert(arena:FindFirstChild("Hold1").Color == color, "A contested ring changes hands")
	if config.systems["player/combat"] then
		local net = world.game:GetService("ReplicatedStorage").Trendforge:FindFirstChild("RisebrickBus")
		local h = two.Character:FindFirstChildOfClass("Humanoid")
		local before = h.Health
		-- Face the rival, then swing the way the client asks for it.
		local at = two.Character.PrimaryPart.Position
		one.Character:PivotTo(CFrame.lookAt(at + Vector3.new(0, 0, 5), at))
		net.OnServerEvent.fire(one, 1, "swing", { ranged = false })
		world.run(0.2)
		assert(h.Health < before, "A swing at a rival does nothing")
		before = h.Health
		world.move(one, home)
		world.move(two, home + Vector3.new(0, 0, -5))
		world.run(1)
		one.Character:PivotTo(CFrame.lookAt(home, home + Vector3.new(0, 0, -5)))
		net.OnServerEvent.fire(one, 2, "swing", { ranged = false })
		world.run(0.2)
		assert(h.Health >= before, "Players are attacked outside the arena")
		hold(one, 1)
		world.run(1)
		evidence.combatChecked = 1
	end
	hold(two, 3)
	local rounds, seen = 0, state:GetAttribute("RoundNumber")
	for _ = 1, 2 do
		hold(one, 2)
		world.run(cfg.capture + 1)
		hold(one, 1)
		local limit = world.now + cfg.seconds + cfg.pause + 20
		while state:GetAttribute("RoundState") ~= "Won" and world.now < limit do
			world.run(1)
		end
		assert(state:GetAttribute("RoundState") == "Won", "A round never ends")
		rounds += 1
		while state:GetAttribute("RoundState") ~= "Playing" and world.now < limit + 60 do
			world.run(0.25)
		end
		assert(state:GetAttribute("RoundNumber") == seen + rounds, "No new round follows")
		assert(state:GetAttribute("Score1") <= 2 and state:GetAttribute("Score2") <= 2, "The new round keeps old points")
	end
	assert((one:GetAttribute("Wins") or 0) + (two:GetAttribute("Wins") or 0) == rounds, "Rounds are won by nobody")
	world.move(one, home)
	world.run(1)
	assert(one:GetAttribute("Team") == nil, "Leaving the arena keeps the team")
	evidence.roundsCompleted = rounds
	evidence.teamScores = if mine > 0 and other > 0 then 2 else 0
	world.leave(one)
	world.leave(two)
end

function M.survive(world: any, config: any, map: any, spawn: any, evidence: any)
	local state = world.game:GetService("ReplicatedStorage").Trendforge
	local system = world.system("core/survive")
	local cfg = system.cfg
	local heart, cells = nil :: any, {} :: { any }
	for _, room in config.world.rooms do
		local m = map:FindFirstChild(room.id)
		if room.area.role == "refuge" then
			heart = m:FindFirstChild("Heart")
		elseif room.area.role == "supply" then
			for _, part in m:GetChildren() do
				if part.Name:match("^Cell%d+$") then
					table.insert(cells, part)
				end
			end
		end
	end
	local function phase(): string
		return state:GetAttribute("RoundState")
	end
	local beside = heart.Position + Vector3.new(4, -2, 0)
	local keeper = world.join(CFrame.new(beside))
	world.run(2)
	world.use(keeper, heart)
	assert(phase() ~= "Playing", "Empty hands start the round")
	-- Walking takes time, so distances and drain have to fit together.
	local function walk(to: any)
		local far = (keeper.Character.PrimaryPart.Position - to).Magnitude
		world.run(far * 1.2 / 16)
		world.move(keeper, to)
		world.run(0.4)
	end
	local function fetch()
		local best, reach = nil :: any, math.huge
		for _, cell in cells do
			local d = (cell.Position - keeper.Character.PrimaryPart.Position).Magnitude
			if cell.Transparency < 1 and d < reach then
				best, reach = cell, d
			end
		end
		assert(best, "Every supply is gone")
		walk(best.Position + Vector3.new(0, 0, 3))
		world.use(keeper, best)
		world.run(0.3)
		walk(beside)
		world.use(keeper, heart)
		world.run(0.3)
	end
	fetch()
	assert(phase() == "Playing", "Feeding the heart starts no round")
	local limit = world.now + cfg.seconds
	while phase() == "Playing" and world.now < limit do
		world.run(1)
	end
	assert(phase() == "Lost", "The round is won without doing anything")
	world.run(cfg.pause + 2)
	-- A second player stays outside, where storms strike. The refuge must protect.
	local hits: { [any]: number } = {}
	system.Struck:Connect(function(who)
		hits[who] = (hits[who] or 0) + 1
	end)
	local open = cells[1].Position + Vector3.new(0, 0, 4)
	local outside = world.join(CFrame.new(open))
	local lowest = 100
	fetch()
	local covered = 0
	local won: boolean? = nil
	local held = 0
	system.Ended:Connect(function(result)
		if won == nil then
			won, held = result, math.floor(system.run.held + 0.5)
		end
	end)
	local stop = world.now + cfg.seconds + 30
	while won == nil and world.now < stop do
		local before = hits[keeper] or 0
		if state:GetAttribute("Charge") < 78 then
			fetch()
		else
			world.run(1)
			covered += (hits[keeper] or 0) - before
		end
		if won == nil then
			lowest = math.min(lowest, state:GetAttribute("Charge"))
		end
	end
	assert(won, `One runner cannot hold out, lowest charge {lowest}`)
	assert(covered == 0, "A strike hits below the roof of the refuge")
	if cfg.strikes > 0 and cfg.damage > 0 then
		assert(hits[outside], "A whole round in the open is safe")
	end
	evidence.survivalSeconds = held
	evidence.lowestCharge = lowest
	world.leave(outside)
	world.leave(keeper)
end
return M
