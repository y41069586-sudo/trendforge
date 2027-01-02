--!strict
local Players = game:GetService("Players")
local S = {} :: any
type Turn = { since: number, called: number }
local turns: { [Player]: { [string]: Turn } } = {}

function S:Quiet(p: Player, id: string)
	if p:GetAttribute("Led") ~= id then
		return
	end
	p:SetAttribute("Led", nil)
	-- Who leads here writes over it at once. If nobody does it goes.
	local said = p:GetAttribute("Objective")
	task.delay(1.5, function()
		if p.Parent == Players and not p:GetAttribute("Led") and p:GetAttribute("Objective") == said then
			for _, name in { "Objective", "Hint", "GoalAt" } do
				p:SetAttribute(name, nil)
			end
		end
	end)
end
function S:Speaks(p: Player, id: string, o: any): boolean
	local character = p.Character
	local human = character and character:FindFirstChildOfClass("Humanoid")
	local root = character and character:FindFirstChild("HumanoidRootPart")
	if not human or not root or not root:IsA("BasePart") then
		return false
	end
	turns[p] = turns[p] or {}
	local me = turns[p][id] or { since = os.clock(), called = 0 }
	turns[p][id] = me
	local led = p:GetAttribute("Led")
	local now = os.clock()
	local other = led ~= nil and led ~= id
	local busy = other or p:GetAttribute("Busy") ~= nil or root.Position.Y > 13 or human.SeatPart ~= nil
	local calls = not busy and now - math.max(o.last, me.since) > o.wait
	if calls and not o.here then
		me.called = if me.called > 0 then me.called else now
		if now - me.called > 40 then
			me.since, me.called = now, 0
		end
	else
		me.called = 0
	end
	if not o.here and not calls then
		S:Quiet(p, id)
		return false
	end
	p:SetAttribute("Led", id)
	return true
end
function S:Init()
	Players.PlayerRemoving:Connect(function(p)
		turns[p] = nil
	end)
end
return S
