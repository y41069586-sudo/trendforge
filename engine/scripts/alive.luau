--!strict
--[[
	What somebody meets who enters the finished game and just stands there, and what
	is left of it for others. The other checks ask whether a game works, this one asks
	whether there is a world: does anything move without me, what is there to do from
	here, can I read it, do others see who I am, is the next server another one.

	  lune run scripts/alive.luau <game.rbxlx> [seed]

	Counts only. No replacement for a person: a hundred things that move can still be dull.
]]
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local clients = require("./client")
local world = emulator.open(process.args[1])
local r = emulator.roblox
local seed = tonumber(process.args[2]) or 1
math.randomseed(seed)
world.boot()
local spawn = world.workspace:FindFirstChild("SpawnLocation")
local p = world.join(spawn.CFrame + r.Vector3.new(0, 3, 0))
local client = clients.attach(world, p)
world.run(1)
world.enter({ p })
world.run(1)
client.click("PLAY")
client.settle()
local q = world.join(p.Character.PrimaryPart.CFrame + r.Vector3.new(4, 0, 0))
world.run(1)

local near, far = 60, 150
local function here(): any
	return p.Character.PrimaryPart.Position
end
local function ofPlayer(node: any): boolean
	return node:IsDescendantOf(p.Character) or node:IsDescendantOf(q.Character)
end
-- A cart is one thing and not its thirty boards.
local function thing(part: any): any
	local node, best = part.Parent, part
	while node and node ~= world.workspace do
		if node:IsA("Model") and node.Name ~= "Map" and not (node.Parent and node.Parent.Name == "Map") then
			best = node
		end
		node = node.Parent
	end
	return best
end
local function parts(within: number): { any }
	local out, me = {}, here()
	for _, part in world.workspace:GetDescendants() do
		if part:IsA("BasePart") and not ofPlayer(part) and part.Transparency < 0.95 and part.Size and part.Color and (part.Position - me).Magnitude < within then
			table.insert(out, part)
		end
	end
	return out
end

-- Colour of what is around, by the area one sees of it. Ground counts, but no single
-- plate counts for more than a house.
local function colours(list: { any }): any
	local whole, strong, light = 0, 0, 0
	local hues: { [number]: number } = {}
	for _, part in list do
		local s = part.Size
		local area = math.min(math.max(s.X * s.Y, s.X * s.Z, s.Y * s.Z), 400)
		local c = part.Color
		local high, low = math.max(c.R, c.G, c.B), math.min(c.R, c.G, c.B)
		local sat = if high > 0 then (high - low) / high else 0
		whole += area
		strong += area * sat
		light += area * high
		if sat > 0.35 and high > 0.35 then
			local d = high - low
			local h = if high == c.R then ((c.G - c.B) / d) % 6 elseif high == c.G then (c.B - c.R) / d + 2 else (c.R - c.G) / d + 4
			hues[math.floor(h * 2)] = (hues[math.floor(h * 2)] or 0) + area
		end
	end
	local many = 0
	for _, area in hues do
		many += if area > whole * 0.03 then 1 else 0
	end
	local share = math.max(whole, 1)
	return { strong = math.round(strong / share * 100) / 100, light = math.round(light / share * 100) / 100, hues = many }
end

-- Words one can read out in the world, and faces of the same word count once.
local function words(): { string }
	local seen_: { [string]: boolean }, out = {}, {}
	for _, root in { world.workspace, client.gui } do
		for _, gui in root:GetDescendants() do
			if (gui:IsA("BillboardGui") or gui:IsA("SurfaceGui")) and gui.Enabled then
				local on = gui.Adornee or gui.Parent
				while on and not on:IsA("BasePart") do
					on = on.Parent
				end
				if on and (on.Position - here()).Magnitude < far and not ofPlayer(on) then
					for _, label in gui:GetDescendants() do
						if label:IsA("TextLabel") and label.Visible and label.Text:match("%a") and not seen_[label.Text] then
							seen_[label.Text] = true
							table.insert(out, label.Text:sub(1, 40))
						end
					end
				end
			end
		end
	end
	return out
end

-- Things to do from here, each kind once.
local function doable(): { string }
	local out: { string }, known = {}, {} :: { [string]: boolean }
	for _, prompt in world.prompts do
		local part = prompt.Parent
		if part and prompt.Enabled and part:IsA("BasePart") and (part.Position - here()).Magnitude < near then
			local name = prompt.ActionText .. " " .. prompt.ObjectText
			if not known[name] then
				known[name] = true
				table.insert(out, name)
			end
		end
	end
	return out
end

local around = parts(far)
local before: { [any]: any } = {}
for _, part in around do
	before[part] = part.CFrame
end
local first = { doable = doable(), words = words(), colour = colours(around) }

-- They stand still for a minute. A world goes on without them, a film set waits.
local happened: { [string]: number } = {}
local sentBefore = #world.sent
local moved: { [any]: boolean } = {}
local function count(): number
	local n = 0
	for _ in moved do
		n += 1
	end
	return n
end
local early = 0
for step = 1, 60 do
	world.run(1)
	if step % 3 == 0 then
		for part, at in before do
			if part.Parent then
				local now = part.CFrame
				if (now.Position - at.Position).Magnitude > 0.3 or (now.LookVector - at.LookVector).Magnitude > 0.12 then
					local one = thing(part)
					if not moved[one] then
						moved[one] = true
					end
				end
			end
		end
		-- What came along meanwhile moves as well.
		for _, part in if step % 15 == 0 then parts(far) else {} do
			if not before[part] then
				moved[thing(part)] = true
			end
		end
	end
	if step == 12 then
		early = count()
	end
end
for i = sentBefore + 1, #world.sent do
	local topic = tostring(world.sent[i].args[1])
	happened[topic] = (happened[topic] or 0) + 1
end
local topics = {}
for topic, n in happened do
	table.insert(topics, { topic = topic, n = n })
end

-- What others get to see of somebody without any window.
local stats = p:FindFirstChild("leaderstats")
local shown = {}
for _, value in if stats then stats:GetChildren() else {} do
	table.insert(shown, value.Name)
end
local above = 0
for _, gui in p.Character:GetDescendants() do
	above += if gui:IsA("BillboardGui") then 1 else 0
end

-- Every place of this server, so that two servers can be held side by side.
local print_: { string } = {}
for _, part in world.workspace:GetDescendants() do
	if part:IsA("BasePart") and not ofPlayer(part) then
		local at = part.Position
		table.insert(print_, `{part.Name}|{math.round(at.X)}|{math.round(at.Y)}|{math.round(at.Z)}|{if part.Color then part.Color:ToHex() else ""}`)
	end
end

local names = {}
for one in moved do
	if #names < 24 then
		table.insert(names, one.Name)
	end
end
assert(#world.errors == 0, tostring(world.errors[1]))
print("RISEBRICK_ALIVE " .. serde.encode("json", {
	seed = seed,
	doable = first.doable,
	words = first.words,
	colour = first.colour,
	parts = #around,
	moving = early,
	moved = count(),
	movers = names,
	happened = topics,
	stats = shown,
	above = above,
	ownFigure = client.first ~= true,
	server = print_,
}))
