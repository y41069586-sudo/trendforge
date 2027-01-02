--!strict
local S = {} :: any
local state: { [any]: any } = {}
function S:Hidden(p: Player): boolean
	return state[p] ~= nil
end
-- `stay`: something else carried them off already, so nobody is put back.
function S:Expose(p: Player, stay: boolean?)
	local spot = S.rules.leave(state, p)
	if not spot then
		return
	end
	local root = spot.root
	if root and root.Parent then
		if not stay then
			root.CFrame = spot.before
		end
		root.Anchored = false
	end
	spot.root = nil
	spot.connection:Disconnect()
	p:SetAttribute("Hidden", nil)
	p:SetAttribute("Breath", nil)
	S.Changed:Fire(p, false, spot.at)
	S.net:Send(p, "hiding", false)
end
function S:Register(entrance: BasePart, inside: BasePart, camera: BasePart)
	assert((inside.Position - entrance.Position).Magnitude < S.range, "exit too far")
	local spot: any = { at = entrance.Position }
	local prompt = S.zones:Prompt(entrance, "Hide / Exit", function(p: Player)
		-- Two hiding places next to each other show the same words. Whoever is in one
		-- wants out, whichever of them they press.
		if state[p] then
			S:Expose(p)
			return
		end
		local character = p.Character
		local root = character and character:FindFirstChild("HumanoidRootPart")
		if not root or not root:IsA("BasePart") or root.Anchored or not S.rules.enter(state, p, spot) then
			return
		end
		spot.root = root
		spot.before = root.CFrame
		root.Anchored = true
		root.CFrame = inside.CFrame
		spot.inside = inside.Position
		spot.lungs, spot.holding = S.rules.lungs(), false
		spot.connection = p.CharacterRemoving:Connect(function()
			S:Expose(p)
		end)
		p:SetAttribute("Hidden", true)
		S.Changed:Fire(p, true, spot.at)
		S.net:Send(p, "hiding", camera.CFrame)
	end, S.range, 0)
	prompt.RequiresLineOfSight = false
end
-- Whoever hunts says how far it is, ten times a second or more. The answer is
-- "heard" once and "found" the second time.
function S:Listen(p: Player, far: number, dt: number, who: string): string?
	local spot = state[p]
	if not spot or not spot.lungs then
		return nil
	end
	local l = spot.lungs
	local before = spot.near
	spot.near = far < S.rules.warned or (before == true and far < S.rules.clear)
	local out = S.rules.breathe(l, dt, spot.holding, far)
	p:SetAttribute("Breath", if spot.near or l.air < 1 then math.ceil(l.air * 20) / 20 else nil)
	if before ~= spot.near then
		S.net:Send(p, "hiding-near", { near = spot.near, who = who, first = before == nil })
	end
	if out then
		S.net:Send(p, "hiding-breath", out)
	end
	return out
end
function S:Start()
	while true do
		task.wait(0.25)
		-- A rule that puts players somewhere else must not leave them frozen there.
		for who, spot in table.clone(state) do
			if typeof(who) == "Instance" and spot.root and (spot.root.Position - spot.inside).Magnitude > 6 then
				S:Expose(who, true)
			end
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.rules = ctx.shared["world/hiding"]
	S.range = cfg.range
	S.Changed = ctx.shared["core/signal"].new()
	S.net = ctx.systems["core/net"]
	S.zones = ctx.systems["world/triggers"]
	S.net:Bind("hold-breath", { on = { kind = "boolean" } }, function(p: Player, data: any)
		local spot = state[p]
		if spot then
			spot.holding = data.on
		end
		return spot ~= nil
	end)
	game:GetService("Players").PlayerRemoving:Connect(function(p)
		S:Expose(p)
	end)
end
return S
