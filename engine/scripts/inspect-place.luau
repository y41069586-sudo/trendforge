--!strict
--[[
	Checks a built place file against the runtime contract (Lune).

	  lune run scripts/inspect-place.luau <game.rbxlx> <order,comma,separated>

	Prints TRENDFORGE_PLACE {"ok":bool,"findings":[...]} as the last line.
]]

local fs = require("@lune/fs")
local process = require("@lune/process")
local roblox = require("@lune/roblox")
local serde = require("@lune/serde")

local path, orderArg = process.args[1], process.args[2] or ""
local findings = {}

local function find(root: any, names: { string }): any
	local node = root
	for _, name in names do
		node = node and node:FindFirstChild(name)
	end
	return node
end

local game = roblox.deserializePlace(fs.readFile(path))

local function expectClass(names: { string }, className: string)
	local node = find(game, names)
	local label = table.concat(names, ".")
	if not node then
		table.insert(findings, `{label} fehlt`)
	elseif node.ClassName ~= className then
		table.insert(findings, `{label} ist {node.ClassName}, erwartet {className}`)
	end
end

expectClass({ "ReplicatedStorage", "Trendforge", "Boot" }, "ModuleScript")
expectClass({ "ReplicatedStorage", "Trendforge", "Config" }, "ModuleScript")
expectClass({ "ServerScriptService", "Trendforge", "Boot" }, "Script")
expectClass({ "StarterPlayer", "StarterPlayerScripts", "Trendforge", "Boot" }, "LocalScript")

local roots = {
	{ "ReplicatedStorage", "Trendforge", "Systems" },
	{ "ServerScriptService", "Trendforge", "Systems" },
	{ "StarterPlayer", "StarterPlayerScripts", "Trendforge", "Systems" },
}
for id in string.gmatch(orderArg, "[^,]+") do
	local category, name = string.match(id, "^([^/]+)/(.+)$")
	local found = false
	for _, root in roots do
		local module = find(game, { table.unpack(root) })
		module = module and find(module, { category :: string, name :: string })
		if module then
			found = true
			if module.ClassName ~= "ModuleScript" then
				table.insert(findings, `{id} ist {module.ClassName}, erwartet ModuleScript`)
			end
		end
	end
	if not found then
		table.insert(findings, `{id} fehlt im Place`)
	end
end

print("TRENDFORGE_PLACE " .. serde.encode("json", { ok = #findings == 0, findings = findings }))
process.exit(if #findings == 0 then 0 else 1)
