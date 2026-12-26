--!strict
local root = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge")
local S = {} :: any
local function publish()
	local s = S.state
	local i = s.index
	local row = s.steps[i]
	root:SetAttribute(
		"Objective",
		if row then row.chapter .. " • " .. row.text .. " (" .. s.done .. "/" .. (row.count or 1) .. ")" else ""
	)
	root:SetAttribute("Hint", "")
	local map = workspace:FindFirstChild("Map")
	local room = row and row.room and map and map:FindFirstChild(row.room)
	local point = room and room:FindFirstChild("Waypoint")
	root:SetAttribute("GoalAt", if point and point:IsA("BasePart") then point.Position else nil)
	if row and s.done == 0 then
		task.delay(S.delay, function()
			if S.state == s and s.index == i then
				root:SetAttribute("Hint", row.hint or "")
			end
		end)
	end
	S.Changed:Fire(i, row == nil)
end
function S:Init(cfg: any, ctx: any)
	S.delay = cfg.hintDelay
	S.party = ctx.systems["core/party"]
	S.rules = ctx.shared["story/objectives"]
	S.Changed = ctx.shared["core/signal"].new()
end
function S:Begin(steps: any)
	S.state = S.rules.new(steps)
	publish()
end
function S:Record(key: string): boolean
	if not S.state or not S.state.record(key) then
		return false
	end
	S.party:Advance(key, 1)
	publish()
	return true
end
return S
