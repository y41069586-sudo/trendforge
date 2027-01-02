--!strict
local S = {} :: any
local window: any = nil
local mine: any = { list = {}, day = 0, week = 0 }
local since = 0
local function fill(body: ScrollingFrame)
	local dock = S.dock
	dock:List(body)
	local last = ""
	for i, one in mine.list do
		if one.span ~= last then
			last = one.span
			local left = (if one.span == "day" then mine.day else mine.week) - (os.clock() - since)
			local head = dock:Label(body, "title", `{if one.span == "day" then S.cfg.today else S.cfg.week}  {S.clock(left)}`, UDim2.new(1, -14, 0, 28), UDim2.new(), 20)
			head.Name = "Head"
			head.LayoutOrder = i * 2 - 1
			head.TextXAlignment = Enum.TextXAlignment.Left
		end
		local row, _ = dock:Row(body, { order = i * 2, title = one.text, about = `{math.floor(one.have)}/{one.goal}, {S.words(S.looks, one.gives)}`, icon = one.icon })
		local bar = Instance.new("Frame")
		bar.Name = "Bar"
		bar.BorderSizePixel = 0
		bar.BackgroundColor3 = S.style.colors.accent
		bar.Position = UDim2.new(0, 0, 1, -4)
		bar.Size = UDim2.new(one.have / one.goal, 0, 0, 4)
		bar.Parent = row
		if one.got then
			dock:Label(row, "value", S.style:Words("Done"), UDim2.fromOffset(120, 24), UDim2.new(1, -132, 0.5, -12), 18)
		elseif one.have >= one.goal then
			local b: TextButton
			b = dock:Act(row, S.style:Words("Take it"), true, function()
				S.net:Ask("taskdone", { key = one.key }, function(ok)
					if ok then
						dock:Coins(b)
					else
						S.style:Shake(b)
					end
				end)
			end)
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.net = ctx.systems["core/net"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	S.clock = ctx.shared["core/kit"].clock
	S.words = ctx.shared["economy/prizes"].words
	S.looks = ctx.systems["economy/prizes"].cfg.looks
	S.net.Message:Connect(function(topic, d)
		if topic == "tasks" then
			mine, since = d, os.clock()
			if window then
				window:Refresh()
			end
		end
	end)
end
function S:Start()
	window = S.dock:Window({ id = "Tasks", label = S.cfg.label, title = S.cfg.label, icon = "scroll", order = 7, high = 460, fill = fill })
	local player = game:GetService("Players").LocalPlayer
	local function badge()
		local n = player:GetAttribute("TasksReady") :: number?
		window:Badge(if n and n > 0 then tostring(n) else nil)
	end
	player:GetAttributeChangedSignal("TasksReady"):Connect(badge)
	badge()
end
return S
