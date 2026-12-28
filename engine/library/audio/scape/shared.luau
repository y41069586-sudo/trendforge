--!strict
-- Which sound belongs to what. Pure tables.
local M = {}
export type Row = { key: string, loud: number, [string]: any }

-- The ground of the place somebody is in, else the one for everywhere.
function M.ground(rows: { Row }, area: string): Row?
	local rest: Row? = nil
	for _, row in rows do
		if row.area == area and area ~= "" then
			return row
		elseif row.area == "" then
			rest = rest or row
		end
	end
	return rest
end
function M.step(rows: { Row }, material: string): Row?
	local rest: Row? = nil
	for _, row in rows do
		if table.find(row.materials, material) then
			return row
		elseif #row.materials == 0 then
			rest = rest or row
		end
	end
	return rest
end
function M.door(rows: { Row }, kind: string, open: boolean): Row?
	local rest: Row? = nil
	for _, row in rows do
		if row.open == open then
			if row.kind == kind then
				return row
			elseif row.kind == "" then
				rest = rest or row
			end
		end
	end
	return rest
end
-- How loud danger is from far and from near, both from 0 to 1. dread is how close.
function M.danger(dread: number, hunted: boolean): (number, number)
	local close = if hunted then math.max(dread, 0.6) else math.clamp((dread - 0.35) / 0.5, 0, 1)
	return math.clamp(dread * 2.2, 0, 1) * (1 - 0.6 * close), close
end
-- No step sounds exactly like the one before.
function M.vary(n: number): number
	return 0.93 + 0.14 * ((n * 0.618034) % 1)
end
-- Whatever a signal carries: a place, somebody or a thing.
function M.where(list: { any }): Vector3?
	for _, one in list do
		if typeof(one) == "Vector3" then
			return one
		elseif typeof(one) == "CFrame" then
			return one.Position
		end
	end
	for _, any in list do
		if typeof(any) == "Instance" then
			local one: Instance = any
			if one:IsA("BasePart") then
				return one.Position
			elseif one:IsA("Model") then
				return one:GetPivot().Position
			elseif one:IsA("Player") then
				local character = one.Character
				return character and character:GetPivot().Position
			end
		end
	end
	return nil
end
return M
