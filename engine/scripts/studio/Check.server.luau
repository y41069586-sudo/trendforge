--!strict
-- Server half of the Studio check. Only added to the test copy of a game.
local LogService = game:GetService("LogService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
if not game:GetService("RunService"):IsStudio() then
	return
end
local remote = Instance.new("RemoteFunction")
remote.Name = "RisebrickCheck"
local loose: { { part: BasePart, name: string, height: number } } = {}

type Target = { label: string, at: Vector3, turn: number }
local function targets(): { Target }
	local found: { Target } = {}
	local kinds: { [string]: number } = {}
	local function add(kind: string, label: string, at: Vector3, most: number)
		kinds[kind] = (kinds[kind] or 0) + 1
		if kinds[kind] <= most then
			table.insert(found, { label = label, at = at, turn = kinds[kind] })
		end
	end
	for _, node in workspace:GetDescendants() do
		if node:IsA("ProximityPrompt") and node.Enabled and node.Parent and node.Parent:IsA("BasePart") then
			add("use " .. node.ActionText:gsub("%d+", "#"), node.ActionText, node.Parent.Position, 2)
		end
	end
	local map = workspace:FindFirstChild("Map")
	for _, room in if map then map:GetChildren() else {} do
		local point = room:FindFirstChild("Waypoint")
		if point and point:IsA("BasePart") then
			add("place", room.Name, point.Position, 12)
		end
	end
	-- One of every kind before the second of any.
	table.sort(found, function(a: Target, b: Target)
		return if a.turn == b.turn then a.label < b.label else a.turn < b.turn
	end)
	return table.move(found, 1, math.min(#found, 24), 1, {} :: { Target })
end
local function owned(part: BasePart): boolean
	for _, p in Players:GetPlayers() do
		if p.Character and part:IsDescendantOf(p.Character) then
			return true
		end
	end
	return false
end

remote.OnServerInvoke = function(_, what: unknown): any
	if what == "start" then
		table.clear(loose)
		local parts = 0
		for _, node in workspace:GetDescendants() do
			if node:IsA("BasePart") then
				parts += 1
				if not node.Anchored and #loose < 400 and not owned(node) then
					table.insert(loose, { part = node, name = node:GetFullName(), height = node.Position.Y })
				end
			end
		end
		return { targets = targets(), parts = parts }
	end
	local fallen = {}
	for _, item in loose do
		if not item.part:IsDescendantOf(workspace) or item.part.Position.Y < item.height - 12 then
			table.insert(fallen, item.name)
		end
	end
	local lines = {}
	for _, line in LogService:GetLogHistory() do
		if line.messageType == Enum.MessageType.MessageError or line.messageType == Enum.MessageType.MessageWarning then
			table.insert(lines, line.message)
		end
	end
	return { fallen = fallen, lines = lines }
end
remote.Parent = ReplicatedStorage
