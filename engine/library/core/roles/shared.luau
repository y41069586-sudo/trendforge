--!strict
local M = {}
--- Who gets which role. Roles with a count or share are dealt first, the one without
--- takes everybody else. luck(i) makes some likelier, so the same one is not it twice.
function M.deal(n: number, roles: { any }, luck: (number) -> number, roll: () -> number): { string }
	local out: { string } = {}
	local free = {}
	local rest = roles[#roles]
	for _, role in roles do
		if role.count <= 0 and role.share <= 0 then
			rest = role
		end
	end
	for i = 1, n do
		out[i] = rest.key
		free[i] = i
	end
	for _, role in roles do
		if role == rest then
			continue
		end
		local many = math.max(role.count, math.floor(n * role.share + 0.5))
		-- From the smallest group that needs this role, and somebody always stays for the rest.
		if n < role.from then
			many = 0
		end
		for _ = 1, many do
			if #free <= 1 then
				break
			end
			local all = 0
			for _, i in free do
				all += luck(i)
			end
			local at = roll() * all
			for k, i in free do
				at -= luck(i)
				if at <= 0 or k == #free then
					out[i] = role.key
					table.remove(free, k)
					break
				end
			end
		end
	end
	return out
end
--- Which side has won when these sides still have somebody: nil while two are left.
function M.left(alive: { [string]: number }): string?
	local last: string? = nil
	for side, n in alive do
		if n > 0 then
			if last then
				return nil
			end
			last = side
		end
	end
	return last or ""
end
return M
