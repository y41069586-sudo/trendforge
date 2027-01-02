--!strict
-- Runs the rounds of a team contest in every area with the role arena.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local S = {} :: any
type Place = { zone: BasePart, base: { BasePart }, rings: { number } }
local colors = { Color3.fromRGB(64, 156, 255), Color3.fromRGB(255, 92, 82) }
local neutral = Color3.fromRGB(236, 232, 218)
local places: { Place } = {}
local rings: { BasePart } = {}
local team: { [Player]: number } = {}
local kept: { [Player]: { [string]: any } } = {}
local fields = { "Objective", "Hint", "GoalAt" }

local function body(p: Player): BasePart?
	local character = p.Character
	local h = character and character:FindFirstChildOfClass("Humanoid")
	local root = character and character:FindFirstChild("HumanoidRootPart")
	return if h and h.Health > 0 and root and root:IsA("BasePart") then root else nil
end
local function placeOf(at: Vector3): Place?
	for _, place in places do
		local d = at - place.zone.Position
		local half = place.zone.Size / 2
		if math.abs(d.X) <= half.X and math.abs(d.Z) <= half.Z and math.abs(d.Y) <= half.Y + 6 then
			return place
		end
	end
	return nil
end
-- Round parts lie on their side, so their width is not always along X.
local function wide(part: BasePart): number
	return math.max(part.Size.X, part.Size.Y, part.Size.Z)
end
local function count(which: number): number
	local n = 0
	for _, t in team do
		n += if t == which then 1 else 0
	end
	return n
end
local function mark(p: Player, which: number?)
	local character = p.Character
	if not character then
		return
	end
	local old = character:FindFirstChild("TeamColor")
	if old then
		old:Destroy()
	end
	if which then
		local h = Instance.new("Highlight")
		h.Name = "TeamColor"
		h.FillTransparency = 0.75
		h.FillColor = colors[which]
		h.OutlineColor = colors[which]
		h.DepthMode = Enum.HighlightDepthMode.Occluded
		h.Parent = character
	end
end
local function leave(p: Player)
	if not team[p] then
		return
	end
	team[p] = nil
	p:SetAttribute("Team", nil)
	mark(p, nil)
	if S.combat then
		S.combat:Disable(p)
	end
	for _, name in fields do
		p:SetAttribute(name, if kept[p] then kept[p][name] else nil)
	end
	kept[p] = nil
end
local function join(p: Player, place: Place)
	local which = S.rules.team(count(1), count(2))
	team[p] = which
	kept[p] = {}
	for _, name in fields do
		kept[p][name] = p:GetAttribute(name)
	end
	p:SetAttribute("Team", S.names[which])
	mark(p, which)
	if S.combat then
		S.combat:Enable(p, S.names[which])
	end
	if S.health and place.base[which] then
		S.health:Checkpoint(p, place.base[which].CFrame + Vector3.new(0, 3.5, 0))
	end
	S.Joined:Fire(p, S.names[which])
end
local function paint()
	for i, part in rings do
		local owner = S.match.rings[i].owner
		part.Color = if owner > 0 then colors[owner] else neutral
	end
end
local function publish()
	local m = S.match
	local root = ReplicatedStorage:WaitForChild("Trendforge")
	root:SetAttribute("Score1", math.floor(m.score[1]))
	root:SetAttribute("Score2", math.floor(m.score[2]))
	root:SetAttribute("RoundTimeLeft", math.ceil(math.max(0, m.left)))
	root:SetAttribute("RoundNumber", if m.round > 0 then m.round else nil)
	root:SetAttribute("RoundState", if m.phase == "Waiting" then "Intermission" else m.phase)
end
local function guide(p: Player, at: Vector3, place: Place)
	local near = table.clone(place.rings)
	table.sort(near, function(a, b)
		return (rings[a].Position - at).Magnitude < (rings[b].Position - at).Magnitude
	end)
	local title, hint, ring = S.rules.advice(S.match, team[p], near)
	if S.match.phase == "Won" then
		title = if S.match.winner == 0
			then "A draw"
			elseif S.match.winner == team[p] then "Your team won"
			else "The other team won"
	end
	p:SetAttribute("Objective", title)
	p:SetAttribute("Hint", hint)
	p:SetAttribute("GoalAt", if ring then rings[ring].Position else nil)
