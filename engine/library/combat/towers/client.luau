--!strict
local S = {} :: any
local window: any = nil
local now: any = nil
local function ask(topic: string, data: any, button: TextButton)
	S.net:Ask(topic, data, function(ok)
		if ok then
			window:Close()
		else
			S.style:Act("deny", button)
			S.style:Shake(button)
		end
	end)
end
local function fill(body: ScrollingFrame)
	local dock = S.dock
	dock:List(body)
	if not now then
		dock:Row(body, { order = 1, title = S.style:Words("Go to an empty place"), about = S.style:Words("Use it to build a tower there"), icon = "crate" })
		return
	end
	for i, k in S.cfg.kinds do
		if now.kind == "" then
			local row = dock:Row(body, { order = i, title = k.name, about = k.about, icon = k.icon })
			local b: TextButton
			b = dock:Act(row, S.short(k.price), true, function()
				ask("towerbuild", { pad = now.pad, kind = k.key }, b)
			end)
		elseif now.kind == k.key then
			local up = k.upgrades[now.level]
			local row = dock:Row(body, { order = 1, title = k.name, about = `{S.cfg.level} {now.level}`, icon = k.icon })
			if now.mine and up then
				local b: TextButton
				b = dock:Act(row, `{S.style:Words("Upgrade")} {S.short(up.price)}`, true, function()
					ask("towerup", { pad = now.pad }, b)
				end)
			end
			if now.mine then
				local sell = dock:Row(body, { order = 2, title = S.style:Words("Sell it"), about = `{S.short(S.rules.worth(k, now.level, S.cfg.back))} {S.style:Words("back")}`, icon = "moneybag" })
				local b: TextButton
				b = dock:Act(sell, S.style:Words("Sell"), false, function()
					ask("towersell", { pad = now.pad }, b)
				end)
			end
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["combat/towers"]
	S.net = ctx.systems["core/net"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	local hud = ctx.shared["ui/hud"]
	S.short = if hud and hud.short then hud.short else tostring
end
function S:Start()
	window = S.dock:Window({ id = "Towers", label = S.cfg.label, title = S.cfg.label, icon = "crate", order = 4, high = 420, wallet = "Coins", fill = fill })
	S.net.Message:Connect(function(topic, d)
		if topic == "pad" then
			now = d
			window:Open()
			window:Refresh()
		end
	end)
end
return S
