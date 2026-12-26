--!strict
-- Hears what happens in the game and tells the players it concerns to watch the
-- scene somebody wrote for it. Without such a scene nothing happens.
local Players = game:GetService("Players")
local S = {} :: any
local since: { [Player]: { [string]: number } } = {}

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["fx/scenes"]
	S.net = ctx.systems["core/net"]
	S.systems = ctx.systems
	S.Played = ctx.shared["core/signal"].new()
	Players.PlayerRemoving:Connect(function(p)
		since[p] = nil
	end)
end
-- Starts the scene with this name or for this event. Returns how long it goes.
function S:Play(target: Player | "all", name: string, more: any?): number
	local o = more or {}
	local scene = S.rules.choose(S.cfg.scenes, name, tostring(o.name or ""))
	if not scene then
		return 0
	end
	local seen = false
	for _, c in scene.cues do
		seen = seen or c.what == "see" or c.what == "eyes"
	end
	for _, p in if target == "all" then Players:GetPlayers() else { target :: Player } do
		local mine = since[p] or {}
		since[p] = mine
		local now = os.clock()
		if mine[scene.name] and now - mine[scene.name] < scene.every then
			continue
		end
		mine[scene.name] = now
		local foes = S.systems["npc/foes"]
		if seen and foes then
			-- Whoever watches cannot run away.
			foes:Spare(p, scene.seconds + 0.6)
		end
		S.net:Send(p, "scene", { scene = scene.name, name = o.name, at = o.at, model = o.model, coat = o.coat, text = o.text, odds = o.odds, stage = o.stage, scale = o.scale, strength = o.strength })
		S.Played:Fire(p, scene.name)
	end
	return scene.seconds
end
function S:Start()
	if #S.cfg.scenes == 0 then
		return
	end
	local function on(id: string, name: string, react: (...any) -> ())
		local system = S.systems[id]
		if system and system[name] then
			system[name]:Connect(react)
		end
	end
	local function foe(name: string): any
		for _, kind in S.systems["npc/foes"].cfg.kinds do
			if kind.name == name then
				return kind
			end
		end
		return {}
	end
	on("npc/foes", "Met", function(p, name, at)
		S:Play(p, "boss", { name = name, at = at, model = foe(name).model, scale = foe(name).scale, strength = 4 })
	end)
	on("npc/foes", "Raged", function(p, name, phase, at)
		S:Play(p, "angry", { name = name, at = at, model = foe(name).model, scale = foe(name).scale, strength = 1 + phase })
	end)
	on("npc/foes", "Defeated", function(p, name, at, coins, boss)
		if boss then
			S:Play(p, "beaten", { name = name, at = at - Vector3.new(0, 3, 0), model = foe(name).model, scale = foe(name).scale, text = `+{coins}`, strength = 5 })
		end
	end)
	on("npc/foes", "Opened", function(p, _, name)
		S:Play(p, "unlock", { name = name, strength = 3 })
	end)
	on("npc/giant", "Caught", function(p, name)
		S:Play(p, "caught", { name = name, strength = 2 })
	end)
	on("npc/hunter", "Caught", function(p, name)
		S:Play(p, "caught", { name = name, strength = 2 })
	end)
	on("player/levels", "Up", function(p, level, rank)
		S:Play(p, "level", { name = rank, text = tostring(level), strength = if level % 10 == 0 then 4 elseif level % 5 == 0 then 3 else 2 })
	end)
	on("player/rebirth", "Reborn", function(p, count)
		S:Play(p, "reborn", { text = tostring(count), strength = 4 })
	end)
	on("meta/badges", "Awarded", function(p, name)
		S:Play(p, "badge", { name = name, strength = 2 })
	end)
	on("world/areas", "Unlocked", function(p, id)
		S:Play(p, "unlock", { name = id, strength = 3 })
	end)
	on("economy/tycoon", "Claimed", function(p)
		S:Play(p, "claimed", { strength = 2 })
	end)
	on("world/checkpoints", "Finished", function(p, id)
		S:Play(p, "finish", { name = id, strength = 5 })
	end)
	on("world/secrets", "Found", function(p, name, at)
		S:Play(p, "secret", { name = name, at = at, strength = 3 })
	end)
	on("world/secrets", "Opened", function(p)
		S:Play(p, "chest", { strength = 3 })
	end)
	on("monetization/products", "Credited", function(p, key)
		S:Play(p, "bought", { name = key, strength = 3 })
	end)
	on("core/events", "Began", function(event)
		S:Play("all", "event", { name = event.name, strength = 4 })
	end)
	on("story/objectives", "Changed", function(_, done)
		S:Play("all", "goal", { strength = if done then 5 else 3 })
	end)
	local root = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge")
	root:GetAttributeChangedSignal("RoundState"):Connect(function()
		local state = root:GetAttribute("RoundState")
		if state == "Won" or state == "Lost" then
			S:Play("all", state:lower(), { strength = if state == "Won" then 5 else 2 })
		end
	end)
	local function joined(p: Player)
		-- The world has to be there before anybody looks at it.
		if not p.Character then
			p.CharacterAdded:Wait()
		end
		task.wait(1.5)
		if p.Parent then
			S:Play(p, "join", { name = p.DisplayName, strength = 3 })
		end
	end
	Players.PlayerAdded:Connect(joined)
	for _, p in Players:GetPlayers() do
		task.spawn(joined, p)
	end
end
return S
