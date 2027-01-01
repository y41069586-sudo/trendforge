--!strict
-- What an obstacle does. The own device feels the touch, because only there the
-- body is where the player sees it. Lying only saves from one's own damage.
local S = {} :: any
local list: { { o: any, home: CFrame } } = {}
local safe: { [Player]: number } = {}
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/obstacles"]
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.effects = ctx.systems["core/effects"]
	S.back = ctx.systems["world/checkpoints"]
	S.limp = ctx.systems["player/ragdoll"]
	S.Hit = ctx.shared["core/signal"].new()
	S.net:Bind("obstacle", { i = { kind = "integer", min = 1, max = 500 } }, function(p: Player, d: any)
		local one = list[d.i]
		local root, human = S.kit:Body(p)
		if not one or not root or not human or one.o.kind == "vanish" or os.clock() < (safe[p] or 0) or S.effects:Has(p, "immune") then
			return false
		end
		-- Far away nobody can have touched it.
		if (root.Position - one.home.Position).Magnitude > one.o.size.Magnitude + one.o.reach + 30 then
			return false
		end
		safe[p] = os.clock() + cfg.rest
		S.Hit:Fire(p, one.o.key)
		if one.o.effect ~= "" then
			S.effects:Give(p, one.o.effect, 3)
		end
		if one.o.push > 0 then
			local way = (root.Position - one.home.Position) * Vector3.new(1, 0, 1)
			way = if way.Magnitude > 0.1 then way.Unit else Vector3.zAxis
			local v = way * one.o.push + Vector3.new(0, one.o.push * 0.5, 0)
			if S.limp and one.o.topple then
				S.limp:Fall(p, 1.4, v)
			else
				S.kit:Push(p, v)
			end
		end
		if one.o.damage > 0 then
			if one.o.damage >= 100 and S.back and S.back:Rescue(p) then
				return true
			end
			human:TakeDamage(one.o.damage)
		end
		return true
	end, true)
	game:GetService("Players").PlayerRemoving:Connect(function(p)
		safe[p] = nil
	end)
	S.net:Bind("obstacles", {}, function(p: Player)
		S.net:Send(p, "obstacles", S:List())
		return true
	end)
end
--- The size of a config is three numbers, all rules want a vector.
local function sized(o: any): any
	local own = table.clone(o)
	own.size = if typeof(o.size) == "Vector3" then o.size else Vector3.new(o.size[1], o.size[2], o.size[3])
	return own
end
--- All with their places, as the devices draw them.
function S:List(): { any }
	local out = {}
	for i, one in list do
		table.insert(out, { i = i, key = one.o.key, home = one.home, o = one.o })
	end
	return out
end
--- One more while the game runs: fields as in the config, at a place.
function S:Add(o: any, home: CFrame)
	table.insert(list, { o = sized(o), home = home })
	S.net:Send("all", "obstacles", S:List())
end
function S:Start()
	for _, o in S.cfg.obstacles do
		table.insert(list, { o = sized(o), home = S.kit:Spot(o.spot) * CFrame.new(0, o.height, 0) * CFrame.Angles(0, math.rad(o.turn), 0) })
	end
	S.net:Send("all", "obstacles", S:List())
end
return S
