--!strict
-- A game with several things to do says so by itself. What somebody has not found
-- after a while calls once: a line and the way to it, when nothing else is going on.
local Players = game:GetService("Players")
local S = {} :: any
type Call = { spot: string, says: string, after: number }
type Guest = { played: number, rest: number, known: { [number]: boolean }, near: { [number]: number }, call: number?, left: number, there: number, line: string, first: Vector3?, heard: { [string]: number } }
local BEAT = 0.5
local places: { [number]: BasePart } = {}
local guests: { [Player]: Guest } = {}
-- Every prompt of the game: whoever only runs past a thing one can use has not
-- found it yet.
local prompts: { [ProximityPrompt]: boolean } = {}

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["ui/guide"]
end
local function quiet(p: Player, guest: Guest)
	local call = guest.call
	guest.call = nil
	guest.rest = 0
	if call then
		p:SetAttribute("Call", nil)
		p:SetAttribute("CallAt", nil)
	end
end
local function guestOf(p: Player): Guest
	local guest: Guest = guests[p] or { played = 0, rest = 999, known = {}, near = {}, call = nil :: number?, left = 0, there = 0, line = "", first = nil :: Vector3?, heard = {} }
	guests[p] = guest
	return guest
end
local function placeOf(prompt: ProximityPrompt): Vector3?
	local on = prompt.Parent
	if on and on:IsA("Attachment") then
		return on.WorldPosition
	elseif on and on:IsA("Model") then
		return on:GetPivot().Position
	end
	return if on and on:IsA("BasePart") then on.Position else nil
end
local function usable(i: number): boolean
	for prompt in prompts do
		local at = placeOf(prompt)
		if at and (at - places[i].Position).Magnitude < S.rules.hand then
			return true
		end
	end
	return false
end
local function listen(it: Instance)
	if not it:IsA("ProximityPrompt") or prompts[it] then
		return
	end
	prompts[it] = true
	it.Destroying:Connect(function()
		prompts[it] = nil
	end)
	it.Triggered:Connect(function(p: Player)
		local at = placeOf(it)
		for i, part in places do
			if at and (at - part.Position).Magnitude < S.rules.hand then
				guestOf(p).known[i] = true
			end
		end
	end)
end
local function busy(p: Player): boolean
	local root = game:GetService("ReplicatedStorage"):FindFirstChild("Trendforge") :: Instance
	return S.rules.busy(function(name: string)
		return p:GetAttribute(name)
	end, function(name: string)
		return root:GetAttribute(name)
	end)
end
local function look(p: Player)
	local guest = guestOf(p)
	local character = p.Character
	local body = character and character:FindFirstChild("HumanoidRootPart")
	if not (body and body:IsA("BasePart")) then
		return
	end
	-- The title card is known to the player's device alone: time counts from the first steps.
	guest.first = guest.first or body.Position
	if guest.played == 0 and (body.Position - guest.first :: Vector3).Magnitude < 3 then
		return
	end
	guest.played += BEAT
	guest.rest += BEAT
	-- Who stands before a thing for a moment has found it.
	-- What a game says over and over is no news. A call may be heard over it.
	local now = p:GetAttribute("Now")
	local line = if type(now) == "string" then (now:gsub("%d+", "#")) else ""
	if line ~= guest.line then
		guest.line = line
		guest.heard[line] = (guest.heard[line] or 0) + 1
	end
	local news = line ~= "" and guest.heard[line] < S.rules.old
	for i, part in places do
		if not guest.known[i] and (part.Position - body.Position).Magnitude < S.rules.close and not usable(i) then
			-- Longer, or at once when it already talks to them.
			guest.near[i] = (guest.near[i] or 0) + (if news and not guest.call then 4 else BEAT)
			if guest.near[i] >= 4 and guest.call ~= i then
				guest.known[i] = true
			end
		end
	end
	local call = guest.call
	if call then
		local there = (places[call].Position - body.Position).Magnitude < S.rules.close
		guest.left -= BEAT
		guest.there += if there then BEAT else 0
		-- There, the thing speaks for itself. Whoever has no time is asked again later.
		if guest.there >= 14 or guest.known[call] or (there and news) then
			guest.known[call] = true
			quiet(p, guest)
		elseif guest.left <= 0 or news or busy(p) then
			quiet(p, guest)
		end
		return
	end
	if news or busy(p) then
		return
	end
	local nxt = S.rules.due(S.cfg.calls, guest.known, guest.played, guest.rest)
	if nxt and places[nxt] then
		guest.call, guest.left, guest.there = nxt, 45, 0
		p:SetAttribute("Call", S.cfg.calls[nxt].says)
		p:SetAttribute("CallAt", places[nxt].Position)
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
	for _, it in workspace:GetDescendants() do
		listen(it)
	end
	workspace.DescendantAdded:Connect(listen)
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
