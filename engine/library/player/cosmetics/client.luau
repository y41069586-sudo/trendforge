--!strict
local S = {} :: any
local window: any = nil
local mine: any = { own = {}, on = {}, passes = {}, stats = {}, level = 1, coins = 0 }
local icons = { trail = "trail", aura = "star", title = "crown", hat = "crown", back = "bag", body = "shield", hand = "torch" } :: { [string]: string }
local function fill(body: ScrollingFrame)
	local dock = S.dock
	dock:List(body)
	for i, item in S.cfg.items do
		local why = S.rules.why(item, mine)
		local worn = mine.on[item.kind] == item.key
		local about = item.about
		if why == "level" then
			about = `{S.style:Words("Level")} {item.level}`
		elseif why == "goal" then
			about = `{item.goalText} {math.floor(mine.stats[item.stat] or 0)}/{item.goal}`
		elseif why == "found" then
			about = item.goalText
		end
		local row = dock:Row(body, { order = i + (if why == "owned" then 0 else 1000), title = item.name, about = about, icon = if item.icon ~= "" then item.icon else icons[item.kind], color = Color3.fromHex(item.color) })
		if why == "level" or why == "goal" or why == "found" then
			local lock = S.icons:Make(row, "lock", {})
			lock.AnchorPoint = Vector2.new(1, 0.5)
			lock.Position = UDim2.new(1, -30, 0.5, 0)
			lock.Size = UDim2.fromOffset(44, 44)
			continue
		end
		local text = if why == "owned" then S.style:Words(if worn then "Take off" else "Wear") elseif why == "pass" then S.style:Words("Get the pass") elseif item.price > 0 and item.pass == "" then S.short(item.price) else S.style:Words("Take it")
		local b: TextButton
		b = dock:Act(row, text, not worn, function()
			if why == "pass" then
				if S.passes then
					S.passes:Prompt(item.pass)
				end
				return
			end
			S.net:Ask(if why == "owned" then "lookon" else "looktake", { key = item.key }, function(ok)
				S.style:Act(if ok then "buy" else "deny", b)
				if not ok then
					S.style:Shake(b)
				end
			end)
		end)
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/cosmetics"]
	S.net = ctx.systems["core/net"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	S.icons = ctx.systems["ui/icon"]
	S.passes = ctx.systems["monetization/passes"]
	local hud = ctx.shared["ui/hud"]
	S.short = if hud and hud.short then hud.short else tostring
	S.net.Message:Connect(function(topic, d)
		if topic == "looks" then
			mine = d
			if window then
				window:Refresh()
			end
		end
	end)
end
function S:Start()
	window = S.dock:Window({ id = "Looks", label = S.cfg.label, title = S.cfg.label, icon = "crown", order = 9, high = 480, wallet = "Coins", fill = fill })
	local was = false
	while true do
		task.wait(0.3)
		local now = window.frame ~= nil
		if now and not was then
			S.net:Request("looks", {})
		end
		was = now
	end
end
return S
