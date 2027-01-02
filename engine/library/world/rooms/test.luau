--!strict
local M = require("./shared")
local function kind(key: string, where: string, more: { [string]: any }?): any
	local k: any = { key = key, where = where, wide = 1, deep = 1, weight = 1, most = 99, at = 0 }
	for name, value in more or {} :: any do
		k[name] = value
	end
	return k
end
local function rules(): any
	return {
		length = 12,
		sides = 4,
		kinds = {
			kind("hall", "start", { wide = 2 }),
			kind("corridor", "way", { weight = 3, deep = 2 }),
			kind("library", "any", { wide = 2, deep = 2, most = 2 }),
			kind("closet", "side"),
			kind("store", "any"),
			kind("rest", "way", { at = 0.5 }),
			kind("way-out", "finish"),
		},
	}
end
return function(t: any)
	t.test("three hundred seeds: every room is reached, nothing overlaps, special places stand", function()
		local r = rules()
		local shapes: { [string]: boolean } = {}
		local n = 0
		for seed = 1, 300 do
			local plan = M.make(r, seed)
			t.expect(M.wrong(plan, r)).toBeNil()
			t.expect(#plan.rooms).toBe(16)
			local middle
			local text = ""
			for _, room in plan.rooms do
				text ..= `{room.kind}{room.x},{room.z};`
				if room.kind == "rest" then
					middle = room.depth
				end
			end
			t.expect(middle).toBe(7)
			if not shapes[text] then
				shapes[text] = true
				n += 1
			end
		end
		-- Another seed is another map, not the same one again.
		t.expect(n >= 299).toBe(true)
	end)
	t.test("the same seed is the same map, down to the furniture", function()
		local r = rules()
		local a, b = M.make(r, 77), M.make(r, 77)
		t.expect(a).toEqual(b)
		local things = { { name = "Shelf", count = 4, near = "wall", span = 5 }, { name = "Desk", count = 1, near = "middle", span = 6 } }
		t.expect(M.furnish(a, a.rooms[3], 24, things)).toEqual(M.furnish(b, b.rooms[3], 24, things))
	end)
	t.test("the same room never stands there twice in a row", function()
		local r = rules()
		for seed = 1, 60 do
			local plan = M.make(r, seed)
			for i = 2, r.length do
				t.expect(plan.rooms[i].kind ~= plan.rooms[i - 1].kind).toBe(true)
			end
		end
	end)
	t.test("furniture leaves the way free and stands apart, also when there is too much of it", function()
		local r = rules()
		local placed = 0
		for seed = 1, 40 do
			local plan = M.make(r, seed)
			for _, room in plan.rooms do
				local spots = M.furnish(plan, room, 20, {
					{ name = "Shelf", count = 30, near = "wall", span = 5 },
					{ name = "Table", count = 9, near = "middle", span = 6 },
					{ name = "Lamp", count = 6, near = "corner", span = 2 },
				})
				placed += #spots
				for i, a in spots do
					t.expect(a.x > a.span / 2 and a.x < room.wide * 20 - a.span / 2).toBe(true)
					t.expect(a.z > a.span / 2 and a.z < room.deep * 20 - a.span / 2).toBe(true)
					for k = i + 1, #spots do
						local b = spots[k]
						t.expect((a.x - b.x) ^ 2 + (a.z - b.z) ^ 2 >= ((a.span + b.span) / 2) ^ 2).toBe(true)
					end
				end
			end
		end
		t.expect(placed > 1000).toBe(true)
	end)
	t.test("rules nothing fits into say so", function()
		local r = rules()
		r.kinds[1].where = "way"
		t.expect(function()
			M.make(r, 1)
		end).toThrow("start")
		r = rules()
		r.length = 3
		t.expect(M.make(r, 1).rooms[2].kind).toBe("rest")
		r = rules()
		r.length = 20
		r.kinds = { kind("a", "start"), kind("b", "way", { most = 2 }), kind("c", "finish"), kind("d", "side") }
		t.expect(function()
			M.make(r, 1)
		end).toThrow("No map fits")
	end)
	t.test("a broken plan is noticed", function()
		local r = rules()
		local plan = M.make(r, 5)
		table.remove(plan.doors, 3)
		t.expect(M.wrong(plan, r) ~= nil).toBe(true)
		plan = M.make(r, 5)
		plan.rooms[4].x, plan.rooms[4].z = plan.rooms[2].x, plan.rooms[2].z
		t.expect(M.wrong(plan, r) ~= nil).toBe(true)
	end)
end
