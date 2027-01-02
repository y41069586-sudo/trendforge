--!strict
-- The compiler substitutes the validated limits for this one server session.
local minimum, capacity = 1, 4
local players = game:GetService("Players")
local root = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge")
local spawnPoint = workspace:WaitForChild("SpawnLocation") :: BasePart
local prompt = Instance.new("ProximityPrompt")
prompt.ActionText = "Ready / Undo"
prompt.ObjectText = "Team start"
prompt.RequiresLineOfSight = false
prompt.HoldDuration = 0.35
prompt.MaxActivationDistance = 10
-- The plate lies at the feet and no system runs yet, so the plain button is lifted into view.
prompt.UIOffset = Vector2.new(0, -90)

local ready: { [Player]: boolean } = {}
local last: { [Player]: number } = {}
local deadline: number? = nil
local closed = false
local function near(p: Player): boolean
	local character = p.Character
	local hum = character and character:FindFirstChildOfClass("Humanoid")
	local part = character and character:FindFirstChild("HumanoidRootPart")
	return p.Parent == players
		and hum ~= nil
		and hum.Health > 0
		and part ~= nil
		and part:IsA("BasePart")
		and (part.Position - spawnPoint.Position).Magnitude <= prompt.MaxActivationDistance
end

local function clear(p: Player)
	if ready[p] then
		ready[p] = nil
		p:SetAttribute("EntryReady", nil)
		deadline = nil
	end
end

local leaving = players.PlayerRemoving:Connect(function(p)
	clear(p)
	last[p] = nil
end)
local input = prompt.Triggered:Connect(function(p)
	if closed or not near(p) then
		return
	end
	local now = os.clock()
	if last[p] and now - last[p] < 0.5 then
		return
	end
	last[p] = now
	local index = table.find(players:GetPlayers(), p)
	if not index or index > capacity then
		return
	end
	if ready[p] then
		clear(p)
	else
		ready[p] = true
		p:SetAttribute("EntryReady", true)
		deadline = nil
	end
end)
prompt.Parent = spawnPoint

while true do
	local roster = players:GetPlayers()
	local required = math.max(minimum, math.min(capacity, #roster))
	local count = 0
	for p in ready do
		local index = table.find(roster, p)
		if not index or index > capacity or not near(p) then
			clear(p)
		else
			count += 1
		end
	end
	local now = os.clock()
	if count == required then
		deadline = deadline or now + 3
		if now >= deadline then
			break
		end
	else
		deadline = nil
	end
	local message = "Ready " .. count .. "/" .. required .. "   |   Capacity " .. capacity
	if deadline then
		message ..= "   |   Starting in " .. math.ceil(deadline - now)
	end
	root:SetAttribute("EntryStatus", message)
	task.wait(0.2)
end

closed = true
input:Disconnect()
leaving:Disconnect()
prompt:Destroy()
for p in ready do
	clear(p)
end
local Boot = require(root:WaitForChild("Boot") :: ModuleScript) :: any
Boot.run("server", assert(script.Parent, "Missing runtime parent"):WaitForChild("Systems"))
root:SetAttribute("EntryOpen", true)
root:SetAttribute("EntryStatus", nil)
