--!strict
-- Timing, distance and the way through the zones. Same numbers on both sides.
local M = {}
export type Zone = { name: string, from: number, height: number? }

-- The marker swings from 0 to 1 and back, fastest in the middle.
function M.marker(seconds: number, period: number): number
	return 0.5 - 0.5 * math.cos(math.max(0, seconds) / period * math.pi * 2)
end
M.grades = {
	{ name = "Perfect", from = 0.965, power = 1.2, lift = 2 },
	{ name = "Great", from = 0.86, power = 1.05, lift = 1.4 },
	{ name = "Good", from = 0.6, power = 0.9, lift = 1.1 },
	{ name = "Weak", from = 0, power = 0.7, lift = 1 },
}
function M.judge(marker: number): any
	for _, g in M.grades do
		if marker >= g.from then
			return g
		end
	end
	return M.grades[#M.grades]
end
function M.reach(power: number, grade: number, gear: number): number
	return math.max(1, math.floor(power * grade * gear))
end
function M.zone(zones: { Zone }, reach: number): number
	local at = 1
	for i, z in zones do
		if reach >= z.from then
			at = i
		end
	end
	return at
end
local function edge(zones: { Zone }, i: number): number
	if i <= 1 then
		return 1
	elseif i <= #zones then
		return zones[i].from
	end
	return zones[#zones].from ^ 2 / math.max(1, zones[#zones - 1].from)
end
-- How deep into the zones, 0 at the pad, 1 at the end of the first zone. Every
-- zone takes the same way on the screen, however large its numbers are.
function M.progress(zones: { Zone }, reach: number): number
	local i = M.zone(zones, reach)
	local low, high = edge(zones, i), edge(zones, i + 1)
	return i - 1 + math.clamp(math.log(math.max(low, reach) / low) / math.log(high / low), 0.12, 0.96)
end
-- What the counter shows. Zones may name their height, the moon is where it is
-- however strong a player has to be to get there.
function M.metres(zones: { Zone }, progress: number): number
	local i = math.clamp(math.floor(progress) + 1, 1, #zones)
	local low, high = edge(zones, i), edge(zones, i + 1)
	if zones[i].height then
		low = math.max(1, zones[i].height :: number)
		local after = zones[i + 1] and zones[i + 1].height
		high = if after then after else low * low / math.max(1, zones[math.max(1, i - 1)].height or 1)
	end
	return low * (high / low) ^ (progress - (i - 1))
end
function M.shown(zones: { Zone }, reach: number): number
	return M.metres(zones, M.progress(zones, reach))
end
function M.seconds(progress: number): number
	return math.min(9, 2.2 + 1.05 * progress)
end
-- Fast away from the pad, slow at the top, where the find waits.
function M.ease(t: number): number
	return 1 - (1 - math.clamp(t, 0, 1)) ^ 2.1
end
M.reveal = 2.8
-- A launch that ends at a place still has to come down there.
M.landing = 1.5
function M.distance(n: number): string
	if n >= 1e15 then
		local ly = n / 9.46e15
		return if ly >= 1e12
			then string.format("%.1fT ly", ly / 1e12)
			elseif ly >= 1e9
			then string.format("%.1fB ly", ly / 1e9)
			elseif ly >= 1e6 then string.format("%.1fM ly", ly / 1e6)
			elseif ly >= 1e3 then string.format("%.0fK ly", ly / 1e3)
			else string.format("%.1f ly", ly)
	elseif n >= 1e9 then
		return string.format("%.1fM km", n / 1e9)
	elseif n >= 1e4 then
		local km = math.floor(n / 1000)
		return if km >= 1000 then `{km // 1000},{string.format("%03d", km % 1000)} km` else `{km} km`
	end
	return `{math.floor(n)} m`
end

-- The one thing that helps most right now.
function M.goal(s: any): (string, string, string?)
	if s.carrying then
		return `Bring your {s.carrying} home`, "It earns coins in your pen", "pen"
	elseif not s.started then
		return `{s.action} the {s.noun}`, "Tap when the marker is in the gold", "launch"
	elseif s.tier and s.coins >= s.tier.price then
		return `Get the {s.tier.name}`, `Training gives +{s.tier.gain} per repetition`, "station"
	elseif s.gear and s.coins >= s.gear.price then
		return `Get the {s.gear.name}`, if s.lifts then `Every lift counts {s.gear.factor}x` else `Everything flies {s.gear.factor}x as far`, "gear"
	elseif s.slot and s.full and s.coins >= s.slot then
		return "Add a place to your pen", "More finds earn more coins", "more"
	elseif s.nextZone and s.power * s.factor * 1.05 < s.nextZone.from then
		local need = math.ceil(s.nextZone.from / s.factor / 1.05)
		return `Train up to {s.short(need)} {s.word}`, `Then you reach {s.nextZone.name}`, "train"
	elseif s.nextZone then
		return `Reach {s.nextZone.name}`, "Hit the gold for the last bit of distance", "launch"
	end
	return `{s.action} for a legendary find`, "Perfect timing doubles your luck", "launch"
end
return M
