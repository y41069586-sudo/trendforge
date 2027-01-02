--!strict
-- A lobby from which groups leave together: into a server of their own on Roblox,
-- on the same map in Studio or if that fails.
local HttpService = game:GetService("HttpService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TeleportService = game:GetService("TeleportService")
local S = {} :: any
type Place = { index: number, name: string, at: Vector3, part: BasePart, pad: any, note: string, level: number }
local places: { Place } = {}
local playing: { Player } = {}

-- How hard it gets, for every system that reads it.
local function grade(level: number)
	if level > 0 then
		ReplicatedStorage:WaitForChild("Trendforge"):SetAttribute("Level", math.clamp(math.floor(level), 1, 3))
	end
end
local function near(p: Player, at: Vector3, reach: number): boolean
	local root = p.Character and p.Character.PrimaryPart
	if not root or p:GetAttribute("Loading") or p:GetAttribute("RisebrickTitle") then
		return false
	end
	local d = root.Position - at
	return math.abs(d.Y) < 9 and d.X * d.X + d.Z * d.Z <= reach * reach
end
local function publish(place: Place)
	local pad = place.pad
	place.part:SetAttribute("Seats", pad.size)
	place.part:SetAttribute("Taken", #pad.members)
	place.part:SetAttribute("Leaves", if pad.till then workspace:GetServerTimeNow() + pad.till - os.clock() else nil)
	place.part:SetAttribute("Leader", if pad.members[1] then pad.members[1].UserId else nil)
	place.part:SetAttribute("Note", place.note)
	for _, p in Players:GetPlayers() do
		if S.rules.has(pad, p) then
			p:SetAttribute("Boarding", place.index)
		elseif p:GetAttribute("Boarding") == place.index then
			p:SetAttribute("Boarding", nil)
		end
	end
end
-- A server that only this group can enter.
local function away(list: { Player }, level: number): boolean
	if not S.cfg.ownServer or RunService:IsStudio() or game.PlaceId == 0 then
		return false
	end
	local ids = {}
	for _, p in list do
		table.insert(ids, p.UserId)
	end
	local options = Instance.new("TeleportOptions")
	options.ReservedServerId = HttpService:GenerateGUID(false)
	options:SetTeleportData({ group = ids, level = level })
	for try = 1, 3 do
		local ok, why = pcall(function()
			TeleportService:TeleportAsync(game.PlaceId, list, options)
		end)
		if ok then
			return true
		end
		warn(`[core/departures] {why}`)
		task.wait(try)
	end
	return false
end
function S:Playing(): { Player }
	return playing
end
-- Everybody comes back to the lobby: another server, or the start of this map.
function S:Home(list: { Player })
	if S.own then
		local ok = pcall(function()
			TeleportService:TeleportAsync(game.PlaceId, list)
		end)
		if ok then
			return
		end
	end
	playing = {}
	local spawn = workspace:FindFirstChildWhichIsA("SpawnLocation", true)
	for i, p in list do
		local character = p.Character
		if character and spawn then
			local angle = i / math.max(1, #list) * math.pi * 2
			character:PivotTo(spawn.CFrame + Vector3.new(math.cos(angle) * 3, 3.2, math.sin(angle) * 3))
		end
	end
end
local function depart(place: Place)
	local list: { Player } = table.clone(place.pad.members)
	place.pad.away = true
	place.note = ""
	publish(place)
	S.Leaving:Fire(list, place.name)
	if S.loading then
		S.loading:Open(list, { title = S.cfg.card, text = S.cfg.cardText, seconds = 6 })
		task.wait(0.8)
	end
	if S.cfg.ownServer and not RunService:IsStudio() then
		for _, p in list do
			S.net:Send(p, "loading-keep", true)
		end
	end
	if not away(list, place.level) then
		playing = list
		grade(place.level)
		S.Left:Fire(list, place.name)
	end
	place.pad = S.rules.new(S.cfg.most)
	publish(place)
end
-- Whoever is new sees where it begins: the goal of the screen leads there and
-- keeps them there until it leaves, or the game has a goal of its own.
local function lead()
	for _, p in Players:GetPlayers() do
		local now, given = p:GetAttribute("Objective"), p:GetAttribute("Led")
		-- Only what was written here is ever taken away again.
		if now == nil or now == "" or now == given then
			local on = places[(p:GetAttribute("Boarding") :: number?) or 0]
			local place = on or places[1]
			local text: string? = if on then S.cfg.waitText else `{S.cfg.emptyText}: {place.name}`
			if table.find(playing, p) then
				text = nil
			end
			if now ~= text and (text or given) then
				p:SetAttribute("Led", text)
				p:SetAttribute("Objective", text)
				p:SetAttribute("GoalAt", if text then place.at else nil)
			end
		end
	end
end
-- The way to the start is the brightest thing of the lobby.
local function shine(part: BasePart)
	local holder = Instance.new("Attachment")
	holder.Name = "Glow"
	holder.Position = Vector3.new(0, math.min(S.cfg.boardHeight - 1, 8), 0)
	holder.Parent = part
	local light = Instance.new("PointLight")
	light.Name = "DepartureLight"
	light.Color = Color3.fromHex(S.cfg.glow)
	light.Brightness = 2.2
	light.Range = math.clamp(S.cfg.reach * 2.4, 16, 40)
	light.Shadows = false
	light.Parent = holder
end
local function watch()
	while true do
		task.wait(0.25)
		local now = os.clock()
		local busy = #playing > 0
		if S.cfg.lead then
			lead()
		end
		for _, place in places do
			local pad = place.pad
			for i = #pad.members, 1, -1 do
				local p = pad.members[i]
				if p.Parent ~= Players or not near(p, place.at, S.cfg.reach + 1.5) then
					S.rules.leave(pad, p)
				end
			end
			place.note = if busy then "busy" else ""
			if busy then
				-- Without servers of their own only one group plays at a time.
				pad.till = nil
			else
				for _, p in Players:GetPlayers() do
					if near(p, place.at, S.cfg.reach) and not table.find(playing, p) and S.rules.join(pad, p) then
						S.Joined:Fire(p, place.name)
					end
				end
				-- Nobody waits for people who are not there.
				local alone = S.rules.alone(pad, #Players:GetPlayers())
				S.rules.clock(pad, now, S.cfg.seconds, if alone then math.min(S.cfg.soon, 3) else S.cfg.soon, alone)
			end
			publish(place)
			if S.rules.due(pad, now) then
				depart(place)
				break
			end
		end
	end
end
-- In the server of a group everybody who was on the way is waited for.
local function arrive()
	local begin = os.clock()
	local wanted = 1
	while true do
		local list = Players:GetPlayers()
		for _, p in list do
			local data: any = p:GetJoinData().TeleportData
			if type(data) == "table" and type(data.group) == "table" then
				wanted = math.clamp(#data.group, wanted, S.cfg.most)
				if type(data.level) == "number" then
					grade(data.level)
				end
			end
			if not p:GetAttribute("Loading") and S.loading then
				S.loading:Open({ p }, { title = S.cfg.card, text = S.cfg.cardText, seconds = 8 })
			end
		end
		if #list > 0 and (#list >= wanted or os.clock() - begin > 25) then
			task.wait(1.5)
			playing = Players:GetPlayers()
			S.Left:Fire(playing, "")
			return
		end
		task.wait(0.25)
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["core/departures"]
	S.net = ctx.systems["core/net"]
	S.zones = ctx.systems["world/triggers"]
	S.loading = ctx.systems["ui/loading"]
	local signal = ctx.shared["core/signal"]
	S.Joined, S.Leaving, S.Left = signal.new(), signal.new(), signal.new()
	-- Servers somebody reserved have an id and no owner.
	S.own = cfg.ownServer and not RunService:IsStudio() and game.PrivateServerId ~= "" and game.PrivateServerOwnerId == 0
	local function of(p: Player): Place?
		return places[(p:GetAttribute("Boarding") :: number?) or 0]
	end
	S.net:Bind("depart-size", { size = { kind = "integer", min = 1, max = 12 } }, function(p, data)
		local place = of(p)
		if not place or not S.rules.resize(place.pad, p, data.size, cfg.most) then
			return false
		end
		return S.rules.wait(place.pad, p, data.size > 1, os.clock(), cfg.seconds)
	end)
	-- An invitation takes a while to be answered.
	S.net:Bind("depart-wait", {}, function(p)
		local place = of(p)
		return place ~= nil and #playing == 0 and S.rules.wait(place.pad, p, true, os.clock(), cfg.seconds)
	end)
	S.net:Bind("depart-now", {}, function(p)
		local place = of(p)
		if not place or place.pad.members[1] ~= p or #playing > 0 then
			return false
		end
		S.rules.clock(place.pad, os.clock(), cfg.seconds, cfg.soon, true)
		publish(place)
		return true
	end)
	Players.PlayerRemoving:Connect(function(p)
		local i = table.find(playing, p)
		if i then
			table.remove(playing, i)
		end
	end)
end
function S:Start()
	if S.own then
		arrive()
		return
	end
	local map = workspace:WaitForChild("Map")
	for i, row in S.cfg.places do
		local part = map:FindFirstChild("Spot_" .. row.spot, true)
		assert(part and part:IsA("BasePart"), "No spot " .. row.spot)
		local place: Place = { index = i, name = row.name, at = part.Position, part = part, pad = S.rules.new(S.cfg.most), note = "", level = row.level or 0 }
		places[i] = place
		part:SetAttribute("Departure", row.name)
		part:SetAttribute("Index", i)
		publish(place)
		shine(part)
	end
	if S.cfg.invite ~= "" then
		local part = map:FindFirstChild("Spot_" .. S.cfg.invite, true)
		assert(part and part:IsA("BasePart"), "No spot " .. S.cfg.invite)
		local prompt = S.zones:Prompt(part, S.cfg.inviteText, function(p: Player)
			S.net:Send(p, "invite", true)
		end, 9, 0)
		prompt.RequiresLineOfSight = false
	end
	watch()
end
return S
