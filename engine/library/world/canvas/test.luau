--!strict
local M = require("./shared") :: any
return function(t: any)
	t.test("a line has no gaps, whichever way it goes", function()
		for _, to in { Vector2.new(9, 3), Vector2.new(-4, 12), Vector2.new(1, 1), Vector2.new(1, -7) } do
			local last = nil
			for _, at in M.line(Vector2.new(1, 1), to) do
				assert(not last or math.max(math.abs(at.X - last.X), math.abs(at.Y - last.Y)) <= 1, "A gap")
				last = at
			end
			assert(last == to, "It does not arrive")
		end
	end)
	t.test("a brush stays on the paper and tells what was there", function()
		local grid = M.grid(6, 4)
		local n = 0
		M.paint(grid, { Vector2.new(1, 1), Vector2.new(6, 4), Vector2.new(30, 30) }, 3, "2", function(_, _, was)
			assert(was == ".", "Wrong before")
			n += 1
		end)
		assert(n == 8 and #M.texts(grid)[1] == 6, `{n} fields`)
		M.paint(grid, { Vector2.new(1, 1) }, 1, "2", function()
			error("Nothing has changed")
		end)
	end)
	t.test("points as a text and back, nothing else", function()
		local points = { Vector2.new(1, 2), Vector2.new(33, -1) }
		local back = M.unpack(M.pack(points))
		assert(back[1] == points[1] and back[2] == points[2], "Lost on the way")
		assert(not M.unpack("") and not M.unpack("1,2;x") and not M.unpack("999,1") and not M.unpack(string.rep("1,1;", 60)), "It takes anything")
	end)
	t.test("a template counts what is right and what is beside it", function()
		local template = { "22", ".." }
		local grid = M.grid(2, 2)
		assert(M.match(grid, template) == 0, "Bare paper is not done")
		M.paint(grid, { Vector2.new(1, 1), Vector2.new(2, 1) }, 1, "2", function() end)
		assert(M.match(grid, template) == 1, "Done is done")
		M.paint(grid, { Vector2.new(1, 2), Vector2.new(2, 2) }, 1, "2", function() end)
		assert(M.match(grid, template) == 0.5, "Painting everything full is no answer")
	end)
	t.test("rows of a picture", function()
		assert(M.rows(32, 10, 5) == 16 and M.rows(48, 1, 60) == 48, "Wrong number")
		local grid = M.grid(3, 2, { "1?v", "0" })
		assert(M.texts(grid)[1] == "1.v" and M.texts(grid)[2] == "0..", "Strange signs stay out")
	end)
end
