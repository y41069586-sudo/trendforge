--!strict
-- Execute only known boot wrappers. The game systems themselves are replaced
-- by counters here, and tested separately by the custom and rules gates.
local args = require("@lune/process").args
local fs = require("@lune/fs")
local r = require("@lune/roblox")
local luau = require("@lune/luau")
local serde = require("@lune/serde")
local place = r.deserializePlace(fs.readFile(args[1]))
local server = place.ServerScriptService.Trendforge.Boot.Source
local client = place.StarterPlayer.StarterPlayerScripts.Trendforge.Boot.Source
local minimum, capacity = tonumber(args[2]), tonumber(args[3])
local prefix = if minimum then "Ready" else "Boot"
local expected = fs.readFile("runtime/" .. prefix .. ".server.luau")
if minimum then
	expected = string.gsub(
		expected,
		"local minimum, capacity = 1, 4",
		"local minimum, capacity = " .. minimum .. ", " .. capacity
	)
end
assert(server == expected and client == fs.readFile("runtime/" .. prefix .. ".client.luau"), "Entry wrapper mismatch")

local function replay(size: number)
	local time, roster, started = 0, {}, { server = 0, client = 0 }
	local prompt, gui
	local function signal()
		local obj = {}
		function obj:Connect(fn)
			obj.fire = fn
			return {
				Disconnect = function()
					obj.fire = nil
				end,
			}
		end
		return obj
	end
	local function mock()
		local obj = {}
		function obj:WaitForChild(name)
			return self[name]
		end
		function obj:SetAttribute(name, value)
			self[name] = value
		end
		function obj:GetAttribute(name)
			return self[name]
		end
		function obj:Destroy()
			self.removed = true
		end
		return obj
	end
	local players = {
		PlayerRemoving = signal(),
		GetPlayers = function()
			return table.clone(roster)
		end,
	}
	local function join()
		local p = mock()
		p.Parent = players
		p.PlayerGui = {}
		local part = {
			Position = r.Vector3.new(0, 2, 0),
			IsA = function()
				return true
			end,
		}
		local health = { Health = 100 }
		p.Character = {
			FindFirstChild = function()
				return part
			end,
			FindFirstChildOfClass = function()
				return health
			end,
		}
		table.insert(roster, p)
		return p, part, health
	end
	local first, part, health = join()
	players.LocalPlayer = first
	for _ = 2, size do
		join()
	end
	local root = mock()
	root.Boot = {}
	local services = { Players = players, ReplicatedStorage = mock() }
	services.ReplicatedStorage.Trendforge = root
	local ws = mock()
	ws.SpawnLocation = { Position = r.Vector3.new(0, 0, 0) }
	local env = {
		assert = assert,
		math = math,
		table = table,
		tostring = tostring,
		task = { wait = coroutine.yield },
		os = {
			clock = function()
				return time
			end,
		},
		workspace = ws,
		game = {
			GetService = function(_, key)
				return services[key]
			end,
		},
		Instance = {
			new = function(name)
				local obj = mock()
				if name == "ProximityPrompt" then
					prompt = obj
					obj.Triggered = signal()
				end
				if name == "ScreenGui" then
					gui = obj
				end
				return obj
			end,
		},
		UDim2 = r.UDim2,
		Vector2 = r.Vector2,
		Color3 = r.Color3,
		Enum = r.Enum,
		script = { Parent = mock() },
		require = function(module)
			assert(module == root.Boot, "Unexpected module")
			return {
				run = function(side)
					started[side] += 1
				end,
			}
		end,
	}
	local function start(source)
		return coroutine.create(luau.load(source, { environment = env, injectGlobals = false }))
	end
	local function step(thread)
		local ok, err = coroutine.resume(thread)
		assert(ok, tostring(err))
	end
	local s, c = start(server), start(client)
	step(c)
	step(s)
	if minimum then
		assert(gui and prompt and prompt.Parent == ws.SpawnLocation, "Missing waiting controls")
		assert(started.client == 0 and started.server == 0, "Early boot")
		local trigger = prompt.Triggered.fire
		if size == capacity then
			local overflow = join()
			trigger(overflow)
			assert(not overflow.EntryReady, "Over-capacity vote")
			players.PlayerRemoving.fire(overflow)
			table.remove(roster)
		end
		part.Position = r.Vector3.new(20, 0, 0)
		trigger(first)
		part.Position = r.Vector3.new(0, 2, 0)
		health.Health = 0
		trigger(first)
		health.Health = 100
		assert(not first.EntryReady, "Invalid readiness")
		trigger(first)
		trigger(first)
		assert(first.EntryReady, "Repeated trigger cancelled readiness")
		time += 1
		trigger(first)
		assert(not first.EntryReady, "Could not cancel")
		time += 1
		for _, p in roster do
			trigger(p)
		end
		step(s)
		time += 1
		part.Position = r.Vector3.new(20, 0, 0)
		step(s)
		assert(not first.EntryReady, "Stale distant vote")
		part.Position = r.Vector3.new(0, 2, 0)
		time += 4
		step(s)
		assert(started.server == 0, "Countdown ignored withdrawal")
		trigger(first)
		step(s)
		if size < capacity then
			local newcomer = join()
			time += 1
			step(s)
			time += 4
			step(s)
			assert(started.server == 0, "Roster changed without renewed consent")
			players.PlayerRemoving.fire(newcomer)
			table.remove(roster)
			step(s)
		end
		time += 2
		players.PlayerRemoving.fire(first)
		table.remove(roster, 1)
		first.Parent = nil
		assert(not first.EntryReady, "Stale departing vote")
		step(s)
		if #roster < minimum then
			time += 5
			step(s)
			assert(started.server == 0, "Started below minimum")
			local replacement = join()
			trigger(replacement)
			step(s)
		end
		time += 2
		step(s)
		step(c)
		assert(started.server == 0 and started.client == 0, "Countdown not restarted")
		time += 1
		step(s)
		assert(
			root.EntryOpen and prompt.removed and not prompt.Triggered.fire and not players.PlayerRemoving.fire,
			"Incomplete cleanup"
		)
		step(c)
		assert(gui.removed, "Waiting panel still visible")
		for _, p in roster do
			assert(not p.EntryReady, "Stale readiness")
		end
	end
	assert(started.server == 1 and started.client == 1, "Missing or duplicate startup")
	step(start(client))
	assert(started.client == 2 and started.server == 1, "Late join stalled or restarted game")
end
local sizes = { minimum or 1 }
if capacity and capacity ~= minimum then
	table.insert(sizes, capacity)
end
for _, size in sizes do
	replay(size)
end
print(
	"RISEBRICK_ENTRY "
		.. serde.encode("json", { ready = if minimum then 1 else 0, rosters = sizes, lateJoins = #sizes })
)
