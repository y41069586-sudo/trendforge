--!strict
-- Who plays which song. The device of a player judges the hits, as only it knows when they were heard:
-- the server knows the song and the time and takes nothing that cannot be.
local Players = game:GetService("Players")
local S = {} :: any
type Play = { song: any, notes: { any }, long: number, from: number, score: number, combo: number, group: { Player }, done: ((Player, any) -> ())?, over: boolean }
local songs: { [string]: any } = {}
local plays: { [Player]: Play } = {}
local lead = 2.5
local function list(who: any): { Player }
	return if who == "all" then Players:GetPlayers() elseif typeof(who) == "table" and not (who :: any).UserId then who else { who }
end
--- What somebody plays, nil when nothing.
function S:Playing(p: Player): string?
	return if plays[p] then plays[p].song.key else nil
end
local function away(p: Player)
	plays[p] = nil
	p:SetAttribute("Rhythm", nil)
	if S.cfg.stand then
		S.effects:Clear(p, "root")
	end
end
--- Ends a song without a result.
function S:Stop(p: Player)
	if plays[p] then
		away(p)
		S.net:Send(p, "songstop", {})
	end
end
--- Starts a song for somebody or a group at the same moment. done(player, {score, share, combo, stars}) is called for each.
function S:Begin(who: any, key: string, done: ((Player, any) -> ())?): boolean
	local song = assert(songs[key], "There is no song " .. key)
	local group = {}
	for _, p in list(who) do
		if not plays[p] and S.kit:Body(p) then
			table.insert(group, p)
		end
	end
	if #group == 0 then
		return false
	end
	local notes, long = S.rules.chart(song)
	local from = os.clock() + lead
	local at = workspace:GetServerTimeNow() + lead
	for _, p in group do
		plays[p] = { song = song, notes = notes, long = long, from = from, score = 0, combo = 0, group = group, done = done, over = false }
		p:SetAttribute("Rhythm", key)
		if S.cfg.stand then
			S.effects:Give(p, "root", lead + long + 1)
		end
		S.net:Send(p, "song", { key = key, at = at })
		S.Began:Fire(p, key)
	end
	task.spawn(function()
		local beat = 60 / song.bpm
		for n = 0, math.floor(long / beat) do
			task.wait(math.max(0, from + n * beat - os.clock()))
			local on = false
			for _, p in group do
				on = on or (plays[p] ~= nil and plays[p].from == from)
			end
			if not on then
				return
			end
			S.Beat:Fire(key, n)
		end
		-- Whoever says nothing at the end is not waited for.
		task.wait(5)
		for _, p in group do
			if plays[p] and plays[p].from == from then
				S:Stop(p)
			end
		end
	end)
	return true
end
local function result(p: Player, play: Play, score: number, combo: number)
	away(p)
	local share = if #play.notes > 0 then score / #play.notes else 0
	local stars = S.rules.stars(share, S.cfg)
	local key = play.song.key
	local d = S.save:Get(p)
	local best = if d and d.rhythm then d.rhythm[key] or 0 else 0
	if share > best then
		S.save:Update(p, function(save: any): boolean
			save.rhythm = save.rhythm or {}
			save.rhythm[key] = math.floor(share * 1000) / 1000
			return true
		end)
	end
	if stars >= 2 and #play.song.gives > 0 then
		S.prizes:Give(p, play.song.gives, false)
		if stars == 3 then
			S.prizes:Give(p, play.song.gives, false)
		end
	end
	S.rewards:Count(p, "Songs", 1)
	local out = { score = score, share = share, combo = combo, stars = stars }
	if play.done then
		task.spawn(play.done, p, out)
	else
		S.card:Show(p, "song", {
			place = "middle",
			title = play.song.name,
			rows = { { text = S.cfg.stars, value = `{stars}/3` }, { text = S.cfg.combo, value = tostring(combo) }, { text = S.cfg.best, value = `{math.floor(math.max(best, share) * 100 + 0.5)}%` } },
			choices = { { key = "again", text = S.cfg.again } },
			close = true,
		}, function(): boolean
			S.card:Hide(p, "song")
			return S:Begin(p, key)
		end)
	end
	S.Done:Fire(p, key, out)
end
local function choose(p: Player)
	local d = S.save:Get(p)
	local buttons = {}
	for _, song in S.cfg.songs do
		local best = if d and d.rhythm then d.rhythm[song.key] else nil
		table.insert(buttons, { key = song.key, text = if best then `{song.name} {math.floor(best * 100 + 0.5)}%` else song.name })
	end
	S.card:Show(p, "songs", { place = "middle", title = S.cfg.choose, choices = buttons, close = true }, function(_: Player, key: string): boolean
		S.card:Hide(p, "songs")
		return songs[key] ~= nil and S:Begin(p, key)
	end)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["core/rhythm"]
	S.effects = ctx.systems["core/effects"]
	S.kit = ctx.systems["core/kit"]
	S.net = ctx.systems["core/net"]
	S.save = ctx.systems["core/save"]
	S.prizes = ctx.systems["economy/prizes"]
	S.rewards = ctx.systems["economy/rewards"]
	S.card = ctx.systems["ui/card"]
	S.zones = ctx.systems["world/triggers"]
	local signal = ctx.shared["core/signal"]
	S.Began, S.Done, S.Beat = signal.new(), signal.new(), signal.new()
	S.rewards:Track("Songs")
	for _, song in cfg.songs do
		songs[song.key] = song
	end
	local number = { kind = "number", min = 0, max = 100000 }
	S.net:Bind("song", { act = { kind = "string", max = 8 }, score = number, combo = number }, function(p: Player, d: any): boolean
		local play = plays[p]
		if not play then
			return false
		elseif d.act == "stop" then
			S:Stop(p)
			return true
		end
		local now = os.clock() - play.from
		local most = S.rules.most(play.notes, now, cfg.late)
		if d.score > most or d.combo > most or d.combo % 1 ~= 0 then
			return false
		end
		if d.act == "end" then
			if now < play.long - 1 then
				return false
			end
			result(p, play, d.score, d.combo)
			return true
		end
		play.score, play.combo = d.score, d.combo
		-- Everybody who plays along sees how the others do.
		for _, other in if #play.group > 1 then play.group else {} do
			if plays[other] and plays[other].from == play.from and other ~= p then
				S.net:Send(other, "songlive", { name = p.DisplayName, share = d.score / math.max(1, #play.notes) })
			end
		end
		return true
	end)
	Players.PlayerRemoving:Connect(function(p)
		plays[p] = nil
	end)
end
function S:Start()
	for _, one in S.cfg.spots do
		local at = S.kit:Spot(one.spot)
		local part: BasePart
		if one.model ~= "" then
			part = S.kit:Make(one.model, at, 1, true).PrimaryPart
		else
			part = S.kit:Part("Stage", Vector3.new(7, 0.4, 7), at * CFrame.new(0, 0.2, 0), Color3.fromRGB(58, 46, 84))
			part.CanCollide = true
		end
		S.zones:Prompt(part, one.label, function(p: Player)
			if one.song ~= "" then
				S:Begin(p, one.song)
			else
				choose(p)
			end
		end, 11, 0)
	end
	S.kit:Every(0.5, function()
		for p in table.clone(plays) do
			if not S.kit:Body(p) then
				S:Stop(p)
			end
		end
	end)
end
return S
