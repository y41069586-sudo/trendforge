--!strict
-- Simulated players and services around the actual exported trigger module.
local fs = require("@lune/fs")
local serde = require("@lune/serde")
local r = require("@lune/roblox")
local luau = require("@lune/luau")
local dir = assert(require("@lune/process").args[1], "Expected project directory") .. "/"
local config = serde.decode("json", fs.readFile(dir .. "src/shared/Config.json"))
local place = r.deserializePlace(fs.readFile(dir .. "game.rbxlx"))
local map = place.Workspace.Map
local status = {}
local prompts = {}
local tags = {}
local locations = {}
local roster = {}
local heartbeat: any
local services = {
	RunService = { Heartbeat = {
		Connect = function(_, fn)
			heartbeat = fn
		end,
	} },
	Players = {
		GetPlayers = function()
			return roster
		end,
		PlayerRemoving = { Connect = function() end },
	},
	ReplicatedStorage = {
		WaitForChild = function()
			return {
				SetAttribute = function(_, k, v)
					status[k] = v
				end,
			}
		end,
	},
}
local env = {
	assert = assert,
	pcall = pcall,
	warn = function(message)
		error(message)
	end,
	setmetatable = setmetatable,
	table = table,
	math = math,
	game = {
		GetService = function(_, k)
			return services[k]
		end,
	},
	workspace = {
		WaitForChild = function(_, name)
			assert(name == "Map", "Expected Map")
			return locations
		end,
	},
	Instance = {
		new = function(name)
			if name == "BillboardGui" then
				local tag = {}
				table.insert(tags, tag)
				return tag
			end
			if name == "TextLabel" then
				-- How a label looks is measured in the client check.
				return {
					FindFirstAncestorOfClass = function()
						return nil
					end,
				}
			end
			assert(name == "ProximityPrompt", "Expected prompt")
			local mock = { Enabled = true }
			mock.Triggered = {
				Connect = function(_, f)
					mock.trigger = f
				end,
			}
			table.insert(prompts, mock)
			return mock
		end,
	},
	task = {
		defer = function(f)
			f()
		end,
	},
	Color3 = r.Color3,
	Vector3 = r.Vector3,
	UDim2 = r.UDim2,
	Enum = r.Enum,
}
for _, room in config.world.rooms do
	if room.activity then
		local p = map[room.id].House_Station
		locations[room.id] = { House_Station = { Parent = true, Position = p.CFrame.Position }, House_Light = {} }
	end
end
local function read(side, id: string?)
	local system = id or "world/triggers"
	local root = if side == "server" then place.ServerScriptService else place.ReplicatedStorage
	local systems = root.Trendforge.Systems
	local source = if system == "core/state"
		then systems.core.state.Source
		elseif system == "ui/style" then systems.ui.style.Source
		elseif id then systems.economy.logistics.Source
		else systems.world.triggers.Source
	assert(
		source == fs.readFile("library/" .. system .. "/" .. side .. ".luau"),
		"Exported source mismatch: " .. system
	)
	return luau.load(source, { environment = env, injectGlobals = false })()
end
local signals = {
	new = function()
		return { Fire = function() end }
	end,
}
local S = read("server")
S:Init(config.systems["world/triggers"], {
	shared = { ["world/triggers"] = read("shared"), ["core/signal"] = signals },
	world = config.world,
	-- Where a button sits is measured in the running game (check-touch), here only what it does.
	systems = { ["world/touch"] = { Seat = function() end, Moved = function() end } },
})
local function player(pos, health)
	return {
		GetAttribute = function()
			return "alive"
		end,
		Character = {
			FindFirstChild = function()
				return {
					Position = pos,
					IsA = function()
						return true
					end,
				}
			end,
			FindFirstChildOfClass = function()
				return { Health = health }
			end,
		},
	}
