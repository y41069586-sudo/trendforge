--!strict
--[[
	Ten minutes of somebody who has never seen the game, played in the exported
	place. They only react to what the game shows: walk to the marked goal at the
	speed of their character, use what is there, press what lights up, buy the
	dearest thing they can pay in the shop. A wanderer turns away from the goal now
	and then and looks at places they have not seen. Friends come along and do the
	same next to them. What needs timing is practised: a pause that worked is tried again.

	Three tempers show whether it matters how one plays: "careful" reacts fast and does
	what a warning says, "hasty" never listens to any, "follow" is in between.

	  lune run scripts/stranger.luau <game.rbxlx> [minutes] [follow|wander|careful|hasty] [seed] [friends]
	  … [friends] film <folder> <from-to,from-to>     or moments:<second>,<second>

	It writes down when something happens for the FIRST time, because that is what
	keeps a stranger playing: a new goal, a new place, a purchase, a new message.
	Counters that only rise are not new. No replacement for a person: the bot is
	never bored, confused by a picture or pleased by a sound.
]]
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local duels = require("./duel")
local flights = require("./flee")
local clients = require("./client")
local crews = require("./crew")
local eyes = require("./eye")
local world = emulator.open(process.args[1])
local r = emulator.roblox
local longest = (tonumber(process.args[2]) or 10) * 60
local wander = process.args[3] == "wander"
local careful, hasty = process.args[3] == "careful", process.args[3] == "hasty"
-- The same seed plays the same game again.
math.randomseed(tonumber(process.args[4]) or 1)
local function between(low: number, high: number): number
	return low + math.random() * (high - low)
end

world.boot()
local p = world.join(world.workspace:FindFirstChild("SpawnLocation").CFrame + r.Vector3.new(0, 3, 0))
local client = clients.attach(world, p)
world.run(1)
world.enter({ p })
world.run(1)
client.click("PLAY")
client.settle()
local friends: { any } = {}
for i = 1, tonumber(process.args[5]) or 0 do
	friends[i] = world.join(p.Character.PrimaryPart.CFrame)
end
local root = world.game:GetService("ReplicatedStorage").Trendforge
local begin = world.now
-- "film <folder> <from-to,…>" at the end also takes pictures of it, then everybody
-- walks around walls and tables instead of straight on.
local shown = table.find(process.args, "film")
local film = if shown
	then require("./film")(world, emulator, client, p, {
		folder = process.args[shown + 1],
		parts = process.args[shown + 2],
		glide = true,
		-- FILM_RATE pictures a second, FILM_VIEW is the screen, "720x1280" for a phone held upright.
		rate = tonumber(process.env.FILM_RATE),
		every = tonumber(process.env.FILM_EVERY),
		aim = tonumber(process.env.FILM_AIM),
		wide = tonumber((process.env.FILM_VIEW or ""):match("^(%d+)x")),
		tall = tonumber((process.env.FILM_VIEW or ""):match("x(%d+)$")),
	})
	else nil
local function clock(): number
	return math.round((world.now - begin) * 10) / 10
end

local news: { { at: number, kind: string, what: string } } = {}
local known: { [string]: boolean } = {}
-- "Wave 12" and "Wave 13" are the same news.
local function plain(text: string): string
	return (text:gsub("<[^>]+>", ""):gsub("%d[%d%.,]*[KMBT]?", "#"):gsub("%s+", " "))
end
local function tell(kind: string, what: string)
	local key = kind .. plain(what)
	if not known[key] then
		known[key] = true
		table.insert(news, { at = clock(), kind = kind, what = what:sub(1, 80) })
	end
end

-- What went wrong for them, and whether they had a chance: how long before it
-- something warned them, and whether the game itself had sent them there.
local hurts: { { at: number, what: string, lead: number, led: boolean, after: string } } = {}
local beats: { { at: number, cue: string, what: string } } = {}
-- Warnings in quick succession are one, after a pause the next danger begins.
local warning = { at = -1, last = -1 }
local function warned_()
	local now = clock()
	if warning.at < 0 or now - warning.last > 3 then
		warning.at = now
	end
	warning.last = now
