--!strict
local S = {} :: any
local owners: { [Player]: BasePart } = {}
local taken: { [BasePart]: Player } = {}
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["economy/tycoon"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.zones = ctx.systems["world/triggers"]
	S.Dropped = ctx.shared["core/signal"].new()
	game:GetService("Players").PlayerRemoving:Connect(function(p)
		local outlet = owners[p]
		if outlet then
			taken[outlet] = nil
			owners[p] = nil
		end
	end)
end
function S:Owner(outlet: BasePart): Player?
	return taken[outlet]
end
function S:Plot(claim: BasePart, up: BasePart, reset: BasePart, outlet: BasePart)
	S.zones:Prompt(claim, "Claim", function(p)
		if not owners[p] and not taken[outlet] and S.save:Get(p) then
			owners[p] = outlet
			taken[outlet] = p
		end
	end, 8, 0)
	local function buy(p: Player, rebirth: boolean)
		if owners[p] ~= outlet then
			return
		end
		local data = S.save:Get(p)
		if not data then
			return
		end
		local _, price = S.rules.quote(data, S.cfg)
		S.money:Buy(p, "Coins", price, function(d)
			return S.rules.advance(d, S.cfg, rebirth)
		end)
	end
	S.zones:Prompt(up, "Upgrade", function(p)
		buy(p, false)
	end, 8, 0)
	S.zones:Prompt(reset, "Rebirth", function(p)
		buy(p, true)
	end, 8, 2)
end
function S:Start()
	while true do
		task.wait(S.cfg.interval)
		for p, outlet in owners do
			local data = S.save:Get(p)
			if data then
				local n = S.rules.quote(data, S.cfg)
				if S.money:Earn(p, "Coins", n) then
					S.Dropped:Fire(p, outlet, n)
				end
			end
		end
	end
end
return S
