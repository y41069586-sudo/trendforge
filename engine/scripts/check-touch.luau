--!strict
-- Lays out every step of a written story one after the other and looks at all
-- things and buttons while the game runs. Args: place, optional "list".
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local world = emulator.open(process.args[1])
local r = emulator.roblox
local list = table.find(process.args, "list") ~= nil
world.boot()
assert(#world.errors == 0, tostring(world.errors[1]))
world.enter({ world.join(world.workspace:FindFirstChild("SpawnLocation").CFrame + r.Vector3.new(0, 3, 0)) })
world.run(1)
assert(#world.errors == 0, tostring(world.errors[1]))
local touch = require("./touching")(world, r)
if list then
	local real = touch.button
	touch.button = function(prompt: any, name: string)
		real(prompt, name)
		local holder = prompt:FindFirstChild("Thing")
		local on = holder and holder.Value
		local of = prompt:GetAttribute("What")
		print(`{prompt.ActionText} / {prompt.ObjectText} -> {if on then on.Name else "?"} {of or ""} at {prompt:GetAttribute("At")}`)
	end
end
touch.all("at the start")
local story = world.system("story/chapters")
local steps = 0
if story then
	local config = world.require(world.game:GetService("ReplicatedStorage"):FindFirstChild("Trendforge"):FindFirstChild("Config"))
	local folder = world.workspace:FindFirstChild("Story")
	local before: { [any]: boolean } = {}
	for _, child in folder:GetChildren() do
		before[child] = true
	end
	for c, chapter in config.systems["story/chapters"].chapters do
		story:Lay(chapter, c)
		world.run(0.1)
		touch.all(`in chapter {c}`)
		for _, child in folder:GetChildren() do
			if not before[child] and child:IsA("Model") then
				touch.thing(child, `{child.Name} in chapter {c}`)
			end
			if not before[child] then
				child:Destroy()
			end
		end
		for i, step in chapter.steps do
			if not table.find({ "use", "gather", "code", "choose" }, step.kind) then
				continue
			end
			steps += 1
			story.Step = i
			-- As the group finds it, and as it looks once everything is done.
			for _, all in { false, true } do
				local done = {}
				for k in if all then step.spots else {} do
					done[k] = true
				end
				if all and (step.placed == "" or step.kind == "code") then
					continue
				end
				story:Prepare({ step = step, chapter = chapter, done = done, open = {}, finished = false, code = {}, left = nil, fresh = false })
				world.run(0.1)
				assert(#world.errors == 0, tostring(world.errors[1]))
				for _, child in folder:GetChildren() do
					if before[child] or child.Name:sub(1, 5) == "Prop_" then
						if not before[child] then
							touch.thing(child, `{child.Name} in chapter {c}, step {i}`)
						end
						continue
					end
					if child:IsA("Model") then
						touch.thing(child, `{child.Name:gsub("^Story_", "")} in chapter {c}, step {i}`)
					end
					local prompt = child:FindFirstChildWhichIsA("ProximityPrompt", true)
					if prompt then
						touch.button(prompt, if step.thing ~= "" then step.thing else child.Name)
					end
				end
				for _, child in folder:GetChildren() do
					if not before[child] and child.Name:sub(1, 5) ~= "Prop_" then
						child:Destroy()
					end
				end
			end
		end
	end
end
print("RISEBRICK_TOUCH " .. serde.encode("json", {
	buttons = touch.buttons, things = touch.seen, steps = steps,
	widestGap = math.round(touch.gap * 100) / 100, farthestButton = math.round(touch.reach * 100) / 100,
}))
if #touch.findings > 0 then
	error(`{#touch.findings} things or buttons are not where they belong:\n- {table.concat(touch.findings, "\n- ")}`, 0)
end
