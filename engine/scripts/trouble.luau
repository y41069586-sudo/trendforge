--!strict
--[[
	What happens to a game when players do what no plan foresees (Lune):

	  lune run scripts/trouble.luau <game.rbxlx> <result.json> <case>

	Every case begins with a fresh server. It tells what happened, not whether that
	is good: src/trouble.ts reads it. The world is the rebuilt server and not Roblox,
	so nobody falls or is hit by physics here, falling out is put there by hand.
]]
local fs = require("@lune/fs")
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local r = emulator.roblox
local V = r.Vector3
local which = process.args[3]

math.randomseed(7)
local world = emulator.open(process.args[1], true)
world.internal.env.print = function() end
world.begin(nil)
world.boot()
local players = world.players
local root = world.game:GetService("ReplicatedStorage"):FindFirstChild("Trendforge")
local spawn = world.workspace:FindFirstChildWhichIsA("SpawnLocation", true)
local start = if spawn then spawn.Position + V.new(0, 3, 0) else V.new(0, 5, 0)

local out: any = { case = which, notes = {}, silent = {}, used = 0 }
local client: any = nil
local function join(back: number?): any
	local p = world.join(r.CFrame.new(start), back)
	if not client then
		client = require("./client").attach(world, p, true)
		world.run(0.5)
		client.click("PLAY")
		client.settle()
	end
	return p
end
local function words(): { [string]: boolean }
	local seen = {}
	if client then
		for _, rect in client.rects(1280, 720, true) do
			if rect.text and rect.text ~= "" then
				-- A clock that goes on is no news.
				seen[(tostring(rect.text):sub(1, 90):gsub("%d+", "#"))] = true
			end
		end
	end
	return seen
end
local function fresh(before: { [string]: boolean }): { string }
	local list = {}
	for text in words() do
		if not before[text] and #list < 8 then
			table.insert(list, text)
		end
	end
	table.sort(list)
	return list
end
local function alive(p: any): boolean
	local h = p.Character and p.Character.Parent and p.Character:FindFirstChildOfClass("Humanoid")
	return h ~= nil and h ~= false and h.Health > 0
end
local function at(p: any): { number }?
	local body = p.Character and p.Character.PrimaryPart
	if not body then
		return nil
	end
	return { math.round(body.Position.X), math.round(body.Position.Y), math.round(body.Position.Z) }
end
local function attributes(p: any): { [string]: any }
	return p:GetAttributes()
end
-- What was known about a player and is not known any more.
local function forgotten(p: any, before: { [string]: any }): { string }
	local list, now = {}, attributes(p)
	for key, value in before do
		if now[key] == nil then
			table.insert(list, `{key} was {tostring(value):sub(1, 40)}`)
		end
	end
	table.sort(list)
	return list
