--!strict
local M = {}
function M.new(seconds: number): any
	return { stamina = 100, battery = seconds, max = seconds, light = false, sprint = false, crouch = false, dashAt = 0, jumped = false }
end
function M.action(s: any, key: string, t: number, ground: boolean, cooldown: number): boolean
	if key == "Light" and s.battery > 0 then
		s.light = not s.light
	elseif key == "Sprint" and s.stamina > 0 and not s.sprint then
		-- Hold to sprint: "Sprint" on press, "Walk" on release.
		s.sprint = true
		s.crouch = false
	elseif key == "Walk" and s.sprint then
		s.sprint = false
	elseif key == "Crouch" then
		s.crouch = not s.crouch
		s.sprint = false
	elseif key == "Dash" and t >= s.dashAt and s.stamina >= 25 then
		s.dashAt = t + cooldown
		s.stamina -= 25
	elseif key == "Jump" and not ground and not s.jumped then
		s.jumped = true
	else
		return false
	end
	return true
end
-- moving: the character actually walks; standing still on Shift costs nothing.
function M.tick(s: any, dt: number, ground: boolean, moving: boolean?)
	if ground then
		s.jumped = false
	end
	local drain = s.sprint and moving ~= false
	s.stamina = math.clamp(s.stamina + (if drain then -15 elseif s.sprint then 0 else 9) * dt, 0, 100)
	if s.stamina == 0 then
		s.sprint = false
	end
	if s.light then
		s.battery = math.max(0, s.battery - dt)
	end
	if s.battery == 0 then
		s.light = false
	end
end
-- True when sprinting makes noise an NPC can hear.
function M.loud(s: any, moving: boolean): boolean
	return s.sprint and moving
end
return M
