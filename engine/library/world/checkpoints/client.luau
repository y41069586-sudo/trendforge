--!strict
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
function S:Init(_cfg: any, ctx: any)
	S.rules = ctx.shared["world/checkpoints"]
	S.world = ctx.world
end
function S:Start()
	local gui = Instance.new("ScreenGui")
	gui.Name = "Run"
	gui.ResetOnSpawn = false
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui.Parent = player:WaitForChild("PlayerGui")
	local text = Instance.new("TextLabel")
	text.AnchorPoint = Vector2.new(1, 0)
	text.Position = UDim2.new(1, -12, 0, 74)
	text.Size = UDim2.fromOffset(196, 52)
	text.BackgroundColor3 = Color3.fromRGB(16, 19, 23)
	text.BackgroundTransparency = 0.12
	text.TextColor3 = Color3.fromRGB(236, 238, 241)
	text.Font = Enum.Font.GothamBold
	text.TextScaled = true
	text.Visible = false
	text.Parent = gui
	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, 8)
	corner.Parent = text
	local cap = Instance.new("UITextSizeConstraint")
	cap.MinTextSize = 12
	cap.MaxTextSize = 20
	cap.Parent = text
	local pad = Instance.new("UIPadding")
	pad.PaddingLeft = UDim.new(0, 10)
	pad.PaddingRight = UDim.new(0, 10)
	pad.PaddingTop = UDim.new(0, 6)
	pad.PaddingBottom = UDim.new(0, 6)
	pad.Parent = text
	-- A marker over the next gate, so the way is clear without a map.
	local marker = Instance.new("BillboardGui")
	marker.Size = UDim2.fromOffset(34, 34)
	marker.AlwaysOnTop = true
	marker.LightInfluence = 0
	local diamond = Instance.new("Frame")
	diamond.AnchorPoint = Vector2.new(0.5, 0.5)
	diamond.Position = UDim2.fromScale(0.5, 0.5)
	diamond.Size = UDim2.fromScale(0.6, 0.6)
	diamond.Rotation = 45
	diamond.BorderSizePixel = 0
	diamond.BackgroundColor3 = Color3.fromRGB(255, 210, 63)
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
			text.TextColor3 = Color3.fromRGB(236, 238, 241)
			text.Visible = true
			marker.Adornee = model:FindFirstChild("Gate" .. gate) :: any
			marker.Enabled = marker.Adornee ~= nil
			shown = os.clock()
		else
			local start = if first then map:FindFirstChild(first.id) else nil
			marker.Adornee = (if start then start:FindFirstChild("Gate1") else nil) :: any
			marker.Enabled = marker.Adornee ~= nil
			if type(last) == "number" and shown > 0 and os.clock() - shown < 6 then
				text.Text = "Finished\n" .. S.rules.clock(last)
				text.TextColor3 = Color3.fromRGB(255, 210, 63)
			else
				text.Text = if first then calls[first.kind] else ""
				text.TextColor3 = Color3.fromRGB(236, 238, 241)
				text.Visible = first ~= nil
			end
		end
	end
end
return S
