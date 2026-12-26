--!strict
-- Executed only by the owner on a version of an isolated test place. Works for any built game.
local root = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge", 15)
assert(root, "Missing runtime")
local config = require(root:WaitForChild("Config") :: ModuleScript) :: any
assert(type(config.meta.title) == "string", "Wrong place")
local map = workspace:FindFirstChild("Map")
for _, room in if config.world and config.world.rooms then config.world.rooms else {} do
	local model = map and map:FindFirstChild(room.id)
	assert(model and model:FindFirstChild("Waypoint"), "Missing waypoint")
end
local systems = root:WaitForChild("Systems")
local loaded = 0
for _, node in systems:GetDescendants() do
	if node:IsA("ModuleScript") then
		assert((require :: any)(node) ~= nil, "Empty module")
		loaded += 1
	end
end
assert(loaded > 0, "No systems")
local shop = systems:FindFirstChild("monetization")
local sold = shop and shop:FindFirstChild("products")
if not sold then
	return "risebrick-logic-v1"
end
local products = require(sold :: ModuleScript) :: any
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
for _ = 1, 2 do
	assert(receive(receipt) == "granted", "Receipt refused")
end
assert(signals == 1, "Duplicate notification")
local saved = save.write(profile, "one", 1, 10, profile.data, true)
local nextProfile = save.claim(saved, "two", 2, 10, 1, {})
profile = nextProfile
assert(receive(receipt) == "granted" and signals == 1, "Replayed after session change")
assert(not products.credit(nextProfile.data, "synthetic", "Revive"), "Duplicate credit")
assert(products.spend(nextProfile.data, "Revive"), "Missing debit")
assert(not products.spend(nextProfile.data, "Revive"), "Duplicate debit")
assert(not products.credit(nextProfile.data, "synthetic", "Revive"), "Replayed receipt")
return "risebrick-logic-v1"
