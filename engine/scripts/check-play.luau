--!strict
--[[
	Every building block may bring a file play.luau: somebody uses it in the
	exported game, as meant, too late, too often and for what is not theirs. It is
	never part of a game. Each one gets a fresh server, with the settings of the
	game it runs in, so the same file checks the library and the games of customers.

	  lune run scripts/check-play.luau <place> <library> [id,id]

	play.luau returns function(t), t is described below. It may return evidence.
]]
local fs = require("@lune/fs")
local luau = require("@lune/luau")
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local clients = require("./client")
local r = emulator.roblox
local place, library, only = process.args[1], process.args[2], process.args[3]
local evidence: { [string]: any } = {}

local function fresh(id: string): any
	local world = emulator.open(place, true)
	world.boot()
	local shared = world.game:GetService("ReplicatedStorage"):FindFirstChild("Trendforge")
	local config = world.require(shared:FindFirstChild("Config"))
	local spawn = world.workspace:FindFirstChild("SpawnLocation").CFrame + r.Vector3.new(0, 3, 0)
	local p, q = world.join(spawn), world.join(spawn)
	local client = clients.attach(world, p)
	world.enter({ p, q })
	client.settle()
	world.run(0.5)
	local bus = shared:FindFirstChild("RisebrickBus")
	local serial: { [any]: number } = {}
	local t: any = { world = world, roblox = r, config = config, cfg = config.systems[id], p = p, q = q, client = client, spawn = spawn }
	--- The block itself on the server, or any other one.
	t.it = world.system(id)
	t.mine = client.system(id)
	function t.server(other: string): any
		return world.system(other)
	end
	function t.run(seconds: number)
		world.run(seconds)
	end
	--- A request as the device of a player sends it. True when it was accepted.
	--- quick: right now, for what only counts within a moment.
	function t.ask(who: any, topic: string, data: any, quick: boolean?): boolean
		if not quick then
			world.run(0.12)
		end
		if who == p then
			local answer = false
			client.system("core/net"):Ask(topic, data, function(ok)
				answer = ok
			end)
			world.run(0.05)
			return answer
		end
		serial[who] = (serial[who] or 0) + 1
		local before = #world.sent
		bus.OnServerEvent.fire(who, serial[who], topic, data)
		world.run(0.05)
		for i = before + 1, #world.sent do
			local m = world.sent[i]
			if m.player == who and m.args[1] == serial[who] then
				return m.args[2] == true
			end
		end
		return false
	end
	--- What was sent to somebody (or to all) about a topic since a mark of t.mark().
	function t.mark(): number
		return #world.sent
	end
	function t.told(topic: string, from: number): { any }
		local out = {}
		for i = from + 1, #world.sent do
			if world.sent[i].args[1] == topic then
				table.insert(out, world.sent[i].args[2])
			end
		end
		return out
	end
	function t.wait(what: string, seconds: number, fn: () -> any): any
		local from = world.now
		while true do
			local found = fn()
			if found then
				return found
			end
			assert(world.now - from < seconds, "Did not happen: " .. what)
			world.run(0.1)
		end
	end
	function t.root(who: any): any
		return who.Character.PrimaryPart
	end
	function t.human(who: any): any
		return who.Character:FindFirstChildOfClass("Humanoid")
	end
	--- What is on the screen under a name fits a small phone and a laptop: nothing
	--- leaves it, no button covers another, every word can be read.
	function t.fits(name: string)
		if p:GetAttribute("RisebrickTitle") == true then
			-- The title screen hides everything else.
			client.click("PLAY")
			client.settle()
			world.run(1)
		end
		for _, s in { { 667, 375 }, { 1280, 720 } } do
			local keys, seen = {}, 0
			for _, b in client.rects(s[1], s[2]) do
				if not b.name:find(name, 1, true) or b.scrolled or b.name:find(".Skin", 1, true) then
					continue
				end
				seen += 1
				local where = `{b.name} on {s[1]}x{s[2]}`
				assert(b.x >= -2 and b.y >= -2 and b.x + b.w <= s[1] + 2 and b.y + b.h <= s[2] + 2, `{where} leaves the screen: {b.x // 1} {b.y // 1} {b.w // 1} {b.h // 1}`)
				if b.text ~= "" and b.textClear < 0.9 then
					assert(b.scaled or b.textSize >= 12, where .. " is too small to read")
				end
				if b.class:match("Button$") then
					assert(b.w >= 20 and b.h >= 20, where .. " is too small to press")
					for _, other in keys do
						local w = math.min(b.x + b.w, other.x + other.w) - math.max(b.x, other.x)
						local h = math.min(b.y + b.h, other.y + other.h) - math.max(b.y, other.y)
						assert(w <= 1 or h <= 1, `{where} covers {other.name}`)
					end
					table.insert(keys, b)
				end
			end
			assert(seen > 0, `Nothing on the screen is called {name}`)
		end
	end
	--- Feet on the ground of a spot, or at a position.
	function t.go(who: any, to: any)
		if type(to) == "string" then
			local spot = world.workspace:FindFirstChild("Map"):FindFirstChild("Spot_" .. to, true)
			-- A game without that spot: the place where one begins does as well.
			to = if spot then spot.Position else spawn.Position
		end
		world.move(who, to)
		world.run(0.1)
	end
	function t.coins(who: any): number
		return who:GetAttribute("Coins") or 0
	end
	function t.rich(who: any, n: number)
		world.system("economy/currency"):Grant(who, "Coins", n, function()
			return true
		end)
	end
	--- Both as plain bodies: what gear, classes and skills of other blocks add is taken off.
	function t.bare()
		world.run(0.6)
		local effects = world.system("core/effects")
		for _, who in if effects then { p, q } else {} do
			effects:Bonus(who, nil)
			local h = who.Character:FindFirstChildOfClass("Humanoid")
			h.Health = h.MaxHealth
		end
	end
	function t.saved(who: any): any
		return world.system("core/save"):Get(who)
	end
	function t.join(back: number?): any
		return world.join(spawn, back)
	end
	function t.leave(who: any)
		world.leave(who)
	end
	function t.die(who: any)
		t.human(who).Health = 0
		world.run(6)
	end
	--- How often a signal fires from now on, and with what.
	function t.hear(signal: any): any
		local heard = { n = 0, last = {} :: { any } }
		signal:Connect(function(...)
			heard.n += 1
			heard.last = { ... }
		end)
		return heard
	end
	return t
end

local home = emulator.open(place)
local order = home.require(home.game:GetService("ReplicatedStorage"):FindFirstChild("Trendforge"):FindFirstChild("Config")).order
local bad: { string } = {}
for _, id in order do
	local path = `{library}/{id}/play.luau`
	if not fs.isFile(path) or (only and not table.find(only:split(","), id)) then
		continue
	end
	local play = luau.load(fs.readFile(path), { debugName = id })()
	local t = fresh(id)
	local ok, found = xpcall(play, function(err)
		return tostring(err) .. "\n" .. debug.traceback():sub(1, 400)
	end, t)
	local broken = if not ok then tostring(found) .. (if t.world.errors[1] then "\n" .. t.world.errors[1] elseif t.world.warnings[1] then "\n" .. t.world.warnings[1] else "") elseif #t.world.errors > 0 then t.world.errors[1] elseif #t.world.warnings > 0 then t.world.warnings[1] else nil
	if broken then
		table.insert(bad, `{id}: {broken}`)
	end
	evidence[id] = found or true
end
if #bad > 0 then
	error(table.concat(bad, "\n"), 0)
end
print("RISEBRICK_PLAY " .. serde.encode("json", evidence))
