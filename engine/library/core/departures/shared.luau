--!strict
-- Groups that form at a place and leave together. Pure rules: who stands there,
-- who leads, how many fit and when it goes.
local M = {}
export type Pad = { members: { any }, size: number, till: number?, away: boolean }
function M.new(size: number): Pad
	return { members = {}, size = size, till = nil, away = false }
end
function M.has(pad: Pad, who: any): boolean
	return table.find(pad.members, who) ~= nil
end
-- Whoever steps in joins as long as there is room. The first one leads.
function M.join(pad: Pad, who: any): boolean
	if pad.away or M.has(pad, who) or #pad.members >= pad.size then
		return false
	end
	table.insert(pad.members, who)
	return true
end
function M.leave(pad: Pad, who: any): boolean
	local i = table.find(pad.members, who)
	if not i then
		return false
	end
	table.remove(pad.members, i)
	if #pad.members == 0 then
		pad.till = nil
	end
	return true
end
-- The leader says how many may come, never fewer than are there already.
function M.resize(pad: Pad, who: any, size: number, most: number): boolean
	if pad.members[1] ~= who or size < math.max(1, #pad.members) or size > most or size % 1 ~= 0 then
		return false
	end
	pad.size = size
	return true
end
-- When it goes: a while after the first one, soon when it is full or the leader
-- says so. Another person never makes the others wait longer.
function M.clock(pad: Pad, now: number, seconds: number, soon: number, go: boolean?)
	if #pad.members == 0 then
		pad.till = nil
		return
	end
	local till = pad.till or now + seconds
	if go or #pad.members >= pad.size then
		till = math.min(till, now + soon)
	end
	pad.till = till
end
function M.due(pad: Pad, now: number): boolean
	return pad.till ~= nil and #pad.members > 0 and now >= pad.till :: number
end
return M
