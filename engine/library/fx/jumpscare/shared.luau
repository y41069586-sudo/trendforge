--!strict
local M = {}
function M.take(s: any, cfg: any, now: number): boolean
	if (s.count or 0) >= cfg.limit or now < (s.nextAt or 0) then
		return false
	end
	s.count = (s.count or 0) + 1
	s.nextAt = now + cfg.cooldown
	return true
end
-- A named procedural cue must be opted into explicitly by the game.
function M.effect(assets: any, image: string, scream: string, cue: string?, duration: number): any
	local picture, sound = assets[image], assets[scream]
	local audio = sound and sound.verified == true and sound.type == "sound" and type(sound.id) == "number"
	if audio and picture and picture.verified == true and picture.type == "image" and type(picture.id) == "number" then
		return { image = image, sound = scream }
	end
	if cue and #cue <= 48 and string.match(cue, "^[%a][%w_]*$") then
		return { cue = cue, duration = duration, sound = if audio then scream else nil }
	end
	return nil
end
return M
