--!strict
-- Who won: a table for everybody and the three best on the podium.
local S = {} :: any
local back: { [Player]: CFrame } = {}
local busy = 0
local function home()
	for p, at in back do
		local root, human = S.kit:Body(p)
		if root and human then
			root.Anchored = false
			S.kit:Put(p, at)
			S.motion:Stop(p)
		end
	end
	table.clear(back)
end
--- list: {who = Player or nil, name, value, note}. options: title, least (small is good),
--- to (players), gives (false for no prizes), podium (false for none). Returns the list with places.
function S:Show(list: { any }, options: any?): { any }
	local o = options or {}
	local all = S.rules.places(list, o.least)
	busy += 1
	local mark = busy
	home()
	local to = o.to or game:GetService("Players"):GetPlayers()
	for _, p in to do
		local rows: { any }, mine: any = {}, nil
		for i, one in all do
			if one.who == p then
				mine = one
			end
			if i <= S.cfg.rows then
				table.insert(rows, { text = `{one.place}. {one.name}`, value = one.note or one.value, me = one.who == p })
			end
		end
		if mine and table.find(all, mine) :: number > S.cfg.rows then
			rows[#rows] = { text = `{mine.place}. {mine.name}`, value = mine.note or mine.value, me = true }
		end
		S.card:Show(p, "results", { place = "middle", title = o.title or S.cfg.title, rows = rows, seconds = S.cfg.seconds, close = true })
	end
	for _, one in all do
		if one.who and o.gives ~= false then
			local gives = S.cfg.prizes[one.place]
			if gives then
				S.prizes:Give(one.who, gives.gives, false)
			end
		end
	end
	if S.cfg.podium ~= "" and o.podium ~= false then
		local middle = S.kit:Spot(S.cfg.podium)
		for _, one in all do
			local root = if one.who and one.place <= 3 then S.kit:Body(one.who) else nil
			if root and not back[one.who] then
				back[one.who] = one.who.Character:GetPivot()
				local step = ({ Vector3.new(0, 4.5, 0), Vector3.new(-5, 3, 0), Vector3.new(5, 2, 0) })[one.place]
				S.kit:Put(one.who, middle * CFrame.new(step + Vector3.new(0, 3, 0)))
				root.Anchored = true
				S.motion:Play(one.who, "cheer")
			end
		end
		if S.feel then
			S.feel:Cue("all", "finish", { at = middle.Position })
		end
	end
	task.delay(S.cfg.seconds, function()
		if busy == mark then
			home()
		end
	end)
	S.Shown:Fire(all)
	return all
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["ui/results"]
	S.kit = ctx.systems["core/kit"]
	S.card = ctx.systems["ui/card"]
	S.prizes = ctx.systems["economy/prizes"]
	S.motion = ctx.systems["player/motion"]
	S.labels = ctx.systems["ui/labels"]
	S.feel = ctx.systems["fx/feel"]
	S.Shown = ctx.shared["core/signal"].new()
	game:GetService("Players").PlayerRemoving:Connect(function(p)
		back[p] = nil
	end)
end
function S:Start()
	if S.cfg.podium == "" then
		return
	end
	local middle = S.kit:Spot(S.cfg.podium)
	for i, one in { { 0, 4.5, "#ffd24a" }, { -5, 3, "#cfd6dd" }, { 5, 2, "#d08a4a" } } :: { any } do
		local part = S.kit:Part("Podium" .. i, Vector3.new(4.6, one[2], 4.6), middle * CFrame.new(one[1], one[2] / 2, 0), Color3.fromHex(one[3]))
		part.CanCollide = true
		S.labels:Set(part, { title = tostring(i), height = 1 })
	end
end
return S
