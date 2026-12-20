--!strict
-- Simulated players and services around the actual exported trigger module.
local fs = require("@lune/fs")
local serde = require("@lune/serde")
local r = require("@lune/roblox")
local luau = require("@lune/luau")
local dir = assert(require("@lune/process").args[1], "Expected project directory") .. "/"
local config = serde.decode("json", fs.readFile(dir .. "src/shared/Config.json"))
local map = r.deserializePlace(fs.readFile(dir .. "game.rbxlx")).Workspace.Map
local status = {}
local prompts = {}
local locations = {}
local services = {
	Players = { PlayerRemoving = { Connect = function() end } },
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
	Color3 = r.Color3,
}
for _, room in config.world.rooms do
	if room.activity then
		local p = map[room.id].House_Station
		locations[room.id] = { House_Station = { Parent = true, Position = p.CFrame.Position }, House_Light = {} }
	end
end
local function read(side)
	local source = fs.readFile(dir .. "src/" .. side .. "/Systems/world/triggers.luau")
	assert(source == fs.readFile("library/world/triggers/" .. side .. ".luau"), "Trigger source mismatch")
	return luau.load(source, { environment = env, injectGlobals = false })()
end
local S = read("server")
S:Init(
	config.systems["world/triggers"],
	{
		shared = { ["world/triggers"] = read("shared"), ["core/signal"] = {
			new = function()
				return {}
			end,
		} },
		world = config.world,
	}
)
assert(#prompts > 0 and config.systems["world/triggers"].stations, "No active stations")
local count = #prompts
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
