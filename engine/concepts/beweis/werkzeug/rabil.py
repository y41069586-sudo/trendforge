import json,glob,os
S="/tmp/claude-0/s/641814690139/scratchpad/"
D=json.load(open(S+"r2abil.json")); M={m["name"]:m for a in D.values() for m in a["modules"]}
def rep(n,a,b):
    s=M[n]["source"]; assert s.count(a)==1,(n,s.count(a),a[:70]); M[n]["source"]=s.replace(a,b)
# soup goes from the pot to the guest where all can see it
R="RisingPots"
rep(R,'''				ready += S.plates
''','''				ready += S.plates
				ladle = j.part.Position
''')
rep(R,'''				S.feel:Cue("all", "open", { at = j.part.Position, text = text(7) })
				S.Done:Fire(v.rule.spot)
				ready += 1
''','''				S.feel:Cue("all", "open", { at = j.part.Position, text = text(7) })
				S.Done:Fire(v.rule.spot)
				ready += 1
				ladle = j.part.Position
''')
s=M[R]["source"]; i=s.index("local function clock()"); M[R]["source"]=s[:i]+"-- The pot the next plate comes from.\nlocal ladle: Vector3? = nil\nlocal FLIES = 0.9\n"+s[i:]
rep(R,'''		first.bowl = lay(S.things[1], first.at * CFrame.new(0.2, 3.5, -1.5), "Plate")
		S.feel:Cue("all", "coins", { at = first.at.Position + up * 4 })
		set(first, "eating")
''','''		local g, there_ = first, first.at * CFrame.new(0.2, 3.5, -1.5)
		local from = ladle
		if from then
			S.net:Send("all", "pots-serve", { from = from, to = there_.Position, seconds = FLIES })
		end
		set(g, "eating")
		local all = plates + math.floor(tonumber(S.root:GetAttribute("Portions")) or 0)
		task.delay(if from then FLIES else 0, function()
			if g.state == "eating" and not g.bowl then
				g.bowl = lay(S.things[1], there_, "Plate")
				S.feel:Cue("all", "coins", { at = there_.Position + up * 2.5, text = text(11, all) })
			end
		end)
''')
D["rising-pots"]["tune"]["say"]["value"].append("Guests full: %d")
V="PotView"
rep(V,"type Guest = { mark: BasePart, model","type Guest = { mark: BasePart, wish: Model?, model")
rep(V,"{ mark = mark, model = nil, name","{ mark = mark, wish = nil, model = nil, name")
rep(V,'''	local state = tostring(g.mark:GetAttribute("State") or "empty")
''','''	local state = tostring(g.mark:GetAttribute("State") or "empty")
	if state == "waiting" then
		-- Hungry: an empty bowl turns over the head.
		local wish = g.wish
		if not wish then
			wish = S.models:Make(S.plate, {}) :: Model
			(wish :: Model).Name = "Wish";
			(wish :: Model):ScaleTo(0.8);
			(wish :: Model).Parent = folder
			g.wish = wish
		end
		local t = clock() - num(g.mark, "Since");
		(wish :: Model):PivotTo(g.mark.CFrame * CFrame.new(0, 7.3 + math.sin(t * 2.2) * 0.14, 0) * CFrame.Angles(0.35, t * 0.6, 0))
	elseif g.wish then
		g.wish:Destroy()
		g.wish = nil
	end
''')
rep(V,'''	S.lid = cfg.things[2] or ""
''','''	S.lid = cfg.things[2] or ""
	S.plate = cfg.things[1]
''')
rep(V,'''			splash(data.at, 16, 0.6)
''','''			splash(data.at, 16, 0.6)
		elseif topic == "pots-serve" then
			local model = S.models:Make(S.plate, {}) :: Model
			model.Name = "Served"
			model:PivotTo(CFrame.new(data.from))
			model.Parent = folder
			table.insert(served, { model = model, from = data.from, to = data.to, at = os.clock(), long = data.seconds })
''')
rep(V,"local falls: { Fall } = {}\n","local falls: { Fall } = {}\nlocal served: { { model: Model, from: Vector3, to: Vector3, at: number, long: number } } = {}\n")
rep(V,'''	for i = #falls, 1, -1 do
''','''	for i = #served, 1, -1 do
		local f = served[i]
		local t = (os.clock() - f.at) / f.long
		if t >= 1 then
			f.model:Destroy()
			table.remove(served, i)
		else
			f.model:PivotTo(CFrame.new(f.from:Lerp(f.to, t) + Vector3.new(0, 4 * 3.2 * t * (1 - t), 0)))
		end
	end
	for i = #falls, 1, -1 do
''')
rep("OneMoreEvening",'''			if gone >= S.rules.PICK then
				tomorrow()
			end
''','''			if gone >= S.rules.PICK then
				-- Nobody chose: the first one comes, every evening brings something new.
				for _, pic in pictures do
					if not stands[pic.piece.id] then
						turn(pic)
						break
					end
				end
			end
''')
# the great moment shows the people, the choice shows the things
O="OneMoreEvening"
rep(O,'''	S.net:Send("all", "evening-shot", { at = S.middle, seconds = S.rules.SHOT })
''','''	-- The heads of everybody at the table, the camera finds a free view on them.
	local heads = {}
	for _, c in chairs do
		if c.seat.Occupant then
			table.insert(heads, c.at.Position + up * 4.6)
		end
	end
	if guest:GetAttribute("State") == "coming" and (guest.Position - S.middle).Magnitude < 11 then
		table.insert(heads, guest.Position + up * 6)
	end
	S.net:Send("all", "evening-shot", { heads = heads, seconds = S.rules.SHOT })
''')
rep(O,'''		pic.prompt.ObjectText = piece.name
''','''		-- The thing itself turns before the picture, the button names it.
		part:SetAttribute("Shows", piece.model)
		pic.prompt.ActionText = piece.name
		pic.prompt.ObjectText = piece.gives
''')
rep("EveningRules","spot: string, model: string }","spot: string, model: string, gives: string }")
rep("EveningRules",'model = part[4] or "" }','model = part[4] or "", gives = part[5] or "" }')
t=D["one-more-evening"]["tune"]
t["pieces"]["value"]=["Pot;Fourth pot;PlacePot;EveningPot;Green soup feeds two more","Bench;Warm bench;Bench;EveningBench;Two more guests fit in","Lamps;Round lamps;Lamps;EveningLamps;The windows fog up slower"]
t["pieces"]["says"]=t["pieces"]["says"].rstrip(".")+", and in a few words what is better afterwards"
t["say"]["value"][2]="Take this"; t["say"]["value"][6]="Pick by the door what you get for tomorrow"
W="EveningView"
rep(W,'''	S.net = ctx.systems["core/net"]
''','''	S.net = ctx.systems["core/net"]
	S.view = ctx.systems["camera/modes"]
''')
s=M[W]["source"]; a=s.index("local function out("); b=s.index("-- A new piece ---"); M[W]["source"]=s[:a]+'''type Sample = { mark: BasePart, model: Model, home: CFrame, scale: number, size: number }
local samples: { Sample } = {}
local function sample(mark: BasePart)
	local name = tostring(mark:GetAttribute("Shows") or "")
	if name == "" then
		return
	end
	local made = S.models:Make(name, {}) :: Model
	made.Name = "Sample" .. mark.Name
	local low, high = Vector3.one * 1e5, Vector3.one * -1e5
	for _, p in made:GetDescendants() do
		if p:IsA("BasePart") then
			p.Anchored = true
			p.CanCollide, p.CanTouch, p.CanQuery, p.CastShadow = false, false, false, false
			local half = p.Size.Magnitude / 2 * 0.7
			low = low:Min(p.Position - Vector3.one * half)
			high = high:Max(p.Position + Vector3.one * half)
		end
	end
	local size = high - low
	local scale = 2.4 / math.max(size.X, size.Y, size.Z, 0.1)
	made:ScaleTo(scale)
	made.Parent = folder
	table.insert(samples, { mark = mark, model = made, home = made:GetPivot():Inverse() * CFrame.new((low + high) / 2), scale = scale, size = -1 })
end
local function turning(dt: number)
	for _, s in samples do
		local want = if s.mark:GetAttribute("Lit") == true then 1 else 0
		local now = if s.size < 0 then want else s.size + (want - s.size) * math.min(1, dt * 7)
		if math.abs(now - want) < 0.01 then
			now = want
		end
		if now ~= s.size then
			s.size = now
			s.model:ScaleTo(s.scale * math.max(0.02, S.rules.ease(now)))
		end
		-- Away under the floor while nobody may choose.
		local place = if now > 0.02 then s.mark.CFrame * CFrame.new(0, 0.2 + math.sin(clock() * 2) * 0.08, 1.1) else s.mark.CFrame * CFrame.new(0, -40, 0)
		s.model:PivotTo(place * CFrame.Angles(0, clock() * 0.9, 0) * CFrame.new(-s.home.Position * s.scale * math.max(0.02, S.rules.ease(now))))
	end
end

'''+s[b:]
rep(W,"	view()\n","	turning(dt)\n")
rep(W,"			out(data.at, data.seconds)\n","			S.view:Show(data.heads, data.seconds)\n")
rep(W,'''				table.insert(lamps, lamp(part, 2.2))
''','''				table.insert(lamps, lamp(part, 2.2))
				sample(part)
''')
s=M[W]["source"]; i=s.index("local shot: {"); j=s.index("\n",i); M[W]["source"]=s[:i]+s[j+1:]
rep("EveningRules","-- The view slides out slowly and settles.","-- Grows slowly out of nothing and settles.")

