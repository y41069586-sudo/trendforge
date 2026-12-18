--!strict
-- Execute a procedural cue on a simulated client. Observe only UI, lifetime,
-- tween and camera requests. No rendering, replication or asset delivery.
local rb = require("@lune/roblox")

return function(harness, config, load, map, signal, instance)
	local ctx = harness.context("client")
	local bus = signal()
	ctx.systems["core/net"].Message = bus
	local playerGui = {}
	local effects = {}
	local services = {
		Players = {
			LocalPlayer = {
				WaitForChild = function(_, name)
					assert(name == "PlayerGui", "Unknown player child")
					return playerGui
				end,
			},
		},
		Debris = {
			AddItem = function(_, item, duration)
				effects[item] = duration
			end,
		},
		TweenService = {
			Create = function(_, target, _, properties)
				return {
					Play = function()
						if next(properties) then
							effects.animated[target] = true
						end
					end,
				}
			end,
		},
	}
	local function environment()
		local env = harness.environment("client")
		env.UDim2, env.Vector2 = rb.UDim2, rb.Vector2
		env.game = {
			GetService = function(_, name)
				return assert(services[name], "Unknown cue service " .. name)
			end,
		}
		env.workspace = {
			WaitForChild = function(_, name)
				assert(name == "Map", "Unknown workspace child")
				return map
			end,
		}
		env.Instance = { new = instance }
		return env
	end
	ctx.systems["camera/sequence"].Shake = function(_, strength, duration)
		local cfg = config.systems["fx/jumpscare"]
		assert(strength == cfg.shake and duration == cfg.duration, "Incorrect camera effect")
		effects.shakes += 1
	end
	local fx = load("client", "fx/jumpscare", environment())
	ctx.systems["fx/jumpscare"] = fx
	fx:Init(config.systems["fx/jumpscare"], ctx)
	local modules = {}
	for _, m in harness.modules do
		local id = "custom/" .. m.name
		if m.side == "shared" then
			ctx.shared[id] = load("shared", id, harness.environment("shared"))
		elseif m.side == "client" then
			local module = load("client", id, environment())
			ctx.systems[id] = module
			table.insert(modules, module)
		end
	end
	for _, module in modules do
		if module.Init then
			module:Init({}, ctx)
		end
	end
	for _, module in modules do
		if module.Start then
			module:Start()
		end
	end
	return function(payload)
		effects = { animated = {}, shakes = 0 }
		bus:Fire("scare", table.clone(payload))
		assert(effects.shakes == 1, "Expected one shake per cue")
		for target in effects.animated do
			local node = target
			for _ = 1, 32 do
				if not node then
					break
				end
				if node.ClassName == "ScreenGui" and node.Parent == playerGui then
					assert(effects[node] == payload.duration, "Missing cue cleanup: " .. payload.cue)
					return true
				end
				node = node.Parent
			end
		end
		return false
	end
end
