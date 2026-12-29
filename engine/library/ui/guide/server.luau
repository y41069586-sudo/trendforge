--!strict
-- A game with several things to do says so by itself. What somebody has not found
-- after a while calls once: a line and the way to it, when nothing else is going on.
local Players = game:GetService("Players")
local S = {} :: any
type Call = { spot: string, says: string, after: number }
type Guest = { played: number, rest: number, known: { [number]: boolean }, near: { [number]: number }, call: number?, left: number, there: number }
local BEAT = 0.5
local places: { [number]: BasePart } = {}
local guests: { [Player]: Guest } = {}

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["ui/guide"]
end
local function quiet(p: Player, guest: Guest)
	local call = guest.call
	guest.call = nil
	guest.rest = 0
	-- Only what was set here is taken back.
	if call and p:GetAttribute("Now") == S.cfg.calls[call].says then
		p:SetAttribute("Now", nil)
		p:SetAttribute("NowAt", nil)
	end
end
local function guestOf(p: Player): Guest
	local guest: Guest = guests[p] or { played = 0, rest = 999, known = {}, near = {}, call = nil :: number?, left = 0, there = 0 }
	guests[p] = guest
	return guest
end
local function look(p: Player)
	local guest = guestOf(p)
	local character = p.Character
	local body = character and character:FindFirstChild("HumanoidRootPart")
	if not (body and body:IsA("BasePart")) or p:GetAttribute("RisebrickTitle") == true then
		return
	end
	guest.played += BEAT
	guest.rest += BEAT
	-- Who stands before a thing for a moment has found it.
	local now = p:GetAttribute("Now")
	for i, part in places do
		if (part.Position - body.Position).Magnitude < S.rules.close then
			-- Longer, or at once when it already talks to them.
			guest.near[i] = (guest.near[i] or 0) + (if now ~= nil and not guest.call then 4 else BEAT)
			if guest.near[i] >= 4 and guest.call ~= i then
				guest.known[i] = true
			end
		end
	end
	local call = guest.call
	if call then
		local mine = now == S.cfg.calls[call].says
		local there = (places[call].Position - body.Position).Magnitude < S.rules.close
		guest.left -= BEAT
		guest.there += if there then BEAT else 0
		-- There, the thing speaks for itself. Whoever has no time is asked again later.
		if guest.there >= 14 or (there and not mine) then
			guest.known[call] = true
			quiet(p, guest)
		elseif guest.left <= 0 or not mine then
			quiet(p, guest)
		end
		return
	end
	if now ~= nil or p:GetAttribute("Danger") == true or p:GetAttribute("Hidden") == true or p:GetAttribute("RunStart") ~= nil then
		return
	end
	local nxt = S.rules.due(S.cfg.calls, guest.known, guest.played, guest.rest)
	if nxt and places[nxt] then
		guest.call, guest.left, guest.there = nxt, 45, 0
		p:SetAttribute("Now", S.cfg.calls[nxt].says)
		p:SetAttribute("NowAt", places[nxt].Position)
	end
end
function S:Start()
	if #S.cfg.calls == 0 then
		return
	end
	local map = workspace:WaitForChild("Map")
	for i, call: Call in S.cfg.calls do
		places[i] = assert(map:FindFirstChild("Spot_" .. call.spot, true), "ui/guide needs the spot " .. call.spot) :: BasePart
	end
	Players.PlayerRemoving:Connect(function(p)
		guests[p] = nil
	end)
	while true do
		task.wait(BEAT)
		for _, p in Players:GetPlayers() do
			look(p)
		end
	end
end
return S
