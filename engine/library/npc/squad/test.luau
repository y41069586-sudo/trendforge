--!strict
local M = require("./shared") :: any
return function(t: any)
	t.test("they stand in rows", function()
		assert(M.place(1, 2, 4).X == -2 and M.place(2, 2, 4).X == 2 and M.place(6, 6, 4).Z == 8 and M.place(6, 6, 4).X == 0, "Wrong places")
	end)
	t.test("orders say how far they go", function()
		assert(M.leash("attack", 30, 50) == math.huge and M.leash("go", 30, 50) == 50 and M.leash("follow", 30, 50) == 30, "Wrong leash")
	end)
	t.test("big ones take more room", function()
		assert(M.room({ a = 2, b = 1 }, function(key: string)
			return if key == "a" then 1 else 4
		end) == 6, "Wrong room")
	end)
end
