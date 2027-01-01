--!strict
local Players = game:GetService("Players")
local S = {} :: any
local emotes: { [string]: any } = {}
-- Who dances what, where they stood, and with whom.
local now: { [Player]: { key: string, at: Vector3 } } = {}
local function name(key: string): string
	local e = emotes[key]
	return "emote_" .. (if #e.keys > 1 then e.key else e.move)
end
function S:Stop(p: Player)
	if now[p] then
		now[p] = nil
		S.motion:Stop(p)
		p:SetAttribute("Emote", nil)
	end
end
--- Starts an emote, for story and rewards too.
function S:Play(p: Player, key: string): boolean
	local root = S.kit:Body(p)
	local e = emotes[key]
	if not root or not e then
		return false
	end
	now[p] = { key = key, at = root.Position }
	S.motion:Play(p, name(key))
	p:SetAttribute("Emote", key)
	S.Danced:Fire(p, key)
	if S.rewards then
		S.rewards:Count(p, "Emotes", 1)
	end
	return true
end
--- Dances along with somebody near, both in time.
function S:Join(p: Player): boolean
	local root = S.kit:Body(p)
	local best, far: number = nil :: Player?, S.cfg.near
	for q in now do
		local other = S.kit:Body(q)
		if q ~= p and root and other and (other.Position - root.Position).Magnitude < far then
			best, far = q, (other.Position - root.Position).Magnitude
		end
	end
	if not best or not root then
		return false
	end
	local key = now[best].key
	-- Both begin anew together, that is what makes them move as one.
	S.motion:Play(best, name(key))
	now[p] = { key = key, at = root.Position }
	S.motion:Play(p, name(key))
	p:SetAttribute("Emote", key)
	S.Together:Fire(p, best, key)
	return true
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.motion = ctx.systems["player/motion"]
	S.rewards = ctx.systems["economy/rewards"]
	ctx.shared["player/emotes"].add(ctx.shared["player/motion"].motions, cfg.emotes)
	S.Danced, S.Together = ctx.shared["core/signal"].new(), ctx.shared["core/signal"].new()
	for _, e in cfg.emotes do
		emotes[e.key] = e
	end
	local function may(p: Player, key: string): boolean
		local e = emotes[key]
		if not e then
			return false
		end
		if e.price <= 0 then
			return true
		end
		local d = S.save:Get(p)
		return d ~= nil and d.emotes ~= nil and d.emotes[key] == true
	end
	S.net:Bind("emote", { key = { kind = "string", max = 24 } }, function(p: Player, d: any)
		if d.key == "" then
			S:Stop(p)
			return true
		end
		return may(p, d.key) and S:Play(p, d.key)
	end)
	S.net:Bind("emotebuy", { key = { kind = "string", max = 24 } }, function(p: Player, d: any)
		local e = emotes[d.key]
		local ok = e ~= nil and e.price > 0 and S.money:Buy(p, "Coins", e.price, function(draft: any): boolean
			draft.emotes = draft.emotes or {}
			if draft.emotes[d.key] then
				return false
			end
			draft.emotes[d.key] = true
			return true
		end)
		if ok then
			S.net:Send(p, "emotes", S.save:Get(p).emotes)
		end
		return ok
	end, true)
	S.net:Bind("emotejoin", {}, function(p: Player)
		return S:Join(p)
	end)
	S.save.Ready:Connect(function(p: Player)
		S.net:Send(p, "emotes", S.save:Get(p).emotes or {})
	end)
	Players.PlayerRemoving:Connect(function(p)
		now[p] = nil
	end)
end
function S:Start()
	S.kit:Every(0.2, function()
		for p, one in now do
			local root = S.kit:Body(p)
			if not root or (root.Position - one.at).Magnitude > 1.5 then
				S:Stop(p)
			end
		end
	end)
end
return S
