--!strict
local M = {}
--- Takes what a recipe needs out of a profile, or nothing at all.
function M.take(d: any, recipe: any): boolean
	d.items = d.items or {}
	for _, need in recipe.needs do
		if (d.items[need.item] or 0) < need.amount then
			return false
		end
	end
	d.wallet = d.wallet or {}
	if (d.wallet.Coins or 0) < recipe.coins then
		return false
	end
	d.wallet.Coins = (d.wallet.Coins or 0) - recipe.coins
	for _, need in recipe.needs do
		local left = d.items[need.item] - need.amount
		d.items[need.item] = if left > 0 then left else nil
	end
	return true
end
return M
