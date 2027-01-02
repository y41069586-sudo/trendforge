--!strict
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
local bars: { [string]: Frame } = {}
local slots: { [string]: any } = {}
local function count(item: string): number
	return S.bag and S.bag[item] or 0
end
local function foods()
	for i, food in S.cfg.foods do
		local n = count(food.item)
		if n > 0 and not slots[food.item] then
			slots[food.item] = S.bar:Slot({ id = "Food" .. food.item, name = food.name, icon = food.icon, color = food.color, order = 8 + i / 100, use = function(down: boolean)
				if down then
					S.net:Ask("eat", { item = food.item }, function(ok)
						S.style:Act(if ok then "click" else "deny", slots[food.item] and slots[food.item].frame)
					end)
				end
			end })
		elseif n <= 0 and slots[food.item] then
			slots[food.item]:Remove()
			slots[food.item] = nil
		end
		if slots[food.item] then
			slots[food.item]:Count(tostring(n))
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.net = ctx.systems["core/net"]
	S.style = ctx.systems["ui/style"]
	S.icons = ctx.systems["ui/icon"]
	S.bar = ctx.systems["ui/toolbar"]
	S.net.Message:Connect(function(topic: string, d: any)
		if topic == "foods" then
			S.bag = d
			foods()
		end
	end)
end
function S:Start()
	local gui = Instance.new("ScreenGui")
	gui.Name = "Needs"
	gui.ResetOnSpawn = false
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	local list = Instance.new("Frame")
	list.Name = "List"
	list.AnchorPoint = Vector2.new(0, 1)
	list.Position = UDim2.new(0, 14, 1, -96)
	list.Size = UDim2.fromOffset(150, #S.cfg.needs * 30)
	list.BackgroundTransparency = 1
	for i, n in S.cfg.needs do
		local back = Instance.new("Frame")
		back.Name = n.key
		back.Position = UDim2.fromOffset(30, (i - 1) * 30 + 6)
		back.Size = UDim2.fromOffset(112, 14)
		S.style:Panel(back, "main")
		local fill = Instance.new("Frame")
		fill.Name = "Fill"
		fill.BorderSizePixel = 0
		fill.BackgroundColor3 = Color3.fromHex(n.color)
		fill.Size = UDim2.fromScale(1, 1)
		S.style:Round(fill, 4)
		fill.Parent = back
		local view = S.icons:Make(back, n.icon, { color = Color3.fromHex(n.color) })
		view.Position = UDim2.fromOffset(-34, -9)
		view.Size = UDim2.fromOffset(32, 32)
		back.Parent = list
		bars[n.key] = fill
		local function show()
			local share = ((player:GetAttribute("Need_" .. n.key) :: number?) or n.start) / 100
			game:GetService("TweenService"):Create(fill, TweenInfo.new(0.4), { Size = UDim2.fromScale(share, 1) }):Play()
			if share * 100 <= S.cfg.low and not S.style:Still() then
				S.style:Pop(view, 1.25)
			end
		end
		player:GetAttributeChangedSignal("Need_" .. n.key):Connect(show)
		show()
	end
	list.Parent = gui
	gui.Parent = player:WaitForChild("PlayerGui")
end
return S
