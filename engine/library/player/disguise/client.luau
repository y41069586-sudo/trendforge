--!strict
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
local window: any = nil
local mine: { [string]: boolean } = {}
local function fill(body: ScrollingFrame)
	local dock, style = S.dock, S.style
	dock:List(body)
	local now = player:GetAttribute("Disguise")
	for i, k in S.cfg.kinds do
		local low = ((player:GetAttribute("Level") :: number?) or 1) < k.level
		local own = k.price <= 0 or mine[k.key]
		local row = dock:Row(body, { order = i, title = k.name, about = if low then `{style:Words("Level")} {k.level}` else k.about, icon = k.icon, color = Color3.fromHex(k.color) })
		if low then
			continue
		end
		local b: TextButton
		b = dock:Act(row, if now == k.key then S.cfg.back elseif own then S.cfg.turn else S.short(k.price), own, function()
			S.net:Ask("disguise", { key = if now == k.key then "" else k.key }, function(ok)
				style:Act(if ok then "click" else "deny", b)
				if ok then
					window:Close()
				else
					style:Shake(b)
				end
			end)
		end)
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.net = ctx.systems["core/net"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	local hud = ctx.shared["ui/hud"]
	S.short = if hud and hud.short then hud.short else tostring
	S.net.Message:Connect(function(topic: string, d: any)
		if topic == "shapes" then
			mine = d
			if window then
				window:Refresh()
			end
		end
	end)
end
function S:Start()
	window = S.dock:Window({ id = "Shapes", label = S.cfg.label, title = S.cfg.label, icon = "paw", order = 8, high = 420, wallet = "Coins", fill = fill })
	player:GetAttributeChangedSignal("Disguise"):Connect(function()
		window:Refresh()
	end)
end
return S
