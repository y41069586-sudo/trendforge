--!strict
-- The harness owns I/O. Only source compiled here enters the restricted environment.
local fs = require("@lune/fs")
local serde = require("@lune/serde")
local luau = require("@lune/luau")
local roblox = require("@lune/roblox")
local root = require("@lune/process").args[1]
local raw = fs.readFile(root .. "/src/shared/Config.json")
local config = serde.decode("json", raw)
local modules = serde.decode("json", fs.readFile(root .. "/custom-tests.json"))
local project = serde.decode("json", fs.readFile(root .. "/default.project.json"))
local function signal(callback)
	return {
		Connect = function()
			if callback then
				callback()
			end
			return { Disconnect = function() end }
		end,
	}
end
local world = {}
for id, room in project.tree.Workspace.Map or {} do
	if string.sub(id, 1, 1) == "$" then
		continue
	end
	local model = {}
	local parts = {}
	for name in room do
		if string.sub(name, 1, 1) ~= "$" then
			model[name] = { Name = name, CFrame = roblox.CFrame.new(), Position = roblox.Vector3.zero }
			table.insert(parts, model[name])
		end
	end
	model.GetChildren = function()
		return parts
	end
	world[id] = model
end
local services = { Players = {
	PlayerAdded = signal(),
	GetPlayers = function()
		return {}
	end,
} }
services.TweenService = {
	Create = function()
		return { Play = function() end, Cancel = function() end }
	end,
}
-- The hour of the day and the light are read and set, nothing here looks at them.
services.Lighting = { ClockTime = 14, Brightness = 2, ExposureCompensation = 0 }
-- Absent on purpose. Code may ask whether they are there and gets nil.
local known = {}
for _, name in { "require", "getfenv", "setfenv", "loadstring", "_G", "debug", "process", "print", "game", "workspace" } do
	known[name] = true
end
local function environment(side)
	local env: any = {
		assert = assert,
		error = error,
		ipairs = ipairs,
		pairs = pairs,
		next = next,
		select = select,
		type = type,
		typeof = typeof,
		setmetatable = setmetatable,
		tostring = tostring,
		tonumber = tonumber,
		math = table.clone(math),
		table = table.clone(table),
		string = table.clone(string),
	}
	if side ~= "shared" then
		env.game = {
			GetService = function(_, name)
				return assert(services[name], "Unsimulated Roblox service: " .. tostring(name))
			end,
		}
		env.workspace = {
			WaitForChild = function(_, name)
				assert(name == "Map" and config.world, "Missing map")
				return world
			end,
		}
		env.Vector3 = roblox.Vector3
		env.Color3 = roblox.Color3
		env.CFrame = roblox.CFrame
		env.Enum = roblox.Enum
		env.TweenInfo = {
			new = function()
				return {}
			end,
		}
		env.Instance = {
			new = function(name)
				return { ClassName = name, Destroying = signal(), CFrame = roblox.CFrame.new() }
			end,
		}
	end
	-- Says what is missing instead of "attempt to call a nil value".
	return setmetatable(env, {
		__index = function(_, name)
			if known[name] then
				return nil
			end
			error("The global " .. tostring(name) .. " is not available in the isolated run of a module", 2)
		end,
	})
end
local function loadSource(source, name, env)
	local bytecode = luau.compile(source)
	return luau.load(bytecode, { debugName = name, environment = env, injectGlobals = false, codegenEnabled = false })()
end
assert(
	loadSource(
		"return not (require or getfenv or setfenv or loadstring or _G or debug or process or print)",
		"isolation",
		environment("shared")
	),
	"Unsafe environment"
)
local counts = {}
local current = ""
local function count(id, method)
	local key = current .. ":" .. id .. ":" .. method
	counts[key] = (counts[key] or 0) + 1
