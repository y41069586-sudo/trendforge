--!strict
-- Ropes to swing on, lines to slide down, ropes to climb, and ropes that tie
-- players or things together.
local Players = game:GetService("Players")
local S = {} :: any
type Rope = { key: string, kind: string, a: Vector3, b: Vector3, length: number, speed: number, grip: BasePart? }
local ropes: { [string]: Rope } = {}
local on: { [Player]: string } = {}
local tied: { [Player]: { to: Player, length: number } } = {}
--- A rope in the world: kind swing (hangs from a), zip (from a to b) or climb (from a down).
function S:Add(key: string, kind: string, a: Vector3, b: Vector3, length: number, speed: number)
	local rope: Rope = { key = key, kind = kind, a = a, b = b, length = length, speed = speed }
	ropes[key] = rope
	local folder = Instance.new("Folder")
	folder.Name = "Rope_" .. key
	folder.Parent = S.kit.folder
	local points = if kind == "zip" then { a, b } else { a, a - Vector3.new(0, length, 0) }
	local line = S.models.strand(points, S.cfg.thick, Color3.fromHex(S.cfg.color), Enum.Material.Fabric)
	line.Name = "Line"
	line.Parent = folder
	for _, part in line:GetDescendants() do
		if part:IsA("BasePart") then
			part.Anchored, part.CanCollide = true, false
		end
	end
	local grip = S.kit:Part("Grab_" .. key, Vector3.new(1.4, 1.4, 1.4), CFrame.new(if kind == "zip" then a - Vector3.new(0, 2.4, 0) else points[2] + Vector3.new(0, 1, 0)), Color3.fromHex(S.cfg.color), folder)
	grip.Shape = Enum.PartType.Ball
	grip.Transparency = 0.2
	rope.grip = grip
	S.zones:Prompt(grip, if kind == "climb" then S.cfg.climb else S.cfg.grab, function(p: Player)
		S:Grab(p, key)
	end, S.cfg.reach, 0)
end
function S:Grab(p: Player, key: string): boolean
	local rope, root = ropes[key], S.kit:Body(p)
	if not rope or not root or on[p] then
		return false
	end
	on[p] = key
	p:SetAttribute("Rope", key)
	S.motion:Play(p, "cheer")
	S.net:Send(p, "rope", { key = key, kind = rope.kind, a = rope.a, b = rope.b, length = rope.length, speed = rope.speed })
	S.Grabbed:Fire(p, key)
	return true
end
function S:LetGo(p: Player): boolean
	local key = on[p]
	if not key then
		return false
	end
	on[p] = nil
	p:SetAttribute("Rope", nil)
	S.motion:Stop(p)
	S.net:Send(p, "rope", { key = "" })
	S.Left:Fire(p, key)
	return true
end
--- Ties a player to another one, nil sets them free. Both feel the pull.
function S:Tie(p: Player, other: Player?, length: number?)
	tied[p] = if other then { to = other, length = length or S.cfg.chain } else nil
	p:SetAttribute("TiedTo", if other then other.UserId else nil)
	p:SetAttribute("TieLength", if other then length or S.cfg.chain else nil)
end
--- All in a row, each tied to the one before.
function S:Chain(players: { Player }, length: number?)
	for i, p in players do
		S:Tie(p, players[i - 1], length)
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/ropes"]
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.zones = ctx.systems["world/triggers"]
	S.motion = ctx.systems["player/motion"]
	S.models = ctx.shared["world/models"]
	S.Grabbed, S.Left = ctx.shared["core/signal"].new(), ctx.shared["core/signal"].new()
	S.net:Bind("letrope", {}, function(p: Player)
		return S:LetGo(p)
	end)
	Players.PlayerRemoving:Connect(function(p)
		on[p], tied[p] = nil, nil
		for q, one in table.clone(tied) do
			if one.to == p then
				S:Tie(q, nil)
			end
		end
		if cfg.together then
			task.defer(function()
				S:Chain(Players:GetPlayers())
			end)
		end
	end)
end
function S:Start()
	for _, r in S.cfg.ropes do
		local a = S.kit:Spot(r.from).Position + Vector3.new(0, r.high, 0)
		local b = if r.to ~= "" then S.kit:Spot(r.to).Position + Vector3.new(0, r.low, 0) else a - Vector3.new(0, r.length, 0)
		S:Add(r.key, r.kind, a, b, r.length, r.speed)
	end
	S.kit:Each(function(p: Player)
		p.CharacterAdded:Connect(function()
			S:LetGo(p)
		end)
		if S.cfg.together then
			S:Chain(Players:GetPlayers())
		end
	end)
end
return S
