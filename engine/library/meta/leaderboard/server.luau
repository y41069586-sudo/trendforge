--!strict
local S = {} :: any
local board: TextLabel?
function S:Board(part: BasePart)
	local gui = Instance.new("BillboardGui")
	gui.Size = UDim2.fromOffset(210, 240)
	local label = Instance.new("TextLabel")
	label.Size = UDim2.fromScale(1, 1)
	label.BackgroundColor3 = Color3.fromRGB(16, 19, 23)
	label.TextColor3 = Color3.fromRGB(236, 238, 241)
	label.TextSize = 17
	label.Text = "High scores"
	label.Parent = gui
	gui.Parent = part
	board = label
end
function S:Submit(p: Player, score: number)
	return S.save:Best(p, score)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.save = ctx.systems["core/save"]
	S.rules = ctx.shared["meta/leaderboard"]
end
function S:Start()
	while true do
		local label = board
		if label then
			local rows = S.save:Ranks(S.cfg.rows)
			if rows then
				label.Text = S.rules.lines(rows)
			end
		end
		task.wait(S.cfg.interval)
	end
end
return S
