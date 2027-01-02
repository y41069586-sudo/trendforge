--!strict
-- Plays a written story from the first line to the end: chapters, steps, lines,
-- scenes, doors, lamps, the creature, being caught, starting again, winning.
local Players = game:GetService("Players")
local S = {} :: any
local group: { Player } = {}
local folder: Folder
local running = false
local things: { Instance } = {}
local held: { [Player]: any } = {}
local lost = false
local flat = Vector3.new(1, 0, 1)

local function rootOf(p: Player): BasePart?
	local character = p.Character
	local human = character and character:FindFirstChildOfClass("Humanoid")
	local root = character and character:FindFirstChild("HumanoidRootPart")
	return if human and human.Health > 0 and root and root:IsA("BasePart") then root else nil
end
local function inGroup(p: Player): boolean
	return table.find(group, p) ~= nil
end
local function free(): { Player }
	local out = {}
	for _, p in group do
		if not held[p] and rootOf(p) then
			table.insert(out, p)
		end
	end
	return out
end
function S:Group(): { Player }
	return group
end
local function spot(name: string): CFrame
	return assert(S.house:Spot(name), "No spot " .. name)
end
-- Where a thing lies: named places are marked where people stand, three studs up.
local function place(name: string): CFrame
	return spot(name) - Vector3.new(0, 3, 0)
end
local function near(p: Player, at: Vector3, reach: number): boolean
	local root = rootOf(p)
	if not root then
		return false
	end
	local d = root.Position - at
	return math.abs(d.Y) < 10 and (d * flat).Magnitude <= reach
end

