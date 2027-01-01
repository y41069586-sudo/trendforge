--!strict
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
local window: any = nil
local function fill(body: ScrollingFrame)
	local dock, style = S.dock, S.style
	dock:List(body)
	local rating = (player:GetAttribute("Rating") :: number?) or S.cfg.start
	local at, share = S.rules.division(S.cfg.divisions, rating)
	for i = #S.cfg.divisions, 1, -1 do
		local one = S.cfg.divisions[i]
		local row = dock:Row(body, { order = #S.cfg.divisions - i, title = one.name, about = if i == at then `{rating} {S.cfg.label}, {math.floor(share * 100)}%` else `{one.from} {S.cfg.label}`, icon = one.icon, color = Color3.fromHex(one.color) })
		if i == at then
			dock:Label(row, "value", style:Words("You"), UDim2.fromOffset(96, 24), UDim2.new(1, -106, 0.5, -12), 20)
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["meta/ranks"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
end
function S:Start()
	window = S.dock:Window({ id = "Ranks", label = S.cfg.title, title = S.cfg.title, icon = "crown", order = 9, high = 420, fill = fill })
	player:GetAttributeChangedSignal("Rating"):Connect(function()
		window:Refresh()
	end)
end
return S
