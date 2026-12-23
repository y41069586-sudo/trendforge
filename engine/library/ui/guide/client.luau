--!strict
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["ui/guide"]
end
function S:Start()
	local color = Color3.fromHex(S.cfg.color)
	local root = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge")
	local gui = player:WaitForChild("PlayerGui")
	local goal = Instance.new("Attachment")
	goal.Name = "GuideGoal"
	goal.Parent = workspace.Terrain
	local trail = Instance.new("Beam")
	trail.Name = "GuideTrail"
	trail.Attachment1 = goal
	trail.Color = ColorSequence.new(color)
	trail.Transparency = NumberSequence.new({
		NumberSequenceKeypoint.new(0, 1),
		NumberSequenceKeypoint.new(0.15, 0.35),
		NumberSequenceKeypoint.new(0.8, 0.45),
		NumberSequenceKeypoint.new(1, 1),
	})
	trail.Width0 = 0.7
	trail.Width1 = 0.7
	trail.LightEmission = 0.6
	trail.FaceCamera = true
	trail.Enabled = false
	trail.Parent = workspace.Terrain
	local sign = Instance.new("BillboardGui")
	sign.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	sign.Name = "Guide"
	sign.Size = UDim2.fromOffset(38, 38)
	sign.StudsOffset = Vector3.new(0, 5, 0)
	sign.AlwaysOnTop = true
	sign.LightInfluence = 0
	sign.Adornee = goal
	sign.Enabled = false
	sign.ResetOnSpawn = false
	local diamond = Instance.new("Frame")
	diamond.AnchorPoint = Vector2.new(0.5, 0.5)
	diamond.Position = UDim2.fromScale(0.5, 0.5)
	diamond.Size = UDim2.fromScale(0.55, 0.55)
	diamond.Rotation = 45
	diamond.BorderSizePixel = 0
	diamond.BackgroundColor3 = color
	diamond.Parent = sign
	sign.Parent = gui

	local track: any = nil
	while true do
		task.wait(0.25)
		local urgent = player:GetAttribute("FocusAt")
		local at = urgent or player:GetAttribute("GoalAt") or root:GetAttribute("GoalAt")
		local character = player.Character
		local body = character and character:FindFirstChild("HumanoidRootPart")
		local show: boolean = false
		if typeof(at) == "Vector3" and body and body:IsA("BasePart") then
			local distance = (at - body.Position).Magnitude
			track = S.rules.follow(track, at.X, at.Y, at.Z, distance, os.clock())
			-- Routes lead with their own markers while a run is on.
			-- What is urgent, such as somebody running away, is shown at once.
			local due: boolean = if urgent then distance >= 9 else S.rules.shown(track, distance, os.clock(), S.cfg)
			show = due
				and player:GetAttribute("RunStart") == nil
				and player:GetAttribute("RisebrickTitle") ~= true
			if show then
				local foot = body:FindFirstChild("GuideFoot")
				if not foot then
					local new = Instance.new("Attachment")
					new.Name = "GuideFoot"
					new.Position = Vector3.new(0, -2.4, 0)
					new.Parent = body
					foot = new
				end
				trail.Attachment0 = foot :: Attachment
				goal.WorldPosition = at
			end
		end
		trail.Enabled = show
		sign.Enabled = show
	end
end
return S
