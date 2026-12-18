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
function S:Play(p: Player, image: string, scream: string, cue: string?): boolean
	local rules = S.ctx.shared["fx/jumpscare"]
	local payload = rules.effect(S.ctx.assets or {}, image, scream, cue, S.cfg.duration)
	if not payload then
		return false
	end
	local s = states[p] or {}
	states[p] = s
	if not rules.take(s, S.cfg, os.clock()) then
		return false
	end
	S.ctx.systems["core/net"]:Send(p, "scare", payload)
	return true
end
return S
