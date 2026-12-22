--!strict
local M = require("./shared")
return function(t: any)
	t.test("motions run smoothly and end where they should", function()
		for name, m in M.motions do
			local before = M.sample(name, 0) :: any
			for i = 1, 60 do
				local now = M.sample(name, m.seconds * i / 60 * 0.999) :: any
				for joint, a in now do
					local b = before[joint] or { 0, 0, 0 }
					for k = 1, 3 do
						-- No joint jumps, even in the fastest swing.
						t.expect(math.abs(a[k] - b[k]) < 45).toBe(true)
						t.expect(math.abs(a[k]) <= 205).toBe(true)
					end
				end
				before = now
			end
			t.expect(M.sample(name, m.seconds * 1.5) == nil).toBe(not m.loop)
		end
	end)
	t.test("looped motions close", function()
		for _, m in M.motions do
			if m.loop then
				local a, b = m.keys[1].pose, m.keys[#m.keys].pose
				for joint, v in a do
					t.expect(b[joint][1]).toBe(v[1])
				end
			end
		end
	end)
end