end
local delivery = config.systems["economy/logistics"]
if delivery then
	local rewards = delivery.rewards or {}
	local rule = nil
	if #rewards > 0 then
		local expected = require("@lune/process").args[2]
		local source = place.ServerScriptService.Trendforge.Systems.custom.CargoValue.Source
		assert(expected == "expected=" .. source, "Unverified scoring module")
		rule =
			luau.load(source, { environment = { assert = assert, math = table.clone(math) }, injectGlobals = false })()
		for amount, reward in rewards do
			assert(rule.value(amount) == reward, "Wrong batch value")
		end
	end
	local production = delivery.materials and #delivery.materials > 0
	local clock = config.systems["core/state"]
	local seconds = if clock then clock.seriesSeconds or 0 else 0
	local wins, losses, resets = 0, 0, 0
	local function replay(process: boolean, invest: boolean, width: number?)
		local account = nil
		if production then
			local source = place.ServerScriptService.Trendforge.Systems.custom.TradeAccount.Source
			assert(require("@lune/process").args[3] == "account=" .. source, "Unverified trade account")
			account = luau.load(source, { environment = { type = type }, injectGlobals = false })()
		end
		table.clear(prompts)
		table.clear(tags)
		table.clear(status)
		local state = nil
		if seconds > 0 then
			heartbeat = nil
			roster = table.create(if config.multiplayer then config.multiplayer.min else 1, true)
			state = read("server", "core/state")
			state:Init(
				clock,
				{ multiplayer = config.multiplayer, shared = { ["core/state"] = read("shared", "core/state") } }
			)
		end
		local style = read("server", "ui/style")
		style:Init(config.systems["ui/style"], {})
		local system = read("server", "economy/logistics")
		system:Init(delivery, {
			shared = { ["core/signal"] = signals, ["economy/logistics"] = read("shared", "economy/logistics") },
			systems = {
				["core/state"] = state,
				["world/triggers"] = S,
				["ui/style"] = style,
				["custom/CargoValue"] = rule,
				["custom/TradeAccount"] = account,
			},
			world = config.world,
		})
		local rooms = {}
		for _, room in config.world.rooms do
			if room.activity then
				table.insert(rooms, room.id)
			end
		end
		assert(#prompts == #rooms, "Delivery station count mismatch")
		local sink = #rooms - (if delivery.upgrade then 1 else 0)
		local score, capacity, batch, trips, actions = 0, 1, 0, 0, 0
		local function interact(i: number)
			local p = prompts[i]
			assert(p.Parent == locations[rooms[i]].House_Station and p.Enabled, "Wrong active station")
			for j, button in prompts do
				assert(
					tags[j].Parent == button.Parent and tags[j].Enabled == button.Enabled,
					"Waypoint and prompt disagree"
				)
			end
			local at = p.Parent.Position
			local prior = status.Objective
			p.trigger(player(at + r.Vector3.new(10, 0, 0), 100))
			p.trigger(player(at, 0))
			assert(status.Objective == prior and p.Enabled, "Invalid player advanced delivery")
			-- A different simulated teammate can continue every action.
			p.trigger(player(at, 100))
			local after = status.Objective
			p.trigger(player(at, 100))
			assert(not p.Enabled and after == status.Objective and after ~= prior, "Duplicate or lost delivery action")
			actions += 1
		end
		local function locked()
			local before = status.Objective
			for j, p in prompts do
				assert(not p.Enabled and not tags[j].Enabled, "Station live outside play")
				p.trigger(player(p.Parent.Position, 100))
			end
			assert(status.Objective == before, "Inactive input changed progress")
		end
		local function fresh()
			assert(
				status.RoundState == "Playing" and prompts[1].Enabled and not prompts[sink].Enabled,
				"Round failed to restart"
			)
			assert(#prompts == #rooms and #tags == #rooms, "Restart duplicated stations")
			assert(
				string.find(status.Objective, "  0/" .. delivery.goal, 1, true)
					or string.find(status.Objective, "Coins 0/" .. delivery.goal, 1, true),
				"Balance not reset"
			)
			if delivery.upgrade then
				assert(not prompts[#rooms].Enabled, "Free upgrade after restart")
			end
			if production then
				assert(
					prompts[2].Enabled and not prompts[3].Enabled and not string.find(status.Objective, "2x"),
					"Dirty recipe state"
				)
			end
			resets += 1
		end
		local function verifyWin()
			if not state then
				return
			end
			assert(status.RoundState == "Won" and status.TeamStars == 0, "Wrong winning phase")
			locked()
			assert(not state.series.win(2), "Repeated win")
			heartbeat(3)
			assert(status.RoundState == "Reward" and status.TeamStars == 1, "Missing reward")
			locked()
			heartbeat(3)
			assert(status.RoundState == "Intermission" and status.TeamStars == 1, "Duplicate payout")
			heartbeat(5)
			assert(status.RoundState == "Intro" and status.RoundNumber == 3, "Missing rematch")
			locked()
			heartbeat(5)
			fresh()
			assert(status.TeamStars == 1 and not state.series.win(2), "Stale result")
			wins += 1
		end
		if state then
			state:Start()
			assert(status.RoundState == "Intro" and status.RoundNumber == 1, "Missing intro")
			locked()
			heartbeat(5)
			local present = roster
			roster = {}
			heartbeat(seconds + 1)
			assert(status.RoundPaused and status.RoundTimeLeft == seconds, "Clock did not pause")
			locked()
			roster = present
			heartbeat(1)
			if production then
				for _ = 1, 3 do
					interact(1)
					interact(2)
					interact(3)
				end
				interact(4)
				interact(5)
			end
			interact(1)
			heartbeat(seconds - 1)
			assert(status.RoundState == "Lost" and status.TeamStars == 0 and not state.series.win(1), "Late payout")
			locked()
			heartbeat(3)
			assert(status.RoundState == "Intermission", "Loss did not bypass reward")
			heartbeat(5)
			assert(status.RoundState == "Intro" and status.RoundNumber == 2, "Missing second intro")
			heartbeat(5)
			fresh()
			losses += 1
		end
		if width then
			local boosted = false
			while score < delivery.goal do
				trips += 1
				assert(trips <= delivery.goal + delivery.upgradeCost, "Unreachable sales target")
				assert(not prompts[4].Enabled and not prompts[3].Enabled, "Free goods")
				assert(prompts[5].Enabled == (not boosted and score >= delivery.upgradeCost), "Upgrade eligibility")
				if invest and not boosted and score >= delivery.upgradeCost then
					interact(5)
					score -= delivery.upgradeCost
					boosted = true
				end
				for count = 1, width do
					local first = if (count + trips) % 2 == 0 then 1 else 2
					interact(first)
					assert(not prompts[3].Enabled, "Crafted without both inputs")
					interact(3 - first)
					interact(3)
					assert(prompts[1].Enabled == (count < 3) and prompts[2].Enabled == (count < 3), "Storage limit")
					local offer = rewards[count] * (if boosted then 2 else 1)
					assert(prompts[4].ActionText == "Sell (+" .. offer .. ")", "Incorrect quote")
				end
				interact(4)
				score += rewards[width] * (if boosted then 2 else 1)
				local expected = (if score >= delivery.goal then "Contract complete  " else "Coins ")
					.. score
					.. "/"
					.. delivery.goal
				assert(string.sub(status.Objective, 1, #expected) == expected, "Incorrect proceeds")
			end
			assert(not invest or boosted, "Upgrade never purchased")
			assert(status.Hint == "", "Stale production hint")
			for i, p in prompts do
				assert(not p.Enabled and not tags[i].Enabled, "Production still active")
			end
			verifyWin()
			return { trips, actions }
		end
		while score < delivery.goal do
			trips += 1
			assert(trips <= delivery.goal + 2, "Delivery cannot finish")
			assert(not prompts[sink].Enabled, "Empty delivery allowed")
			if invest and capacity == 1 and score >= 2 then
				interact(#rooms)
				capacity = 2
				score -= 2
			end
			interact(1)
			batch = capacity
			assert(prompts[sink].Enabled == not delivery.required, "Incorrect direct route")
			if process then
				for j = 2, sink - 1 do
					local i = if delivery.required then j else sink + 1 - j
					if delivery.required and j + 1 < sink then
						assert(not prompts[j + 1].Enabled, "Sequence skipped")
					end
					interact(i)
					batch += 1
				end
			end
			interact(sink)
			score = math.min(delivery.goal, score + (rewards[batch] or batch))
			local expected = if score == delivery.goal
				then "Contract complete  " .. score .. "/" .. delivery.goal
				else (if rule then "Points" else delivery.cargo)
					.. "  "
					.. score
					.. "/"
					.. delivery.goal
					.. "   |   Carrying 0"
			assert(status.Objective == expected, "Unexpected delivery progress")
		end
		assert(status.Hint == "", "Hint still active after completion")
		for j, p in prompts do
			assert(not p.Enabled and not tags[j].Enabled, "Active after completion")
		end
		verifyWin()
		return { trips, actions }
	end
	if production then
		local one, two, three, boosted =
			replay(false, false, 1), replay(false, false, 2), replay(false, false, 3), replay(false, true, 3)
		print("RISEBRICK_DELIVERY " .. serde.encode("json", {
			goal = delivery.goal,
			winsVerified = wins,
			lossesVerified = losses,
			resetsVerified = resets,
			stops = #prompts,
			singleSales = one[1],
			pairSales = two[1],
			fullSales = three[1],
			upgradedSales = boosted[1],
			checkedActions = one[2] + two[2] + three[2] + boosted[2],
		}))
		return
	end
	local normal = replay(delivery.required, false)
	local refined = replay(true, false)
	local upgraded = if delivery.upgrade then replay(true, true) else nil
	print("RISEBRICK_DELIVERY " .. serde.encode("json", {
		goal = delivery.goal,
		winsVerified = wins,
		lossesVerified = losses,
		resetsVerified = resets,
		stops = #prompts,
		baseTrips = normal[1],
		rewardCases = #rewards,
		processedTrips = refined[1],
		upgradedTrips = if upgraded then upgraded[1] else nil,
		checkedActions = normal[2] + refined[2] + (if upgraded then upgraded[2] else 0),
	}))
	return
end
assert(#prompts > 0 and config.systems["world/triggers"].stations, "No active stations")
local count = #prompts
for n = 1, count do
	local i = count + 1 - n
	local p = prompts[i]
	local at = p.Parent.Position
	p.trigger(player(at + r.Vector3.new(9, 0, 0), 100))
	p.trigger(player(at, 0))
	assert(p.Enabled, "Invalid interaction counted")
	p.trigger(player(at, 100))
	p.trigger(player(at, 100))
	assert(not p.Enabled, "Repeated interaction allowed")
	assert(status.Objective:find(n .. "/" .. count), status.Objective)
	print(p.ActionText, status.Objective)
end
assert(
	status.Hint == "" and status.Objective == "District online  " .. count .. "/" .. count,
	"Missing completion state"
)
