--!strict
--[[
	Trendforge runtime boot (shared by server and client).

	Loads every system listed in Config.order that has a module on this side,
	calls Init(config, ctx) on all of them in order, then Start() on all of them.
	A failing system is reported with its id and does not stop the others:
	the playtest gates read these warnings.
]]

export type Context = {
	assets: { [string]: any },
	world: any,
	-- Models by name, as text. With an open world they stand in its site.
	models: { [string]: any },
	multiplayer: any,
	story: { any },
	side: "server" | "client",
	meta: { [string]: any },
	monetization: { [string]: any },
	systems: { [string]: any },
	shared: { [string]: any },
}

local Boot = {}

local function find(folder: Instance, id: string): ModuleScript?
	local node: Instance? = folder
	for part in string.gmatch(id, "[^/]+") do
		if node == nil then
			return nil
		end
		node = node:FindFirstChild(part)
	end
	if node and node:IsA("ModuleScript") then
		return node
	end
	return nil
end

local function call(id: string, phase: string, fn: () -> ())
	xpcall(fn, function(err)
		warn(`[Trendforge] {id} {phase} fehlgeschlagen: {debug.traceback(tostring(err))}`)
	end)
end

function Boot.run(side: "server" | "client", systemsFolder: Instance)
	local root = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge")
	local Config = require(root:WaitForChild("Config") :: ModuleScript) :: any
	local sharedFolder = root:WaitForChild("Systems")

	local ctx: Context = {
		side = side,
		assets = Config.assets,
		world = Config.world,
		models = (Config.world and Config.world.site and Config.world.site.models) or Config.models or {},
		multiplayer = Config.multiplayer,
		story = Config.story,
		meta = Config.meta,
		monetization = Config.monetization,
		systems = {},
		shared = {},
	}

	local started = {}
	for _, id in Config.order do
		local sharedModule = find(sharedFolder, id)
		if sharedModule then
			ctx.shared[id] = require(sharedModule) :: any
		end
		local module = find(systemsFolder, id)
		if module then
			local system = require(module) :: any
			ctx.systems[id] = system
			table.insert(started, id)
		end
	end

	for _, id in started do
		local system: { Init: ((any, any, Context) -> ())?, Start: ((any) -> ())? } = ctx.systems[id]
		local init = system.Init
		if init then
			call(id, "Init", function()
				init(system, Config.systems[id] or {}, ctx)
			end)
		end
	end
	for _, id in started do
		local system: { Init: ((any, any, Context) -> ())?, Start: ((any) -> ())? } = ctx.systems[id]
		local start = system.Start
		if start then
			task.spawn(call, id, "Start", function()
				start(system)
			end)
		end
	end
end

return Boot
