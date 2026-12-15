--!strict
local SoundService = game:GetService("SoundService")
local S = {} :: any
local loops: { [string]: Sound } = {}
local priority = 0
local count = 0
local function mix()
	for _, sound in loops do
		sound.Volume = S.rules.gain(S.cfg, priority)
	end
end
local function create(key: string, parent: BasePart?): Sound?
	local asset = S.assets[key]
	if not asset or asset.type ~= "sound" or count >= S.cfg.voices then
		return nil
	end
	local sound = Instance.new("Sound")
	sound.SoundId = "rbxassetid://" .. asset.id
	sound.Volume = S.cfg.volume
	sound.RollOffMaxDistance = 60
	sound.Parent = parent or SoundService
	count += 1
	return sound
end
function S:Layer(slot: string, key: string?, parent: BasePart?)
	if loops[slot] then
		loops[slot]:Destroy()
		loops[slot] = nil
		count -= 1
	end
	if not key then
		return
	end
	local sound = create(key, parent)
	if sound then
		loops[slot] = sound
		sound.Looped = true
		mix()
		sound:Play()
	end
end
function S:Music(key: string?)
	S:Layer("music", key)
end
function S:Play(key: string, parent: BasePart?, duck: boolean?)
	local sound = create(key, parent)
	if not sound then
		return false
	end
	if duck then
		priority += 1
		mix()
	end
	sound.Destroying:Connect(function()
		count -= 1
		if duck then
			priority -= 1
			mix()
		end
	end)
	sound.Ended:Connect(function()
		sound:Destroy()
	end)
	game:GetService("Debris"):AddItem(sound, 30)
	sound:Play()
	return true
end
function S:Init(cfg: any, ctx: any)
	S.assets = ctx.assets or {}
	S.rules = ctx.shared["audio/sound"]
	S.cfg = cfg
end
return S
