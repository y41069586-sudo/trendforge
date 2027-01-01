--!strict
-- What one just got pops up card by card, whoever gave it.
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
local queue: { any } = {}
local busy = false
local function show(d: any)
	local gui = Instance.new("ScreenGui")
	gui.Name = "Prizes"
	gui.ResetOnSpawn = false
	gui.DisplayOrder = 30
	local n = math.min(5, #d.list)
	local wide = math.min(118, 560 / n)
	local box = Instance.new("Frame")
	box.Name = "Cards"
	box.AnchorPoint = Vector2.new(0.5, 0.5)
	box.Position = UDim2.fromScale(0.5, 0.34)
	box.Size = UDim2.fromOffset(n * wide, 150)
	box.BackgroundTransparency = 1
	box.Parent = gui
	if d.title ~= "" then
		local title = S.dock:Label(box, "title", S.style:Words(d.title), UDim2.new(1, 200, 0, 30), UDim2.fromOffset(-100, -38), 26)
		title.Name = "Title"
	end
	gui.Parent = player:WaitForChild("PlayerGui")
	for i = 1, n do
		local prize = d.list[i]
		local look = S.rules.look(S.cfg.looks, prize)
		local card = Instance.new("Frame")
		card.Name = "Prize" .. i
		card.Position = UDim2.fromOffset((i - 1) * wide + 5, 0)
		card.Size = UDim2.fromOffset(wide - 10, 132)
		S.style:Panel(card, "main")
		local view = S.icons:Make(card, look.icon, { color = Color3.fromHex(look.color) })
		view.Position = UDim2.fromOffset((wide - 90) / 2, 8)
		view.Size = UDim2.fromOffset(80, 80)
		S.dock:Label(card, "body", S.rules.words(S.cfg.looks, { prize }), UDim2.new(1, -10, 0, 36), UDim2.fromOffset(5, 90), 17)
		card.Parent = box
		S.style:Pop(card, 0.4)
		S.style:Act("buy", card)
		task.wait(0.16)
	end
	task.wait(1.2 + n * 0.25)
	gui:Destroy()
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["economy/prizes"]
	S.style = ctx.systems["ui/style"]
	S.dock = ctx.systems["ui/dock"]
	S.icons = ctx.systems["ui/icon"]
	ctx.systems["core/net"].Message:Connect(function(topic, d)
		if topic ~= "prizes" then
			return
		end
		table.insert(queue, d)
		if busy then
			return
		end
		busy = true
		while #queue > 0 do
			show(table.remove(queue, 1))
		end
		busy = false
	end)
end
return S
