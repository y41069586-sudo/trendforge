--!strict
-- Runs the Studio check itself offline, so that it does not fail on the owner's
-- computer. Walking is a straight line here and says nothing about the game.
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local clients = require("./client")
local world = emulator.open(process.args[1])
local r = emulator.roblox
local i = world.internal
local function history()
	local lines = {}
	for _, text in world.warnings do
		table.insert(lines, { message = text, messageType = r.Enum.MessageType.MessageWarning })
	end
	return lines
end
for name, methods in
	{
		LogService = { GetLogHistory = history },
		Stats = {
			GetTotalMemoryUsageMb = function()
				return 900
			end,
		},
		ContentProvider = {
			PreloadAsync = function(_, list, done)
				for n, sound in list do
					done(sound.SoundId, if n == 1 then r.Enum.AssetFetchStatus.Failure else r.Enum.AssetFetchStatus.Success)
				end
			end,
		},
	} :: { [string]: any }
do
	world.game:GetService(name)
	i.special[name] = methods
end
local caller: any = nil
i.special.RemoteFunction = {
	InvokeServer = function(self: any, ...)
		return i.data[self].props.OnServerInvoke(caller, ...)
	end,
}
-- The check repeats its order seven times a second, so every order is one stride.
-- One place has a wall, one has no ground.
local wall, hole = process.args[2], process.args[3]
local map = world.workspace:FindFirstChild("Map")
local function around(name: string?, at: any): boolean
	local room = name and map and map:FindFirstChild(name)
	return room ~= nil and (room.Waypoint.Position - at).Magnitude < 12
end
i.special.Humanoid = {
	MoveTo = function(self: any, to: any)
		local model = self.Parent
		local from = model:GetPivot()
		local way = (to - from.Position) * r.Vector3.new(1, 0, 1)
		local far = math.min(way.Magnitude, self.WalkSpeed * 0.15)
		local at = if way.Magnitude > 0 then from.Position + way.Unit * far else from.Position
		if not around(wall, at) and not around(hole, at) then
			model:PivotTo(from - from.Position + at)
		end
	end,
}
world.boot()
local crate = i.env.Instance.new("Part")
crate.Name = "Crate"
crate.Anchored = false
crate.Position = r.Vector3.new(0, 5, 0)
crate.Parent = world.workspace
local p = world.join(world.workspace:FindFirstChild("SpawnLocation").CFrame + r.Vector3.new(0, 3, 0))
caller = p
local client = clients.attach(world, p)
world.run(1)
world.enter({ p })
client.click("PLAY")
world.run(1)
client.settle()
assert(client.click("Prüfung starten"), "No start button " .. tostring(world.errors[1]))
crate.Position = r.Vector3.new(0, -90, 0)
world.warnings[#world.warnings + 1] = p.Name .. " hit a wall"
local report
for _ = 1, 40 do
	for _ = 1, 50 do
		world.run(0.2)
		local root = p.Character and p.Character.PrimaryPart
		if root and around(hole, root.Position) then
			p.Character:PivotTo(r.CFrame.new(root.Position - r.Vector3.new(0, 60, 0)))
		end
	end
	report = client.gui:FindFirstChild("RisebrickCheck"):FindFirstChild("Report")
	if report then
		break
	end
end
local button = client.gui:FindFirstChild("RisebrickCheck"):FindFirstChild("Start")
assert(report, "No report: " .. button.Text .. " " .. tostring(world.errors[1]))
assert(#world.errors == 0, world.errors[1])
print(serde.encode("json", { report = report.Text, player = p.Name }))