end
local wait_ = (players.RespawnTime or 5) + 1
-- After a death: how long until there is a body again, and what the screen says meanwhile.
local function after(p: any, before: { [string]: boolean }): any
	local told, heard = nil, #client.sounds
	for second = 1, 60 do
		world.run(1)
		if second == 2 then
			told = fresh(before)
		end
		if alive(p) then
			world.run(2)
			return { back = second, at = at(p), told = told, sounds = #client.sounds - heard }
		end
	end
	return { told = told, later = fresh(before), sounds = #client.sounds - heard }
end
local function prompts(): { any }
	local list, kinds = {}, {}
	for _, node in world.workspace:GetDescendants() do
		if node:IsA("ProximityPrompt") and node.Enabled and node.Parent and node.Parent:IsA("BasePart") then
			-- Forty equal shelves are one kind of thing.
			local kind = `{node.ActionText}|{node.ObjectText}|{(node.Parent.Name:gsub("%d+", ""))}`
			if not kinds[kind] and #list < 24 then
				kinds[kind] = true
				table.insert(list, node)
			end
		end
	end
	return list
end
local function called(node: any): string
	local names = {}
	while node and node ~= world.workspace do
		table.insert(names, 1, node.Name)
		node = node.Parent
	end
	return table.concat(names, "/")
end
-- Everything a player could notice, as one long list of facts.
local function picture(p: any): { [any]: any }
	local s: { [any]: any } = {}
	local function note(node: any)
		for key, value in node:GetAttributes() do
			s[`{tostring(node)}@{key}`] = value
		end
	end
	note(root)
	note(p)
	local h = p.Character and p.Character:FindFirstChildOfClass("Humanoid")
	if h then
		s.speed, s.health = h.WalkSpeed, h.Health
	end
	local parts = 0
	for _, node in world.workspace:GetDescendants() do
		if node:IsA("BasePart") and not node:IsA("Terrain") and not node:IsDescendantOf(p.Character) then
			parts += 1
			s[node] = `{node.CFrame}{node.Transparency}{node.Color}{node.Material}`
		elseif node:IsA("Light") or node:IsA("ParticleEmitter") or node:IsA("Highlight") then
			s[node] = tostring(node.Enabled)
		elseif node:IsA("ProximityPrompt") then
			s[node] = `{node.Enabled}{node.ActionText}{node.ObjectText}`
		end
	end
	s.parts = parts
	return s
end
local function changes(a: { [any]: any }, b: { [any]: any }): { [any]: boolean }
	local list = {}
	for key, value in b do
		if a[key] ~= value then
			list[key] = true
		end
	end
	for key in a do
		if b[key] == nil then
			list[key] = true
		end
	end
	return list
end

local cases: { [string]: () -> () } = {}
function cases.dies()
	local ann = join()
	world.run(15)
	local known, seen = attributes(ann), words()
	ann.Character:FindFirstChildOfClass("Humanoid").Health = 0
	out.Ann = after(ann, seen)
	out.lost = forgotten(ann, known)
	-- A second time, right after coming back, is where state of the first life shows.
	if alive(ann) then
		seen = words()
		ann.Character:FindFirstChildOfClass("Humanoid").Health = 0
		out.again = after(ann, seen)
	end
end
function cases.falls()
	local ann = join()
	world.run(15)
	local seen = words()
	world.fall(ann)
	out.Ann = after(ann, seen)
end
function cases.together()
	local ann, bob = join(), join()
	world.run(15)
	local seen = words()
	for _, p in { ann, bob } do
		p.Character:FindFirstChildOfClass("Humanoid").Health = 0
	end
	out.Ann = after(ann, seen)
	out.Bob = after(bob, seen)
end
function cases.late()
	local ann = join()
	world.run(75)
	local bob = join()
	world.run(5)
	out.body = alive(bob)
	out.at = at(bob)
	-- What the first one knows about their goal and the newcomer does not.
	local missing = {}
	for _, key in { "Objective", "Focus", "GoalAt" } do
		if ann:GetAttribute(key) ~= nil and ann:GetAttribute(key) ~= "" and bob:GetAttribute(key) == nil then
			table.insert(missing, key)
		end
	end
	out.missing = missing
	world.run(30)
	out.stands = alive(bob)
end
function cases.leaves()
	local ann, bob = join(), join()
	world.run(10)
	-- One goes in the middle of holding something, the other plays on.
	local prompt = prompts()[1]
	if prompt then
		world.move(bob, prompt.Parent.Position + V.new(2, 1, 0))
		world.run(0.2)
		prompt.PromptButtonHoldBegan.fire(bob)
		out.held = called(prompt.Parent)
	end
	local common = attributes(bob)
	world.leave(bob)
	world.run(20)
	out.staysAlive = alive(ann)
	-- Then nobody is there for a while, and the same person comes back.
	local id, known = ann.UserId, attributes(ann)
	for key in known do
		-- What only the screen of the first one wrote is not kept by a server.
		if common[key] == nil then
			known[key] = nil
		end
	end
	world.leave(ann)
	world.run(30)
	local back = world.join(r.CFrame.new(start), id)
	world.run(10)
	out.body = alive(back)
	out.lost = forgotten(back, known)
end
function cases.uses()
	local ann = join()
	world.run(12)
	for _, prompt in prompts() do
		local part = prompt.Parent
		if #world.errors > 0 or not part or not part.Parent or not prompt.Enabled then
			continue
		end
		if not alive(ann) then
			world.run(wait_)
			if not alive(ann) then
				break
			end
		end
		local stand = part.Position + V.new(2, 1, 0)
		world.move(ann, stand)
		world.run(1)
		-- Whatever moves by itself moves without a hand too, so it is measured first.
		local a = picture(ann)
		world.run(1.2)
		local b, seen, heard = picture(ann), words(), #client.sounds
		local idle = changes(a, b)
		-- Letting go too early may do nothing, but it may not break anything.
		if prompt.HoldDuration > 0 then
			prompt.PromptButtonHoldBegan.fire(ann)
			world.run(prompt.HoldDuration * 0.4)
			prompt.PromptButtonHoldEnded.fire(ann)
			world.run(0.2)
			b, seen, heard = picture(ann), words(), #client.sounds
		end
		if (ann.Character.PrimaryPart.Position - part.Position).Magnitude > prompt.MaxActivationDistance then
			world.move(ann, stand)
		end
		local text = `{called(part)} ("{prompt.ActionText}")`
		if world.use(ann, part) then
			world.run(1.2)
			out.used += 1
			local shown, more = false, #fresh(seen) > 0
			for key in changes(b, picture(ann)) do
				shown = shown or not idle[key]
			end
			local sound = #client.sounds > heard
			if not shown and not more and not sound then
				table.insert(out.silent, text)
			elseif not sound then
				out.mute = out.mute or {}
				table.insert(out.mute, text)
			end
		end
	end
end
local ok, err = pcall(cases[which])
if not ok then
	table.insert(out.notes, tostring(err):sub(1, 600))
end
out.errors, out.warnings = {}, {}
for i, text in world.errors do
	if i <= 6 then
		table.insert(out.errors, tostring(text):sub(1, 700))
	end
end
for i, text in world.warnings do
	if i <= 6 then
		table.insert(out.warnings, tostring(text):sub(1, 300))
	end
end
fs.writeFile(process.args[2], serde.encode("json", out))
