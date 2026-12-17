--!strict
-- Execute trusted library rules against the resolved config. No generated code is run.
local fs = require("@lune/fs")
local serde = require("@lune/serde")
local process = require("@lune/process")
local config = serde.decode("json", fs.readFile(process.args[1]))
local systems = config.systems
local evidence = {}
local function parties(size: number)
	local rules = require("../library/core/party/shared")
	local cap = systems["core/party"].capacity
	assert(cap >= size, "party capacity below declared player count")
	local party = rules.new(cap)
	local leader = "1"
	party.set(leader, "join")
	local story = if #config.story > 0 and systems["story/objectives"]
		then require("../library/story/objectives/shared").new(config.story)
		else nil
	if story then
		assert(not story.record("_unknown"), "unknown objective credited")
		local first = config.story[1].key
		assert(story.record(first), "first objective rejected")
		party.advance(first, 1)
		assert(not story.record(first), "duplicate objective credited")
	end
	for i = 2, size do
		party.set(tostring(i), "join")
		if story then
			assert(party.snapshot().progress[config.story[1].key] == 1, "late join lost progress")
		end
	end
	if systems["player/health"] then
		local health = require("../library/player/health/shared")
		local hp, down = health.hit(100, 100)
		assert(hp == 1 and down, "down state")
		party.set(leader, "down")
		local states = party.snapshot().members
		assert(not health.canHelp(leader, leader, states), "self revive")
		if size > 1 then
			assert(health.canHelp("2", leader, states), "helper rejected")
		end
		party.set(leader, "alive")
	end
	if size > 1 then
		party.set(leader, "leave")
		assert(not party.snapshot().members[leader], "departure left a slot")
	end
	if story then
		for i = 2, #config.story do
			local key = config.story[i].key
			assert(story.record(key), "story stalled after player left")
			party.advance(key, 1)
		end
		assert(story.index == #config.story + 1, "incomplete story")
	end
end
if systems["core/party"] then
	local info = config.multiplayer or { min = 1, max = systems["core/party"].capacity }
	assert(info.max <= systems["core/party"].capacity, "party too small")
	local sizes = {}
	for _, size in { 1, 2, 4, info.max } do
		if size >= info.min and size <= info.max and not table.find(sizes, size) then
			parties(size)
			table.insert(sizes, size)
		end
	end
	evidence.simulatedPartySizes = sizes
end
if systems["npc/agent"] then
	local rules = require("../library/npc/agent/shared")
	local cfg = systems["npc/agent"]
	local state = {}
	local point = { x = 10 }
	assert(rules.step(state, nil, nil, point, 0, cfg) == "search", "noise ignored")
	assert(not rules.sees(1, 1, false, true, cfg.range), "vision through a wall")
	assert(rules.sees(cfg.range, 1, true, true, cfg.range), "light visibility")
	assert(rules.step(state, "p", point, nil, 1, cfg) == "warning", "no warning")
	assert(rules.step(state, "p", point, nil, 1 + cfg.notice, cfg) == "chase", "no chase")
	assert(rules.step(state, nil, nil, nil, 2 + cfg.notice + cfg.memory, cfg) == "patrol", "never lost target")
	evidence.simulatedWarningSeconds = cfg.notice
end
if systems["economy/tycoon"] then
	local balance = require("../library/economy/currency/shared")
	local production = require("../library/economy/tycoon/shared")
	local cfg = systems["economy/tycoon"]
	local wallet = systems["economy/currency"]
	local data: any = {}
	for t = cfg.interval, 4 * 3600, cfg.interval do
		local income, price = production.quote(data, cfg)
		assert(price <= wallet.cap, "price above balance limit")
		local earned = balance.change(data, "Coins", income, 1, wallet, false)
		local bought = balance.change(data, "Coins", price, 1, wallet, true)
		assert(earned or bought, "income and next upgrade blocked")
		if bought then
			evidence.firstUpgradeSeconds = evidence.firstUpgradeSeconds or t
			assert(production.advance(data, cfg, (data.level or 1) >= cfg.levels), "upgrade rejected")
		end
		if t <= 3600 then
			evidence.rebirthsPerHour = data.rebirth or 0
		end
	end
	evidence.simulatedEconomyHours = 4
	evidence.rebirthsFourHours = data.rebirth or 0
end
if systems["vehicle/aircraft"] then
	local aircraft = require("../library/vehicle/aircraft/shared")
	local cfg = systems["vehicle/aircraft"]
	local speed = 0
	for i = 1, 600 do
		local lift, accel = aircraft.forces(speed, 1, 1, true, cfg)
		if lift > 1 then
			evidence.simulatedRotationSeconds = (i - 1) / 20
			break
		end
		speed += accel / 20
	end
	assert(evidence.simulatedRotationSeconds, "takeoff impossible under configured thrust")
end
print("RISEBRICK_SIM " .. serde.encode("json", evidence))