end
local function context(side)
	local systems = {}
	for id in config.systems do
		local path = root .. "/src/" .. side .. "/Systems/" .. id .. ".luau"
		if not fs.isFile(path) then
			continue
		end
		local source = fs.readFile(path)
		local mock = {}
		for method in string.gmatch(source, "function%s+[%w_]+:([%w_]+)%(") do
			mock[method] = function()
				count(id, method)
			end
		end
		for field in string.gmatch(source, '%.([%w_]+)%s*=%s*ctx%.shared%["core/signal"%]%.new') do
			mock[field] = signal(function()
				count(id, field)
			end)
		end
		systems[id] = mock
	end
	return {
		side = side,
		systems = systems,
		shared = {},
		world = config.world,
		models = (config.world and config.world.site and config.world.site.models) or config.models or {},
		story = config.story,
		meta = config.meta,
		monetization = config.monetization,
		assets = config.assets,
		multiplayer = config.multiplayer,
	}
end
local checks = 0
local loaded = {}
local bindings = {}
local isolatedChecks = 0
local contexts = { server = context("server"), client = context("client") }
for _, m in modules do
	local path = "src/" .. m.side .. "/Systems/custom/" .. m.name .. ".luau"
	local source = fs.readFile(root .. "/" .. path)
	local value = loadSource(source, path, environment(if m.isolated then "shared" else m.side))
	assert(type(value) == "table", path .. ":1: expected module table")
	loaded[m.name] = value
	local id = "custom/" .. m.name
	if m.isolated then
		-- Contract assertions run on a fresh instance. Server glue must separately
		-- exercise this same module through the runtime system registry.
		assert(not value.Init and not value.Start, path .. ":1: isolated mechanics cannot register lifecycle hooks")
		local live = loadSource(source, path, environment("shared"))
		local proxy = {}
		bindings[m.name] = false
		for _, check in m.checks do
			local method = check.method
			assert(type(live[method]) == "function", path .. ":1: missing method " .. method)
			proxy[method] = function(...)
				bindings[m.name] = true
				return live[method](...)
			end
		end
		contexts.server.systems[id] = table.freeze(proxy)
	elseif m.side == "shared" then
		for _, ctx in contexts do
			ctx.shared[id] = value
		end
	else
		contexts[m.side].systems[id] = value
	end
end
for _, phase in { "Init", "Start" } do
	for _, m in modules do
		current = m.name
		local module = loaded[current]
		if m.side == "shared" or m.covered or not module[phase] or phase == "Start" and m.played then
			continue
		end
		if phase == "Init" then
			module:Init(m.config or {}, contexts[m.side])
		else
			module:Start()
		end
	end
end
for _, m in modules do
	current = m.name
	for index, check in m.checks do
		local actual
		if check.kind == "call" then
			actual = loaded[current][check.method](table.unpack(check.args))
		else
			actual = counts[current .. ":" .. check.system .. ":" .. check.method] or 0
		end
		assert(
			actual == check.expected,
			current
				.. ".luau:1: check failed for "
				.. check.method
				.. " step "
				.. tostring(index)
				.. " expected "
				.. tostring(check.expected)
				.. " got "
				.. tostring(actual)
		)
		checks += 1
		if m.isolated then
			isolatedChecks += 1
		end
	end
end
local bound = 0
for name, called in bindings do
	assert(called, name .. ".luau:1: server glue never exercised mechanic")
	bound += 1
end
local evidence =
	{ customModules = #modules, customChecks = checks, mechanicBindings = bound, mechanicChecks = isolatedChecks }
if require("@lune/process").args[2] == "story" then
	local original = serde.decode("json", raw)
	if #original.story > 0 then
		local replay = require("./story")({
			root = root,
			raw = raw,
			config = original,
			expected = original.story,
			tree = project.tree.Workspace.Map,
			modules = modules,
			context = context,
			environment = environment,
			tweens = services.TweenService,
			load = loadSource,
		})
		for k, v in replay do
			evidence[k] = v
		end
	end
end
print("RISEBRICK_CUSTOM " .. serde.encode("json", evidence))
