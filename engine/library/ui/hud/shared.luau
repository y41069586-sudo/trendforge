--!strict
local M = {}
function M.line(values: any)
	local out = {}
	for _, key in { "HP", "Stamina", "Battery", "Coins" } do
		if values[key] ~= nil then
			table.insert(out, key .. " " .. math.floor(values[key]))
		end
	end
	return table.concat(out, "   ")
end
-- What to show, in a fixed order. Bars have a full mark, counters do not.
export type Row = { key: string, value: number, share: number? }
function M.rows(values: any): { Row }
	local out: { Row } = {}
	for _, key in { "HP", "Charge", "Stamina", "Battery", "Level" } do
		if values[key] ~= nil then
			table.insert(out, { key = key, value = values[key], share = math.clamp(values[key] / (values[key .. "Max"] or 100), 0, 1) })
		end
	end
	-- What the work is for: how far it is to the next thing one gets.
	if type(values.Aim) == "string" and values.Aim ~= "" and type(values.AimNeed) == "number" and values.AimNeed > 0 then
		local have = math.clamp(tonumber(values.AimHave) or 0, 0, values.AimNeed)
		table.insert(out, { key = "Aim", value = have, share = have / values.AimNeed })
	end
	for _, key in { "Coins", "Rate", "Power", "Luck", "Bag", "Stars" } do
		if values[key] ~= nil then
			table.insert(out, { key = key, value = values[key] })
		end
	end
	return out
end
-- 1234567 becomes 1.23M, so counters keep their width.
function M.short(n: number): string
	for _, step in { { 1e12, "T" }, { 1e9, "B" }, { 1e6, "M" }, { 1e4, "K" } } do
		local size, unit = step[1] :: number, step[2] :: string
		if math.abs(n) >= size then
			local v = n / (if unit == "K" then 1e3 else size)
			return (string.format("%.2f", math.floor(v * 100) / 100):gsub("%.?0+$", "")) .. unit
		end
	end
	return tostring(math.floor(n))
end
function M.aim(have: number, need: number, what: string): string
	return `{M.short(have)}/{M.short(need)}   {what}`
end
function M.title(name: any): string
	local text = tostring(name or "charge")
	return string.upper(string.sub(text, 1, 1)) .. string.sub(text, 2)
end
-- Whoever has just come in does one thing first. An alarm waits until that hand
-- was tried once, or for a while: "Stir it!" over a button that says "Fill" is
-- the first thing nobody understands. Danger never waits.
M.settle = 25
function M.settling(played: number, used: boolean, danger: boolean): boolean
	return not used and not danger and played < M.settle
end
-- "Blue 12 : 8 Red", or nothing without two teams.
function M.score(one: any, two: any, a: any, b: any): string?
	if type(a) ~= "number" or type(b) ~= "number" then
		return nil
	end
	return `{one} {math.floor(a)} : {math.floor(b)} {two}`
end
function M.clock(seconds: number): string
	local s = math.max(0, math.ceil(seconds))
	return string.format("%d:%02d", s // 60, s % 60)
end
-- A quiet game takes its words away after a few seconds. What is still open comes
-- back, sooner when it is urgent. Every new number shows the card once more.
function M.again(since: number, urgent: boolean): number
	return math.floor(math.max(0, since) / (if urgent then 10 else 24))
end
return M
