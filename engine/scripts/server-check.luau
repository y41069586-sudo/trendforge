--!strict
-- Executed only by the owner on a version of the isolated hospital test place.
local root = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge", 15)
assert(root, "Missing runtime")
local config = require(root:WaitForChild("Config") :: ModuleScript) :: any
assert(config.meta.title == "The Ninth Pulse" and #config.story == 3, "Wrong place")
local map = workspace:WaitForChild("Map", 10)
assert(map, "Missing map")
for _, room in config.world.rooms do
	local model = map:FindFirstChild(room.id)
	assert(model and model:FindFirstChild("Waypoint"), "Missing waypoint")
end
local systems = root:WaitForChild("Systems")
local products = require(systems:WaitForChild("monetization"):WaitForChild("products") :: ModuleScript) :: any
local save = require(systems:WaitForChild("core"):WaitForChild("save") :: ModuleScript) :: any
local profile = save.claim(nil, "one", 0, 10, 1, {})
local signals = 0
local receive = products.receiptHandler({ [7] = "Revive" }, function(id: number)
	return id == 1
end, function(_, update: any)
	return update(profile.data)
end, function()
	signals += 1
end, "pending", "granted")
local receipt = { PlayerId = 1, ProductId = 7, PurchaseId = "synthetic" }
assert(receive(receipt) == "granted" and receive(receipt) == "granted" and signals == 1, "Duplicate notification")
local saved = save.write(profile, "one", 1, 10, profile.data, true)
local nextProfile = save.claim(saved, "two", 2, 10, 1, {})
profile = nextProfile
assert(receive(receipt) == "granted" and signals == 1, "Replayed after session change")
assert(not products.credit(nextProfile.data, "synthetic", "Revive"), "Duplicate credit")
assert(products.spend(nextProfile.data, "Revive"), "Missing debit")
assert(not products.spend(nextProfile.data, "Revive"), "Duplicate debit")
assert(not products.credit(nextProfile.data, "synthetic", "Revive"), "Replayed receipt")
return "risebrick-logic-v1"
