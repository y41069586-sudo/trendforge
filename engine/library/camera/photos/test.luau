--!strict
local M = require("./shared") :: any
return function(t: any)
	local eye, look = Vector3.new(0, 5, 0), Vector3.new(0, 0, -1)
	t.test("close and in the middle is best, far or at the edge is less, behind is nothing", function()
		assert(M.judge(eye, look, 70, 1.8, Vector3.new(0, 5, -8), 5) == 3, "Three stars")
		assert(M.judge(eye, look, 70, 1.8, Vector3.new(0, 5, -25), 5) == 2, "Two stars")
		assert(M.judge(eye, look, 70, 1.8, Vector3.new(0, 5, -90), 5) == 1, "One star")
		assert(M.judge(eye, look, 70, 1.8, Vector3.new(0, 5, -400), 5) == nil, "Too far")
		assert(M.judge(eye, look, 70, 1.8, Vector3.new(0, 5, 8), 5) == nil, "Behind")
		assert(M.judge(eye, look, 70, 1.8, Vector3.new(30, 5, -8), 5) == nil, "Outside")
		-- Zoom brings what is far closer.
		assert(M.judge(eye, look, 20, 1.8, Vector3.new(0, 5, -25), 5) == 3, "Zoom does nothing")
	end)
	t.test("a moment between two remembered ones", function()
		local frames = { { at = 1 }, { at = 2 }, { at = 4 } }
		local a, b, share = M.between(frames, 3)
		assert(a == 2 and b == 3 and share == 0.5, "Between")
		a, b, share = M.between(frames, 9)
		assert(a == 3 and b == 3 and share == 0, "At the end")
		assert(M.between(frames, 0) == 1, "Before it")
	end)
	t.test("every side sees it from somewhere else and not from inside", function()
		for _, side in { "front", "side", "above", "orbit" } do
			assert((M.eye(side, Vector3.zero, look, 0.5) - Vector3.zero).Magnitude > 8, side)
		end
		assert((M.eye("orbit", Vector3.zero, look, 0) - M.eye("orbit", Vector3.zero, look, 1)).Magnitude > 8, "It does not go round")
	end)
end
