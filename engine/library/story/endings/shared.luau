--!strict
local M = {}
--- Whether all conditions are true for these facts.
function M.fits(when: { any }, facts: { [string]: number }): boolean
	for _, one in when do
		local have = facts[one.fact] or 0
		if have < one.least or have > one.most then
			return false
		end
	end
	return true
end
--- The first ending that fits.
function M.pick(endings: { any }, facts: { [string]: number }): any
	for _, one in endings do
		if M.fits(one.when, facts) then
			return one
		end
	end
	return nil
end
--- What several did together: of each fact the strongest.
function M.together(list: { { [string]: number } }): { [string]: number }
	local out: { [string]: number } = {}
	for _, facts in list do
		for name, n in facts do
			if out[name] == nil or math.abs(n) > math.abs(out[name]) then
				out[name] = n
			end
		end
	end
	return out
end
--- Which option won a vote, the earlier one when two are equal. Nil when nobody voted.
function M.vote(votes: { number }, count: number): number?
	local sum = table.create(count, 0)
	for _, i in votes do
		sum[i] += 1
	end
	local best, most = nil, 0
	for i, n in sum do
		if n > most then
			best, most = i, n
		end
	end
	return best
end
return M
