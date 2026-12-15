--!strict
local Players = game:GetService("Players")
local S = {} :: any
local teams: { [Player]: string } = {}
local cooldown: { [Player]: number } = {}
function S:Enable(p: Player, team: string)
	teams[p] = team
end
function S:Disable(p: Player)
	teams[p] = nil
end
function S:Init(cfg: any, ctx: any)
	S.Hit = ctx.shared["core/signal"].new()
	local health = ctx.systems["player/health"]
	local rules = ctx.shared["player/combat"]
	Players.PlayerRemoving:Connect(function(p)
		teams[p] = nil
		cooldown[p] = nil
	end)
	ctx.systems["core/net"]:Bind(
		"tag",
		{ id = { kind = "integer", min = -100, max = 9007199254740991 }, ranged = { kind = "boolean" } },
		function(p, d)
			local other = Players:GetPlayerByUserId(d.id)
			if not other or other == p or not health:Alive(p) or not health:Alive(other) then
				return false
			end
			local a, b = p.Character, other.Character
			if not a or not b then
				return false
			end
			local origin = a:GetPivot()
			local delta = b:GetPivot().Position - origin.Position
			local hit = workspace:Raycast(origin.Position, delta)
			local clear = hit and hit.Instance:IsDescendantOf(b)
			local now = os.clock()
			if
				not rules.allowed(
					teams[p],
					teams[other],
					delta.Magnitude,
					origin.LookVector:Dot(delta.Unit),
					clear,
					cooldown[p] or 0,
					now,
					if d.ranged then cfg.distance else cfg.reach
				)
			then
				return false
			end
			cooldown[p] = now + cfg.cooldown
			health:Damage(other, cfg.power)
			S.Hit:Fire(p, other)
			return true
		end
	)
end
return S
