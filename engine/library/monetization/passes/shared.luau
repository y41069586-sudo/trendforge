--!strict
local M = {}
function M.index(rows: any, passes: any)
	local keys, ids = {}, {}
	for _, p in passes do
		keys[p.key] = true
	end
	for _, r in rows do
		assert(keys[r.key] and not ids[r.id], "unknown or duplicate pass")
		keys[r.key] = nil
		ids[r.id] = r.key
	end
	return ids
end
function M.grant(owned: any, key: string): boolean
	if owned[key] then
		return false
	end
	owned[key] = true
	return true
end
return M
