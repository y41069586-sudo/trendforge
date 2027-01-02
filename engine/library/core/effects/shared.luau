--!strict
-- What effects add up to. Several slow ones do not stop anybody: of each kind
-- only the strongest counts, different kinds multiply.
local M = {}
export type Kind = any
export type Running = { key: string, till: number, stacks: number, by: any }
local stats: { string } = { "speed", "jump", "damage", "taken", "coins", "size", "luck", "health" }
M.stats = stats
local function kind(name: string, good: boolean, seconds: number, more: { [string]: any }): any
	local k: { [string]: any } = { name = name, good = good, seconds = seconds, most = 1, tag = "none", heal = 0 }
	for _, stat in stats do
		k[stat] = 1
	end
	for key, value in more do
		k[key] = value
	end
	return k
end
-- Every game knows these, its own ones come on top or replace them.
local common: any = {
	burn = kind("Burning", false, 4, { heal = -4, most = 3, color = "#ff7a2f" }),
	poison = kind("Poisoned", false, 8, { heal = -2, most = 5, color = "#7ed957" }),
	bleed = kind("Bleeding", false, 6, { heal = -3, most = 3, color = "#d23b3b" }),
	slow = kind("Slowed", false, 3, { speed = 0.6, color = "#8fb7d9" }),
	frozen = kind("Frozen", false, 2, { speed = 0, jump = 0, tag = "stun", color = "#9fe3ff" }),
	stun = kind("Stunned", false, 1.5, { speed = 0, jump = 0, tag = "stun", color = "#ffe066" }),
	root = kind("Rooted", false, 2, { speed = 0, jump = 0, tag = "root", color = "#8a6b3f" }),
	silence = kind("Silenced", false, 3, { tag = "silence", color = "#b69ad6" }),
	weak = kind("Weakened", false, 5, { damage = 0.7, color = "#9a8f86" }),
	shield = kind("Shielded", true, 5, { taken = 0.4, color = "#6fb7ff" }),
	immune = kind("Untouchable", true, 2, { taken = 0, color = "#ffffff" }),
	haste = kind("Fast", true, 6, { speed = 1.4, color = "#ffd23f" }),
	leap = kind("High jumps", true, 8, { jump = 1.6, color = "#a5f0c5" }),
	strong = kind("Strong", true, 8, { damage = 1.5, color = "#ff5f6d" }),
	regen = kind("Healing", true, 5, { heal = 6, color = "#5be08a" }),
	rich = kind("Double coins", true, 30, { coins = 2, color = "#ffcf40" }),
	lucky = kind("Lucky", true, 60, { luck = 2, color = "#57d98b" }),
	big = kind("Huge", true, 10, { size = 1.6, damage = 1.2, speed = 0.9, color = "#f29e4c" }),
	tiny = kind("Tiny", true, 10, { size = 0.5, speed = 1.15, color = "#c8a2ff" }),
}
M.common = common
function M.kinds(own: { any }): { [string]: any }
	local all: { [string]: any } = {}
	for key, k in M.common do
		local c = table.clone(k)
		c.key = key
		all[key] = c
	end
	for _, k in own do
		all[k.key] = k
	end
	return all
end
--- Adds one or makes it last longer again. Returns whether it is new.
function M.give(list: { [string]: Running }, k: Kind, now: number, seconds: number?, by: any): boolean
	local till = now + (seconds or k.seconds)
	local had = list[k.key]
	if had and had.till > now then
		had.till = math.max(had.till, till)
		had.stacks = math.min(k.most, had.stacks + 1)
		had.by = by or had.by
		return false
	end
	list[k.key] = { key = k.key, till = till, stacks = 1, by = by }
	return true
end
--- Those that are over, taken out.
function M.ended(list: { [string]: Running }, now: number): { Running }
	local out = {}
	for key, one in list do
		if one.till <= now then
			list[key] = nil
			table.insert(out, one)
		end
	end
	return out
end
--- All factors and tags. bonuses are lasting ones by their source.
function M.total(list: { [string]: Running }, kinds: { [string]: any }, bonuses: { [string]: { [string]: number } }?): any
	local out: { [string]: any } = { heal = 0, tags = {} }
	for _, stat in stats do
		local best, worst = 1, 1
		for key in list do
			local f = kinds[key][stat] or 1
			best, worst = math.max(best, f), math.min(worst, f)
		end
		local all = best * worst
		for _, bonus in bonuses or {} do
			all *= bonus[stat] or 1
		end
		out[stat] = all
	end
	for key, one in list do
		local k = kinds[key]
		out.heal += (k.heal or 0) * one.stacks
		if k.tag and k.tag ~= "none" then
			out.tags[k.tag] = true
		end
	end
	return out
end
return M
