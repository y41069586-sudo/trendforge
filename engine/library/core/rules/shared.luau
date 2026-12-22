--!strict
-- Decides whether a rule may fire. Knows nothing about Roblox.
local M = {}
export type Read = (scope: string, name: string) -> number

function M.holds(when: { any }, read: Read): boolean
	for _, c in when do
		local value = read(c.of, c.what)
		local ok = if c.op == "min" then value >= c.value elseif c.op == "max" then value <= c.value else value == c.value
		if not ok then
			return false
		end
	end
	return true
end

-- Whether each player triggers the rule alone, like a launch pad, instead of a
-- group for everybody, like a scale that opens a door.
function M.personal(rule: any): boolean
	if rule.on == "use" then
		return true
	end
	if rule.on ~= "stand" or rule.count ~= 1 then
		return false
	end
	for _, e in rule.effects do
		if e.act == "open" or e.act == "close" or e.act == "raise" or e.of == "world" and (e.act == "add" or e.act == "set") then
			return false
		end
	end
	return true
end
-- Lava keeps hurting and a campfire keeps healing while somebody stays.
function M.repeats(rule: any): boolean
	for _, e in rule.effects do
		if e.act == "hurt" or e.act == "heal" then
			return true
		end
	end
	return false
end

-- Remembers cooldowns and one-time rules. `who` is a player or the world.
function M.gate()
	local last: { [string]: { [any]: number } } = {}
	local gate = {}
	function gate.ready(rule: any, who: any, now: number): boolean
		local key = if rule.limit == "player" or M.personal(rule) then who else "world"
		local before = last[rule.id] and last[rule.id][key]
		return before == nil or (rule.limit == "none" and now - before >= rule.cooldown)
	end
	function gate.mark(rule: any, who: any, now: number)
		local key = if rule.limit == "player" or M.personal(rule) then who else "world"
		if rule.limit == "world" then
			key = "world"
		end
		last[rule.id] = last[rule.id] or {}
		last[rule.id][key] = now
		if rule.limit == "world" then
			last[rule.id][who] = now
		end
	end
	function gate.spent(rule: any): boolean
		return rule.limit == "world" and last[rule.id] ~= nil
	end
	function gate.forget(who: any)
		for _, row in last do
			row[who] = nil
		end
	end
	return gate
end

-- Zero asks for everybody on the server.
function M.enough(standing: number, count: number, present: number): boolean
	return standing > 0 and standing >= (if count == 0 then present else count)
end

-- Local offset of a standing character inside a slab or a volume.
function M.over(dx: number, dy: number, dz: number, size: any): boolean
	return math.abs(dx) <= size.X / 2 + 0.6 and math.abs(dz) <= size.Z / 2 + 0.6 and dy >= -size.Y / 2 - 0.5 and dy <= size.Y / 2 + 6
end
return M
