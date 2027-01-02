--!strict
-- The list of what may be inside, and a chest that jumps when it opens.
local S = {} :: any
local window: any = nil
local look: any = nil
local function fill(body: ScrollingFrame)
	local dock = S.dock
	dock:List(body)
	local chest = look and S.cfg.chests[look.chest]
	if not chest then
		dock:Row(body, { order = 1, title = S.style:Words("Go to a chest"), about = S.style:Words("There you see what may be inside"), icon = "chest" })
		return
	end
	local tab: any = nil
	for _, one in S.cfg.tables do
		tab = if one.key == chest.loot then one else tab
	end
	local cost = if chest.price > 0 then `{S.short(chest.price)} {S.words(S.looks, { { kind = "coins", key = "", amount = 1 } })}` else S.words(S.looks, { { kind = "item", key = chest.item, amount = 1 } })
	local top = dock:Row(body, { order = 0, title = chest.name, about = cost, icon = "chest" })
	local b: TextButton
	b = dock:Act(top, S.style:Words("Open"), true, function()
		S.net:Ask("chestopen", { chest = look.chest }, function(ok)
			if ok then
				window:Close()
			else
				S.style:Act("deny", b)
				S.style:Shake(b)
			end
		end)
	end)
	for i, percent in S.rules.odds(tab.entries, look.luck) do
		local e = tab.entries[i]
		local words = S.words(S.looks, { e })
		dock:Row(body, { order = i, title = words, about = S.rules.percent(percent), icon = S.look(S.looks, e).icon, color = Color3.fromHex(S.look(S.looks, e).color), side = 20 })
	end
	if tab.sure > 0 then
		dock:Row(body, { order = 100, title = S.style:Words("Something rare for sure"), about = `{S.style:Words("at the latest after")} {tab.sure}`, icon = "star", side = 20 })
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["economy/loot"]
	S.net = ctx.systems["core/net"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	local prizes = ctx.shared["economy/prizes"]
	S.words, S.look = prizes.words, prizes.look
	S.looks = ctx.systems["economy/prizes"].cfg.looks
	local hud = ctx.shared["ui/hud"]
	S.short = if hud and hud.short then hud.short else tostring
end
function S:Start()
	window = S.dock:Window({ id = "Loot", label = S.cfg.label, title = S.cfg.label, icon = "chest", order = 6, high = 440, wallet = "Coins", fill = fill })
	S.net.Message:Connect(function(topic: string, d: any)
		if topic == "chestlook" then
			look = d
			window:Open()
		elseif topic == "chest" then
			local props = workspace:WaitForChild("Props")
			local model = props:FindFirstChild("Chest" .. d.chest)
			if model and model:IsA("Model") and not S.style:Still() then
				local home = model:GetPivot()
				for i = 1, 12 do
					model:PivotTo(home * CFrame.new(0, math.sin(i / 12 * math.pi) * 1.6, 0) * CFrame.Angles(0, 0, math.sin(i * 1.6) * 0.14))
					task.wait(0.03)
				end
				model:PivotTo(home)
			end
		end
	end)
end
return S
