--!strict
-- What chases a player, smooth between the words of the server. Everybody has an own one.
local RunService = game:GetService("RunService")
local S = {} :: any
local thing: any = nil
local goal: CFrame? = nil
local speed = 0
S.Near = math.huge
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.kit = ctx.systems["core/kit"]
	S.models = ctx.systems["world/models"]
	S.feel = ctx.systems["fx/feel"]
	ctx.systems["core/net"].Message:Connect(function(topic: string, d: any)
		if topic ~= "chaser" then
			return
		end
		if not d.on then
			goal = nil
			S.Near = math.huge
			if thing then
				thing:Destroy()
				thing = nil
			end
			return
		end
		goal, speed = d.at, d.speed
		if not thing then
			if cfg.chaser.model ~= "" then
				thing = S.models:Make(cfg.chaser.model, {})
				S.models:Loose(thing)
				thing.Parent = workspace
			else
				thing = S.kit:Part("Chaser", Vector3.new(70, 40, 3), d.at, Color3.fromRGB(14, 12, 20))
				thing.Transparency = 0.15
			end
			thing:PivotTo(d.at)
		end
	end)
end
function S:Start()
	local beat = 0
	RunService.RenderStepped:Connect(function(dt: number)
		local to = goal
		if not thing or not to then
			return
		end
		to = to * CFrame.new(0, 0, -speed * dt)
		goal = to
		local high = if S.cfg.chaser.model ~= "" then 0 else 18
		thing:PivotTo(thing:GetPivot():Lerp(to * CFrame.new(0, high, 0), 1 - math.exp(-dt * 8)))
		local root = S.kit:Body()
		S.Near = if root then (root.Position - to.Position).Magnitude else math.huge
		-- One hears it before one sees it: a beat that gets quicker.
		beat -= dt
		if S.feel and root and S.Near < 60 and beat <= 0 then
			beat = math.clamp(S.Near / 60, 0.22, 1)
			S.feel:Press(to.Position, { kind = "soft", body = "thud", note = -14, volume = 1 - S.Near / 80 })
		end
	end)
end
return S
