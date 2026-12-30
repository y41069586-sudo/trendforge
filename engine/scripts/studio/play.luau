--!strict
--[[
	Runs inside of a real playtest in Roblox Studio, sent there by src/playtest.ts
	through Studio's own MCP server (execute_luau on the client). Looks at the game
	the way a player meets it and does one thing at a time. Returns JSON.

	src/playtest.ts puts what to do into JOB: { "do": "look" | "go" | "use", "at"?: [x, y, z] }
	Names of accounts and chat are never returned.
]]
local JOB = "{}"
local HttpService = game:GetService("HttpService")
local GuiService = game:GetService("GuiService")
local PathfindingService = game:GetService("PathfindingService")
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local job = HttpService:JSONDecode(JOB) :: any
local player = Players.LocalPlayer
local character = player.Character or player.CharacterAdded:Wait()
local human = character:WaitForChild("Humanoid", 10) :: Humanoid
local root = character:WaitForChild("HumanoidRootPart", 10) :: BasePart
local camera = workspace.CurrentCamera :: Camera

local function clean(text: string): string
	return (text:gsub(player.Name, "PLAYER"):gsub(player.DisplayName, "PLAYER"):gsub("<[^>]*>", ""):gsub("%s+", " "):sub(1, 90))
end
local function row(v: Vector3): { number }
	return { math.round(v.X * 10) / 10, math.round(v.Y * 10) / 10, math.round(v.Z * 10) / 10 }
end
local function partOf(prompt: ProximityPrompt): BasePart?
	local node: Instance? = prompt.Parent
	if node and node:IsA("Attachment") then
		node = node.Parent
	end
	if node and node:IsA("BasePart") then
		return node
	end
	return if node then node:FindFirstChildWhichIsA("BasePart", true) else nil
end

local function look(): any
	local size = camera.ViewportSize
	local frames, last = 0, os.clock()
	local before: { [BasePart]: CFrame } = {}
	for _, part in workspace:GetPartBoundsInRadius(root.Position, 150) do
		if not part:IsDescendantOf(character) then
			before[part] = part.CFrame
		end
	end
	local tick_ = RunService.RenderStepped:Connect(function()
		frames += 1
	end)
	task.wait(1.5)
	tick_:Disconnect()
	local moving, loose = 0, 0
	for part, at in before do
		if part.Parent and (part.Position - at.Position).Magnitude > 0.2 then
			moving += 1
			loose += if not part.Anchored and part.AssemblyLinearVelocity.Y < -30 then 1 else 0
		end
	end
	-- What the screen says and how much of its middle is covered.
	local texts: { string }, covered, buttons = {}, 0, {} :: { any }
	local middle = Rect.new(size.X * 0.3, size.Y * 0.25, size.X * 0.7, size.Y * 0.75)
	local function visible(gui: GuiObject): boolean
		local node: Instance? = gui
		while node and not node:IsA("LayerCollector") do
			if node:IsA("GuiObject") and not node.Visible then
				return false
			end
			node = node.Parent
		end
		return node ~= nil and (node :: LayerCollector).Enabled
	end
	for _, gui in player:WaitForChild("PlayerGui"):GetDescendants() do
		if gui:IsA("GuiObject") and gui.AbsoluteSize.X > 2 and visible(gui) then
			local at, wide = gui.AbsolutePosition, gui.AbsoluteSize
			local inside = at.X < size.X and at.Y < size.Y and at.X + wide.X > 0 and at.Y + wide.Y > 0
			if inside and (gui:IsA("TextLabel") or gui:IsA("TextButton")) and gui.Text ~= "" and gui.TextTransparency < 0.9 and #texts < 60 then
				table.insert(texts, clean(gui.Text))
			end
			if inside and gui:IsA("GuiButton") and #buttons < 40 then
				table.insert(buttons, { name = gui.Name, at = { math.round(at.X), math.round(at.Y) }, size = { math.round(wide.X), math.round(wide.Y) } })
			end
			local solid = gui.BackgroundTransparency < 0.6 or (gui:IsA("ImageLabel") and gui.ImageTransparency < 0.6 and gui.Image ~= "")
			if solid then
				local w = math.min(at.X + wide.X, middle.Max.X) - math.max(at.X, middle.Min.X)
				local h = math.min(at.Y + wide.Y, middle.Max.Y) - math.max(at.Y, middle.Min.Y)
				if w > 0 and h > 0 then
					covered = math.max(covered, w * h / (middle.Width * middle.Height))
				end
			end
		end
	end
	local prompts: { any } = {}
	for _, node in workspace:GetDescendants() do
		if node:IsA("ProximityPrompt") and node.Enabled then
			local part = partOf(node)
			if part then
				local far = (part.Position - root.Position).Magnitude
				if far < 220 then
					table.insert(prompts, { say = clean(node.ActionText .. " " .. node.ObjectText), at = row(part.Position), far = math.round(far), reach = node.MaxActivationDistance, path = node:GetFullName() })
				end
			end
		end
	end
	table.sort(prompts, function(a: any, b: any)
		return a.far < b.far
	end)
	local stats: { any } = {}
	local board = player:FindFirstChild("leaderstats")
	for _, value in if board then board:GetChildren() else {} do
		if value:IsA("ValueBase") then
			table.insert(stats, { value.Name, tostring((value :: any).Value) })
		end
	end
	local _, seen = camera:WorldToViewportPoint(root.Position)
	return {
		at = row(root.Position),
		health = human.Health,
		state = human:GetState().Name,
		speed = math.round(root.AssemblyLinearVelocity.Magnitude),
		seated = human.SeatPart ~= nil,
		seesSelf = seen and (camera.CFrame.Position - root.Position).Magnitude > 3,
		camera = row(camera.CFrame.Position),
		fps = math.round(frames / math.max(os.clock() - last, 0.1)),
		moving = moving,
		falling = loose,
		texts = texts,
		buttons = buttons,
		covered = math.round(covered * 100) / 100,
		prompts = { table.unpack(prompts, 1, 24) },
		stats = stats,
		safe = GuiService:GetGuiInset().Y,
	}
