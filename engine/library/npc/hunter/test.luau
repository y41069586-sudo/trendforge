--!strict
local M = require("./shared")
-- Three corridors wide: the door in front, a loop, the hunter in the back.
local rows = "###d###/#.#s#.#/#.....#/#.###.#/#o#h#o#/#.....#/#######"
return function(t: any)
	local maze = M.maze(rows)
	t.test("a maze is read from its rows", function()
		t.expect(maze.w).toBe(7)
		t.expect(maze.wide).toBe(4 * 4 + 3 * 12)
		t.expect(maze.xs[4]).toBe(0)
		t.expect(#M.list(maze, "o")).toBe(2)
		local c, r = M.cell(maze, 1, maze.zs[2])
		t.expect(c * 10 + r).toBe(42)
	end)
	t.test("ways go around walls and never onto a safe place", function()
		local way = M.way(maze, 4, 5, 2, 2)
		t.expect(way ~= nil).toBe(true)
		local c, r = 4, 5
		for _, step in way or {} do
			t.expect(math.abs(step.c - c) + math.abs(step.r - r)).toBe(1)
			t.expect(M.open(maze, step.c, step.r, true)).toBe(true)
			c, r = step.c, step.r
		end
		t.expect(c * 10 + r).toBe(22)
		t.expect(M.way(maze, 4, 5, 4, 2)).toBe(nil)
		t.expect(M.way(maze, 2, 5, 4, 2, true) ~= nil).toBe(true)
	end)
	t.test("nobody is seen through a wall or from too far", function()
		local x1, x2 = maze.xs[2], maze.xs[6]
		t.expect(M.sees(maze, x1, maze.zs[3], x2, maze.zs[3], 60)).toBe(true)
		t.expect(M.sees(maze, x1, maze.zs[3], x2, maze.zs[3], 20)).toBe(false)
		t.expect(M.sees(maze, x1, maze.zs[4], x2, maze.zs[4], 60)).toBe(false)
	end)
	t.test("more at once pays better than one by one", function()
		t.expect(M.pay(10, 1)).toBe(10)
		t.expect(M.pay(10, 3) > 3 * M.pay(10, 1)).toBe(true)
		t.expect(M.pay(10, 5) > M.pay(10, 3) + M.pay(10, 2)).toBe(true)
	end)
	t.test("mazes open one after the other", function()
		local mazes = { { area = "A", need = 3 }, { area = "B", need = 4 } }
		t.expect(M.stage({}, mazes)).toBe(1)
		t.expect(M.unlocked({}, mazes, 2)).toBe(false)
		t.expect(M.unlocked({ out = { A = 3 } }, mazes, 2)).toBe(true)
		t.expect(M.stage({ out = { A = 9, B = 9 } }, mazes)).toBe(2)
	end)
	t.test("the heart beats louder the closer it is", function()
		t.expect(M.dread(100, false)).toBe(0)
		t.expect(M.dread(10, true) > M.dread(40, true)).toBe(true)
		t.expect(M.dread(100, true) > 0).toBe(true)
	end)
	t.test("the goal always says what helps now", function()
		local function say(more: any): string
			local s: any = { have = 2, need = 8, carried = 0, limit = 3, hunted = false, inside = true, many = "coins", one = "coin", hunter = "Mummy", best = 2, last = false, place = "Tomb" }
			for k, v in more do
				s[k] = v
			end
			return (M.goal(s))
		end
		t.expect(say({})).toBe("Bring out coins (2/8)")
		t.expect(say({ carried = 1 })).toBe("Bring 1 coin to a green pad")
		t.expect(say({ carried = 3 })).toBe("Your bag is full, to a green pad!")
		t.expect(say({ hunted = true, carried = 3 })).toBe("Mummy is after you!")
		t.expect(say({ inside = false })).toBe("Go into Tomb")
		t.expect(say({ last = true, have = 9 })).toBe("Bring out 3 coins at once")
	end)
	t.test("after the last maze it gets more dangerous and pays more", function()
		local mazes = { { area = "A", need = 3 }, { area = "B", need = 4 } }
		t.expect(M.danger({ out = { A = 1, B = 90 } }, mazes)).toBe(0)
		t.expect(M.danger({ out = { A = 3, B = 4 + M.deep - 1 } }, mazes)).toBe(0)
		t.expect(M.danger({ out = { A = 3, B = 4 + M.deep } }, mazes)).toBe(1)
		t.expect(M.danger({ out = { A = 3, B = 90000 } }, mazes)).toBe(20)
		local fast, keen, more = M.harder(20)
		-- Never so fast that nobody gets away, and each step is worth it.
		t.expect(15.6 * fast < 16 * 1.45).toBe(true)
		t.expect(keen <= 1.4 and more > 2).toBe(true)
		t.expect((M.goal({ have = 9, need = 4, carried = 0, limit = 5, hunted = false, inside = true, many = "coins", one = "coin", hunter = "Mummy", best = 5, last = true, place = "Tomb", danger = 0 } :: any))).toBe("Danger 1: bring out coins (5/12)")
	end)
	t.test("gear changes what one can do", function()
		local carry, soft, seconds = M.worth({ gear = { bag = 2, soles = 1 } }, 3, 2)
		t.expect(carry).toBe(5)
		t.expect(soft < 1).toBe(true)
		t.expect(seconds).toBe(2)
	end)
end
