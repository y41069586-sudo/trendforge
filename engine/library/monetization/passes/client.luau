--!strict
local S = {} :: any
function S:Init(cfg: any, ctx: any)
	S.ids = ctx.shared["monetization/passes"].index(cfg.entries, ctx.monetization.gamePasses)
end
function S:Prompt(key: string)
	for id, k in S.ids do
		if k == key then
			game:GetService("MarketplaceService"):PromptGamePassPurchase(game:GetService("Players").LocalPlayer, id)
			return true
		end
	end
	return false
end
return S
