--!strict
local M = {}

-- Walking speed of a strength. Early steps are felt at once, later ones add up.
function M.walk(power: number, soft: number, curve: number, top: number): number
	return math.min(top, 16 * (1 + math.max(0, power) / soft) ^ curve)
end

-- Studs that count between two looks. Being carried or put somewhere is no walk.
function M.walked(way: number, speed: number, seconds: number): number
	return if way > speed * seconds * 1.6 + 3 then 0 else way
end

-- Whole steps out of a distance, and what is left for the next look.
function M.steps(rest: number, way: number, stride: number): (number, number)
	local all = rest + way
	local n = math.floor(all / stride)
	return n, all - n * stride
end

-- What a player should do now: run the next stage, get faster for it, start over
-- for a bonus, or beat the own time.
function M.goal(s: any): (string, string, string)
	local short = s.short
	local stage = s.stages[s.next]
	if stage and s.power >= stage.need then
		return `Run stage {s.next}`, if s.next == 1 then `Every step makes you faster` else `Finish it for {short(stage.coins)} Coins`, "run"
	end
	if s.rebirth and s.power >= s.rebirth.need then
		return "Start over for a bonus", `x{s.rebirth.factor} on every step, for good`, "rebirth"
	end
	-- Nobody should stand on the old machine with the money for the next one.
	if stage and s.better then
		return `Get the {s.better.name}`, `+{short(s.better.gain)} {s.word} each time, you have the coins`, "buy"
	end
	if stage then
		return `Get {s.word} {short(stage.need)}`, `Stage {s.next} needs it. Keep running or train`, "train"
	end
	return "All stages done", "Beat your own time", "run"
end

-- Half tones of a scale without wrong neighbours, higher the farther a run goes.
local scale = { 0, 2, 4, 7, 9 }
function M.note(n: number): number
	local i = (n - 1) % 15
	return scale[i % 5 + 1] + 12 * (i // 5) - 12
end
return M
