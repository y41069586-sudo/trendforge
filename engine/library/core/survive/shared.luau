--!strict
local M = {}
export type Run = { phase: string, left: number, round: number, charge: number, storm: number, held: number }
function M.new(): Run
	return { phase = "Waiting", left = 0, round = 0, charge = 60, storm = 0, held = 0 }
end
function M.drain(players: number, cfg: any): number
	return cfg.drain * (1 + cfg.crowd * math.max(0, players - 1))
end
-- Feeding the heart also starts the next round.
function M.feed(r: Run, cfg: any): boolean
	if r.phase == "Won" or r.phase == "Lost" then
		return false
	end
	if r.phase == "Waiting" then
		r.phase, r.round, r.left, r.held = "Playing", r.round + 1, cfg.seconds, 0
		r.charge, r.storm = 60, cfg.storm
	end
	r.charge = math.min(100, r.charge + cfg.supply)
	return true
end
-- Returns the new phase when it changes, and whether a storm begins now.
function M.step(r: Run, dt: number, players: number, cfg: any): (string?, boolean)
	local before = r.phase
	local storm = false
	if r.phase == "Playing" then
		if players == 0 then
			r.phase, r.left = "Waiting", 0
			return r.phase, false
		end
		r.left -= dt
		r.held += dt
		r.charge = math.max(0, r.charge - M.drain(players, cfg) * dt)
		r.storm -= dt
		if r.storm <= 0 then
			r.storm = cfg.storm
			-- The last seconds stay calm, so a won round never ends in a hit.
			storm = r.left > cfg.warning + 1
		end
		if r.charge <= 0 then
			r.phase, r.left = "Lost", cfg.pause
		elseif r.left <= 0 then
			r.phase, r.left = "Won", cfg.pause
		end
	elseif r.phase ~= "Waiting" then
		r.left -= dt
		if r.left <= 0 then
			r.phase, r.left = "Waiting", 0
			r.charge = 60
		end
	end
	return if r.phase ~= before then r.phase else nil, storm
end
function M.advice(r: Run, carrying: boolean, cfg: any): (string, string)
	if carrying then
		return `Feed the {cfg.heart}`, `Bring the {cfg.fuel} back to the refuge`
	elseif r.phase == "Waiting" then
		return `Fetch {cfg.fuel}`, `Feeding the {cfg.heart} starts the {cfg.danger}`
	elseif r.phase == "Won" then
		return "You held out", "Take a breath, the next round is close"
	elseif r.phase == "Lost" then
		return `The {cfg.heart} went out`, "Try again with a second runner"
	elseif r.charge < 35 then
		return `Fetch {cfg.fuel} now`, `The {cfg.heart} is almost out`
	end
	return `Fetch {cfg.fuel}`, "Red circles are about to be hit"
end
return M
