--!strict
local S = {} :: any
local window: any = nil
local mine: any = { own = {}, on = "", now = "", level = 1, used = {} }
local asked = false
local function fill(body: ScrollingFrame)
	local dock, style = S.dock, S.style
	dock:List(body)
	for i, class in S.cfg.classes do
		local why = S.rules.open(class, mine.own, mine.level)
		local full = not S.rules.room(class, mine.used[class.key] or 0)
		local about = if why == "level" then `{style:Words("Level")} {class.level}` elseif full then style:Words("Taken by others") else class.about
		local row = dock:Row(body, { order = i, title = class.name, about = about, icon = class.icon, color = Color3.fromHex(class.color) })
		if class.key == mine.on then
			dock:Label(row, "value", style:Words(if mine.now == mine.on then "Playing" else "Next time"), UDim2.fromOffset(126, 24), UDim2.new(1, -136, 0.5, -12), 18)
		elseif why ~= "level" and not full then
			local b: TextButton
			b = dock:Act(row, if why == "price" then S.short(class.price) else style:Words("Play"), why == nil, function()
				S.net:Ask(if why == "price" then "classbuy" else "classpick", { key = class.key }, function(ok)
					style:Act(if ok then "buy" else "deny", b)
					if not ok then
						style:Shake(b)
					end
				end)
			end)
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/classes"]
	S.net = ctx.systems["core/net"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	local hud = ctx.shared["ui/hud"]
	S.short = if hud and hud.short then hud.short else tostring
	S.net.Message:Connect(function(topic, d)
		if topic == "classes" then
			mine = d
			if window then
				window:Refresh()
			end
		elseif topic == "classask" then
			asked = true
		end
	end)
end
function S:Start()
	window = S.dock:Window({ id = "Classes", label = S.cfg.label, title = S.cfg.label, icon = "sword", order = 1, high = 460, wallet = "Coins", fill = fill })
	S.net:Request("classlook", {})
	while true do
		task.wait(0.5)
		if asked then
			-- Nobody plays without a class: the choice comes by itself.
			asked = false
			window:Open()
		end
	end
end
return S
