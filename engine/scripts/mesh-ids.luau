--!strict
-- Names and ids of all MeshParts in a model file, as one line of JSON.
local fs = require("@lune/fs")
local process = require("@lune/process")
local roblox = require("@lune/roblox")
local serde = require("@lune/serde")

local out: { [string]: string } = {}
for _, top in roblox.deserializeModel(fs.readFile(process.args[1])) do
	local list: { any } = top:GetDescendants()
	table.insert(list, top)
	for _, one in list do
		if one:IsA("MeshPart") then
			local id = tostring(one.MeshId):match("%d+")
			if id then
				out[one.Name] = id
			end
		end
	end
end
print(serde.encode("json", out))
