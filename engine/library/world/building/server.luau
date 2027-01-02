--!strict
-- Runs buildings with a floor plan: opens and shuts doors, switches lamps, lets
-- players hide, and answers where one can walk and who sees whom.
local TweenService = game:GetService("TweenService")
local S = {} :: any
type Leaf = { part: BasePart, shut: CFrame, open: CFrame }
type Door = { id: string, mark: BasePart, kind: string, plan: any, leaves: { Leaf }, open: boolean, locked: string, prompt: ProximityPrompt?, quiet: number }
type House = { id: string, model: Model, plan: any, y: number, lamps: { any } }
local houses: { [string]: House } = {}
local doors: { [string]: Door } = {}
local spots: { [string]: BasePart } = {}
local hides: { any } = {}

function S:Spot(name: string): CFrame?
	local part = spots[name]
	return part and part.CFrame or nil
end
function S:Part(name: string): BasePart?
	return spots[name]
end
-- The building somebody or something is in.
function S:At(at: Vector3): House?
	for _, h in houses do
		local p = h.plan
		if at.X > p.x and at.X < p.x + p.w * 2 and at.Z > p.z and at.Z < p.z + p.h * 2 and at.Y > h.y - 6 and at.Y < h.y + 40 then
			return h
		end
	end
	return nil
end
function S:Way(from: Vector3, to: Vector3): { Vector3 }?
	local h = S:At(from)
	if not h or S:At(to) ~= h then
		return nil
	end
	local way = S.rules.way(h.plan, from.X, from.Z, to.X, to.Z)
	if not way then
		return nil
	end
	local out = {}
	for _, v in way do
		table.insert(out, Vector3.new(v.x, h.y, v.z))
	end
	return out
end
function S:Sees(from: Vector3, to: Vector3): boolean
	local h = S:At(from)
	return h ~= nil and S:At(to) == h and S.rules.sees(h.plan, from.X, from.Z, to.X, to.Z)
end
function S:Clear(from: Vector3, to: Vector3): boolean
	local h = S:At(from)
	return h ~= nil and S:At(to) == h and S.rules.clear(h.plan, from.X, from.Z, to.X, to.Z)
end
function S:Free(at: Vector3): Vector3
	local h = S:At(at)
	if not h then
		return at
	end
	local x, z = S.rules.middle(h.plan, S.rules.free(h.plan, at.X, at.Z))
	return Vector3.new(x, h.y, z)
end
-- A place to walk to, at least `near` and at most `far` studs from another one.
function S:Somewhere(at: Vector3, near: number, far: number): Vector3?
	local h = S:At(at)
	if not h then
		return nil
	end
	for _ = 1, 24 do
		local c, r = S.dice:NextInteger(1, h.plan.w), S.dice:NextInteger(1, h.plan.h)
		if h.plan.floor[r][c] == "." and not h.plan.under[r * 1000 + c] then
			local x, z = S.rules.middle(h.plan, c, r)
			local d = math.sqrt((x - at.X) ^ 2 + (z - at.Z) ^ 2)
			if d >= near and d <= far and S.rules.way(h.plan, at.X, at.Z, x, z) then
				return Vector3.new(x, h.y, z)
			end
		end
	end
	return nil
end

-- Doors ----------------------------------------------------------------------
-- The button stays at the handle, also when the door stands open.
local function grip(d: Door)
	local sum, n = Vector3.zero, 0
	for _, leaf in d.leaves do
		if leaf.part.Name:find("_L1_Handle", 1, true) or not d.open and leaf.part.Name:find("_Handle", 1, true) then
			sum += (if d.open then leaf.open else leaf.shut).Position
			n += 1
		end
	end
	if n > 0 and d.prompt then
		d.prompt:SetAttribute("At", d.mark.CFrame:PointToObjectSpace(sum / n))
	end
end
local function move(d: Door, open: boolean, seconds: number)
	-- By hand the handle goes down first, whoever slams a door does not care.
	local gentle = d.kind == "door" and seconds > 0.4
	for _, leaf in d.leaves do
		if gentle and leaf.part.Name:find("_Handle", 1, true) then
			local now = if open then leaf.shut else leaf.open
			local side = now:VectorToWorldSpace(leaf.shut:VectorToObjectSpace(if d.mark:GetAttribute("Along") == "x" then Vector3.xAxis else Vector3.zAxis))
			local hub = now.Position + side * 0.4
			local down = CFrame.new(hub) * CFrame.fromAxisAngle(side:Cross(Vector3.yAxis), math.rad(38)) * CFrame.new(-hub) * now
			TweenService:Create(leaf.part, TweenInfo.new(0.12), { CFrame = down }):Play()
		end
		leaf.part.CanCollide = not open
		TweenService:Create(leaf.part, TweenInfo.new(seconds, Enum.EasingStyle.Quad, Enum.EasingDirection.Out, 0, false, if gentle then 0.13 else 0), {
			CFrame = if open then leaf.open else leaf.shut,
		}):Play()
	end
