--!strict
-- What counts in a picture, and who gets to see a replay.
local Players = game:GetService("Players")
local CollectionService = game:GetService("CollectionService")
local S = {} :: any
local subjects: { [string]: any } = {}
local given: { [Instance]: string } = {}
local named: { [string]: string } = {}
local places: { { key: string, at: Vector3 } } = {}
--- Makes a model a subject of the config, as long as it is there.
function S:Subject(key: string, model: Instance)
	assert(subjects[key], "There is no subject " .. key)
	given[model] = key
end
--- Stars of the best picture of it, 0 without one.
function S:Stars(p: Player, key: string): number
	local d = S.save:Get(p)
	return if d and d.photos then d.photos[key] or 0 else 0
end
--- Remembers also a ball, a car or a creature for replays. Players are always remembered.
function S:Watch(model: Instance)
	CollectionService:AddTag(model, "Replay")
end
--- Shows the last seconds again: seconds, speed (0.5 is half as fast), focus (player or model), side (front, side, above, orbit).
function S:Replay(to: any, options: any?): boolean
	if S.cfg.remember <= 0 then
		return false
	end
	local o = options or {}
	local focus = o.focus
	if focus and focus:IsA("Player") then
		focus = focus.Character
	end
	local list = if to == "all" then Players:GetPlayers() elseif typeof(to) == "table" and not (to :: any).UserId then to else { to }
	for _, p in list do
		S.net:Send(p, "replay", { seconds = math.clamp(o.seconds or 4, 0.5, S.cfg.remember), speed = math.clamp(o.speed or 0.6, 0.1, 2), side = o.side or "orbit", focus = focus })
	end
	return #list > 0
end
local function show(p: Player)
	local rows = {}
	for _, one in S.cfg.subjects do
		local stars = S:Stars(p, one.key)
		table.insert(rows, { key = one.key, title = one.name, about = if stars > 0 then string.rep("★", stars) .. string.rep("☆", 3 - stars) else (if one.about ~= "" then one.about else S.cfg.missing), icon = if stars > 0 then "photo" else "glass", color = if stars > 0 then one.color else nil })
	end
	if #rows > 0 then
		S.shelf:Fill(p, "Photos", rows)
	end
end
-- Everything that could be in a picture now.
local function all(): { { key: string, at: Vector3, thing: Instance? } }
	local out = {}
	for _, one in places do
		table.insert(out, { key = one.key, at = one.at, thing = nil :: Instance? })
	end
	for thing, key in given do
		if thing:IsDescendantOf(workspace) then
			table.insert(out, { key = key, at = (thing :: any):GetPivot().Position, thing = thing })
		else
			given[thing] = nil
		end
	end
	for _, thing in if next(named) then CollectionService:GetTagged("Skin") else {} do
		local key = named[tostring(thing:GetAttribute("Skin"))]
		if key and not given[thing] and thing:IsDescendantOf(workspace) then
			table.insert(out, { key = key, at = (thing :: any):GetPivot().Position, thing = thing })
		end
	end
	return out
end
--- What is in a picture from there, as stars by key.
function S:See(eye: Vector3, look: Vector3, fov: number, wide: number): { [string]: number }
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	local skip: { Instance } = {}
	for _, p in Players:GetPlayers() do
		if p.Character then
			table.insert(skip, p.Character)
		end
	end
	local out: { [string]: number } = {}
	for _, one in all() do
		local cfg = subjects[one.key]
		-- Its middle stands above the ground it stands on.
		local at = one.at + Vector3.new(0, cfg.size * 0.4, 0)
		local far = (at - eye).Magnitude
		local stars = if far <= S.cfg.range and far > 0.1 then S.rules.judge(eye, look, fov, wide, at, cfg.size) else nil
		if stars and stars > (out[one.key] or 0) then
			local list = table.clone(skip)
			if one.thing then
				table.insert(list, one.thing)
			end
			params.FilterDescendantsInstances = list
			local hit = workspace:Raycast(eye, at - eye, params)
			if not hit or (hit.Position - at).Magnitude < cfg.size * 0.7 then
				out[one.key] = stars
			end
		end
	end
	return out
end
local function take(p: Player, seen: { [string]: number })
	local words = {}
	for _, one in S.cfg.subjects do
		local stars = seen[one.key]
		if not stars then
			continue
		end
		local before = S:Stars(p, one.key)
		if stars > before then
			local function mark(d: any): boolean
				d.photos = d.photos or {}
				if (d.photos[one.key] or 0) >= stars then
					return false
				end
				d.photos[one.key] = stars
				return true
			end
			local prizes = {}
			for _, list in { if before == 0 then one.gives else {}, if stars == 3 then one.best else {} } do
				for _, prize in list do
					table.insert(prizes, prize)
				end
			end
			if #prizes > 0 then
				S.prizes:Give(p, prizes, false, mark)
			else
				S.save:Update(p, mark)
			end
			show(p)
		end
		table.insert(words, `{one.name} {string.rep("★", stars)}`)
		S.Snapped:Fire(p, one.key, stars, before == 0)
	end
	if #words > 0 then
		S.kit:Say(p, table.concat(words, ", "))
	end
	S.Shot:Fire(p, seen)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["camera/photos"]
	S.kit = ctx.systems["core/kit"]
	S.net = ctx.systems["core/net"]
	S.save = ctx.systems["core/save"]
	S.prizes = ctx.systems["economy/prizes"]
	S.shelf = ctx.systems["ui/shelf"]
	local signal = ctx.shared["core/signal"]
	S.Shot, S.Snapped = signal.new(), signal.new()
	for _, one in cfg.subjects do
		subjects[one.key] = one
	end
	local last: { [Player]: number } = setmetatable({}, { __mode = "k" }) :: any
	local place = { kind = "number", min = -100000, max = 100000 }
	local way = { kind = "number", min = -1, max = 1 }
	S.net:Bind("photo", { x = place, y = place, z = place, lx = way, ly = way, lz = way, fov = { kind = "number", min = 5, max = 120 }, wide = { kind = "number", min = 0.3, max = 4 } }, function(p: Player, d: any): boolean
		local root = S.kit:Body(p)
		local eye, look = Vector3.new(d.x, d.y, d.z), Vector3.new(d.lx, d.ly, d.lz)
		if not cfg.camera or not root or look.Magnitude < 0.5 or (eye - root.Position).Magnitude > cfg.free + 9 or os.clock() - (last[p] or -9) < 0.5 then
			return false
		end
		last[p] = os.clock()
		take(p, S:See(eye, look, math.max(d.fov, 70 / cfg.zoom - 1), d.wide))
		return true
	end)
	if #cfg.subjects > 0 then
		S.shelf:Window("Photos", { label = cfg.label, icon = cfg.icon, order = cfg.order }, function(): boolean
			return false
		end)
		S.save.Ready:Connect(show)
	end
end
function S:Start()
	local map = workspace:WaitForChild("Map")
	for _, one in S.cfg.subjects do
		for name in string.gmatch(one.models, "%S+") do
			local spot = map:FindFirstChild("Spot_" .. name, true)
			if spot and spot:IsA("BasePart") then
				table.insert(places, { key = one.key, at = S.kit:Spot(name).Position })
			else
				named[name] = one.key
			end
		end
	end
end
return S
