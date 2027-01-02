--!strict
-- When a gun may fire and where its shots go.
local M = {}
export type State = { rounds: number, ready: number, filled: number }
function M.new(gun: any): State
	return { rounds = gun.mag, ready = 0, filled = 0 }
end
--- True when a shot leaves now. An empty gun fills itself.
function M.fire(s: State, gun: any, now: number): boolean
	if now < s.filled or now < s.ready - 0.02 or s.rounds <= 0 then
		return false
	end
	s.rounds -= 1
	s.ready = math.max(now, s.ready) + 1 / gun.rate
	if s.rounds <= 0 then
		M.reload(s, gun, now)
	end
	return true
end
function M.reload(s: State, gun: any, now: number): boolean
	if now < s.filled or s.rounds >= gun.mag then
		return false
	end
	s.filled = now + gun.reload
	s.rounds = gun.mag
	return true
end
--- A direction inside a cone of so many degrees.
function M.spread(way: Vector3, degrees: number, a: number, b: number): Vector3
	local unit = way.Unit
	if degrees <= 0 then
		return unit
	end
	local side = if math.abs(unit.Y) > 0.99 then Vector3.xAxis else unit:Cross(Vector3.yAxis).Unit
	local up = side:Cross(unit)
	local out = math.tan(math.rad(degrees)) * math.sqrt(a)
	return (unit + side * math.cos(b * 2 * math.pi) * out + up * math.sin(b * 2 * math.pi) * out).Unit
end
--- Full up close, down to the share `far` at the end of the range.
function M.falloff(gun: any, distance: number): number
	local k = math.clamp((distance / gun.range - 0.4) / 0.6, 0, 1)
	return 1 - (1 - gun.far) * k
end
return M