end
local function set(d: Door, open: boolean, seconds: number)
	if d.open == open then
		return
	end
	d.open = open
	d.plan.by[d.id].open = open or d.locked == ""
	if d.prompt then
		d.prompt.ActionText = if open then "Close" else "Open"
		d.prompt.Enabled = false
		-- Nobody grabs a handle that is on its way.
		task.delay(seconds + 0.15, function()
			if d.prompt and d.open == open then
				grip(d)
				d.prompt.Enabled = d.kind == "door" or d.kind == "double"
			end
		end)
	end
	move(d, open, seconds)
	S.net:Send("all", "door", { at = d.mark.Position, open = open, kind = d.kind, quick = seconds < 0.3 })
	S.Moved:Fire(d.id, open, d.mark.Position, d.kind)
end
-- Opens a door for good or until somebody shuts it. Works on locked ones.
function S:Open(id: string, seconds: number?)
	local d = assert(doors[id], "No door " .. id)
	d.locked = ""
	set(d, true, seconds or 0.7)
	d.plan.by[id].open = true
end
-- Shuts a door, with a text it stays shut and says why.
function S:Shut(id: string, why: string?, seconds: number?)
	local d = assert(doors[id], "No door " .. id)
	d.locked = why or ""
	d.open = true
	set(d, false, seconds or 0.25)
	d.plan.by[id].open = d.locked == ""
end
function S:Unlock(id: string)
	local d = assert(doors[id], "No door " .. id)
	d.locked = ""
	d.plan.by[id].open = true
end
-- Whoever walks without hands of a player pushes doors open that are not locked.
function S:Push(at: Vector3)
	for _, d in doors do
		if not d.open and d.locked == "" and #d.leaves > 0 and ((d.mark.Position - at) * Vector3.new(1, 0, 1)).Magnitude < 5 then
			set(d, true, 0.45)
		end
	end
end
function S:Doors(): { [string]: Door }
	return doors
end
-- Everything as it was when the server started.
function S:Reset()
	for id, d in doors do
		local locked = d.mark:GetAttribute("Locked") :: string
		if locked ~= "" then
			S:Shut(id, locked, 0.1)
		else
			d.locked = ""
			set(d, false, 0.1)
			d.plan.by[id].open = true
		end
	end
	for id in houses do
		S:Power(id, "", true)
	end
