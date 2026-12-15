--!strict
local Players = game:GetService("Players")
local Market = game:GetService("MarketplaceService")
local S = {} :: any
local owned: { [Player]: any } = {}
local function grant(p: Player, key: string)
	if owned[p] and S.rules.grant(owned[p], key) then
		S.Granted:Fire(p, key)
	end
end
function S:Owns(p: Player, key: string): boolean
	return owned[p] ~= nil and owned[p][key] == true
end
function S:Init(cfg: any, ctx: any)
	S.rules = ctx.shared["monetization/passes"]
	S.ids = S.rules.index(cfg.entries, ctx.monetization.gamePasses)
	S.Granted = ctx.shared["core/signal"].new()
	S.attempts = cfg.attempts
end
function S:Start()
	local function join(p: Player)
		if owned[p] or p.Parent ~= Players then
			return
		end
		owned[p] = {}
		for id, key in S.ids do
			for i = 1, S.attempts do
				if not owned[p] then
					return
				end
				local ok, has = pcall(function()
					return Market:UserOwnsGamePassAsync(p.UserId, id)
				end)
				if ok then
					if has then
						grant(p, key)
					end
					break
				end
				if i == S.attempts then
					warn("[passes] lookup unavailable")
				else
					task.wait(2 ^ (i - 1))
				end
			end
		end
	end
	Market.PromptGamePassPurchaseFinished:Connect(function(p, id, success)
		if success and S.ids[id] then
			grant(p, S.ids[id])
		end
	end)
	Players.PlayerAdded:Connect(join)
	Players.PlayerRemoving:Connect(function(p)
		owned[p] = nil
	end)
	for _, p in Players:GetPlayers() do
		task.spawn(join, p)
	end
end
return S
