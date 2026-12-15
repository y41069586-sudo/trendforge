--!strict
local S = {} :: any
function S:Init(cfg: any, _ctx: any)
	S.entries = cfg.entries
end
function S:Prompt(key: string)
	for _, row in S.entries do
		if row.key == key then
			game:GetService("MarketplaceService"):PromptProductPurchase(game:GetService("Players").LocalPlayer, row.id)
			return true
		end
	end
	return false
end
return S
