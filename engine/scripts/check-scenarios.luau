--!strict
-- Plays authored scenarios against the running server of an exported game.
-- Every scenario runs in a fresh world. With the covered module switched off it
-- must fail, otherwise it proves nothing about that module.
local fs = require("@lune/fs")
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local r = emulator.roblox
local Vector3 = r.Vector3
local rooms = (serde.decode("json", fs.readFile(process.args[3])).world or { rooms = {} } :: any).rooms
local scenarios = serde.decode("json", fs.readFile(process.args[2]))

local function play(s: any, without: string?): (boolean, string)
	-- Luck decides in many games how long a scene is. With the same luck every
	-- time a scenario says the same today and tomorrow, with and without its part.
	math.randomseed(7)
	local world = emulator.open(process.args[1])
	if without then
		world.disable(without)
	end
	world.boot()
	local root = world.game:GetService("ReplicatedStorage"):FindFirstChild("Trendforge")
	local map = world.workspace:FindFirstChild("Map")
	local spawn = world.workspace:FindFirstChild("SpawnLocation").Position + Vector3.new(0, 3, 0)
	local people: { [string]: any } = {}
	local memory: { [string]: any } = {}
	local function part(name: string): any
		local node = world.workspace
		local start = if map and not name:match("^Workspace/") then map else world.workspace
		node = start
		for piece in name:gsub("^Workspace/", ""):gmatch("[^/]+") do
			local role, who = piece:match("^(%l+)@(.+)$")
			if role then
				-- Areas by role, so a scenario fits on every map: sell@1, pen@Ann.
				local nth, found = tonumber(who), nil
				for _, room in rooms do
					if room.area and room.area.role == role and not found then
						if nth then
							nth -= 1
							found = if nth == 0 then room.id else nil
						elseif world.system("economy/collection"):Owner(room.id) == people[who] then
							found = room.id
						end
					end
				end
				piece = assert(found, "There is no " .. piece)
			elseif people[piece] then
				node = people[piece].Character
				continue
			else
				-- Code names what belongs to somebody after them: Catch_Ann.
				local before, owner = piece:match("^(.+_)([^_]+)$")
				if owner and people[owner] then
					piece = before .. people[owner].Name
				end
			end
			node = node and node:FindFirstChild(piece)
		end
		assert(node, "There is no " .. name .. " in the running game")
		if not node:IsA("BasePart") then
			node = node:FindFirstChild("Waypoint") or node:FindFirstChild("Floor") or node:FindFirstChildWhichIsA("BasePart", true)
		end
		return node
	end
	local function value(step: any): any
		local name = step.attribute
		if step.at then
			local p = part(step.at)
			if name == "Transparency" or name == "CanCollide" then
				return p[name]
			elseif name == "Height" then
				return p.Position.Y
			end
			return p:GetAttribute(name)
		elseif step.who then
			local p = assert(people[step.who], step.who .. " has not joined")
			local h = p.Character:FindFirstChildOfClass("Humanoid")
			if name == "Health" or name == "WalkSpeed" then
				return h[name]
			end
			return p:GetAttribute(name)
		end
		return root:GetAttribute(name)
	end
	for i, step in s.steps do
		local where = `{s.name}, step {i} ({step["do"]})`
		local ok, err = pcall(function()
			local p = step.who and people[step.who]
			local act = step["do"]
			if act == "join" then
				people[step.who] = world.join(r.CFrame.new(spawn))
			elseif act == "wait" then
				world.run(step.seconds or 1)
			elseif act == "expect" then
				local v = value(step)
				local key = (step.who or "") .. (step.at or "") .. step.attribute
				local want = step.value
				if step.op == "changed" then
					assert(memory[key] ~= nil or v ~= nil, "nothing was ever set")
					assert(v ~= memory[key], `{step.attribute} is still {v}`)
				elseif step.op == "remember" then
					memory[key] = v
				else
					local fine
					if step.op == "min" then
						fine = type(v) == "number" and v >= want
					elseif step.op == "max" then
						fine = type(v) == "number" and v <= want
					elseif step.op == "not" then
						fine = v ~= want
					else
						fine = v == want
					end
					assert(fine, `{step.attribute} is {v}, expected {step.op or "is"} {want}`)
				end
			else
				assert(p, tostring(step.who) .. " has not joined")
				if act == "leave" then
					world.leave(p)
					people[step.who] = nil
				elseif act == "give" then
					-- What a player normally earns first, so a scenario starts where it matters.
					local what = step.attribute
					if what == "Find" then
						local pens = world.system("economy/collection")
						assert(pens.cfg.kinds[step.value], "There is no kind " .. tostring(step.value))
						pens:Carry(p, { kind = step.value })
					elseif what == "Owned" then
						assert(world.system("economy/collection"):Add(p, { kind = step.value }), "The pen took nothing")
					elseif what == "Power" then
						assert(world.system("player/training"):Add(p, step.value), "Power was not given")
					else
						local money = world.system("economy/currency")
						money:Grant(p, what, step.value, function()
							return true
						end)
						assert((money:Balance(p, what) or 0) >= step.value, what .. " was not given")
					end
					world.run(0.1)
				elseif act == "hurt" then
					local h = p.Character:FindFirstChildOfClass("Humanoid")
					h.Health = math.max(0, h.Health - (step.value or 10))
				else
					local goal = part(step.at)
					if act == "go" then
						world.move(p, goal.Position + Vector3.new(0, goal.Size.Y / 2 + 3, 0))
						world.run(0.4)
					elseif act == "use" then
						world.move(p, goal.Position + Vector3.new(2, 1, 0))
						world.run(0.2)
						assert(world.use(p, goal), step.at .. " has no usable prompt")
					elseif act == "touch" then
						world.move(p, goal.Position)
						world.touch(goal, p)
					end
				end
			end
			assert(#world.errors == 0, tostring(world.errors[1]))
			assert(without or #world.warnings == 0, tostring(world.warnings[1]))
		end)
		if not ok then
			return false, where .. ": " .. tostring(err):gsub("^.-check%-scenarios:%d+: ", ""):sub(1, 300)
		end
	end
	return true, ""
end

local findings, passed, proven = {}, 0, 0
for _, s in scenarios do
	local ok, why = play(s)
	if not ok then
		table.insert(findings, why)
		continue
	end
	passed += 1
	if s.covers then
		if play(s, "custom/" .. s.covers) then
			table.insert(findings, `{s.name} also passes without {s.covers}, so it does not test it. Expect something only {s.covers} causes`)
		else
			proven += 1
		end
	end
end
if #findings > 0 then
	error(table.concat(findings, "\n"), 0)
end
print("RISEBRICK_SCENARIO " .. serde.encode("json", { scenariosPassed = passed, scenariosProven = proven }))
