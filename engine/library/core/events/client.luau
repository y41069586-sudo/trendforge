--!strict
local TweenService = game:GetService("TweenService")
local Lighting = game:GetService("Lighting")
local S = {} :: any
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["core/events"]
	S.dock = ctx.systems["ui/dock"]
	S.notify = ctx.systems["ui/notify"]
end
local function row(body: Instance, order: number, name: string, about: string, when: string): TextLabel
	local card = S.dock:Card(body, UDim2.new(1, -8, 0, 58))
	card.LayoutOrder = order
	local title = S.dock:Label(card, "title", name, UDim2.new(1, -150, 0, 26), UDim2.fromOffset(14, 5), 18)
	title.TextXAlignment = Enum.TextXAlignment.Left
	local text = S.dock:Label(card, "soft", about, UDim2.new(1, -150, 0, 20), UDim2.fromOffset(14, 32), 15)
	text.TextXAlignment = Enum.TextXAlignment.Left
	local clock = S.dock:Label(card, "value", when, UDim2.fromOffset(118, 30), UDim2.new(1, -130, 0.5, -15), 18)
	clock.TextXAlignment = Enum.TextXAlignment.Right
	return clock
end
function S:Start()
	local root = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge")
	local function at(name: string): number
		return tonumber(root:GetAttribute(name)) or 0
	end
	local clocks: { { label: TextLabel, turn: number } } = {}
	local function now(): number
		return workspace:GetServerTimeNow()
	end
	-- How long until the event `turn` places from now, or what is left of it.
	local function wait(turn: number): string
		local ends, starts = at("EventEnds"), at("EventNext")
		if turn == 0 and root:GetAttribute("EventName") then
			return S.rules.clock(ends - now()) .. " left"
		end
		return "in " .. S.rules.clock(starts + turn * S.cfg.every * 60 - now())
	end
	local window = S.dock:Window({
		id = "Events",
		label = "Events",
		icon = "clock",
		order = 4,
		fill = function(body: Instance)
			table.clear(clocks)
			local list = Instance.new("UIListLayout")
			list.Padding = UDim.new(0, 8)
			list.SortOrder = Enum.SortOrder.LayoutOrder
			list.Parent = body
			local slot = S.rules.at(math.floor(now()), S.cfg.every, S.cfg.minutes, #S.cfg.list)
			for turn = 0, #S.cfg.list - 1 do
				local event = S.cfg.list[(slot.index - 1 + turn) % #S.cfg.list + 1]
				local label = row(body, turn, event.name, S.rules.text(event) .. " for everybody", wait(turn))
				table.insert(clocks, { label = label, turn = turn })
			end
		end,
	})
	local tint = Instance.new("ColorCorrectionEffect")
	tint.Name = "EventTint"
	tint.Parent = Lighting
	local shown: any = nil
	while true do
		local name = root:GetAttribute("EventName")
		if name ~= shown then
			shown = name
			window:Refresh()
			local color = Color3.new(1, 1, 1)
			if name then
				S.notify:Show(`{name}: {root:GetAttribute("EventText")} for everybody`, "info")
				color = color:Lerp(Color3.fromHex(tostring(root:GetAttribute("EventColor"))), 0.14)
			end
			TweenService:Create(tint, TweenInfo.new(1.5), { TintColor = color }):Play()
		end
		window:Badge(if name then S.rules.clock(at("EventEnds") - now()) else nil)
		if window.frame then
			for _, c in clocks do
				c.label.Text = wait(c.turn)
			end
		end
		task.wait(0.5)
	end
end
return S
