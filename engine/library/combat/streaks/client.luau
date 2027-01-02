--!strict
-- The last results in the corner, one's own in colour.
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.style = ctx.systems["ui/style"]
	S.net = ctx.systems["core/net"]
end
function S:Start()
	if not S.cfg.feed then
		return
	end
	local gui = Instance.new("ScreenGui")
	gui.Name = "Feed"
	gui.ResetOnSpawn = false
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	local box = Instance.new("Frame")
	box.Name = "Lines"
	box.AnchorPoint = Vector2.new(1, 0)
	box.Position = UDim2.new(1, -96, 0, 8)
	box.Size = UDim2.fromOffset(280, 120)
	box.BackgroundTransparency = 1
	box.Parent = gui
	local list = Instance.new("UIListLayout")
	list.HorizontalAlignment = Enum.HorizontalAlignment.Right
	list.Padding = UDim.new(0, 4)
	list.SortOrder = Enum.SortOrder.LayoutOrder
	list.Parent = box
	gui.Parent = player:WaitForChild("PlayerGui")
	local n = 0
	local rows: { TextLabel } = {}
	S.net.Message:Connect(function(topic, d)
		if topic ~= "feed" then
			return
		end
		n += 1
		local row = Instance.new("TextLabel")
		row.Name = "Row"
		row.LayoutOrder = n
		row.AutomaticSize = Enum.AutomaticSize.X
		row.Size = UDim2.fromOffset(0, 24)
		S.style:Panel(row, "main")
		S.style:Text(row, "body")
		row.TextSize = 15
		row.Text = if d.by == "" then `  {d.who} {S.cfg.fell}  ` else `  {d.by} {S.cfg.beat} {d.who}{if d.streak >= 3 then ` ({d.streak})` else ""}  `
		if d.mine == player.UserId then
			row.TextColor3 = S.style.colors.accent
		end
		row.Parent = box
		table.insert(rows, row)
		if #rows > 4 then
			rows[1]:Destroy()
			table.remove(rows, 1)
		end
		task.delay(6, function()
			local at = table.find(rows, row)
			if at then
				table.remove(rows, at)
				row:Destroy()
			end
		end)
	end)
end
return S
