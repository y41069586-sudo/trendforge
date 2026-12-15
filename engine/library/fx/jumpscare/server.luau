--!strict
local S = {} :: any
local states: { [Player]: any } = {}
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.ctx = ctx
	game:GetService("Players").PlayerRemoving:Connect(function(p)
		states[p] = nil
	end)
end
function S:Play(p: Player, image: string, scream: string): boolean
	local assets = S.ctx.assets or {}
	if not assets[image] or assets[image].type ~= "image" or not assets[scream] or assets[scream].type ~= "sound" then
		return false
	end
	local s = states[p] or {}
	states[p] = s
	if not S.ctx.shared["fx/jumpscare"].take(s, S.cfg, os.clock()) then
		return false
	end
	S.ctx.systems["core/net"]:Send(p, "scare", { image = image, sound = scream })
	return true
end
return S