end
local sent = { to = nil :: any, at = -1 }
local log: { { at: number, what: string } } = {}
-- Falls and bumps also belong to good moments: what pays right after was a landing.
local sure = false
local function setback(what: string, real: boolean?)
	local now = clock()
	local before = hurts[#hurts]
	if before and now - before.at < 3 then
		sure = sure or real == true
		-- One hit answers in several ways, the one with words says most.
		if #what > #before.what then
			before.what = what:sub(1, 100)
		end
		return
	end
	local body = p.Character and p.Character.PrimaryPart
	local deed = log[#log]
	table.insert(hurts, {
		at = now,
		what = what:sub(1, 100),
		lead = if warning.at >= 0 and now - warning.at < 40 then math.round((now - warning.at) * 10) / 10 else -1,
		led = sent.to ~= nil and now - sent.at < 1.5 and body ~= nil and (sent.to - body.Position).Magnitude < 12,
		after = if deed then deed.what else "",
	})
	sure = real == true
	warning = { at = -1, last = -1 }
end
local function landed()
	local before = hurts[#hurts]
	if before and not sure and clock() - before.at < 2.5 then
		table.remove(hurts)
	end
end
local cues: { [string]: number } = {}
local last, luck, heard, denied = 0, 0, 0, 0
local feel = client.system("fx/feel")
local answers = { collect = true, coins = true, reward = true, open = true, gate = true, lap = true, finish = true, step = true }
if feel then
	feel.Played:Connect(function(name, text)
		if text and #plain(text):gsub("[^%a\128-\255]", "") > 3 then
			tell("message", text)
		end
		if name == "deny" then
			denied = world.now
		else
			heard = world.now
		end
		cues[name] = (cues[name] or 0) + 1
		if name ~= "tick" and name ~= "step" and #beats < 400 then
			table.insert(beats, { at = clock(), cue = name, what = plain(text or ""):sub(1, 80) })
		end
		if name == "alert" then
			warned_()
		elseif (name == "hurt" or name == "fall") and text and text ~= "" then
			-- Without words it is only the sound of something large that moves.
			setback(text)
		elseif name == "reward" or name == "coins" or name == "collect" or name == "finish" then
			landed()
		end
		if answers[name] then
			last = clock()
			luck += 1
		elseif name == "fail" or name == "deny" or name == "fall" then
			luck -= 1
		end
	end)
end
local rescue = world.system("world/checkpoints")
if rescue then
	rescue.Rescued:Connect(function(who)
		if who == p then
			setback("fell down", true)
		end
	end)
end
local save, shop = world.system("core/save"), world.system("economy/shop")
if shop then
	shop.Purchased:Connect(function(_, key)
		tell("bought", key)
	end)
end
local function coins(): number
	local data = save and save:Get(p)
	return data and data.currencies and data.currencies.Coins or p:GetAttribute("Coins") or 0
end

local rooms: { any } = {}
for _, room in (world.workspace:FindFirstChild("Map") or world.workspace):GetChildren() do
	local floor = room:FindFirstChild("Floor")
	if floor and floor:IsA("BasePart") then
		table.insert(rooms, floor)
	end
end
local function inside(at: any): string?
	for _, floor in rooms do
		local d = floor.CFrame:PointToObjectSpace(at)
		if math.abs(d.X) < floor.Size.X / 2 and math.abs(d.Z) < floor.Size.Z / 2 and math.abs(at.Y - floor.Position.Y) < 14 then
			return floor.Parent.Name
		end
	end
	return nil
end

-- What one can read: the goal and whatever pops up. Numbers on cards do not count.
local goalText = "no goal"
local function reading()
	for _, box in client.rects(1280, 720) do
		if box.text == "" or box.textClear > 0.5 then
			continue
		end
		if box.name:match("^Status%.Goal%.Title") or box.name:match("^Run%.") then
			goalText = box.text
			tell("goal", box.text)
		elseif not box.name:match("^Status%.Goal") and not box.name:match("^Dock%.") and #plain(box.text):gsub("[^%a\128-\255]", "") > 3 then
			-- What pops up: the name of a find, a new zone, a message.
			tell("message", box.text)
		end
	end
end

local used: { [any]: number } = {}
local function did(what: string)
	table.insert(log, { at = clock(), what = what })
end
-- Hidden things are known only to who sees them or nearly stands on them.
local glances: { [any]: { at: number, seen: boolean } } = {}
local function secret(part: any): boolean
	return part.Name:match("^Find%d+_") ~= nil
end
local function seen(part: any): boolean
	if not secret(part) then
		return true
	end
	local eye = p.Character.PrimaryPart.Position + r.Vector3.new(0, 3, 0)
	local way = part.Position - eye
	if way.Magnitude < 9 then
		return true
	elseif way.Magnitude > 45 then
		return false
	end
	local g = glances[part]
	if not g or world.now - g.at > 1 then
		local skip = { p.Character }
		for _, friend in friends do
			table.insert(skip, friend.Character)
		end
		g = { at = world.now, seen = world.ray(eye, way * 0.94, { FilterDescendantsInstances = skip }) == nil }
		glances[part] = g
	end
	return g.seen
end
local tired: { [any]: number } = {}
local function near(at: any, reach: number, fresh: boolean): any
	local best, least = nil :: any, math.huge
	for _, prompt in world.prompts do
		local part = prompt.Parent
		-- What stands at the side is tried once, nobody knocks on the same wall for minutes.
		local finished = prompt:GetAttribute("Aside") == true and (used[prompt] or 0) > 0
		if part and prompt.Enabled and not finished and part:IsA("BasePart") and (tired[prompt] or 0) < world.now then
			local far = (part.Position - at).Magnitude + (if fresh then (used[prompt] or 0) * 60 else 0)
			if far < reach and far < least and seen(part) then
				best, least = prompt, far
			end
		end
	end
	return best
end
-- How long to wait before the same thing is used again, learned by trying.
local habit: { [any]: { pause: number, at: number, luck: number, best: number, good: number? } } = {}
local function ready(prompt: any): boolean
	local h = habit[prompt]
	return not h or world.now >= h.at + h.pause
end
local function practise(prompt: any)
	local h = habit[prompt]
	if not h then
		habit[prompt] = { pause = between(0.3, 2), at = world.now, luck = luck, best = 0, good = nil }
		return
	end
	-- Judged two uses later, the answer to a throw takes a moment.
	local gain = luck - h.luck
	if gain > h.best then
		h.best, h.good = gain, h.pause
	elseif h.good and h.pause == h.good then
		h.best = math.max(gain, h.best * 0.8)
	end
	h.pause = if h.good and math.random() < 0.7 then h.good :: number else between(0.3, 6)
	h.at, h.luck = world.now, luck
end
local aside: any, until_ = nil, 0
local led = false
-- Looks into one corner after the other, never twice into the same.
local corner: any, tried = nil, {} :: { [string]: number }
local function search(here: any): (any, any)
	local floor, prompts = nil :: any, {}
	for _, room in rooms do
		if room.Parent.Name == inside(here) then
			floor = room
		end
	end
	for _, prompt in if floor then world.prompts else {} do
		local part = prompt.Parent
		if part and prompt.Enabled and secret(part) and inside(part.Position) == floor.Parent.Name then
			table.insert(prompts, prompt)
			if seen(part) and (tired[prompt] or 0) < world.now then
				corner = nil
				return part.Position, prompt
			end
		end
	end
	if #prompts == 0 then
		return nil, nil
	end
	if not corner or (corner - here).Magnitude < 5 then
		local best, least = nil :: any, math.huge
		local pill = client.gui:FindFirstChild("Secrets")
		local line = pill and pill:FindFirstChild("Near")
		local says = if line and line.Visible then line:FindFirstChild("Words").Text else ""
		local hot = if says == "Very close" then 5 elseif says == "Hot" then 3 else 1
		for i = -2, 2 do
			for j = -2, 2 do
				local spot = (floor.CFrame * r.CFrame.new(floor.Size.X * i / 5.4, 0, floor.Size.Z * j / 5.4)).Position
				spot = r.Vector3.new(spot.X, here.Y, spot.Z)
				local key = `{floor.Parent.Name} {i} {j}`
				-- People do not search in rows, they go where it looks good.
				-- "Very close" keeps them near, "Warm" lets them walk on.
				local far = (spot - here).Magnitude
				local cost = far * hot + (tried[key] or 0) * 80 + math.random() * 40
				if cost < least then
					best, least = { at = spot, key = key }, cost
				end
			end
		end
		tried[best.key] = (tried[best.key] or 0) + 1
		corner = best.at
	end
	return corner, nil
end
local function target(): (any, any)
	local here = p.Character.PrimaryPart.Position
	if aside then
		if world.now < until_ and (aside - here).Magnitude > 6 then
			return aside, nil
		end
		aside = nil
	end
	local at = p:GetAttribute("CallAt") or p:GetAttribute("NowAt") or p:GetAttribute("FocusAt") or p:GetAttribute("GoalAt") or root:GetAttribute("GoalAt")
	if not at then
		local spot, thing = search(here)
		if spot then
			return spot, thing
		end
		local run = client.gui:FindFirstChild("Run")
		local marker = run and run:FindFirstChildOfClass("BillboardGui")
		if marker and marker.Enabled and marker.Adornee then
			return marker.Adornee.Position, nil
		end
		-- The game took the mark away because one is busy, like on a training mat.
		-- As long as it keeps answering nobody walks off.
		if led and world.now - heard < 4 then
			return nil, nil
		end
		local prompt = near(here, math.huge, true)
		return if prompt then prompt.Parent.Position else nil, prompt
	end
	led = true
	if at == p:GetAttribute("CallAt") or at == p:GetAttribute("NowAt") or at == p:GetAttribute("FocusAt") then
		sent = { to = at, at = clock() }
	end
	-- Something lies there in plain sight. Nobody walks past that, unless the game
	-- calls out to them right now.
	local alarm = p:GetAttribute("Now") or p:GetAttribute("Focus") or ""
	for _, prompt in world.prompts do
		local part = prompt.Parent
		if
			alarm == ""
			and part
			and prompt.Enabled
			and secret(part)
			and (tired[prompt] or 0) < world.now
			and (part.Position - here).Magnitude < 24
			and seen(part)
		then
			return part.Position, prompt
		end
	end
	local prompt = near(at, 18, false)
	if prompt and (at - here).Magnitude < 20 then
		return prompt.Parent.Position, prompt
	end
	return at, nil
end

-- Somebody who walks on board flies and mends like a person would: at the wheel as
-- long as it needs them, then to what broke.
local crew = crews(world, r)
local troubles = world.system("core/troubles")
if crew and troubles then
	troubles.Began:Connect(function(t)
		tell("event", t.kind.name)
	end)
	troubles.Fixed:Connect(function(who, t)
		if who == p then
			did(t.kind["do"])
			tell("deed", t.kind["do"])
		end
	end)
	crew.deck.Lost:Connect(function(name)
		tell("event", name .. " is gone")
	end)
	crew.deck.Touched:Connect(function(t)
		tell("event", "touched down: " .. tostring(t.grade))
	end)
end
-- Not everybody steps aside in time.
local duel = duels(world, p, r, if careful then 0.9 elseif hasty then 0.15 else 0.6, function(special)
	client.press(if special then "Special" else "Strike")
	client.press(if special then "Special" else "Strike", true)
end)
local flight = flights(world, p, r, if careful then 0.95 elseif hasty then 0.2 else 0.7, function()
	client.press("Sprint")
end)
local walked, waited, bought = 0, 0, 0
local daring = 0
do
	-- A hit or being caught makes careful again.
	local health = p.Character:FindFirstChildOfClass("Humanoid")
	local before = health.Health
	health.HealthChanged:Connect(function(now: number)
		if now < before then
			daring *= 0.4
			setback("hit", true)
		end
		before = now
	end)
	p:GetAttributeChangedSignal("Strikes"):Connect(function()
		daring *= 0.4
		if (tonumber(p:GetAttribute("Strikes")) or 0) > 0 then
			setback("caught", true)
		end
	end)
end
-- A word that lights up and stands on a button as well is that button: people hold it
-- for a moment while they walk on. A word that tells them to stop stops most of them.
local heed = { word = "", at = 0, ends = nil :: number?, button = nil :: any, stops = false }
local function heeds(word: any): boolean
	local now = world.now
	word = if type(word) == "string" then word else ""
	if word ~= heed.word then
		heed.word, heed.at = word, now + (if careful then between(0.2, 0.5) else between(0.3, 0.9))
		heed.stops = careful or math.random() < 0.8
	end
	local low = word:lower()
	local stop = false
	for _, order in { "still", "stop", "freeze", "don't move", "stehen", "nicht bewegen" } do
		stop = stop or low:find(order, 1, true) ~= nil
	end
	-- Whoever is told to stop lets go of everything else.
	if heed.button and (stop and now >= heed.at or not stop and now >= (heed.ends or 0)) then
		heed.button.InputEnded.fire({ UserInputType = r.Enum.UserInputType.MouseButton1 })
		heed.button, heed.at = nil, if stop then now else now + between(0.8, 2.2)
	end
	if hasty or word == "" or heed.button or now < heed.at then
		return false
	end
	for _, node in client.gui:GetDescendants() do
		if node:IsA("GuiButton") and node.Visible and node.Text ~= "" and node.Text:sub(-#word) == word then
			node.InputBegan.fire({ UserInputType = r.Enum.UserInputType.MouseButton1 })
			heed.button, heed.ends = node, now + between(1.2, 2.6)
			did(word)
			return false
		end
	end
	return heed.stops and now < heed.at + 6 and stop
end
-- A seat that rolls by itself names the message that steers it. They aim for what the
-- game shows (SteerTo) and catch what sways (Lean) the earlier the more careful they are.
local wheels: { [any]: { x: number, at: number, eye: number } } = {}
local function steers(who: any): boolean
	local seat = who.Character:FindFirstChildOfClass("Humanoid").SeatPart
	local topic = seat and seat:GetAttribute("Rolls")
	if type(topic) ~= "string" then
		return false
	end
	local hand = wheels[who] or { x = 0, at = 0, eye = between(-0.15, 0.15) }
	wheels[who] = hand
	if world.now >= hand.at then
		-- Nobody sees and moves at once.
		hand.at = world.now + (if careful then between(0.2, 0.35) else between(0.25, 0.6))
		hand.eye = math.clamp(hand.eye + between(-0.1, 0.1), -0.25, 0.25)
		local lean = tonumber(who:GetAttribute("Lean")) or 0
		local much = if hasty then 2 elseif careful then 0.5 else 0.7
		hand.x = if math.abs(lean) > much then lean * 1.6 else (tonumber(who:GetAttribute("SteerTo")) or 0) + hand.eye
		hand.x = math.clamp(hand.x, -1, 1)
		if who == p then
			seat.SteerFloat = hand.x
		else
			world.tell(who, topic, { x = hand.x })
		end
	end
	return true
end
local wallet: { number } = {}
local goals: { { at: number, what: string } } = {}
local same, since, stuck = "", 0, { seconds = 0, goal = "", at = 0 }
-- A line called them somewhere: what they met there.
local empty: { { at: number, what: string } } = {}
local called = { at = nil :: any, what = "", since = nil :: number?, had = 0 }
local function answered()
	local at = p:GetAttribute("CallAt")
	if called.at and called.since and at ~= called.at and clock() - called.since >= 8 then
		table.insert(empty, { at = called.since, what = called.what })
	end
	if at ~= called.at then
		called = { at = at, what = tostring(p:GetAttribute("Call")), since = nil, had = 0 }
	end
	-- Something done or read there for the first time is an answer.
	if at and (at - p.Character.PrimaryPart.Position).Magnitude < 18 and (not called.since or called.had ~= #log + #news) then
		called.since, called.had = clock(), #log + #news
	end
end
-- The number beside the goal: how long it stands still while they work for it.
local counter = { seconds = 0, what = "", at = 0, deeds = 0 }
local count_ = { text = "", at = 0, deeds = 0 }
local function counting()
	local raw = tostring(p:GetAttribute("Hint") or "")
	-- The bar of the next thing counts for the whole game, whatever a line says.
	local need = p:GetAttribute("AimNeed") or root:GetAttribute("AimNeed")
	if need then
		raw = `{p:GetAttribute("AimHave") or root:GetAttribute("AimHave")}/{need} {p:GetAttribute("Aim") or root:GetAttribute("Aim")}`
	end
	if not (raw:match("^%d+ %a") or raw:match("%d+%s*/%s*%d+") or raw:match("%d+ of %d+")) then
		return
	end
	if raw ~= count_.text then
		count_ = { text = raw, at = clock(), deeds = #log }
	end
	local still, deeds = clock() - count_.at, #log - count_.deeds
	if deeds >= 6 and still > counter.seconds then
		counter = { seconds = still, what = raw, at = count_.at, deeds = deeds }
	end
end
-- How far they got, in parts of whatever the game counts, and coins earned.
local gained = { parts = 0, coins = 0, first = -1 }
local count = { need = 0, have = 0, coins = -1 }
local options: { number } = {}
local function progress()
	local now = coins()
	if count.coins >= 0 and now > count.coins then
		gained.coins += now - count.coins
		gained.first = if gained.first < 0 then clock() else gained.first
	end
	count.coins = now
	local have = tonumber(p:GetAttribute("AimHave") or root:GetAttribute("AimHave"))
	local need = tonumber(p:GetAttribute("AimNeed") or root:GetAttribute("AimNeed"))
	if not (have and need) then
		local a, b = tostring(p:GetAttribute("Hint") or ""):match("(%d+)%s*/%s*(%d+)")
		have, need = tonumber(a), tonumber(b)
	end
	if have and need and need > 0 then
		if need == count.need and have ~= count.have then
			-- Back at the start is a new round and no loss.
			if have > count.have or have > count.have * 0.3 then
				gained.parts += (have - count.have) / need
			end
			gained.first = if gained.first < 0 and have > count.have then clock() else gained.first
		elseif need ~= count.need and have > 0 and count.need > 0 then
			gained.parts += have / need
		end
		count.need, count.have = need, have
	end
end
-- Different things one could do right now without looking for them.
local function choices(): number
	local here, known_, n = p.Character.PrimaryPart.Position, {}, 0
	for _, prompt in world.prompts do
		local part = prompt.Parent
		if part and prompt.Enabled and part:IsA("BasePart") and prompt:GetAttribute("Aside") ~= true and (part.Position - here).Magnitude < 90 and seen(part) then
			-- Two seats at one table are one thing to do, two chests at two walls are two.
			local name, new = prompt.ActionText .. prompt.ObjectText, true
			for _, other in known_ do
				if other.name == name and (other.at - part.Position).Magnitude < 12 then
					new = false
				end
			end
			if new then
				table.insert(known_, { name = name, at = part.Position })
				n += 1
			end
		end
	end
	return n
end
local asked = ""
local function watching()
	local word = p:GetAttribute("Now") or p:GetAttribute("Focus") or ""
	if word ~= asked then
		asked = word
		if word ~= "" and #beats < 400 then
			table.insert(beats, { at = clock(), cue = "asks", what = plain(word):sub(1, 80) })
		end
		if word ~= "" then
			warned_()
		end
	end
	if word == "" and warning.at >= 0 and clock() - warning.last > 12 then
		warning = { at = -1, last = -1 }
	end
end
-- A camera the game placed: one thing right before it, and nothing else to see.
local blind: { { at: number, seconds: number, what: string, share: number, after: string } } = {}
local shot_ = { since = nil :: number?, looked = -10, what = "", share = 0 }
local modes = client.system("camera/modes")
local function looking()
	local camera = world.workspace.CurrentCamera
	local placed = camera and camera.CameraType == r.Enum.CameraType.Scriptable and not (modes and modes:Working()) and not (crew and crew.deck:Aboard(p))
	if placed and world.now - shot_.looked < 1 then
		return
	end
	local share, what = 0, nil :: string?
	if placed then
		shot_.looked = world.now
		share, what = eyes.before(world, r, camera.CFrame)
	end
	if share > 0.55 and what then
		if not shot_.since then
			shot_.since, shot_.what, shot_.share = clock(), what, share
			local deed = log[#log]
			table.insert(blind, { at = clock(), seconds = 1, what = what, share = share, after = if deed then deed.what else "" })
		else
			blind[#blind].seconds = clock() - (shot_.since :: number) + 1
			blind[#blind].share = math.max(blind[#blind].share, share)
		end
	else
		shot_.since = nil
	end
end
local tick_ = 0
local aimed: number? = nil
while world.now - begin < longest do
	tick_ += 1
	counting()
	looking()
	watching()
	progress()
	if tick_ % 40 == 0 and not (crew and crew.deck:Aboard(p)) then
		table.insert(options, choices())
	end
	if tick_ % 4 == 0 then
		reading()
		if #wallet <= (world.now - begin) // 60 then
			table.insert(wallet, coins())
		end
	end
	answered()
	-- A paper is read and put away before anybody walks on.
	local paper = client.gui:FindFirstChild("Note")
	local shut = paper and paper:FindFirstChild("Shut", true)
	if shut then
		world.run(between(2, 3.5))
		shut.Activated.fire()
	end
	-- The first moment in which something says how far it is to the next thing.
	aimed = aimed or if p:GetAttribute("AimNeed") or root:GetAttribute("AimNeed") or p:GetAttribute("LevelMax") or shop or duel or tostring(p:GetAttribute("Hint") or ""):match("%d+%s*/%s*%d+") or tostring(p:GetAttribute("Hint") or ""):match("%d+ of %d+") then clock() else nil
	-- The longest time in which the goal stays and nothing answers.
	if goalText ~= same then
		same, since = goalText, clock()
		table.insert(goals, { at = since, what = goalText })
	end
	local still = clock() - math.max(since, last)
	if still > stuck.seconds then
		stuck = { seconds = still, goal = goalText, at = clock() - still }
	end
	if shop and tick_ % 20 == 0 then
		local best = nil
		local owned = "," .. (p:GetAttribute("Owned") or "") .. ","
		for i, row in shop.cfg.offers do
			if row.kind ~= "item" and row.price <= coins() and not owned:find("," .. row.key .. ",", 1, true) and (not best or row.price > shop.cfg.offers[best].price) then
				best = i
			end
		end
		if best and shop:Sell(p, best) then
			bought += 1
		end
	end
	-- A goal without a place on the map is a button with a red mark on it. People
	-- read for a moment and press it.
	local fresh = client.system("player/rebirth")
	if fresh and tick_ % 20 == 0 and goalText == "Start over for a bonus" and clock() - since > 6 then
		for _, w in client.system("ui/dock").windows do
			if w.id == "Rebirth" then
				w:Open()
				world.run(between(1, 3))
				if client.click(fresh.cfg.word) then
					did("rebirth")
				end
				w:Close()
				break
			end
		end
	end
	if wander and not aside and math.random() < 0.006 and #rooms > 0 then
		aside = rooms[math.random(#rooms)].Position + r.Vector3.new(0, 3, 0)
		until_ = world.now + 25
	end
	if duel and not p:GetAttribute("Flying") and duel.step() then
		did("fight")
		continue
	end
	if flight and not p:GetAttribute("Flying") and flight.step() then
		did("sneak")
		continue
	end
	-- Whatever the game asks to press gets pressed, not always at the best moment.
	for name, bound in client.bindings do
		if bound.touch ~= false and (name == "Release" or name:match("Go$")) then
			world.run(between(0.2, 1.4))
			client.press(name)
			did(name)
			break
		end
	end
	local body = p.Character:FindFirstChildOfClass("Humanoid")
	if p:GetAttribute("Flying") then
		world.run(0.25)
		continue
	end
	if body.SeatPart and body.SeatPart:GetAttribute("Flight") then
		local goal = p:GetAttribute("GoalAt")
		if goal then
			-- Turning on the strip, rolling and climbing out take a person a while.
			world.run(12)
			world.fly(p, body.SeatPart, goal, 8)
			did("fly")
		else
			world.run(1)
		end
		continue
	end
	if steers(p) then
		for _, friend in friends do
			steers(friend)
		end
		world.run(0.25)
		continue
	end
	-- Whoever sat down looks around for a moment and gets up again.
	if body.SeatPart and body.SeatPart:GetAttribute("For") then
		waited += 3
		world.run(between(2, 4))
		world.sit(p, nil)
		continue
	end
	if heeds(p:GetAttribute("Now") or p:GetAttribute("Focus")) then
		waited += 0.25
		world.run(0.25)
		continue
	end
	if crew and crew.deck:Aboard(p) then
		crew.pilot(p, 0.25, #friends == 0, true)
		for _, friend in friends do
			if crew.deck:Aboard(friend) then
				crew.help(friend, 0.25)
			else
				world.move(friend, p.Character.PrimaryPart.CFrame)
			end
		end
		world.run(0.25)
		continue
	end
	-- In a hiding place one listens until the danger is gone, then climbs out.
	if p:GetAttribute("Hidden") then
		local focus = p:GetAttribute("Now") or p:GetAttribute("Focus")
		local danger = p:GetAttribute("Danger")
		waited += 0.5
		world.run(0.5)
		if (focus == nil or focus == "") and danger ~= true then
			world.run(between(0.8, 2))
			local here, best, least = p.Character.PrimaryPart.Position, nil :: any, 12
			for _, other in world.prompts do
				local part = other.Parent
				if part and other.Enabled and other.ActionText == "Hide / Exit" and (part.Position - here).Magnitude < least then
					best, least = other, (part.Position - here).Magnitude
				end
			end
			if best then
				world.use(p, best.Parent)
				did("climb out")
				daring = math.min(daring + 0.7, 5)
			end
			for _, friend in friends do
				for _, other in world.prompts do
					local part = other.Parent
					if friend:GetAttribute("Hidden") and part and other.ActionText == "Hide / Exit" and (part.Position - friend.Character.PrimaryPart.Position).Magnitude < 12 then
						world.use(friend, part)
					end
				end
			end
		end
		continue
	end
	local goal, prompt = target()
	if not goal then
		waited += 1
		world.run(1)
		continue
	end
	local here = p.Character.PrimaryPart.Position
	if (goal - here).Magnitude < 6 then
		for _, seat in world.workspace:GetDescendants() do
			if seat.ClassName == "Seat" and seat:GetAttribute("Flight") and not seat.Occupant and (seat.Position - goal).Magnitude < 1 then
				world.sit(p, seat)
				world.run(5)
				goal = nil
				break
			end
		end
		if not goal then
			continue
		end
	end
	if flight and not p:GetAttribute("Flying") then
		goal = flight.around(goal)
	end
	local way = goal - here
	local onto = if film and way.Magnitude > 3 then film.toward(here, goal, body.WalkSpeed * 0.25) else nil
	if onto then
		world.move(p, onto)
		walked += 0.25
	elseif not film and way.Magnitude > 3 then
		-- Paths bend, walking takes a fifth longer than the straight line.
		local step = math.min(way.Magnitude - 1, body.WalkSpeed * 0.25 / 1.2)
		-- They look where they go, what is behind them stays behind them.
		local ahead = here + way.Unit * step
		local along = r.Vector3.new(way.X, 0, way.Z)
		world.move(p, if along.Magnitude > 0.1 then r.CFrame.lookAt(ahead, ahead + along) else ahead)
		walked += 0.25
	else
		waited += 0.25
	end
	world.run(0.25)
	for _, friend in friends do
		world.move(friend, p.Character.PrimaryPart.CFrame)
	end
	local room = inside(p.Character.PrimaryPart.Position)
	if room then
		tell("place", room)
	end
	if prompt and prompt.Parent and ready(prompt) and (prompt.Parent.Position - p.Character.PrimaryPart.Position).Magnitude < 7 then
		local before = coins()
		-- Whoever holds a button and is warned lets go, after the moment one needs.
		-- Every time it went well they dare a little more, after a fright less.
		local calm_, warned, held = p:GetAttribute("Now") or p:GetAttribute("Focus"), nil :: number?, 0
		local function hold(seconds: number): boolean
			local ends = world.now + seconds
			while world.now < ends - 1e-6 do
				world.run(math.min(0.1, ends - world.now))
				held += 0.1
				local focus = p:GetAttribute("Now") or p:GetAttribute("Focus")
				if focus and focus ~= "" and focus ~= calm_ and not hasty then
					warned = warned or world.now + between(0.3, 0.8) + (if careful then 0 else daring)
					if world.now >= warned then
						return false
					end
				end
			end
			return true
		end
		if world.use(p, prompt.Parent, hold) or warned and held >= 0.5 then
			local name = prompt.ActionText
			used[prompt] = (used[prompt] or 0) + 1
			did(name)
			tell("deed", name .. " " .. prompt.ObjectText)
			local busy: { [any]: boolean } = { [prompt] = true }
			for _, friend in friends do
				for _, other in world.prompts do
					if not busy[other] and other.Enabled and other.Parent and other.ActionText == name and (other.Parent.Position - prompt.Parent.Position).Magnitude < (if name == "Hide / Exit" then 90 else 12) then
						busy[other] = true
						world.move(friend, other.Parent.Position)
						world.use(friend, other.Parent)
						break
					end
				end
			end
			world.run(0.4)
			if duel and duel.buy(client) > 0 then
				did("buy a weapon")
			end
			if flight and flight.buy(client) > 0 then
				did("buy gear")
			end
			if coins() < before then
				bought += 1
			end
			practise(prompt)
			if world.now - denied < 0.6 then
				-- Too dear or not yet. Nobody presses the same button on and on.
				tired[prompt] = world.now + 20
			end
		else
			tired[prompt] = world.now + 3
		end
	end
end
assert(#world.errors == 0, tostring(world.errors[1]))
print("RISEBRICK_STRANGER " .. serde.encode("json", {
	minutes = longest / 60,
	news = news,
	stuck = stuck,
	walking = math.round(walked / longest * 100),
	waiting = math.round(waited / longest * 100),
	purchases = bought,
	coins = wallet,
	deeds = log,
	cues = cues,
	goals = goals,
	empty = empty,
	counter = counter,
	aimed = aimed or -1,
	blind = blind,
	hurts = hurts,
	beats = beats,
	gained = gained,
	options = options,
}))
