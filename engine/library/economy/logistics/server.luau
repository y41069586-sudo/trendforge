--!strict
local S = {} :: any
local names: { [string]: string } =
	{ care = "Clinic", repair = "Workshop", rest = "Lounge", travel = "Terminal", research = "Research" }
local function marker(station: BasePart, title: string)
	local tag = Instance.new("BillboardGui")
	tag.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	tag.Size = UDim2.fromOffset(150, 29)
	tag.AlwaysOnTop = true
	tag.Enabled = false
	tag.StudsOffsetWorldSpace = Vector3.new(0, 17, 0)
	local text = Instance.new("TextLabel")
	text.Size = UDim2.fromScale(1, 1)
	text.Text = title
	S.style:Sign(text)
	text.TextScaled = true
	text.BackgroundColor3 = Color3.fromRGB(20, 29, 44)
	text.TextColor3 = Color3.fromRGB(255, 215, 100)
	text.Parent = tag
	tag.Parent = station
	return tag
end
function S:Init(cfg: any, ctx: any)
	S.style = ctx.systems["ui/style"]
	S.Delivered = ctx.shared["core/signal"].new()
	local map = workspace:WaitForChild("Map") :: any
	local root = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge")
	local stops: { any } = {}
	for _, room in ctx.world.rooms do
		if room.activity then
			table.insert(stops, { plot = map[room.id], name = names[room.activity] })
		end
	end
	local payout: ((number) -> number)? = if cfg.rewards and #cfg.rewards > 0
		then ctx.systems["custom/CargoValue"].value
		else nil
	local rules = ctx.shared["economy/logistics"]
	local production = cfg.materials and #cfg.materials == 2
	local state = ctx.systems["core/state"]
	local series = state and state.series
	local account = ctx.systems["custom/TradeAccount"]
	local function newLoop()
		if production then
			return rules.production(cfg, payout, if series then account.fresh() else account)
		end
		return rules.new(cfg, #stops, payout)
	end
	local loop = newLoop()
	local roundId = 0
	local labels = if production
		then {
			"Take " .. cfg.materials[1],
			"Take " .. cfg.materials[2],
			"Craft " .. cfg.cargo,
			"Sell",
			"2x sales (-" .. cfg.upgradeCost .. ")",
		}
		else nil
	local function refresh()
		local s = loop.snapshot()
		local choices: { string } = {}
		for i, stop in stops do
			local active = (not series or series.playable()) and loop.enabled(i)
			if production and i == 4 then
				stop.prompt.ActionText = "Sell (+" .. s.offer .. ")"
			end
			stop.prompt.Enabled = active
			stop.tag.Enabled = active
			local color = if s.done
				then Color3.fromRGB(57, 238, 141)
				elseif active then Color3.fromRGB(255, 195, 40)
				else Color3.fromRGB(78, 93, 123)
			stop.plot.House_Station.Color = color
			stop.plot.House_Light.Color = color
			if active then
				table.insert(choices, stop.name .. " " .. stop.prompt.ActionText)
			end
		end
		root:SetAttribute(
			"Objective",
			if s.done
				then "Contract complete  " .. s.score .. "/" .. cfg.goal
				elseif production then "Coins "
					.. s.score
					.. "/"
					.. cfg.goal
					.. (if s.boosted then "  2x" else "")
					.. " | "
					.. cfg.cargo
					.. " "
					.. s.batch
					.. "/3 | "
					.. cfg.materials[1]
					.. " "
					.. (if s.first then "1" else "0")
					.. " "
					.. cfg.materials[2]
					.. " "
					.. (if s.second then "1" else "0")
				else (if payout then "Points" else cfg.cargo)
					.. "  "
					.. s.score
					.. "/"
					.. cfg.goal
					.. "   |   Carrying "
					.. s.batch
					.. (if payout and s.batch > 0 then " " .. cfg.cargo .. " (+" .. payout(s.batch) .. ")" else "")
		)
		root:SetAttribute("Hint", table.concat(choices, "   /   "))
	end
	for i, stop in stops do
		local label = if labels
			then labels[i]
			elseif i == 1 then "Load"
			elseif i == loop.sink then "Deliver"
			elseif i > loop.sink then "Upgrade (-2)"
			else "Process (+1)"
		stop.tag = marker(stop.plot.House_Station, stop.name .. " / " .. label)
		stop.prompt = ctx.systems["world/triggers"]:Prompt(stop.plot.House_Station, label, function(p: Player)
			if series and not series.playable() then
				return
			end
			local before = loop.snapshot().score
			if loop.advance(i) then
				local gained = loop.snapshot().score - before
				if gained > 0 then
					S.Delivered:Fire(p, gained)
				end
				if series and loop.snapshot().done then
					series.win(roundId)
					return
				end
				refresh()
			end
		end, 7, 0.6)
	end
	if series then
		series.onPhase(function(name: string)
			if name == "Intro" then
				roundId = series.snapshot().round
				loop = newLoop()
			end
			refresh()
			if name == "Intro" then
				local target = if production then "coins" elseif payout then "points" else cfg.cargo
				root:SetAttribute("Objective", "Team goal: " .. cfg.goal .. " " .. target)
				root:SetAttribute(
					"Hint",
					if production
						then "Collect both inputs, craft and sell."
						else "Start at " .. stops[1].name .. " and deliver at " .. stops[loop.sink].name
				)
			end
		end)
		state.onPauseChanged = function()
			if series.snapshot().phase == "Playing" then
				refresh()
			end
		end
	end
	refresh()
end
return S
