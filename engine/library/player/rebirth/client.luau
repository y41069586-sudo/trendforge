--!strict
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/rebirth"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	S.net = ctx.systems["core/net"]
	S.word = "strength"
	local hud = ctx.shared["ui/hud"]
	S.short = if hud then hud.short else tostring
end
local function state(): (number, number, number)
	return tonumber(player:GetAttribute("Power")) or 0,
		tonumber(player:GetAttribute("RebirthNeed")) or math.huge,
		tonumber(player:GetAttribute("Rebirths")) or 0
end
local function fill(body: ScrollingFrame, window: any)
	local dock = S.dock
	dock:List(body)
	local power, need, count = state()
	S.word = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge"):GetAttribute("PowerName") or S.word
	local before, after = S.rules.factor(count, S.cfg.bonus), S.rules.factor(count + 1, S.cfg.bonus)
	local ready = power >= need
	local c, color = dock:Row(body, {
		order = 1,
		title = `x{S.short(after)} {S.word}`,
		about = `Now x{S.short(before)}. Stays for good`,
		icon = "star",
	})
	if ready then
		local button: TextButton
		button = dock:Act(c, S.cfg.word, true, function()
			S.net:Ask("rebirth", {}, function(ok)
				if not button.Parent then
					return
				end
				S.style:Act(if ok then "buy" else "deny", button)
				if ok then
					window:Refresh()
				else
					S.style:Shake(button)
				end
			end)
		end)
		button:SetAttribute("Act", "none")
	else
		local track = dock:Card(c, UDim2.new(), color:Lerp(Color3.new(0, 0, 0), 0.5))
		dock:Side(track, 126, 14)
		local bar = dock:Card(track, UDim2.fromScale(math.clamp(power / need, 0.04, 1), 1), S.style.colors.accent)
		bar.Name = "Fill"
	end
	dock:Row(body, {
		order = 2,
		title = if ready then `You are ready` else `{S.short(power)} of {S.short(need)}`,
		about = `Only {S.word} goes back to 0`,
		icon = "clock",
	})
end
function S:Start()
	local window = S.dock:Window({ id = "Rebirth", label = S.cfg.word, icon = "star", order = 3, fill = fill })
	while true do
		local power, need = state()
		window:Badge(if power >= need then "!" else nil)
		task.wait(1)
	end
end
return S
