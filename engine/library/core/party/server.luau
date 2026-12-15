--!strict
local Players = game:GetService("Players")
local S = {} :: any
local party: any
local net: any
local function sync()
	local snapshot = party.snapshot()
	net:Send("all", "party", snapshot)
	S.Changed:Fire(snapshot)
end
function S:Set(p: Player, state: string)
	if party.set(tostring(p.UserId), state) then
		p:SetAttribute("PartyState", party.snapshot().members[tostring(p.UserId)])
		sync()
	end
end
function S:Advance(key: string, n: number)
	party.advance(key, n)
	sync()
end
function S:Snapshot()
	return party.snapshot()
end
function S:Init(cfg: any, ctx: any)
	party = ctx.shared["core/party"].new(cfg.capacity)
	S.Changed = ctx.shared["core/signal"].new()
	net = ctx.systems["core/net"]
	net:Bind("party", {}, function(p)
		net:Send(p, "party", party.snapshot())
		return true
	end)
	local function join(p: Player)
		S:Set(p, "join")
	end
	Players.PlayerAdded:Connect(join)
	Players.PlayerRemoving:Connect(function(p)
		S:Set(p, "leave")
	end)
	for _, p in Players:GetPlayers() do
		join(p)
	end
end
return S
