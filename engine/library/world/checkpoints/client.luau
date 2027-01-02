--!strict
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
function S:Init(_cfg: any, ctx: any)
	S.rules = ctx.shared["world/checkpoints"]
	S.world = ctx.world
	S.style = ctx.systems["ui/style"]
end
function S:Start()
	local gui = Instance.new("ScreenGui")
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.Name = "Run"
	gui.ResetOnSpawn = false
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui.Parent = player:WaitForChild("PlayerGui")
	local plate = Instance.new("Frame")
	plate.Name = "Plate"
	plate.AnchorPoint = Vector2.new(1, 0)
	plate.Position = UDim2.new(1, -12, 0, 74)
	plate.Size = UDim2.fromOffset(196, 52)
	S.style:Panel(plate)
	plate.Visible = false
	plate.Parent = gui
	local text = Instance.new("TextLabel")
	text.Name = "Words"
	text.Position = UDim2.fromOffset(12, 6)
	text.Size = UDim2.new(1, -24, 1, -12)
	text.BackgroundTransparency = 1
	S.style:Text(text, "value")
	text.TextScaled = true
	text.Text = ""
	text.Parent = plate
	local cap = Instance.new("UITextSizeConstraint")
	cap.MinTextSize = 12
	cap.MaxTextSize = 20
	cap.Parent = text
	-- A marker over the next gate, so the way is clear without a map.
	local marker = Instance.new("BillboardGui")
	marker.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	marker.Size = UDim2.fromOffset(34, 34)
	marker.AlwaysOnTop = true
	marker.LightInfluence = 0
	local diamond = Instance.new("Frame")
	diamond.AnchorPoint = Vector2.new(0.5, 0.5)
	diamond.Position = UDim2.fromScale(0.5, 0.5)
	diamond.Size = UDim2.fromScale(0.6, 0.6)
	diamond.Rotation = 45
	diamond.BorderSizePixel = 0
	diamond.BackgroundColor3 = S.style.colors.accent
	diamond.Parent = marker
	marker.Parent = gui
	local map: Instance = workspace:WaitForChild("Map")
	local shown = 0
	local calls: { [string]: string } = {
		track = "Cross the start line",
		course = "Climb to the goal",
		rings = "Fly through the rings",
		runway = "Take off",
	}
	local first: any = nil
	for _, r in (if S.world and S.world.site then S.world.site.routes else {}) :: { any } do
		if r.gates > 1 and calls[r.kind] then
			first = r
			break
		end
	end
	while gui.Parent do
		task.wait(0.1)
		-- A tall goal card reaches over on narrow screens, so stay below it.
		local goal = (gui.Parent :: any):FindFirstChild("Goal", true)
		local below = if goal and goal:IsA("Frame") and goal.Visible then goal.Size.Y.Offset + 16 else 0
		plate.Position = UDim2.new(1, -12, 0, math.max(74, below))
		local route = player:GetAttribute("Route")
		local started = player:GetAttribute("RunStart")
		local last = player:GetAttribute("RunLast")
		local model = route and map:FindFirstChild(tostring(route))
		if type(started) == "number" and model then
			local gate = tonumber(player:GetAttribute("Gate")) or 1
			local laps = tonumber(player:GetAttribute("Laps")) or 1
			local count = tonumber(player:GetAttribute("Gates")) or 1
			local line = if laps > 1
				then `Lap {player:GetAttribute("Lap")} of {laps}`
				else `Checkpoint {math.max(1, gate - 1)} of {count}`
			text.Text = line .. "\n" .. S.rules.clock(math.max(0, workspace:GetServerTimeNow() - started))
			text.TextColor3 = S.style.colors.ink
			plate.Visible = true
			marker.Adornee = model:FindFirstChild("Gate" .. gate) :: any
			marker.Enabled = marker.Adornee ~= nil
			shown = os.clock()
		else
			local start = if first then map:FindFirstChild(first.id) else nil
			marker.Adornee = (if start then start:FindFirstChild("Gate1") else nil) :: any
			marker.Enabled = marker.Adornee ~= nil
			if type(last) == "number" and shown > 0 and os.clock() - shown < 6 then
				text.Text = "Finished\n" .. S.rules.clock(last)
				text.TextColor3 = S.style.colors.accent
			else
				text.Text = if first then calls[first.kind] else ""
				text.TextColor3 = S.style.colors.ink
				plate.Visible = first ~= nil
			end
		end
	end
end
return S
