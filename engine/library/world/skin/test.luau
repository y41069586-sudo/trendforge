--!strict
local M = require("./shared")
local function piece(form: string, at: { number }, size: { number }, color: string, material: string?): any
	return { form = form, at = at, size = size, color = color, material = material or "SmoothPlastic" }
end
return function(t: any)
	local body = piece("ball", { 0, 2, 0 }, { 4, 4, 4 }, "ff0000")
	local head = piece("ball", { 0, 4.6, 0 }, { 3, 3, 3 }, "0000ff")
	local eye = piece("ball", { 0.6, 5, -1.3 }, { 0.5, 0.5, 0.5 }, "14181f")
	local rim = piece("ball", { 0.6, 5, -1 }, { 1.1, 1.1, 0.9 }, "ffeecc")
	local wing = piece("egg", { 2.4, 3, 0 }, { 0.3, 3, 1.5 }, "ffffcc")
	t.test("bodies melt, eyes and wings stay parts", function()
		local soft = M.soft({ body, head, eye, rim, wing })
		t.expect(soft[1] and soft[2]).toBe(true)
		t.expect(soft[3] or soft[4] or soft[5]).toBe(false)
	end)
	t.test("two balls become one closed skin that hugs both", function()
		local rests = 0
		local skin = assert(M.melt({ body, head, eye }, 24, function()
			rests += 1
		end))
		t.expect(#skin.left).toBe(1)
		t.expect(rests > 5).toBe(true)
		local n = #skin.at / 3
		t.expect(#skin.normal).toBe(#skin.at)
		t.expect(#skin.color).toBe(#skin.at)
		-- Every edge of a closed surface belongs to exactly two faces, once per way.
		local edges = {}
		for i = 1, #skin.faces, 4 do
			for j = 0, 3 do
				local a, b = skin.faces[i + j], skin.faces[i + (j + 1) % 4]
				assert(a <= n and b <= n and not edges[a * 1e5 + b], "Broken face")
				edges[a * 1e5 + b] = true
			end
		end
		for key in edges do
			local a, b = key // 1e5, key % 1e5
			assert(edges[b * 1e5 + a], "The skin has a hole")
		end
		for i = 1, #skin.at, 3 do
			local x, y, z = skin.at[i], skin.at[i + 1], skin.at[i + 2]
			local low = math.sqrt(x * x + (y - 2) ^ 2 + z * z) - 2
			local high = math.sqrt(x * x + (y - 4.6) ^ 2 + z * z) - 1.5
			assert(math.min(low, high) < 0.45 and math.min(low, high) > -0.1, "Away from the body")
		end
	end)
	t.test("faces look outwards and colors stay with their part", function()
		local skin = assert(M.melt({ body, head }, 20))
		for i = 1, #skin.faces, 40 do
			local p = {}
			for j = 0, 2 do
				local k = skin.faces[i + j] * 3
				p[j + 1] = { skin.at[k - 2], skin.at[k - 1], skin.at[k] }
			end
			local ux, uy, uz = p[2][1] - p[1][1], p[2][2] - p[1][2], p[2][3] - p[1][3]
			local vx, vy, vz = p[3][1] - p[1][1], p[3][2] - p[1][2], p[3][3] - p[1][3]
			local k = skin.faces[i] * 3
			local way = (uy * vz - uz * vy) * skin.normal[k - 2]
				+ (uz * vx - ux * vz) * skin.normal[k - 1]
				+ (ux * vy - uy * vx) * skin.normal[k]
			assert(way > 0, "A face looks inwards")
		end
		for i = 2, #skin.at, 3 do
			if skin.at[i] < 1 then
				assert(skin.color[i - 1] > 0.95, "The foot lost its color")
			elseif skin.at[i] > 5.5 then
				assert(skin.color[i + 1] > 0.95, "The head lost its color")
			end
		end
	end)
	t.test("a single body needs no skin", function()
		t.expect(M.melt({ body, eye }, 20)).toBe(nil)
	end)
	t.test("what fills the picture comes first", function()
		local plane, case, tree = M.turn(90, 40), M.turn(12, 1), M.turn(60, 6)
		t.expect(plane < tree and tree < case).toBe(true)
		-- Alike in size, the near one wins. Whoever stands inside waits for nothing.
		t.expect(M.turn(10, 3) < M.turn(20, 3)).toBe(true)
		t.expect(M.turn(5, 40) < M.turn(4, 3)).toBe(true)
	end)
end
