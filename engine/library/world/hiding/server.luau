--!strict
local S = {} :: any
local state: { [any]: any } = {}
function S:Hidden(p: Player): boolean
	return state[p] ~= nil
end
function S:Expose(p: Player)
	local spot = S.rules.leave(state, p)
	if not spot then
		return
	end
	local root = spot.root
	if root and root.Parent then
		root.CFrame = spot.before
		root.Anchored = false
	end
	spot.root = nil
	spot.connection:Disconnect()
	p:SetAttribute("Hidden", nil)
	S.Changed:Fire(p, false, spot.at)
	S.net:Send(p, "hiding", false)
end
function S:Register(entrance: BasePart, inside: BasePart, camera: BasePart)
	assert((inside.Position - entrance.Position).Magnitude < S.range, "exit too far")
	local spot: any = { at = entrance.Position }
	local prompt = S.zones:Prompt(entrance, "Hide / Exit", function(p: Player)
		if state[p] == spot then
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
		spot.connection = p.CharacterRemoving:Connect(function()
			S:Expose(p)
		end)
		p:SetAttribute("Hidden", true)
		S.Changed:Fire(p, true, spot.at)
		S.net:Send(p, "hiding", camera.CFrame)
	end, S.range, 0)
	prompt.RequiresLineOfSight = false
end
function S:Init(cfg: any, ctx: any)
	S.rules = ctx.shared["world/hiding"]
	S.range = cfg.range
	S.Changed = ctx.shared["core/signal"].new()
	S.net = ctx.systems["core/net"]
	S.zones = ctx.systems["world/triggers"]
	game:GetService("Players").PlayerRemoving:Connect(function(p)
		S:Expose(p)
	end)
end
return S
