--!strict
local M = {}
M.letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
--- A way through n pieces, length steps long. Every piece once when it is as long as there are pieces.
function M.order(n: number, length: number, roll: () -> number): { number }
	local out, bag = {}, {}
	for _ = 1, length do
		if #bag == 0 then
			for i = 1, n do
				table.insert(bag, i)
			end
		end
		table.insert(out, table.remove(bag, 1 + math.floor(roll() * #bag * 0.9999)) :: number)
	end
	return out
end
--- A memory may use the same piece again, but not the same one twice in a row when there is another.
function M.echo(n: number, length: number, roll: () -> number): { number }
	local out: { number } = {}
	for i = 1, length do
		local one = 1 + math.floor(roll() * n * 0.9999)
		if one == out[i - 1] then
			one = one % n + 1
		end
		out[i] = one
	end
	return out
end
function M.code(length: number, roll: () -> number): string
	local out = ""
	for _ = 1, length do
		out ..= tostring(math.floor(roll() * 9.999))
	end
	return out
end
--- Switches a light and its neighbours.
function M.switch(lit: { boolean }, i: number)
	for k = i - 1, i + 1 do
		if lit[k] ~= nil then
			lit[k] = not lit[k]
		end
	end
end
--- Lights that can surely all be lit: they start lit and are switched from there.
function M.lights(n: number, roll: () -> number): { boolean }
	local lit = {}
	for i = 1, n do
		lit[i] = true
	end
	for i = 1, n do
		if roll() < 0.5 then
			M.switch(lit, i)
		end
	end
	if not table.find(lit, false) then
		M.switch(lit, 1 + math.floor(roll() * n * 0.9999))
	end
	return lit
end
--- Quarter turns each piece is away from the right way, never all right from the start.
function M.turns(n: number, roll: () -> number): { number }
	local out = {}
	for i = 1, n do
		out[i] = math.floor(roll() * 3.999)
	end
	out[1] = if out[1] == 0 then 1 else out[1]
	return out
end
return M
