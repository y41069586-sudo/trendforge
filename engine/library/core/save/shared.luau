--!strict
local M = {}
function M.copy(v: any, depth: number?): any
	local n = depth or 0
	assert(n < 20, "profile nesting")
	if type(v) ~= "table" then
		assert(
			type(v) == "boolean"
				or (type(v) == "number" and math.abs(v) < math.huge)
				or (type(v) == "string" and utf8.len(v)),
			"invalid value"
		)
		return v
	end
	local out = {}
	for k, x in v do
		assert(type(k) == "string" and utf8.len(k), "use string keys")
		out[k] = M.copy(x, n + 1)
	end
	return out
end

function M.claim(old: any, owner: string, now: number, ttl: number, version: number, migrations: any): any
	local row = old or { version = version, data = {} }
	if row.owner and row.owner ~= owner and row.untilTime > now then
		return nil
	end
	if row.version > version then
		return nil
	end
	local data = M.copy(row.data)
	for v = row.version, version - 1 do
		if not migrations[v] then
			return nil
		end
		data = M.copy(migrations[v](data))
	end
	return { version = version, data = data, owner = owner, untilTime = now + ttl }
end

function M.write(old: any, owner: string, now: number, ttl: number, data: any, release: boolean): any
	if not old or old.owner ~= owner or old.untilTime <= now then
		return nil
	end
	return {
		version = old.version,
		data = M.copy(data),
		owner = if release then nil else owner,
		untilTime = if release then 0 else now + ttl,
	}
end
return M