-- People ----------------------------------------------------------------------
local function put(list: { Player }, name: string)
	local at = spot(name)
	for i, p in list do
		local character = p.Character
		if character and character.PrimaryPart then
			(character.PrimaryPart :: BasePart).AssemblyLinearVelocity = Vector3.zero
			-- Whoever sits in a car stays behind with it otherwise.
			local human = character:FindFirstChildOfClass("Humanoid")
			if human and human.SeatPart then
				human.Sit = false
				task.wait(0.2)
			end
			local side = (i - 1) - (#list - 1) / 2
			character:PivotTo(at * CFrame.new(side * 2.6, 0.2, 0))
		end
	end
end
local function letGo(p: Player)
	local h = held[p]
	held[p] = nil
	if h then
		h.part:Destroy()
	end
	p:SetAttribute("Held", nil)
	local root = rootOf(p)
	if root then
		root.Anchored = false
	end
end
-- Too many strikes: somebody hangs there until a friend comes.
local function hold(p: Player, root: BasePart)
	root.Anchored = true
	local part = Instance.new("Part")
	part.Name = "Held_" .. p.Name
	part.Anchored, part.CanCollide, part.CanQuery, part.CanTouch = true, false, false, false
	part.Transparency, part.Size = 1, Vector3.one
	part.Position = root.Position
	part.Parent = folder
	held[p] = { part = part, since = os.clock() }
	p:SetAttribute("Held", true)
	S.zones:Prompt(part, S.cfg.freeText, function(other: Player)
		if other ~= p and held[p] and not held[other] then
			p:SetAttribute("Strikes", math.max(0, S.cfg.strikes - 1))
			letGo(p)
			if S.stalker then
				S.stalker:Spare(p, 8)
			end
			S.Freed:Fire(p, other)
		end
	end, 9, 2.2).RequiresLineOfSight = false
	if #free() == 0 then
		lost = true
	end
end
local uses: { { prompt: ProximityPrompt, part: BasePart } } = {}
local function clean()
	for _, thing in things do
		thing:Destroy()
	end
	table.clear(things)
	table.clear(uses)
end
-- Nobody searches in vain: whoever gets nowhere for a while sees the next thing
-- light up a little more each time and hears it from where it is.
local function showWay(times: number)
	local nearest: BasePart? = nil
	local best = math.huge
	for _, use in uses do
		if use.prompt.Parent and use.prompt.Enabled and use.part.Parent then
			for _, p in free() do
				local root = rootOf(p)
				local far = if root then (root.Position - use.part.Position).Magnitude else math.huge
				if far < best then
					best, nearest = far, use.part
				end
			end
		end
	end
	if not nearest then
		return
	end
	local light = nearest:FindFirstChild("Help") :: PointLight?
	if not light then
		local new = Instance.new("PointLight")
		new.Name = "Help"
		new.Color = Color3.fromHex(S.cfg.glint)
		new.Parent = nearest
		light = new
	end
	(light :: PointLight).Range = math.min(34, 14 + times * 4);
	(light :: PointLight).Brightness = math.min(2.4, 0.9 + times * 0.3)
	S.feel:Cue("all", "step", { at = nearest.Position })
end
-- Lies on its table, hangs on its wall: whatever is below or behind the place.
local function thing(model: string, name: string, glow: boolean): Model?
	if model == "" then
		return nil
	end
	local m = S.models:Make(model, {})
	m.Name = "Story_" .. model
	S.touch:Rest(m, place(name))
	for _, part in m:GetDescendants() do
		if part:IsA("BasePart") then
			part.CanCollide = false
			part.CanQuery = false
		end
	end
	if glow and m.PrimaryPart then
		-- A little light of its own, so nobody has to search pixel by pixel.
		local light = Instance.new("PointLight")
		light.Name = "Glint"
		light.Color, light.Range, light.Brightness = Color3.fromHex(S.cfg.glint), 9, 0.9
		light.Shadows = false
		light.Parent = m.PrimaryPart
	end
	m.Parent = folder
	table.insert(things, m)
	return m
end
-- Something to use at a place: the model that lies there, or the piece of the map
-- next to it that fits the name.
local function prompt(name: string, label: string, hold_: number, fn: (Player) -> (), model: Model?, about: string?): (BasePart, ProximityPrompt)
	local part = Instance.new("Part")
	part.Name = "Use_" .. name
	part.Anchored, part.CanCollide, part.CanQuery, part.CanTouch = true, false, false, false
	part.Transparency, part.Size = 1, Vector3.one
	local mark = S.house:Part(name)
	local high = mark and mark:GetAttribute("Above")
	part.CFrame = spot(name)
	part:SetAttribute("Above", high)
	part.Parent = folder
	table.insert(things, part)
	local one = S.zones:Prompt(part, label, function(p: Player)
		if inGroup(p) and not held[p] then
			fn(p)
		end
	end, S.cfg.reach, hold_)
	one.RequiresLineOfSight = false
	table.insert(uses, { prompt = one, part = part })
	if model then
		S.touch:Hold(one, model, part.Position)
	else
		S.touch:Seat(one, part, `{about or ""} {name}`)
	end
	return part, one
end
local function say(lines: { string })
	for _, text in lines do
		local who, words = S.rules.line(text)
		if S.voice then
			S.voice:Say(group, who, words)
		end
		S.Line:Fire(who, words)
	end
end
local function long(lines: { string }): number
	local sum = 0
	for _, text in lines do
		local who, words = S.rules.line(text)
		sum += if S.voice then S.voice:Long(who, words) else 0
	end
	return sum
end
-- Plays a scene for some of them and waits for it.
local function scene(list: { Player }, name: string, stage: string, more: any?)
	if name == "" or not S.scenes then
		return
	end
	local o: any = if more then table.clone(more) else {}
	if stage ~= "" then
		local at = spot(stage)
		o.stage = CFrame.new(at.Position) * at.Rotation
	end
	local seconds = 0
	for _, p in list do
		if S.stalker then
			S.stalker:Spare(p, 3)
		end
		-- {name} in a scene is whoever watches it.
		o.name = p.DisplayName
		seconds = math.max(seconds, S.scenes:Play(p, name, table.clone(o)))
	end
	S.Scene:Fire(name)
	if seconds > 0 then
		for _, p in list do
			if S.stalker then
				S.stalker:Spare(p, seconds + 2)
			end
		end
		task.wait(seconds + 0.2)
	end
end
local function card(text: string, hint: string)
	for _, p in group do
		p:SetAttribute("Objective", if text ~= "" then text else nil)
		-- Other systems keep quiet while the story says what to do.
		p:SetAttribute("Told", if text ~= "" then true else nil)
		p:SetAttribute("Hint", if text ~= "" and hint ~= "" then hint else nil)
	end
end

-- Steps -----------------------------------------------------------------------
type Work = { step: any, chapter: any, done: { [number]: boolean }, open: { [number]: BasePart }, finished: boolean, code: { number }, left: number?, fresh: boolean }
local work: Work? = nil
function S:Now(): any
	return work
end
local function back(w: Work): string
	return if w.step.back ~= "" then w.step.back else w.chapter.spot
end
local function creature(step: any)
	local beast = S.stalker
	if not beast or step.creature == "keep" then
		return
	end
	beast:Prey(group)
	if step.creature == "away" then
		beast:Away()
	elseif step.creature == "pass" then
		return
	else
		local at = spot(step.creatureAt[1])
		beast:Put(at.Position, step.creature, at.Position + at.LookVector)
	end
end
local function doors(step: any)
	for _, id in step.opens do
		S.house:Open(id)
	end
	for _, id in step.shuts do
		S.house:Shut(id, S.cfg.shutText)
	end
	for _, id in step.unlocks do
		S.house:Unlock(id)
	end
end
local function lamps(chapter: any, step: any)
	for _, word in step.off do
		S.house:Power(chapter.area, word, false)
	end
	for _, word in step.on do
		S.house:Power(chapter.area, word, true)
	end
end
local function finish(w: Work, p: Player, i: number)
	if w.done[i] or w.finished then
		return
	end
	w.done[i] = true
	local at = spot(w.step.spots[i]).Position
	if w.step.noise > 0 and S.stalker then
		S.stalker:Noise(at, w.step.noise)
	end
	S.Did:Fire(p, w.step, i, at)
	S.net:Send(p, "story-did", { at = at, kind = w.step.kind })
	if S.rules.progress(w.done) >= S.rules.wanted(w.step) then
		w.finished = w.step.kind ~= "code"
	end
end
local kinds: { [string]: (Work) -> () } = {}
-- A lock with keys on the wall: case, window, twelve keys, screws and its cable.
local keypad = { "block|0,0,0|1.5,2.3,0.24|3b3f42|Metal", "block|0,0,-0.13|1.32,2.12,0.06|24272a|Metal", "block|0,0.72,-0.17|1.04,0.42,0.04|7fae6a|Neon", "roundZ|0.5,1.02,-0.16|0.12,0.12,0.06|c9ccd0|Metal", "roundZ|-0.5,1.02,-0.16|0.12,0.12,0.06|c9ccd0|Metal", "round|0,2.6,0.02|0.18,2.9,0.18|2b2d30|Metal" }
for i = 0, 11 do
	table.insert(keypad, `block|{(i % 3 - 1) * 0.36},{0.26 - i // 3 * 0.34},-0.2|0.27,0.25,0.1|{if i == 9 then "a8483c" elseif i == 11 then "5c8f52" else "d8d4c8"}|SmoothPlastic`)
end
function kinds.use(w: Work)
	for i, name in w.step.spots do
		if w.done[i] then
			thing(w.step.placed, name, false)
			continue
		end
		local model = thing(w.step.model, name, true)
		local part, one = prompt(name, w.step.label, w.step.hold, function(p)
			finish(w, p, i)
			w.open[i] = nil
			if model then
				model:Destroy()
			end
			thing(w.step.placed, name, false)
			local own = folder:FindFirstChild("Use_" .. name)
			if own then
				own:Destroy()
			end
		end, model, w.step.thing)
		w.open[i] = part
		one.ObjectText = w.step.thing
	end
end
kinds.gather = kinds.use
function kinds.code(w: Work)
	if #w.code == 0 then
		w.code = S.rules.digits(#w.step.spots, function(a, b)
			return S.dice:NextInteger(a, b)
		end)
	end
	for i, name in w.step.spots do
		local model = thing(w.step.model, name, not w.done[i])
		w.open[i] = prompt(name, w.step.label, 0, function(p)
			finish(w, p, i)
			w.open[i] = nil
			for _, other in group do
				-- What one finds, all may read.
				S.net:Send(other, "story-note", { title = w.step.thing, text = w.step.notes[i]:gsub("#", tostring(w.code[i])), mine = other == p, keep = true })
			end
		end, model, w.step.thing)
	end
	local pad, lock = prompt(w.step.at, "Enter the code", 0, function(p)
		S.net:Send(p, "story-code", { digits = #w.code, text = w.step.order })
	end, nil, "keypad lock")
	if not S.touch.rules.like(tostring(lock:GetAttribute("What")), "keypad lock panel dial safe") then
		-- Nobody drew one, and a code is typed into something.
		local own = S.models.rules.build(keypad, {})
		own.Name = "Story_Keypad"
		S.touch:Rest(own, place(w.step.at), true)
		own.Parent = folder
		table.insert(things, own)
		S.touch:Hold(lock, own, pad.Position)
	end
	w.open[0] = pad
end
function kinds.choose(w: Work)
	for i, name in w.step.spots do
		if w.done[i] then
			continue
		end
		local part = prompt(name, w.step.choices[i], w.step.hold, function(p)
			if i == w.step.right then
				w.finished = true
				S.Did:Fire(p, w.step, i, spot(name).Position)
				return
			end
			w.done[i] = true
			w.open[i] = nil
			local own = folder:FindFirstChild("Use_" .. name)
			if own then
				own:Destroy()
			end
			say(w.step.wrong)
			S.Wrong:Fire(p, i)
			if S.stalker and w.step.creatureWrong ~= "" then
				S.stalker:Put(spot(w.step.creatureWrong).Position, "hunt")
			end
		end)
		w.open[i] = part
	end
end
local function arrived(w: Work): boolean
	local at = spot(w.step.spots[1]).Position
	local list = free()
	local n = 0
	for _, p in list do
		if near(p, at, w.step.range) then
			n += 1
		end
	end
	return n > 0 and (n == #list or not w.step.together)
end
-- Another system says when it is done: somebody got into the car, a plane landed.
-- All waits in a row are listened to from the first one on, also while a scene runs
-- or somebody talks. The latest that came counts, so nobody has to do again what is
-- done, and a stop somebody flew past does not hold up the landing.
local ears: { any } = {}
local latest = 0
local function deaf()
	for _, ear in ears do
		ear:Disconnect()
	end
	ears, latest = {}, 0
end
local function listen(w: Work)
	if #ears > 0 then
		return
	end
	for i = S.Step, #w.chapter.steps do
		local step = w.chapter.steps[i]
		if step.kind ~= "wait" then
			break
		end
		local system = assert(S.systems[step.system], "No system " .. step.system)
		local signal = assert(system[step.signal], `{step.system} has no signal {step.signal}`)
		ears[#ears + 1] = signal:Connect(function(...)
			for _, v in { ... } do
				if type(v) == "table" and v.crashed == true then
					lost = true
					return
				end
			end
			if i >= S.Step and S.rules.meant(step.only, { ... }) then
				latest = math.max(latest, i)
			end
		end)
	end
end
local function passes(w: Work)
	-- First there is time to hide, then it walks by.
	local step = w.step
	local begin = os.clock()
	while os.clock() - begin < step.seconds and work == w and not lost do
		w.left = step.seconds - (os.clock() - begin)
		task.wait(0.1)
	end
	w.left = nil
	if work ~= w or lost then
		return
	end
	card(S.rules.card(step, 0, nil), step.hint)
	local route = {}
	for _, name in step.creatureAt do
		table.insert(route, spot(name).Position)
	end
	local over = false
	S.stalker:Prey(group)
	S.stalker:Pass(route, function()
		over = true
	end)
	local limit = os.clock() + 70
	while work == w and not lost and not over do
		local state = S.stalker:State()
		if os.clock() > limit and state ~= "hunt" and state ~= "warn" then
			S.stalker:Away()
			over = true
		end
		task.wait(0.1)
	end
	w.finished = over
end
function S:Prepare(w: Work)
	S:Dress(w.chapter)
	if kinds[w.step.kind] then
		kinds[w.step.kind](w)
	end
end
-- What a small surprise does, once for each group.
local function scare(chapter: any, row: any, p: Player)
	S.Scared:Fire(p, row)
	if row.kind == "scene" then
		task.spawn(scene, { p }, row.name, row.stage)
	elseif row.kind == "slam" then
		S.house:Shut(row.name, "", 0.12)
	elseif row.kind == "flicker" then
		S.house:Flicker(chapter.area, 1.8, spot(row.spot).Position, 60)
	elseif row.kind == "sound" then
		S.net:Send(p, "cue", { name = row.name })
	elseif row.kind == "glimpse" and S.stalker and S.stalker:State() == "away" then
		-- It stands there. Then the lamps go out for a moment, and it does not.
		local at = spot(row.stage)
		S.stalker:Put(at.Position, "still", at.Position + at.LookVector)
		task.delay(row.seconds, function()
			if S.stalker:State() == "still" then
				S.house:Flicker(chapter.area, 0.9, at.Position, 70)
				task.wait(0.4)
				if S.stalker:State() == "still" then
					S.stalker:Away()
				end
			end
		end)
	end
	if #row.say > 0 then
		say(row.say)
	end
end
-- One step from its first line to its last. "done", "again" or "empty".
-- What stands there only for a while: from the beginning of one step to the end of another.
local function dress(chapter: any, done: boolean)
	for _, row in chapter.props do
		local there = S.Step >= row.from and (row.till == 0 or S.Step < row.till or S.Step == row.till and not done)
		if there and not row.shown then
			row.shown = S.models:Make(row.model, {})
			row.shown.Name = "Prop_" .. row.model
			S.touch:Rest(row.shown, place(row.spot))
			row.shown.Parent = folder
		elseif row.shown and not there then
			row.shown:Destroy()
			row.shown = nil
		end
	end
end
function S:Dress(chapter: any)
	dress(chapter, false)
end
local function strip()
	for _, chapter in S.cfg.chapters do
		for _, row in chapter.props do
			if row.shown then
				row.shown:Destroy()
				row.shown = nil
			end
		end
	end
end
local function play(w: Work): string
	local step = w.step
	work = w
	-- A crash while somebody still talked is not forgotten.
	lost = lost and #ears > 0
	S:Dress(w.chapter)
	S.Began:Fire(S.Chapter, S.Step, step)
	if step.kind == "wait" then
		listen(w)
	else
		deaf()
	end
	if w.fresh then
		if step.sky ~= "" and S.air then
			S.air:Apply(step.sky)
		end
		scene(group, step.scene, step.stage)
		lamps(w.chapter, step)
		doors(step)
		say(step.say)
	end
	creature(step)
	w.fresh = false
	S:Prepare(w)
	if step.kind == "hide" then
		task.spawn(passes, w)
	end
	local begin = os.clock()
	local stuck, known, times = begin, 0, 0
	local talk: number = if step.kind == "talk" then long(step.say) else 0
	local result = "done"
	while true do
		if #group == 0 then
			result = "empty"
			break
		elseif lost then
			result = "again"
			break
		end
		if step.kind == "reach" then
			w.finished = arrived(w)
		elseif step.kind == "survive" then
			local left = math.max(0, step.seconds - (os.clock() - begin))
			w.left = left
			w.finished = left <= 0
		elseif step.kind == "talk" then
			w.finished = os.clock() - begin >= talk + step.seconds
		elseif step.kind == "watch" then
			w.finished = true
		elseif step.kind == "wait" and latest >= S.Step then
			S.Step = latest
			step = w.chapter.steps[latest]
			w.step, w.finished = step, true
		end
		if w.finished then
			break
		end
		local done = S.rules.progress(w.done)
		if done ~= known then
			known, stuck, times = done, os.clock(), 0
		elseif S.cfg.help > 0 and os.clock() - stuck >= S.cfg.help + times * 6 then
			times += 1
			showWay(times)
		end
		-- Without words of its own the other system tells what to do.
		if step.kind ~= "wait" or step.text ~= "" then
			card(S.rules.card(step, S.rules.progress(w.done), w.left), step.hint)
		end
		-- Nobody hangs forever while the others are far away.
		for p, h in held do
			if #group > 1 and os.clock() - h.since > S.cfg.holdSeconds then
				p:SetAttribute("Strikes", math.max(0, S.cfg.strikes - 1))
				letGo(p)
			end
		end
		for _, row in w.chapter.scares do
			if not row.done and S.Step >= row.from and (row.till == 0 or S.Step <= row.till) then
				for _, p in free() do
					if near(p, spot(row.spot).Position, row.range) and not p:GetAttribute("Watching") then
						row.done = true
						task.spawn(scare, w.chapter, row, p)
						break
					end
				end
			end
		end
		task.wait(0.1)
	end
	work = nil
	if result ~= "done" then
		deaf()
	end
	clean()
	card("", "")
	if result == "done" then
		if step.wear ~= "" and S.outfit then
			for _, p in group do
				S.outfit:Wear(p, step.wear)
			end
		end
		-- Whoever finished a chapter has got away. Nobody is caught in the last picture.
		if S.Step == #w.chapter.steps then
			if S.stalker then
				S.stalker:Away()
			end
			for _, p in group do
				letGo(p)
			end
		end
		dress(w.chapter, true)
		say(step.after)
		if step.close ~= "" then
			scene(group, step.close, step.closeStage)
		end
		if step.goes ~= "" then
			-- Through a door, out of a lift: dark for a moment, then somewhere else.
			for _, p in group do
				S.net:Send(p, "story-blink", { seconds = 0.9 })
			end
			task.wait(0.45)
			put(group, step.goes)
		end
		S.Done:Fire(S.Chapter, S.Step)
	end
	return result
end

-- Things to read, spread over a chapter --------------------------------------
function S:Lay(chapter: any, index: number)
	for i, row in chapter.finds do
		local key = index .. "." .. i
		local model = S.models:Make(row.model, {})
		S.touch:Rest(model, place(row.spot))
		model.Name = "Find_" .. key
		model.Parent = folder
		local part = Instance.new("Part")
		part.Name = "Read_" .. row.spot
		part.Anchored, part.CanCollide, part.CanQuery, part.CanTouch = true, false, false, false
		part.Transparency, part.Size = 1, Vector3.one
		-- The button lies on the thing, wherever that came to rest.
		part.CFrame = model:GetPivot()
		-- Its spot knows how high the ground is, the thing itself does not.
		local mark = S.house:Part(row.spot)
		local high = mark and tonumber(mark:GetAttribute("Above")) or 0
		part:SetAttribute("Above", part.Position.Y - spot(row.spot).Position.Y + high)
		part.Parent = folder
		table.insert(S.shelf, part)
		table.insert(S.shelf, model)
		local read = S.zones:Prompt(part, "Read", function(p: Player)
			if not inGroup(p) then
				return
			end
			S.found[key] = true
			S.net:Send(p, "story-note", { title = row.title, text = row.text, mine = true, keep = false })
			S.save:Update(p, function(d: any)
				local story: any = d.story or {}
				d.story = story
				story.finds = story.finds or {}
				story.finds[key] = true
				return true
			end)
			S.Found:Fire(p, key, S.rules.progress(S.found), S.total)
		end, S.cfg.reach, 0)
		read.RequiresLineOfSight = false
		S.touch:Hold(read, model, part.Position)
	end
end
local function remember(index: number, more: ((any) -> ())?)
	for _, p in group do
		S.save:Update(p, function(d: any)
			local story: any = d.story or {}
			d.story = story
			story.at = index
			if more then
				more(story)
			end
			return true
		end)
	end
end
local function prepare(chapter: any, index: number)
	strip()
	S.house:Reset()
	S.house:Power(chapter.area, "", false)
	for _, word in chapter.on do
		S.house:Power(chapter.area, word, true)
	end
	for _, part in S.shelf do
		part:Destroy()
	end
	table.clear(S.shelf)
	for _, row in chapter.scares do
		row.done = nil
	end
	S:Lay(chapter, index)
	if S.stalker then
		S.stalker:Away()
	end
end
local function again(w: Work)
	S.Lost:Fire(S.Chapter, S.Step)
	if S.stalker then
		S.stalker:Away()
	end
	task.wait(1.2)
	S.loading:Cover(group, { title = S.cfg.lostTitle, text = S.cfg.lostText, model = w.chapter.model, seconds = 4 }, function()
		for _, p in group do
			letGo(p)
			p:SetAttribute("Strikes", 0)
		end
		put(group, back(w))
	end)
end
local function over()
	if S.air then
		S.air:Reset()
	end
	card("", "")
	clean()
	deaf()
	strip()
	work = nil
	if S.stalker then
		S.stalker:Prey(nil)
		S.stalker:Away()
	end
	for _, p in group do
		letGo(p)
		if S.outfit then
			S.outfit:Wear(p, "off")
		end
		p:SetAttribute("InStory", nil)
		p:SetAttribute("GoalAt", nil)
		p:SetAttribute("Told", nil)
		p:SetAttribute("Strikes", nil)
	end
	S.house:Reset()
end
local function win(seconds: number)
	local cfg = S.cfg.win
	local all = S.rules.progress(S.found) >= S.total and S.total > 0
	if cfg.sky ~= "" and S.air then
		S.air:Apply(cfg.sky)
	end
	if cfg.scene ~= "" then
		scene(group, cfg.scene, cfg.stage)
	end
	if cfg.secret ~= "" and all then
		if cfg.sky ~= "" and S.air then
			S.air:Reset()
		end
		scene(group, cfg.secret, cfg.secretStage)
	end
	remember(1, function(story)
		story.wins = (story.wins or 0) + 1
		story.best = math.min(story.best or 86400, math.floor(seconds))
	end)
	S.Won:Fire(table.clone(group), seconds, all)
	for _, p in group do
		S.net:Send(p, "story-end", {
			title = cfg.title,
			text = cfg.text,
			time = S.rules.clock(seconds),
			found = S.rules.progress(S.found),
			total = S.total,
			credits = cfg.credits,
		})
	end
	task.wait(cfg.seconds)
end
-- Begins the story for these players. A second group waits until it is over.
function S:Begin(list: { Player }, from: number?)
	if running or #list == 0 then
		return
	end
	running = true
	group = table.clone(list)
	table.clear(S.found)
	local reached: { number } = {}
	for _, p in group do
		local d = S.save:Get(p)
		table.insert(reached, if d and d.story and d.story.at then d.story.at else 1)
		p:SetAttribute("Strikes", 0)
		-- What somebody read in an earlier chapter counts, even days later.
		for key in if d and d.story and d.story.finds then d.story.finds else {} do
			S.found[key] = true
		end
	end
	local chapters = S.cfg.chapters
	local index = from or S.rules.first(reached, #chapters)
	local since = os.clock()
	while #group > 0 and index <= #chapters do
		local chapter = chapters[index]
		S.Chapter, S.Step = index, 1
		S.loading:Cover(group, { title = chapter.title, text = chapter.text, model = chapter.model, seconds = chapter.seconds }, function()
			prepare(chapter, index)
			for _, p in group do
				p:SetAttribute("InStory", index)
				letGo(p)
				p:SetAttribute("Strikes", 0)
			end
			put(group, chapter.spot)
		end)
		remember(index)
		S.Opened:Fire(index, chapter.title)
		while S.Step <= #chapter.steps and #group > 0 do
			local w: Work = { step = chapter.steps[S.Step], chapter = chapter, done = {}, open = {}, finished = false, code = {}, left = nil, fresh = true }
			local result = play(w)
			while result == "again" do
				again(w)
				w.open, w.left = {}, nil
				result = play(w)
			end
			if result == "empty" then
				break
			end
			S.Step += 1
		end
		index += 1
	end
	if #group > 0 then
		win(os.clock() - since)
	end
	over()
	local leaving = group
	group, running = {}, false
	S.Chapter, S.Step = 0, 0
	if S.lobby then
		if #leaving > 0 then
			S.loading:Cover(leaving, { title = S.title, text = "", seconds = 2.5 }, function()
				S.lobby:Home(leaving)
			end)
		else
			S.lobby:Home({})
		end
	elseif #leaving > 0 then
		-- Without a lobby the story begins again for whoever is still there.
		task.defer(function()
			S:Begin(leaving, 1)
		end)
	end
end
function S:Running(): boolean
	return running
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.title = ctx.meta.title
	S.rules = ctx.shared["story/chapters"]
	S.feel = ctx.systems["fx/feel"]
	S.net = ctx.systems["core/net"]
	S.save = ctx.systems["core/save"]
	S.zones = ctx.systems["world/triggers"]
	S.touch = ctx.systems["world/touch"]
	S.house = ctx.systems["world/building"]
	S.models = ctx.systems["world/models"]
	S.loading = ctx.systems["ui/loading"]
	S.voice = ctx.systems["audio/voice"]
	S.scenes = ctx.systems["fx/scenes"]
	S.stalker = ctx.systems["npc/stalker"]
	S.lobby = ctx.systems["core/departures"]
	S.air = ctx.systems["world/atmosphere"]
	S.outfit = ctx.systems["player/outfit"]
	S.systems = ctx.systems
	S.dice = Random.new()
	S.Chapter, S.Step = 0, 0
	S.found, S.shelf = {}, {}
	S.total = 0
	for _, chapter in cfg.chapters do
		S.total += #chapter.finds
	end
	local signal = ctx.shared["core/signal"]
	for _, name in { "Line", "Scene", "Did", "Wrong", "Scared", "Began", "Done", "Opened", "Found", "Lost", "Freed", "Won", "Struck" } do
		S[name] = signal.new()
	end
	folder = Instance.new("Folder")
	folder.Name = "Story"
	folder.Parent = workspace
	S.net:Bind("story-code", { code = { kind = "string", max = 8 } }, function(p, data)
		local w = work
		if not w or w.step.kind ~= "code" or not inGroup(p) or not near(p, spot(w.step.at).Position, S.cfg.reach + 3) then
			return false
		end
		local want = ""
		for _, digit in w.code do
			want ..= tostring(digit)
		end
		if data.code == want then
			w.finished = true
			S.Did:Fire(p, w.step, 0, spot(w.step.at).Position)
			return true
		end
		S.Wrong:Fire(p, 0)
		if S.stalker then
			S.stalker:Noise(spot(w.step.at).Position, 60)
		end
		return false
	end)
	S.net:Bind("story-ready", {}, function(p)
		p:SetAttribute("Ready", true)
		return true
	end)
	Players.PlayerRemoving:Connect(function(p)
		local i = table.find(group, p)
		if held[p] then
			letGo(p)
		end
		if i then
			table.remove(group, i)
			if #group > 0 and #free() == 0 then
				lost = true
			end
		end
	end)
	-- Whoever falls or resets wakes up where the group is.
	local function watch(p: Player)
		p.CharacterAdded:Connect(function(character)
			character:WaitForChild("HumanoidRootPart", 10)
			task.wait(0.2)
			local w = work
			if inGroup(p) and w then
				put({ p }, back(w))
			end
		end)
	end
	Players.PlayerAdded:Connect(watch)
	for _, p in Players:GetPlayers() do
		watch(p)
	end
end
-- Where a player has to go next, the closest open place of the step.
function S:Goal(p: Player): Vector3?
	local w, root = work, rootOf(p)
	if not w or not root then
		return nil
	end
	local step = w.step
	if step.kind == "reach" or step.kind == "wait" then
		return if step.spots[1] then spot(step.spots[1]).Position else nil
	elseif step.kind == "hide" then
		local best, least = nil :: Vector3?, math.huge
		for _, h in S.house:Hides(w.chapter.area) do
			local far = (h.front - root.Position).Magnitude
			if far < least then
				best, least = h.front, far
			end
		end
		return best
	end
	local best, least = nil :: Vector3?, math.huge
	for i, part in w.open do
		-- The keypad only helps whoever has the digits.
		if i == 0 and S.rules.progress(w.done) < #step.spots then
			continue
		end
		local far = (part.Position - root.Position).Magnitude
		if far < least then
			best, least = part.Position, far
		end
	end
	return best
end
local function guide()
	local moved: { [Player]: number } = {}
	local last_, count = nil :: any, 0
	while true do
		task.wait(0.8)
		local w = work
		local now = os.clock()
		if w then
			local n = S.rules.progress(w.done)
			if w ~= last_ or n ~= count then
				last_, count = w, n
				table.clear(moved)
			end
		end
		for _, p in group do
			local goal = S:Goal(p)
			-- A step that waits for another system leaves the goal to it.
			if goal or not w or w.step.kind ~= "wait" then
				p:SetAttribute("GoalAt", goal)
			end
			moved[p] = moved[p] or now
			local root = rootOf(p)
			local show = goal ~= nil and root ~= nil and w ~= nil and w.step.guide >= 0 and now - moved[p] >= w.step.guide
			local way: { Vector3 }? = nil
			if show and goal and root then
				way = S.house:Way(root.Position, goal)
				if not way and S.house:At(root.Position) == nil then
					way = { goal }
				end
			end
			if way or p:GetAttribute("Guided") then
				p:SetAttribute("Guided", if way then true else nil)
				S.net:Send(p, "story-way", way or {})
			end
		end
	end
end
function S:Start()
	task.spawn(guide)
	local beast = S.stalker
	if beast then
		beast.Caught:Connect(function(p, name, n, at)
			if not inGroup(p) then
				return
			end
			local left = S.cfg.strikes - n
			S.Struck:Fire(p, n, left)
			task.spawn(function()
				if S.scenes and S.cfg.caughtScene ~= "" then
					S.scenes:Play(p, S.cfg.caughtScene, { name = name, at = at, text = S.cfg.strikeText[math.min(n, #S.cfg.strikeText)] or "" })
				end
				if left <= 0 then
					local root = rootOf(p)
					if root then
						hold(p, root)
					end
				end
			end)
		end)
		if S.scenes then
			-- It does not play the role and stand beside itself.
			beast.Dragged:Connect(function(p)
				S.net:Send(p, "cue", { name = "smash" })
			end)
		end
	end
	if S.cfg.fresh ~= "" then
		local part = S.house:Part(S.cfg.fresh)
		if part then
			S.zones:Prompt(part, S.cfg.freshText, function(p: Player)
				S.save:Update(p, function(d: any)
					local story: any = d.story or {}
					d.story = story
					story.at = 1
					return true
				end)
				S.net:Send(p, "notice", { text = S.cfg.freshDone, style = "info" })
			end, 9, 0.8).RequiresLineOfSight = false
		end
	end
	if S.lobby then
		S.lobby.Left:Connect(function(list)
			S:Begin(list)
		end)
		return
	end
	-- Without a lobby it begins with whoever has pressed play.
	while true do
		task.wait(0.5)
		if not running then
			local list = {}
			for _, p in Players:GetPlayers() do
				if rootOf(p) and S.save:Get(p) and p:GetAttribute("Ready") then
					table.insert(list, p)
				end
			end
			if #list > 0 then
				S:Begin(list)
			end
		end
	end
end
return S
