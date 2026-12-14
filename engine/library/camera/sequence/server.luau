--!strict
--[[
	camera/sequence (server): tells clients to play a cutscene.
	The RemoteEvent lives at ReplicatedStorage.Trendforge.CutsceneRemote.
	Camera points from config.points are created in Workspace.Trendforge.Cameras.
]]

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")

local System = {}

local remote: RemoteEvent
local known: { [string]: boolean } = {}
local playOnJoin = ""

function System:Init(cfg: { [string]: any }, _ctx: any)
	for _, cutscene in cfg.cutscenes do
		known[cutscene.name] = true
	end
	playOnJoin = cfg.playOnJoin
	if playOnJoin ~= "" and not known[playOnJoin] then
		warn(`[camera/sequence] playOnJoin nennt unbekannte Cutscene {playOnJoin}`)
		playOnJoin = ""
	end
	local worldRoot = Workspace:FindFirstChild("Trendforge") or Instance.new("Folder")
	worldRoot.Name = "Trendforge"
	worldRoot.Parent = Workspace
	local cameras = worldRoot:FindFirstChild("Cameras") or Instance.new("Folder")
	cameras.Name = "Cameras"
	cameras.Parent = worldRoot
	for _, point in cfg.points do
		local p, target = point.position, point.lookAt
		local from, to = Vector3.new(p[1], p[2], p[3]), Vector3.new(target[1], target[2], target[3])
		if (to - from).Magnitude < 1e-3 then
			warn(`[camera/sequence] Kamera-Punkt {point.name}: Position und Blickziel sind gleich`)
			continue
		end
		local part = Instance.new("Part")
		part.Name = point.name
		part.Anchored = true
		part.CanCollide = false
		part.CanQuery = false
		part.CanTouch = false
		part.Transparency = 1
		part.Size = Vector3.new(1, 1, 1)
		part.CFrame = CFrame.lookAt(from, to)
		part.Parent = cameras
	end

	local root = ReplicatedStorage:WaitForChild("Trendforge")
	remote = Instance.new("RemoteEvent")
	remote.Name = "CutsceneRemote"
	remote.Parent = root
end

function System:Start()
	if playOnJoin == "" then
		return
	end
	local function onPlayer(player: Player)
		-- Once per join: after the first character exists, so the camera has a subject to return to.
		if not player.Character then
			player.CharacterAdded:Wait()
		end
		task.wait(0.5)
		System:PlayFor(player, playOnJoin)
	end
	Players.PlayerAdded:Connect(onPlayer)
	for _, player in Players:GetPlayers() do
		task.spawn(onPlayer, player)
	end
end

--- Plays a cutscene for one player or for everyone ("all").
function System:PlayFor(target: Player | "all", name: string): boolean
	if not known[name] then
		warn(`[camera/sequence] unbekannte Cutscene {name}`)
		return false
	end
	if target == "all" then
		remote:FireAllClients(name)
	elseif typeof(target) == "Instance" and target:IsA("Player") and target.Parent == Players then
		remote:FireClient(target, name)
	else
		return false
	end
	return true
end

return System