end
local function finish()
	local winner = S.match.winner
	local list: { Player } = {}
	for p, which in team do
		if which == winner then
			table.insert(list, p)
			p:SetAttribute("Wins", ((p:GetAttribute("Wins") :: number?) or 0) + 1)
			if S.money and S.cfg.prize > 0 then
				S.money:Earn(p, "Coins", S.cfg.prize)
			end
		end
	end
	S.Won:Fire(if winner > 0 then S.names[winner] else nil, list)
end
local function step(dt: number)
	local inside: { [number]: { [number]: number } } = {}
	for i in rings do
		inside[i] = { 0, 0 }
	end
	for _, p in Players:GetPlayers() do
		local root = body(p)
		local place = root and placeOf(root.Position)
		-- Knocked out players keep their team until they are back on their feet.
		if root and not place then
			leave(p)
		elseif root and place then
			if not team[p] then
				join(p, place)
			end
			local state = p:GetAttribute("PartyState")
			if not state or state == "alive" then
				for _, i in place.rings do
					local d = root.Position - rings[i].Position
					if Vector3.new(d.X, 0, d.Z).Magnitude <= wide(rings[i]) / 2 + 1 and math.abs(d.Y) < 9 then
						inside[i][team[p]] += 1
					end
				end
			end
		end
	end
	local players = count(1) + count(2)
	local phase = S.rules.step(S.match, dt, players, S.cfg)
	if S.match.phase == "Playing" then
		for i, n in inside do
			if S.rules.hold(S.match.rings[i], n[1], n[2], dt, S.cfg.capture) then
				local owner = S.match.rings[i].owner
				for p, which in team do
					local root = body(p)
					if which == owner and root and (root.Position - rings[i].Position).Magnitude < 14 then
						S.Captured:Fire(p, rings[i], S.names[owner])
					end
				end
			end
		end
	end
	if phase == "Won" then
		finish()
	end
	paint()
	publish()
	for _, p in Players:GetPlayers() do
		local root = body(p)
		local place = root and placeOf(root.Position)
		-- Who plays a round hears about nothing else, and outside whoever else
		-- has something to say goes first.
		local playing = root ~= nil and place ~= nil and team[p] ~= nil
		if playing then
			p:SetAttribute("Busy", "round")
		elseif p:GetAttribute("Busy") == "round" then
			p:SetAttribute("Busy", nil)
		end
		if root and place and team[p] then
			guide(p, root.Position, place)
		elseif root and S.leads and places[1] and not p:GetAttribute("Led") then
			p:SetAttribute("Objective", "Enter the arena")
			p:SetAttribute("Hint", if players > 0 then "A round is running, you join at once" else "The round starts with you")
			p:SetAttribute("GoalAt", places[1].zone.Position)
		end
	end
end

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["core/contest"]
	S.names = if #cfg.teams == 2 then cfg.teams else { "Blue", "Red" }
	S.combat = ctx.systems["player/combat"]
	S.health = ctx.systems["player/health"]
	S.money = ctx.systems["economy/currency"]
	S.rooms = if ctx.world then ctx.world.rooms else {}
	S.leads = not (ctx.systems["world/areas"] or ctx.systems["core/rules"] or ctx.systems["story/objectives"])
	S.Joined = ctx.shared["core/signal"].new()
	S.Captured = ctx.shared["core/signal"].new()
	S.Won = ctx.shared["core/signal"].new()
	S.match = S.rules.new(0)
	Players.PlayerRemoving:Connect(function(p)
		team[p], kept[p] = nil, nil
	end)
end
function S:Start()
	local map = workspace:WaitForChild("Map")
	for _, room in S.rooms do
		if not room.area or room.area.role ~= "arena" then
			continue
		end
		local m = map:WaitForChild(room.id)
		local place: Place = { zone = m:WaitForChild("Zone") :: BasePart, base = {}, rings = {} }
		for i = 1, 2 do
			place.base[i] = m:WaitForChild("Base" .. i) :: BasePart
			place.base[i].Color = colors[i]
		end
		for i = 1, 12 do
			local ring = m:FindFirstChild("Hold" .. i)
			if ring and ring:IsA("BasePart") then
				table.insert(rings, ring)
				table.insert(place.rings, #rings)
			end
		end
		table.insert(places, place)
	end
	assert(#rings > 0, "A contest needs an area with the role arena")
	S.match = S.rules.new(#rings)
	local root = ReplicatedStorage:WaitForChild("Trendforge")
	root:SetAttribute("Team1", S.names[1])
	root:SetAttribute("Team2", S.names[2])
	while true do
		task.wait(0.25)
		step(0.25)
	end
end
return S
