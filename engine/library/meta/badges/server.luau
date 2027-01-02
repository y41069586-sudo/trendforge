--!strict
local Players = game:GetService("Players")
local BadgeService = game:GetService("BadgeService")
local S = {} :: any
local function publish(p: Player)
	local d = S.save:Get(p)
	local list = {}
	for key in (d and d.badges) or {} do
		table.insert(list, key)
	end
	table.sort(list)
	p:SetAttribute("Badges", table.concat(list, ","))
end
local function hand(p: Player, badge: any)
	if badge.badgeId > 0 then
		-- Roblox keeps its own list and refuses a second time by itself.
		task.spawn(function()
			local ok, why = pcall(function()
				return BadgeService:AwardBadgeAsync(p.UserId, badge.badgeId)
			end)
			if not ok then
				warn("[meta/badges] " .. tostring(why))
			end
		end)
	end
end
function S:Award(p: Player, key: string): boolean
	for _, badge in S.cfg.badges do
		if badge.key == key then
			if S.save:Update(p, function(d)
				return S.rules.award(d, key)
			end) then
				publish(p)
				hand(p, badge)
				S.Awarded:Fire(p, badge.name)
				return true
			end
			return false
		end
	end
	return false
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["meta/badges"]
	S.save = ctx.systems["core/save"]
	S.rewards = ctx.systems["economy/rewards"]
	S.Awarded = ctx.shared["core/signal"].new()
	for _, badge in cfg.badges do
		S.rewards:Track(badge.stat)
	end
	S.save.Ready:Connect(publish)
end
function S:Start()
	while true do
		task.wait(1)
		for _, p in Players:GetPlayers() do
			local d = S.save:Get(p)
			if d then
				-- One at a time, so each of them gets its moment.
				local due = S.rules.due(d, S.cfg.badges, function(stat: string)
					return S.rewards:Value(p, stat)
				end)
				if due[1] then
					S:Award(p, due[1].key)
				end
			end
		end
	end
end
return S