end
local function leavesOf(model: Model, mark: BasePart, kind: string, id: string): { Leaf }
	local out: { Leaf } = {}
	local along = mark:GetAttribute("Along")
	local wide, high = mark:GetAttribute("Wide") :: number, mark:GetAttribute("High") :: number
	local side = if along == "x" then Vector3.xAxis else Vector3.zAxis
	local prefix = "Door_" .. id .. "_L"
	for _, part in model:GetChildren() do
		if not part:IsA("BasePart") or part.Name:sub(1, #prefix) ~= prefix then
			continue
		end
		local n = tonumber(part.Name:sub(#prefix + 1):match("^%d+")) or 1
		local shut = part.CFrame
		local open = shut
		if kind == "door" or kind == "double" then
			-- Each leaf turns around its outer edge.
			local edge = mark.Position + side * (if n == 1 then -1 else 1) * (wide / 2 - 0.35)
			local hinge = CFrame.new(edge.X, shut.Position.Y, edge.Z)
			local turn = (if n == 1 then 1 else -1) * (if along == "x" then 1 else -1)
			open = hinge * CFrame.Angles(0, math.rad(96 * turn), 0) * hinge:Inverse() * shut
		elseif kind == "lift" then
			open = shut + side * (if n == 1 then -1 else 1) * (wide / 2 - 0.4)
		elseif kind == "shutter" then
			open = shut + Vector3.new(0, high - 0.4 - (n - 1) * 0.05, 0)
		end
		table.insert(out, { part = part, shut = shut, open = open })
	end
	return out
end
local function register(h: House, mark: BasePart)
	local id, kind = mark:GetAttribute("Door") :: string, mark:GetAttribute("Kind") :: string
	local d: Door = {
		id = id, mark = mark, kind = kind, plan = h.plan, leaves = leavesOf(h.model, mark, kind, id),
		open = false, locked = mark:GetAttribute("Locked") :: string, prompt = nil, quiet = 0,
	}
	doors[id] = d
	if #d.leaves == 0 then
		return
	end
	local hand = kind == "door" or kind == "double"
	local prompt = S.zones:Prompt(mark, if hand then "Open" else "Try", function(p: Player)
		if d.locked ~= "" then
			S.Refused:Fire(p, id, d.locked)
			return
		end
		if hand and os.clock() >= d.quiet then
			d.quiet = os.clock() + 0.5
			set(d, not d.open, 0.6)
			S.Used:Fire(p, id, mark.Position)
		end
	end, 8, 0)
	prompt.RequiresLineOfSight = false
	prompt.ObjectText = "Door"
	-- The handle moves by itself, the leaf must not shake as well.
	prompt:SetAttribute("Still", true)
	d.prompt = prompt
	grip(d)
end

-- Lamps ----------------------------------------------------------------------
local function lamp(l: any, on: boolean)
	l.light.Enabled = on
	l.part.Material = if on then Enum.Material.Neon else Enum.Material.Glass
	l.part.Color = if on then l.color else l.color:Lerp(Color3.new(0.05, 0.05, 0.06), 0.8)
end
-- Switches lamps of an area by their word, all of them without one.
function S:Power(area: string, word: string, on: boolean)
	local h = houses[area]
	for _, l in if h then h.lamps else {} do
		if word == "" or l.word == word or l.room == word then
			l.on = on
			lamp(l, on)
		end
	end
	S.Switched:Fire(area, word, on)
end
-- Lamps of a room, or around a place, go out and on again for a while.
function S:Flicker(area: string, seconds: number, at: Vector3?, reach: number?)
	local h = houses[area]
	local list = {}
	for _, l in if h then h.lamps else {} do
		if l.on and (not at or (l.part.Position - at).Magnitude < (reach or 40)) then
			table.insert(list, l)
		end
	end
	task.spawn(function()
		local till = os.clock() + seconds
		while os.clock() < till do
			for _, l in list do
				lamp(l, S.dice:NextNumber() > 0.5)
			end
			task.wait(0.07 + S.dice:NextNumber() * 0.12)
		end
		for _, l in list do
			lamp(l, l.on)
		end
	end)
end
function S:Lit(at: Vector3): boolean
	local h = S:At(at)
	for _, l in if h then h.lamps else {} do
		if l.on and (l.part.Position - at).Magnitude < 20 then
			return true
		end
	end
	return false
end

-- Hiding ---------------------------------------------------------------------
function S:Hides(area: string?): { any }
	local out = {}
	for _, h in hides do
		if not area or h.area == area then
			table.insert(out, h)
		end
	end
	return out
end
function S:House(id: string): House?
	return houses[id]
end

function S:Init(_: any, ctx: any)
	S.rules = ctx.shared["world/building"]
	S.zones = ctx.systems["world/triggers"]
	S.net = ctx.systems["core/net"]
	S.dice = Random.new()
	local signal = ctx.shared["core/signal"]
	S.Moved, S.Used, S.Refused, S.Switched = signal.new(), signal.new(), signal.new(), signal.new()
	local hiding = ctx.systems["world/hiding"]
	local map = workspace:WaitForChild("Map")
	for _, model in map:GetChildren() do
		if not model:IsA("Model") then
			continue
		end
		local text = model:FindFirstChild("Plan")
		local house: House? = nil
		if text and text:IsA("StringValue") then
			house = { id = model.Name, model = model, plan = S.rules.read(text.Value), y = text:GetAttribute("Y") :: number, lamps = {} }
			-- The plan counts from the middle of its area.
			local plan = (house :: House).plan
			plan.x += text:GetAttribute("X") :: number
			plan.z += text:GetAttribute("Z") :: number
			houses[model.Name] = house :: House
		end
		for _, part in model:GetChildren() do
			if not part:IsA("BasePart") then
				continue
			end
			local name = part.Name
			if name:sub(1, 5) == "Spot_" then
				spots[name:sub(6)] = part
			elseif house and part:GetAttribute("Door") then
				register(house, part)
			elseif house and part:GetAttribute("Power") then
				local light = part:FindFirstChildWhichIsA("Light")
				if light then
					table.insert(house.lamps, { part = part, light = light, color = part.Color, word = part:GetAttribute("Power"), room = part:GetAttribute("Room"), on = true })
				end
			elseif house and name:sub(1, 5) == "Hide_" and hiding then
				local id = name:sub(6)
				local inside, eye = model:FindFirstChild("HideIn_" .. id), model:FindFirstChild("HideEye_" .. id)
				if inside and eye then
					hiding:Register(part, inside :: BasePart, eye :: BasePart)
					table.insert(hides, { id = id, area = model.Name, front = part.Position, inside = (inside :: BasePart).Position })
				end
			end
		end
	end
end
return S
