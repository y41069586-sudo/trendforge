--!strict
--[[
	Draws the reliefs of world/studs into files, so that pictures show exactly the
	pixels of the game:  lune run scripts/reliefs.luau <folder> <name> ...
	Each file holds width and height as two numbers, then red, green, blue, cover.
]]
local fs = require("@lune/fs")
local luau = require("@lune/luau")
local process = require("@lune/process")
local source = fs.readFile("library/world/studs/shared.luau")
local rules = luau.load(source, { debugName = "studs" })() :: any
for i = 2, #process.args do
	local name = process.args[i]
	local how = assert(rules.reliefs[name], "No relief " .. name)
	fs.writeFile(`{process.args[1]}/{name}-{how.wide}-{how.size}.rgba`, buffer.tostring(rules.relief(name)))
end
