--!strict
-- Puts every thing there for this player alone, with the one that is different.
local RunService = game:GetService("RunService")
local S = {} :: any
type Shown = { cfg: any, models: { Model }, change: string, at: CFrame }
local shown: { [string]: Shown } = {}
S.Changed = ""
local function build(one: Shown, change: string)
	if one.change == change and #one.models > 0 then
		return
	end
	for _, model in one.models do
		model:Destroy()
	end
	one.change, one.models = change, {}
	for _, at in S.rules.stand(change, one.at, 0) do
		local scale = one.cfg.scale * S.rules.scale(change)
		local model: Model = if change == "color"
			then S.models.rules.build(S.rules.dye(S.models.book[one.cfg.model], S.models.rules.tone(S.models.book[one.cfg.model]), one.cfg.color), { scale = scale })
			else S.models:Make(if change == "other" then one.cfg.other else one.cfg.model, { scale = scale })
		for _, part in model:GetDescendants() do
			if part:IsA("BasePart") then
				part.Anchored = true
				part.CanCollide = one.cfg.solid
			end
		end
		model:PivotTo(at)
		model.Name = one.cfg.key
		model.Parent = workspace
		table.insert(one.models, model)
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/anomalies"]
	S.models = ctx.systems["world/models"]
	S.style = ctx.systems["ui/style"]
	S.feel = ctx.systems["fx/feel"]
	local streak = 0
	ctx.systems["core/net"].Message:Connect(function(topic: string, d: any)
		if topic ~= "anomaly" then
			return
		end
		S.Changed = d.change
		for key, one in shown do
			build(one, if key == d.thing then d.change else "")
		end
		if S.feel and d.streak ~= streak then
			S.feel:Cue(if d.streak > streak then "step" else "deny")
		end
		streak = d.streak
	end)
end
function S:Start()
	task.spawn(function()
		local map = workspace:WaitForChild("Map")
		for _, cfg in S.cfg.things do
			local part, tries = map:FindFirstChild("Spot_" .. cfg.spot, true), 0
			while not part and tries < 100 do
				task.wait(0.3)
				part, tries = map:FindFirstChild("Spot_" .. cfg.spot, true), tries + 1
			end
			if part and part:IsA("BasePart") then
				local one: Shown = { cfg = cfg, models = {}, change = "", at = part.CFrame * CFrame.new(0, -3 + cfg.high, 0) * CFrame.Angles(0, math.rad(cfg.turn), 0) }
				shown[cfg.key] = one
				build(one, "")
			end
		end
	end)
	RunService.RenderStepped:Connect(function()
		for _, one in shown do
			if one.change == "spins" or one.change == "floats" then
				for i, at in S.rules.stand(one.change, one.at, os.clock()) do
					one.models[i]:PivotTo(at)
				end
			end
		end
	end)
end
--- The models of a thing as this player sees it.
function S:Models(key: string): { Model }
	return if shown[key] then shown[key].models else {}
end
return S
