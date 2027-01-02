--!strict
export type Rule = { kind: string, min: number?, max: number? }
export type Schema = { [string]: Rule }
local M = {}

function M.valid(schema: Schema, data: any): boolean
	if type(data) ~= "table" then
		return false
	end
	for key in data do
		if type(key) ~= "string" or not schema[key] then
			return false
		end
	end
	for key, rule in schema do
		local x = data[key]
		if rule.kind == "number" or rule.kind == "integer" then
			if type(x) ~= "number" or not (x >= (rule.min or -1e9) and x <= (rule.max or 1e9)) then
				return false
			end
			if rule.kind == "integer" and x % 1 ~= 0 then
				return false
			end
		elseif rule.kind == "string" then
			if type(x) ~= "string" or #x > (rule.max or 128) or not utf8.len(x) then
				return false
			end
		elseif rule.kind ~= "boolean" or type(x) ~= "boolean" then
			return false
		end
	end
	return true
end

function M.accept(state: any, cfg: any, now: number, serial: any): boolean
	state.tokens = math.min(cfg.burst, (state.tokens or cfg.burst) + math.max(0, now - (state.at or now)) * cfg.rate)
	state.at = now
	if state.tokens < 1 then
		return false
	end
	state.tokens -= 1
	if type(serial) ~= "number" or serial % 1 ~= 0 or serial <= (state.last or 0) or serial > 2147483647 then
		return false
	end
	state.last = serial
	return true
end

-- Whoever is out of a round only watches. What changes nothing in the round,
-- like buying or taking a present, still answers.
function M.allowed(state: any, topic: string, watching: boolean?): boolean
	return not state or state == "alive" or topic == "party" or watching == true
end
return M