end

local function go(to: Vector3): string
	local path = PathfindingService:CreatePath({ AgentRadius = 2, AgentHeight = 5, AgentCanJump = true })
	local ok = pcall(function()
		path:ComputeAsync(root.Position, to)
	end)
	if not ok or path.Status ~= Enum.PathStatus.Success then
		return "no way"
	end
	local ends = os.clock() + 20
	for _, point in path:GetWaypoints() do
		if point.Action == Enum.PathWaypointAction.Jump then
			human.Jump = true
		end
		human:MoveTo(point.Position)
		local best, since = math.huge, os.clock()
		while true do
			local left = Vector2.new(root.Position.X - point.Position.X, root.Position.Z - point.Position.Z).Magnitude
			if left < 3 then
				break
			elseif human.Health <= 0 then
				return "died"
			elseif left < best - 0.3 then
				best, since = left, os.clock()
			elseif os.clock() - since > 2 or os.clock() > ends then
				return "stuck"
			end
			task.wait(0.1)
		end
	end
	return "there"
end

local result: any
if job["do"] == "go" then
	result = { came = go(Vector3.new(job.at[1], job.at[2], job.at[3])) }
elseif job["do"] == "use" then
	local best: ProximityPrompt?, near = nil, 12
	for _, node in workspace:GetDescendants() do
		if node:IsA("ProximityPrompt") and node.Enabled then
			local part = partOf(node)
			local far = if part then (part.Position - Vector3.new(job.at[1], job.at[2], job.at[3])).Magnitude else math.huge
			if far < near then
				best, near = node, far
			end
		end
	end
	if best then
		best:InputHoldBegin()
		task.wait(best.HoldDuration + 0.15)
		best:InputHoldEnd()
		task.wait(0.8)
	end
	result = { used = best ~= nil }
else
	result = {}
end
result.look = look()
return HttpService:JSONEncode(result)
