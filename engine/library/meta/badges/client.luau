--!strict
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	local hud = ctx.shared["ui/hud"]
	S.short = if hud then hud.short else tostring
end
-- Rows below the goals. What is reached stands first and keeps its colour.
function S:Fill(body: Instance, order: number)
	if #S.cfg.badges == 0 then
		return
	end
	local dock, style = S.dock, S.style
	local mine = string.split(tostring(player:GetAttribute("Badges") or ""), ",")
	local list = table.clone(S.cfg.badges)
	local place: { [any]: number } = {}
	local have = 0
	for i, badge in list do
		local got = table.find(mine, badge.key) ~= nil
		have += if got then 1 else 0
		place[badge] = i + (if got then 0 else 100)
	end
	table.sort(list, function(a: any, b: any)
		return place[a] < place[b]
	end)
	order += 1
	local head = dock:Label(body, "title", style:Words(`Badges, {have} of {#list}`), UDim2.new(1, -12, 0, 26), UDim2.new(), 20)
	head.Name = "BadgesHead"
	head.LayoutOrder = order
	head.TextXAlignment = Enum.TextXAlignment.Left
	for _, badge in list do
		order += 1
		local got = place[badge] <= 100
		local dull = style.colors.panel:Lerp(style.colors.ink, 0.08)
		local row, color = dock:Row(body, {
			order = order,
			title = badge.name,
			about = badge.about,
			icon = badge.icon,
			-- Nobody has it yet: only its shape shows.
			color = if got then nil else dull:Lerp(Color3.new(0, 0, 0), 0.35),
			tone = if got then nil else dull,
		})
		row.Name = "Badge_" .. badge.key
		local far = math.min(tonumber(player:GetAttribute("Stat" .. badge.stat)) or 0, badge.count)
		local note = dock:Print(row, color, "title", if got then "Yours" else `{S.short(far)}/{S.short(badge.count)}`, UDim2.new(), UDim2.new(), 17)
		dock:Side(note, 126, 30)
	end
end
return S
