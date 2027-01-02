--!strict
-- Shows the way with the world itself: a trail on the ground that runs ahead, a
-- light at the goal that breathes and a soft tone from there. No line in the air,
-- no marker above it.
local PathfindingService = game:GetService("PathfindingService")
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
local steps: { BasePart } = {}
local folder: Folder
local most = 9

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["ui/guide"]
	S.style = ctx.systems["ui/style"]
	S.feel = ctx.systems["fx/feel"]
end
local function ground(at: Vector3): Vector3?
	local params = RaycastParams.new()
	params.FilterDescendantsInstances = { folder, player.Character :: Instance }
	local hit = workspace:Raycast(at + Vector3.new(0, 3, 0), Vector3.new(0, -14, 0), params)
	return if hit then hit.Position else nil
end
-- Around walls and through doors. Where nobody knows a way it is the direction.
local function way(from: Vector3, to: Vector3): { Vector3 }
	local out = { from }
	local path = PathfindingService:CreatePath({ AgentRadius = 2, AgentCanJump = true })
	local ok = pcall(function()
		path:ComputeAsync(from, to)
	end)
	if ok and path.Status == Enum.PathStatus.Success then
		for _, point in path:GetWaypoints() do
			table.insert(out, point.Position)
		end
	else
		table.insert(out, to)
	end
	return out
end
local function lay(points: { Vector3 }, color: Color3)
	local n = 0
	for _, p in S.rules.spread(points, S.cfg.gap, most) do
		local at = ground(Vector3.new(p[1], p[2], p[3]))
		if at then
			n += 1
			local part = steps[n]
			if not part then
				part = Instance.new("Part")
				part.Name = "Step"
				part.Anchored, part.CanCollide, part.CanQuery, part.CanTouch = true, false, false, false
				part.CastShadow = false
				-- A dark game only hints, in a bright one it has to stand out from the lawn.
				local quiet = S.style and S.style.presence == "quiet"
				part.Material = if quiet then Enum.Material.SmoothPlastic else Enum.Material.Neon
				part.Size = if quiet then Vector3.new(0.34, 0.05, 1.05) else Vector3.new(0.75, 0.08, 1.7)
				part.Color = if quiet then color else color:Lerp(Color3.new(1, 1, 1), 0.4)
				part.Transparency = 1
				part.Parent = folder
				steps[n] = part
			end
			-- Left and right in turn, like somebody who walked here before.
			local ahead = Vector3.new(p[4], 0, p[5])
			local side = ahead:Cross(Vector3.yAxis) * (if n % 2 == 0 then 0.55 else -0.55)
			part.CFrame = CFrame.lookAt(at + side + Vector3.new(0, 0.04, 0), at + side + ahead + Vector3.new(0, 0.04, 0))
		end
	end
	for i = n + 1, #steps do
		steps[i]:Destroy()
		steps[i] = nil
	end
end
function S:Start()
	local color = Color3.fromHex(S.cfg.color)
	local root = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge")
	folder = Instance.new("Folder")
	folder.Name = "GuideTrail"
	folder.Parent = workspace
	local goal = Instance.new("Attachment")
	goal.Name = "GuideGoal"
	goal.Parent = workspace.Terrain
	local light = Instance.new("PointLight")
	light.Color, light.Range, light.Brightness = color, 15, 0
	light.Shadows = false
	light.Parent = goal

	local track: any = nil
	local shown = false
	local planned, rang, beat = 0, 0, 0
	while true do
		task.wait(0.1)
		beat += 1
		local now = os.clock()
		if shown then
			-- The trail lights up from the feet to the goal, again and again.
			for i, part in steps do
				part.Transparency = S.rules.fade(i, now)
			end
			light.Brightness = 1.1 + 0.7 * math.sin(now * 2.6)
		end
		if beat % 3 ~= 0 then
			continue
		end
		-- What ui/hud holds back in the first moments has no way either.
		local held = player:GetAttribute("Settling")
		local call = if held then nil else player:GetAttribute("CallAt")
		local during = call ~= nil or (player:GetAttribute("Now") ~= nil and held == nil)
		local urgent = call or (if held == "all" then nil else player:GetAttribute(if during then "NowAt" else "FocusAt"))
		local at = urgent or (if during then nil else player:GetAttribute("GoalAt") or root:GetAttribute("GoalAt"))
		local character = player.Character
		local body = character and character:FindFirstChild("HumanoidRootPart")
		local show: boolean = false
		if typeof(at) == "Vector3" and body and body:IsA("BasePart") then
			local distance = (at - body.Position).Magnitude
			track = S.rules.follow(track, at.X, at.Y, at.Z, distance, now)
			-- Routes lead with their own markers while a run is on.
			-- What is urgent, such as somebody running away, is shown at once.
			local due: boolean = if urgent then distance >= 9 else S.rules.shown(track, distance, now, S.cfg)
			show = due
				and player:GetAttribute("RunStart") == nil
				and player:GetAttribute("RisebrickTitle") ~= true
			if show then
				goal.WorldPosition = at
				if now - planned > (if urgent then 0.7 else 1.6) then
					planned = now
					lay(way(body.Position, at), color)
				end
				if S.feel and now - rang > 7 then
					rang = now
					S.feel:Tone(7, 0.35, at)
				end
			end
		end
		if shown and not show then
			light.Brightness = 0
			lay({}, color)
			planned = 0
		end
		shown = show
	end
end
return S
