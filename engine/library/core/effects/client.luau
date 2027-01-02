--!strict
-- Small signs over the bar at the bottom: what works on me and for how long.
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
local chips: { [string]: any } = {}
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.style = ctx.systems["ui/style"]
	S.kinds = ctx.shared["core/effects"].kinds(cfg.kinds)
	S.clock = ctx.shared["core/kit"].clock
end
function S:Start()
	if not S.cfg.show then
		return
	end
	local gui = Instance.new("ScreenGui")
	gui.Name = "Effects"
	gui.ResetOnSpawn = false
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	local row = Instance.new("Frame")
	row.Name = "Row"
	row.AnchorPoint = Vector2.new(0.5, 1)
	row.Position = UDim2.new(0.5, 0, 1, -92)
	row.Size = UDim2.fromOffset(420, 26)
	row.BackgroundTransparency = 1
	row.Parent = gui
	local list = Instance.new("UIListLayout")
	list.FillDirection = Enum.FillDirection.Horizontal
	list.HorizontalAlignment = Enum.HorizontalAlignment.Center
	list.Padding = UDim.new(0, 6)
	list.Parent = row
	gui.Parent = player:WaitForChild("PlayerGui")
	local function draw()
		local met = {}
		for _, text in string.split((player:GetAttribute("Effects") or "") :: string, ";") do
			local bits = string.split(text, ":")
			local kind = S.kinds[bits[1]]
			if not kind then
				continue
			end
			met[bits[1]] = true
			local chip = chips[bits[1]]
			if not chip then
				chip = Instance.new("TextLabel")
				chip.Name = bits[1]
				chip.Size = UDim2.fromOffset(122, 26)
				chip.BorderSizePixel = 0
				S.style:Text(chip, "body")
				S.style:Panel(chip, "main")
				chip.TextSize = 14
				-- A bad one wears its colour as a line, so red and green need not be told apart.
				local line = Instance.new("Frame")
				line.Name = "Tone"
				line.Size = UDim2.new(1, 0, 0, 3)
				line.Position = UDim2.new(0, 0, if kind.good then 0 else 1, if kind.good then 0 else -3)
				line.BorderSizePixel = 0
				line.BackgroundColor3 = Color3.fromHex(kind.color or "#ffffff")
				line.Parent = chip
				chip.Parent = row
				chips[bits[1]] = chip
				S.style:Pop(chip, 0.8)
			end
			local left = (tonumber(bits[2]) or 0) - workspace:GetServerTimeNow()
			local many = tonumber(bits[3]) or 1
			chip.Text = `{kind.name}{if many > 1 then " x" .. many else ""} {S.clock(left)}`
		end
		for key, chip in chips do
			if not met[key] then
				chip:Destroy()
				chips[key] = nil
			end
		end
	end
	player:GetAttributeChangedSignal("Effects"):Connect(draw)
	while true do
		draw()
		task.wait(0.5)
	end
end
return S