# a surprise from the second evening on: a big fish jumps in and wants to be caught
rep(O,'''	guest:SetAttribute("Since", clock())
	guest:SetAttribute("State", "leaving")
	set("pick")
''','''	guest:SetAttribute("Since", clock())
	guest:SetAttribute("State", "leaving")
	set("pick")
''')
rep(O,'''local function call()
	set("bell")
''','''-- From the second evening on a big fish jumps in and wants to be caught.
local function away(state: string, to: Vector3)
	fish:SetAttribute("From", fish.Position)
	fish.CFrame = CFrame.new(to)
	fish:SetAttribute("Since", clock())
	fish:SetAttribute("State", state)
	grab.Enabled = false
	hopped = clock()
end
local function flee()
	leap = leap % #ways + 1
	away("loose", ways[leap])
end
local function caught(p: Player)
	if fish:GetAttribute("State") ~= "loose" then
		return
	end
	left -= 1
	if left > 0 then
		S.feel:Cue("all", "swing", { at = fish.Position, text = text(14, left) })
		flee()
		return
	end
	S.feel:Cue("all", "slam", { at = fish.Position, text = p.DisplayName .. "!" })
	S.Done:Fire(S.fish[1])
	away("pot", pot)
	lead(nil, nil)
end
local function swim(gone: number)
	local state = fish:GetAttribute("State")
	if state == "none" then
		if phase == "serve" and had2 ~= evening and evening >= S.fishy[1] and gone >= S.fishy[2] then
			had2, left = evening, S.fishy[3] + evening - S.fishy[1]
			fish.CFrame, came = CFrame.new(home2), clock()
			flee()
			S.feel:Cue("all", "alert", { at = ways[leap], text = text(13) })
		end
		return
	end
	local since2 = clock() - hopped
	if state == "loose" then
		grab.Enabled = since2 > S.rules.HOP
		lead(text(16), fish.Position)
		if phase ~= "serve" or clock() - came > S.fishy[4] then
			away("gone", home2)
			S.feel:Cue("all", "fall", { at = home2, text = text(17) })
			lead(nil, nil)
		elseif since2 > S.rules.REST then
			flee()
		end
	elseif since2 > S.rules.HOP + 0.2 then
		if state == "pot" then
			S.root:SetAttribute("Feast", (tonumber(S.root:GetAttribute("Feast")) or 0) + S.fishy[5])
			S.feel:Cue("all", "reward", { at = pot, text = text(15, S.fishy[5]) })
		end
		fish:SetAttribute("State", "none")
	end
end
local function call()
	set("bell")
''')
rep(O,'''local spoken = ""
''','''local spoken = ""
local fish: BasePart
local grab: ProximityPrompt
local ways: { Vector3 } = {}
local home2, pot = Vector3.zero, Vector3.zero
local left, leap, had2, hopped, came = 0, 0, 0, 0, 0
''')
rep(O,'''	local gone = now - since
	if phase == "serve" then
''','''	local gone = now - since
	swim(gone)
	if phase == "serve" then
''')
rep(O,'''	local shine = spot(S.glow)
''','''	home2 = enter.Position + up * 2
	local kettle = spot(S.fish[3])
	pot = if kettle then kettle.Position + up * 0.5 else home.Position + Vector3.new(0, 3, -8)
	for i, name in S.hops do
		local on = spot(name)
		if on or not own then
			table.insert(ways, (if on then on.Position else home.Position + Vector3.new(i * 7 - 21, 0, (i % 2) * 8 - 2)) + up * 0.7)
		end
	end
	if #ways == 0 then
		ways[1] = home.Position + up * 0.7
	end
	fish = mark("Fish", CFrame.new(home2))
	fish:SetAttribute("State", "none")
	grab = S.zones:Prompt(fish, text(18), caught, REACH, 0)
	grab.RequiresLineOfSight = false
	grab.Enabled = false
	local shine = spot(S.glow)
''')
rep(O,'''	S.wait = tonumber(cfg.bell[3]) or 25
''','''	S.wait = tonumber(cfg.bell[3]) or 25
	S.fish, S.hops, S.fishy = cfg.fish, cfg.hops, cfg.fishy
''')
rep("EveningRules",'''M.HURRY = 1.5
''','''M.HURRY = 1.5
-- One leap of the fish, and how long it lies there before the next one.
M.HOP = 0.7
M.REST = 5
''')
t["counts"]["value"].append("Feast")
t["fish"]={"value":["EveningFish","Door","PotB"],"says":"Model of the big fish that jumps in, spot it comes through, spot of the pot it lands in"}
t["hops"]={"value":["Start","BenchA","Bell","BenchB","Supper3"],"says":"Free spots on the floor it leaps between"}
t["fishy"]={"value":[2,75,3,45,6],"says":"First evening it comes, seconds into the evening, grabs it takes, seconds until it is gone, guests it feeds"}
t["say"]["value"]+=["A fish! Catch it!","Slippery! %d more","Fish soup for %d guests","Catch the fish","It got away","Grab"]
t["say"]["says"]=t["say"]["says"].rstrip(".")+", the fish jumps in, a grab that slipped, it is in the pot, goal fish, it got away, button at the fish"
D["one-more-evening"]["models"]["EveningFish"]=["egg|0,0.2,0|1.3,1.7,3.9|5f8ea3|SmoothPlastic","egg|0,-0.25,-0.1|1.05,1.05,3.4|dfe6de|SmoothPlastic","egg|0,0.2,-1.5|1.1,1.4,1.5|547f93|SmoothPlastic","ball|-0.5,0.5,-1.75|0.42,0.42,0.42|f4efe0|SmoothPlastic","ball|0.5,0.5,-1.75|0.42,0.42,0.42|f4efe0|SmoothPlastic","ball|-0.64,0.52,-1.84|0.2,0.24,0.2|1b2226|SmoothPlastic","ball|0.64,0.52,-1.84|0.2,0.24,0.2|1b2226|SmoothPlastic","egg|0,-0.05,-2.25|0.6,0.26,0.4|d98a7c|SmoothPlastic","egg|0,1.05,0.1|0.16,0.8,1.7|e08a3c|SmoothPlastic|-14,0,0","egg|-0.75,-0.1,-0.4|0.9,0.14,0.7|e08a3c|SmoothPlastic|0,30,24","egg|0.75,-0.1,-0.4|0.9,0.14,0.7|e08a3c|SmoothPlastic|0,-30,-24","egg|0,0.2,1.9|0.4,0.7,0.8|5f8ea3|SmoothPlastic","egg|0,0.75,2.5|0.18,1.5,0.75|e08a3c|SmoothPlastic|38,0,0","egg|0,-0.35,2.5|0.18,1.4,0.75|e08a3c|SmoothPlastic|-38,0,0","egg|-0.5,0.35,-0.95|0.2,0.95,0.3|3f6677|SmoothPlastic|0,-12,0","egg|0.5,0.35,-0.95|0.2,0.95,0.3|3f6677|SmoothPlastic|0,12,0"]
rep(W,'''-- A new piece ---''','''-- The fish that came in ------------------------------------------------------
local fish: BasePart
local slippery: Model? = nil
local function flop()
	local state = tostring(fish:GetAttribute("State") or "none")
	if state == "none" then
		if slippery then
			slippery:Destroy()
			slippery = nil
		end
		return
	end
	local body = slippery
	if not body then
		local made = S.models:Make(S.fish, {}) :: Model
		made.Name = "BigFish"
		for _, p in made:GetDescendants() do
			if p:IsA("BasePart") then
				p.Anchored = true
				p.CanCollide, p.CanTouch, p.CanQuery = false, false, false
			end
		end
		made.Parent = folder
		slippery, body = made, made
	end
	if not body then
		return
	end
	local from = (fish:GetAttribute("From") :: Vector3?) or fish.Position
	local since = clock() - num(fish, "Since")
	local t = math.clamp(since / S.rules.HOP, 0, 1)
	local way = fish.Position - from
	local high = if state == "loose" then 5 else 7
	local on = from:Lerp(fish.Position, t) + Vector3.new(0, high * 4 * t * (1 - t), 0)
	local turn = math.atan2(-way.X, -way.Z)
	if t < 1 then
		-- In the air nose first, up and down again.
		body:PivotTo(CFrame.new(on) * CFrame.Angles(0, turn, 0) * CFrame.Angles((0.5 - t) * 1.8, 0, math.sin(since * 30) * 0.3))
	else
		-- On the floor it lies on its side and beats with head and tail.
		local beat = math.max(0, math.sin(since * 9))
		local flat = CFrame.new(on + Vector3.new(0, beat * 0.9, 0)) * CFrame.Angles(0, turn + math.sin(since * 4.5) * 0.7, 0)
		body:PivotTo(flat * CFrame.Angles(math.sin(since * 9) * 0.35, 0, math.pi / 2))
	end
end
-- A new piece ---''')
rep(W,"	turning(dt)\n","	turning(dt)\n	flop()\n")
rep(W,'''	guest = folder:WaitForChild("Guest") :: BasePart
''','''	guest = folder:WaitForChild("Guest") :: BasePart
	fish = folder:WaitForChild("Fish") :: BasePart
''')
rep(W,'''	S.guest = cfg.guest[1]
''','''	S.guest, S.fish = cfg.guest[1], cfg.fish[1]
''')
sc=json.loads(json.dumps(next(x for x in D["one-more-evening"]["scenarios"] if x["name"]=="A turned picture stands in the room"))); sc["name"]="A fish jumps in and ends in the soup"
sc["steps"]+=[{"do":"wait","seconds":76}]+[y for _ in range(3) for y in ({"do":"wait","seconds":1},{"do":"use","who":"Ann","at":"Workspace/OneMoreEvening/Fish"})]+[{"do":"wait","seconds":1.4},{"do":"expect","attribute":"Feast","op":"is","value":6}]
D["one-more-evening"]["scenarios"].append(sc); print(len(D["one-more-evening"]["scenarios"]),len(sc["steps"]))
D["one-more-evening"]["systems"].append({"id":"camera/modes","config":{}})
json.dump(D,open(S+"r2new.json","w"),ensure_ascii=False)
# a spec to try it
sp=json.load(open(S+"old_r2e/spec.json")); kern=json.load(open("concepts/beweis/restaurant/kern/spec.json"))
K={c["name"]:c for c in kern["custom"]}
for c in sp["custom"]:
    if c["name"] in M: c["source"]=M[c["name"]]["source"]
    if c["name"] in K: c["source"]=K[c["name"]]["source"]
    f=c.get("config") or {}
    if "say" in f:
        if "Crooked" in f["say"]: f["say"]=K["BeatRules"]["config"]["say"]; f["portion"]=[1,3]
        elif "Lid down" in f["say"]: f["say"]=D["rising-pots"]["tune"]["say"]["value"]
        elif "Sit down" in f["say"]: f["say"]=t["say"]["value"]; f["counts"]=t["counts"]["value"]; f["fish"]=t["fish"]["value"]; f["hops"]=t["hops"]["value"]; f["fishy"]=t["fishy"]["value"]; f["pieces"]=["Pot;Fourth pot;PlacePot;SoupStoveGreen;Green soup feeds two more","Bench;Stove bench;Bench;StoveBench;Two more guests fit in","Lamps;Fisher lamps;Lamps;FisherLamps;The windows fog up slower"]
k={s["name"]:s for s in kern["scenarios"]}
sp["scenarios"]=[k["Every bag feeds a guest"] if s["name"]=="Three bags feed a guest" else s for s in sp["scenarios"]]
sp["world"]["site"]["models"]["EveningFish"]=D["one-more-evening"]["models"]["EveningFish"]
sp["scenarios"].append(D["one-more-evening"]["scenarios"][-1])
json.dump(sp,open(S+"r2try.json","w"))
