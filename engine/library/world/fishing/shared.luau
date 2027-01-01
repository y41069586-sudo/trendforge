--!strict
local M = {}
export type Fight = { share: number, strain: number, tears: boolean, turn: number, power: number, seconds: number }
--- Which fish may bite: weight, and the rare half more often with luck.
function M.chance(fish: { any }, luck: number): { { fish: any, share: number } }
	local top, all = 0, 0
	for _, one in fish do
		top = math.max(top, one.weight)
	end
	local out = {}
	for _, one in fish do
		-- A rare one gains all of the luck, the most usual one nothing.
		local w = one.weight * luck ^ (1 - one.weight / math.max(top, 1e-9))
		all += w
		table.insert(out, { fish = one, share = w })
	end
	for _, one in out do
		one.share /= math.max(all, 1e-9)
	end
	return out
end
function M.draw(list: { { fish: any, share: number } }, roll: number): any
	for _, one in list do
		roll -= one.share
		if roll < 0 then
			return one.fish
		end
	end
	return if #list > 0 then list[#list].fish else nil
end
--- Light ones are usual, heavy ones are not.
function M.kilos(fish: any, roll: number): number
	local k = fish.small + (fish.big - fish.small) * roll ^ 2.2
	return math.floor(k * 100 + 0.5) / 100
end
--- How many times the prizes: 1 for one of its middle weight.
function M.worth(fish: any, kilos: number): number
	return math.clamp(kilos / math.max(0.001, (fish.small + fish.big) / 2), 0.4, 3)
end
function M.fight(fish: any, rod: number, seconds: number): Fight
	local power = math.clamp(fish.power / rod, 0.25, 6)
	return { share = 0.25, strain = 0, tears = false, turn = 1.4, power = power, seconds = seconds * math.clamp(power, 0.5, 4) }
end
--- A moment of the fight. Returns nil, "landed", "snap" or "away".
function M.step(f: Fight, hold: boolean, dt: number, roll: () -> number): string?
	f.turn -= dt
	if f.turn <= 0 then
		f.tears = not f.tears
		f.turn = if f.tears then 0.6 + roll() * 0.9 else 1 + roll() * 1.4
	end
	if hold then
		f.share += dt / f.seconds * (if f.tears then 0.3 else 1)
		f.strain += dt * (if f.tears then 0.55 + 0.35 * f.power else 0.05)
	else
		f.share -= dt / f.seconds * (if f.tears then 0.5 else 0.15)
		f.strain -= dt * 0.9
	end
	f.strain = math.max(0, f.strain)
	return if f.strain >= 1 then "snap" elseif f.share >= 1 then "landed" elseif f.share <= 0 then "away" else nil
end
return M
