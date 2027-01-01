--!strict
local M = {}
--- A number from 0 to 1 that is always the same for the same place of the same way.
function M.roll(seed: number, i: number, salt: number): number
	local x = math.sin(seed * 12.9898 + i * 78.233 + salt * 37.719) * 43758.5453
	return x - math.floor(x)
end
--- Which piece comes i-th when that many studs are behind.
function M.pick(pieces: { any }, far: number, roll: number): any
	local all = 0
	for _, one in pieces do
		all += if one.start <= far then one.weight else 0
	end
	if all == 0 then
		return pieces[1]
	end
	local at = roll * all
	for _, one in pieces do
		if one.start <= far and one.weight > 0 then
			at -= one.weight
			if at < 0 then
				return one
			end
		end
	end
	return pieces[#pieces]
end
--- Where the next piece begins.
function M.next(at: CFrame, piece: any): CFrame
	return at * CFrame.new(0, piece.rise, -piece.long) * CFrame.Angles(0, -math.rad(piece.turn), 0)
end
--- What stands on a piece: {thing, at} seen from its front edge.
function M.things(piece: any, far: number, roll: (number) -> number): { { thing: any, at: Vector3 } }
	local out, salt = {}, 10
	for _, thing in piece.things do
		for k = 1, thing.places do
			salt += 3
			if thing.start <= far and roll(salt) < thing.chance then
				local along = (k - 1 + 0.2 + roll(salt + 1) * 0.6) / thing.places
				local side = (roll(salt + 2) - 0.5) * math.max(0, piece.wide - 3)
				table.insert(out, { thing = thing, at = Vector3.new(side, thing.high + piece.rise * along, -piece.long * along) })
			end
		end
	end
	return out
end
--- How many milestones lie between two distances.
function M.stones(from: number, to: number, every: number): number
	return if every <= 0 then 0 else math.max(0, math.floor(to / every) - math.floor(from / every))
end
function M.speed(chaser: any, far: number): number
	return if chaser.speed <= 0 then 0 else chaser.speed + chaser.more * math.max(0, far) / 100
end
return M
