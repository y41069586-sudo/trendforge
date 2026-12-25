--!strict
local M = require("./shared")
local kinds = {
	{ name = "Slime", need = 3, area = "A" },
	{ name = "Golem", need = 2, area = "B" },
	{ name = "King", need = 1, area = "C", boss = true, attack = "slam" },
}
local field = { x = 0, z = 0, w = 40, d = 40, stones = { { x = 0, z = 0, r = 6 } } }
return function(t: any)
	t.test("limbs are read from words", function()
		local list = M.limbs("LegL 1-4 -0.6,2,0;ArmR 5-9 1.4,4.5,0.1")
		t.expect(#list).toBe(2)
		t.expect(list[1].x).toBe(-0.6)
		t.expect(list[2].to).toBe(9)
	end)
	t.test("areas open one after the other", function()
		local d = { foes = {} } :: any
		t.expect(M.stage({}, kinds)).toBe(1)
		t.expect(M.open(d, kinds, "B")).toBe(false)
		d.foes.Slime = 3
		t.expect(M.open(d, kinds, "B")).toBe(true)
		t.expect(M.open(d, kinds, "A")).toBe(true)
		t.expect(M.open(d, kinds, "C")).toBe(false)
		d.foes.Golem = 9
		d.foes.King = 4
		t.expect(M.stage(d, kinds)).toBe(3)
	end)
	t.test("a blow hits in front, and the nearest one always", function()
		local ahead = { index = 1, x = 0, z = -6, size = 1 }
		local behind = { index = 2, x = 0, z = 5, size = 1 }
		local far = { index = 3, x = 0, z = -30, size = 1 }
		local hits = M.struck(0, 0, 0, -1, M.styles.blade, { ahead, far })
		t.expect(#hits).toBe(1)
		t.expect(M.struck(0, 0, 0, -1, M.styles.blade, { behind })[1]).toBe(2)
		t.expect(#M.struck(0, 0, 0, -1, M.styles.heavy, { ahead, behind, far })).toBe(2)
		t.expect(M.struck(0, 0, 0, -1, M.styles.ranged, { far })[1]).toBe(3)
		t.expect(#M.struck(0, 0, 0, -1, M.styles.blade, { far })).toBe(0)
	end)
	t.test("every third hit in a row is a strong one", function()
		local style = M.styles.blade
		t.expect(M.damage(10, style, 1, 1, 0.03, 1)).toBe(10)
		t.expect(M.damage(10, style, 1, 1, 0.03, 3)).toBe(16)
		t.expect(M.damage(10, style, 1, 11, 0.03, 1)).toBe(13)
	end)
	t.test("marked ground can be left in time", function()
		-- Running speed 16, the warning lasts longer than the way out.
		for _, move in { "leap", "slam", "spit", "charge" } do
			local kind = { attack = move }
			for _, bulk in { 1.2, 2.4 } do
				for _, shape in M.attack(move, 0, 0, 0, -6, bulk, math.random) do
					t.expect(M.inside(shape, 0, -5, 0)).toBe(true)
					local free = false
					for i = 0, 15 do
						local a = i * math.pi / 8
						local go = M.warning(kind, 1) * 16
						free = free or not M.inside(shape, math.sin(a) * go, -5 + math.cos(a) * go, 0)
					end
					t.expect(free).toBe(true)
				end
			end
		end
	end)
	t.test("between the lanes of a star one is safe", function()
		local safe = 0
		local shapes = M.attack("star", 0, 0, 0, -12, 5, math.random)
		for i = 0, 71 do
			local a = i * math.pi / 36
			local hit = false
			for _, shape in shapes do
				hit = hit or M.inside(shape, math.sin(a) * 18, math.cos(a) * 18, 0)
			end
			safe += if hit then 0 else 1
		end
		t.expect(safe > 20).toBe(true)
	end)
	t.test("a boss gets wilder", function()
		local boss = { boss = true, attack = "slam" }
		t.expect(M.move(boss, 1, 1)).toBe("slam")
		t.expect(M.move(boss, 0.5, 1)).toBe("rain")
		t.expect(M.move(boss, 0.1, 1)).toBe("star")
		t.expect(M.warning(boss, 0.1) < M.warning(boss, 1)).toBe(true)
		t.expect(M.health({ health = 100, boss = true }, 1, 2)).toBe(208)
		t.expect(M.coins({ coins = 10 }, 2) > 20).toBe(true)
	end)
	t.test("nobody walks through a stone or off the field", function()
		local x, z = 0, 30
		for _ = 1, 200 do
			x, z = M.step(field, x, z, 0, -30, 1.5, 1)
			t.expect(math.sqrt(x * x + z * z) >= 7.4).toBe(true)
			t.expect(math.abs(x) <= 40 and math.abs(z) <= 40).toBe(true)
		end
		t.expect(math.abs(x) + math.abs(z + 30) < 2).toBe(true)
		local homes = M.homes(field, 8, 2, 0, 1)
		t.expect(#homes).toBe(8)
		for _, h in homes do
			t.expect(h.z < 30).toBe(true)
			t.expect(math.sqrt(h.x * h.x + h.z * h.z) >= 8.9).toBe(true)
		end
	end)
end
