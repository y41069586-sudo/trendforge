--!strict
local M = require("./shared")
local motion = require("../motion/shared")
return function(t: any)
	t.test("every dance begins where it ends, so nobody jerks", function()
		for name, one in M.moves do
			if one.loop then
				local a, b = one.keys[1].pose, one.keys[#one.keys].pose
				for joint, v in a do
					t.expect({ name, joint, b[joint] }).toEqual({ name, joint, v })
				end
			end
		end
	end)
	t.test("own dances are read and shown", function()
		M.add(motion.motions, { { key = "hop", seconds = 1, loop = true, keys = { { at = 0, pose = "RightShoulder 10,0,-5 LeftHip 20,0,0" }, { at = 1, pose = "RightShoulder 30,0,-5" } } } })
		t.expect(motion.sample("emote_hop", 0).RightShoulder[1]).toBe(10)
		t.expect(motion.motions.emote_wave ~= nil).toBe(true)
		-- The list is shared with the tests of player/motion: leave it as it was.
		motion.motions.emote_hop = nil
	end)
end
