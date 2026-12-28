--!strict
local M = require("./shared")

return function(t: any)
	t.test("missing targets rejected and default frees camera", function()
		t.expect(M.valid("fixed", nil)).toBe(false)
		t.expect(M.scripted("default")).toBe(false)
		t.expect(M.valid("overhead", nil)).toBe(true)
	end)
	t.test("hands work at a table, not on the floor and not at a sign", function()
		t.expect(M.desk(0, 3.2)).toBe(true)
		t.expect(M.desk(0, 0.4)).toBe(false)
		t.expect(M.desk(0, 7)).toBe(false)
	end)
	t.test("the work lies free beside the own body", function()
		-- Somebody looks to -z at a table in front of them.
		local eye, look = M.work({ 0, 4.5, 0 }, { 0, 3, -2.6 }, 1)
		t.expect(eye[1] > 1.5 and eye[2] > 5.5 and eye[3] > 0).toBe(true)
		t.expect(look[3] < -2.6).toBe(true)
		-- Where the line from the eye to the work passes the body it is beside it.
		local share = eye[3] / (eye[3] + 2.6)
		t.expect(eye[1] * (1 - share) > 1).toBe(true)
		-- And the same the other way round.
		local back = M.work({ 0, 4.5, 0 }, { 0, 3, 2.6 }, 1)
		t.expect(back[1] < -1.5 and back[3] < 0).toBe(true)
		-- A wall on the right: the left shoulder is as good.
		local left = M.work({ 0, 4.5, 0 }, { 0, 3, -2.6 }, -1)
		t.expect(left[1]).toBe(-eye[1])
	end)
	t.test("who throws sees themselves and where it goes", function()
		t.expect(M.aims({ 0, 3, 0 }, nil)).toBe(false)
		t.expect(M.aims({ 0, 3, 0 }, { 1, 3, 1 })).toBe(false)
		t.expect(M.aims({ 0, 3, 0 }, { 0, 3, -12 })).toBe(true)
		local eye, look = M.aim({ 0, 4.5, 0 }, { 0, 3, -2 }, { 0, 3, -12 }, 1)
		t.expect(eye[3] > 4 and eye[1] > 1.5).toBe(true)
		t.expect(look[3] < -9).toBe(true)
		-- With the back to the table the camera goes behind the table.
		local far = M.aim({ 0, 4.5, 0 }, { 0, 3, 3 }, { 0, 3, -12 }, 1)
		t.expect(far[3] > 7).toBe(true)
	end)
end
