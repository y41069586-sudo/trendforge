--!strict
-- Copies a built place and adds the Studio check: add-check <game.rbxlx> <check.rbxlx>
local fs = require("@lune/fs")
local process = require("@lune/process")
local roblox = require("@lune/roblox")
local from, to, scripts = process.args[1], process.args[2], process.args[3]
local place = roblox.deserializePlace(fs.readFile(from))
local function add(class: string, file: string, parent: any)
	local node = roblox.Instance.new(class)
	node.Name = "RisebrickCheck"
	node.Source = fs.readFile(`{scripts}/{file}`)
	node.Parent = parent
end
add("Script", "Check.server.luau", place:GetService("ServerScriptService"))
add("LocalScript", "Check.client.luau", assert(place:GetService("StarterPlayer"):FindFirstChild("StarterPlayerScripts")))
fs.writeFile(to, roblox.serializePlace(place, true))
