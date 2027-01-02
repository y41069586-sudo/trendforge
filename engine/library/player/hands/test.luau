--!strict
local M = require("./shared")
return function(t: any)
	t.test("the verb of a button says what the hands do", function()
		for label, way in { ["Knead the dough"] = "knead", ["Turn the crank"] = "turn", ["Take pizza"] = "take", ["Cut"] = "cut", ["Load the sofa"] = "lift", ["Gear down"] = "press", [""] = "press" } do
			t.expect(M.way(label)).toBe(way)
		end
		-- Nobody pushes a small fuse with both hands.
		t.expect(M.way("Push in", 0.7)).toBe("press")
		t.expect(M.way("Push the car", 9)).toBe("push")
		t.expect(M.way("Fold 2", 1)).toBe("fold")
	end)
	t.test("a hand arrives before it works, then lets go, without a jump", function()
		for way in M.ways do
			for _, held in { 0, 0.05, 1.2 } do
				for _, pace in { 0.1, 1 } do
					local before = M.stroke(way, 0, nil, 0, pace) :: any
					t.expect(before.near).toBe(0)
					local most, deepest = 0, 0
					for i = 1, 400 do
						local s = i / 100
						local now = M.stroke(way, s, if s >= held then held else nil, 0, pace) :: any
						most = math.max(most, now.near)
						deepest = math.max(deepest, now.deep + now.back + now.up + math.abs(now.side) + math.abs(now.twist) / 90)
						t.expect(math.abs(now.near - before.near) < 0.35).toBe(true)
						t.expect(math.abs(now.deep - before.deep) < 0.15).toBe(true)
						t.expect(now.curl >= 0 and now.curl <= 1).toBe(true)
						before = now
					end
					t.expect(most > 0.99).toBe(true)
					if way ~= "hold" then
						t.expect(deepest > 0.1).toBe(true)
					end
					-- Nobody keeps their arms stretched out for ever.
					t.expect(before.near < 0.01).toBe(true)
				end
			end
		end
	end)
	t.test("a miss looks different from a hit", function()
		t.expect(M.slip(0.2).spread).toBe(1)
		t.expect(M.slip(0.2).side > 0.5).toBe(true)
		t.expect(M.slip(1).near < 0.01).toBe(true)
	end)
	t.test("the elbow bends down and the forearm keeps its length", function()
		for _, far in { 0.6, 1.5, 3, 6 } do
			local e = M.elbow({ 1.2, -1.5, 0.5 }, { 0.3, -1, -far }, 1.12, { 1, -1, 0 })
			local d = math.sqrt((e[1] - 0.3) ^ 2 + (e[2] + 1) ^ 2 + (e[3] + far) ^ 2)
			t.expect(math.abs(d - 1.12) < 0.06).toBe(true)
			t.expect(e[2] < -1).toBe(true)
		end
	end)
	t.test("hands go in turn at the same place", function()
		t.expect(M.hand(0.4, 1, true, "pat")).toBe(-1)
		t.expect(M.hand(-0.6, 1, false, "press")).toBe(-1)
		t.expect(M.hand(-0.6, 1, true, "press")).toBe(1)
	end)
end
