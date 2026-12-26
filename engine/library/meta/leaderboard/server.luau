--!strict
local S = {} :: any
local Players = game:GetService("Players")
local board: TextLabel?
local names: { [number]: string } = {}
-- Roblox name for a UserId, cached for the server's lifetime; nothing is saved.
local function name(id: number): string?
	if names[id] then
		return names[id]
	end
	local online = Players:GetPlayerByUserId(id)
	if online then
		names[id] = online.DisplayName
		return names[id]
	end
	local ok, found = pcall(function()
		return Players:GetNameFromUserIdAsync(id)
	end)
	if ok and type(found) == "string" then
		names[id] = found
		return found
	end
	return nil
end
function S:Board(part: BasePart)
	local gui = Instance.new("BillboardGui")
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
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
				local shown: { [number]: string } = {}
				if S.cfg.showNames ~= false then
					for i, row in rows do
						local id = S.rules.userId(tostring(row.key))
						local n = id and name(id)
						if n then
							shown[i] = n
						end
					end
				end
				label.Text = S.rules.lines(rows, shown)
			end
		end
		task.wait(S.cfg.interval)
	end
end
return S
