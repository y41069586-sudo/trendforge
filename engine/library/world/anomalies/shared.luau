--!strict
local M = {}
--- Draws a scene: nil when all is as always. Never the same as the one before.
function M.draw(things: { any }, chance: number, before: any, roll: () -> number): any
	if roll() >= chance then
		return nil
	end
	local may = {}
	for _, thing in things do
		for _, change in thing.changes do
			if not (before and before.thing == thing.key and before.change == change) then
				table.insert(may, { thing = thing.key, change = change })
			end
		end
	end
	return if #may == 0 then nil else may[1 + math.floor(roll() * #may * 0.9999)]
end
--- Where and how a changed thing stands. t is the time for what moves.
function M.stand(change: string?, at: CFrame, t: number): { CFrame }
	if change == "gone" then
		return {}
	elseif change == "turned" then
		return { at * CFrame.Angles(0, math.pi, 0) }
	elseif change == "moved" then
		return { at * CFrame.new(3.2, 0, -1.6) }
	elseif change == "spins" then
		return { at * CFrame.Angles(0, t * 1.1, 0) }
	elseif change == "floats" then
		return { at * CFrame.new(0, 2.2 + math.sin(t * 0.9) * 0.3, 0) }
	elseif change == "twice" then
		return { at, at * CFrame.new(4, 0, 0) }
	end
	return { at }
end
function M.scale(change: string?): number
	return if change == "big" then 1.7 elseif change == "small" then 0.55 else 1
end
--- The lines of a model with its main colour changed.
function M.dye(lines: { string }, from: any, to: string): { string }
	local out = {}
	for i, line in lines do
		out[i] = if type(from) == "string" then (string.gsub(line, string.gsub(from, "#", ""), (string.gsub(to, "#", "")))) else line
	end
	return out
end
return M
