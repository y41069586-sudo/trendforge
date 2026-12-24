--!strict
-- Every player sees which station is theirs, which comes next and which waits.
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
local tones = { train = "57e08a", buy = "3aa0ff", locked = "ff4f4f" }
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/training"]
	S.rooms = ctx.world and ctx.world.rooms or {}
end
function S:Start()
	local map = workspace:WaitForChild("Map")
	local plates: { [number]: BasePart } = {}
	for _, room in S.rooms do
		if room.area and room.area.role == "training" and room.area.stations == "own" then
			for i in S.cfg.tiers do
				local plate = map:WaitForChild(room.id):WaitForChild("Station" .. i .. "Glow", 5)
				if plate and plate:IsA("BasePart") then
					plates[i] = plate
				end
			end
		end
	end
	local function show()
		local tier = tonumber(player:GetAttribute("Tier")) or 1
		for i, plate in plates do
			plate.Color = Color3.fromHex(tones[S.rules.offer(tier, i)])
		end
	end
	player:GetAttributeChangedSignal("Tier"):Connect(show)
	show()
end
return S
