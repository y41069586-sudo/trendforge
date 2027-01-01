--!strict
local S = {} :: any
local window: any = nil
local mine: any = { points = 0, got = {}, paid = false, left = 0 }
local function cell(row: Frame, prize: any, at: number, level: number, have: boolean, paid: boolean)
	if prize.amount <= 0 then
		return
	end
	local dock = S.dock
	local look = S.look(S.looks, prize)
	local box = Instance.new("TextButton")
	box.Name = if paid then "Paid" else "Free"
	box.Text = ""
	box.Position = UDim2.new(at, 4, 0, 4)
	box.Size = UDim2.new(0.42, -10, 1, -8)
	local got = table.find(mine.got, (if paid then "paidl" else "freel") .. level) ~= nil
	local open = have and not got and (not paid or mine.paid)
	S.style:Button(box, open)
	local face: any = (box :: any):FindFirstChild("Face") or box
	local view = S.icons:Make(face, look.icon, { color = Color3.fromHex(look.color) })
	view.Size = UDim2.fromOffset(40, 40)
	view.Position = UDim2.new(0, 4, 0.5, -22)
	dock:Label(face, "soft", if got then S.style:Words("Taken") elseif paid and not mine.paid then `{S.words(S.looks, { prize })} ({S.cfg.premium})` else S.words(S.looks, { prize }), UDim2.new(1, -52, 1, -8), UDim2.fromOffset(48, 2), 15)
	box.Activated:Connect(function()
		if open then
			S.net:Request("seasontake", { level = level, paid = paid })
		elseif paid and not mine.paid and S.passes then
			S.passes:Prompt(S.cfg.pass)
		else
			S.style:Shake(box)
		end
	end)
	box.Parent = row
end
local function fill(body: ScrollingFrame)
	local dock = S.dock
	dock:List(body, 6)
	local level, more = S.rules.level(mine.points, S.cfg.per, #S.cfg.levels)
	dock:Row(body, { order = 0, title = `{S.cfg.name}, {S.cfg.level} {level}`, about = `{math.floor(more)}/{S.cfg.per}{if mine.left > 0 then `  {math.ceil(mine.left / 86400)} {S.style:Words("days left")}` else ""}`, icon = "star", side = 20 })
	for i, step in S.cfg.levels do
		local row = Instance.new("Frame")
		row.Name = "Level" .. i
		row.LayoutOrder = i
		row.Size = UDim2.new(1, -14, 0, 60)
		row.BackgroundTransparency = 1
		row.Parent = body
		dock:Label(row, if i <= level then "value" else "soft", tostring(i), UDim2.fromScale(0.14, 1), UDim2.new(), 24)
		cell(row, step.free, 0.14, i, i <= level, false)
		cell(row, step.paid, 0.57, i, i <= level, true)
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["meta/season"]
	S.net = ctx.systems["core/net"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	S.icons = ctx.systems["ui/icon"]
	S.passes = ctx.systems["monetization/passes"]
	local prizes = ctx.shared["economy/prizes"]
	S.words, S.look = prizes.words, prizes.look
	S.looks = ctx.systems["economy/prizes"].cfg.looks
	S.net.Message:Connect(function(topic, d)
		if topic == "season" then
			mine = d
			if window then
				window:Refresh()
				local ready = 0
				local level = S.rules.level(mine.points, cfg.per, #cfg.levels)
				for i = 1, level do
					for _, row in { "free", "paid" } do
						if cfg.levels[i][row].amount > 0 and (row == "free" or mine.paid) and not table.find(mine.got, row .. "l" .. i) then
							ready += 1
						end
					end
				end
				window:Badge(if ready > 0 then tostring(ready) else nil)
			end
		end
	end)
end
function S:Start()
	window = S.dock:Window({ id = "Season", label = S.cfg.label, title = S.cfg.label, icon = "star", order = 8, high = 480, fill = fill })
	S.net:Request("seasonlook", {})
end
return S
