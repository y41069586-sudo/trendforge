--!strict
local M = require("./shared")
return function(t: any)
	local cfg = {
		seconds = 60, pause = 5, drain = 1, crowd = 0.5, supply = 20, storm = 20, warning = 2,
		heart = "fire", fuel = "logs", danger = "blizzard",
	}
	t.test("more players drain the heart faster", function()
		t.expect(M.drain(1, cfg)).toBe(1)
		t.expect(M.drain(3, cfg)).toBe(2)
	end)
	t.test("nothing happens before the first feeding", function()
		local r = M.new()
		t.expect((M.step(r, 50, 1, cfg))).toBe(nil)
		t.expect(r.charge).toBe(60)
		t.expect(M.feed(r, cfg)).toBe(true)
		t.expect(r.phase).toBe("Playing")
		t.expect(r.charge).toBe(80)
	end)
	t.test("an unattended heart goes out and a fed one lasts", function()
		local r = M.new()
		M.feed(r, cfg)
		local fast = table.clone(cfg)
		fast.drain = 2
		local phase
		for _ = 1, 40 do
			phase = M.step(r, 1, 1, fast) or phase
		end
		t.expect(phase).toBe("Lost")
		t.expect(M.feed(r, cfg)).toBe(false)
		r = M.new()
		M.feed(r, cfg)
		for i = 1, 60 do
			phase = M.step(r, 1, 1, cfg) or phase
			if i % 15 == 0 then
				M.feed(r, cfg)
			end
		end
		t.expect(phase).toBe("Won")
		t.expect(r.held).toBe(60)
	end)
	t.test("storms repeat, but not in the last seconds", function()
		local r = M.new()
		M.feed(r, cfg)
		local at = {}
		for i = 1, 59 do
			local _, storm = M.step(r, 1, 1, cfg)
			if storm then
				table.insert(at, i)
			end
			M.feed(r, cfg)
		end
		t.expect(table.concat(at, ",")).toBe("20,40")
	end)
	t.test("the next step depends on hands and charge", function()
		local r = M.new()
		t.expect((M.advice(r, false, cfg))).toBe("Fetch logs")
		t.expect((M.advice(r, true, cfg))).toBe("Feed the fire")
		M.feed(r, cfg)
		r.charge = 10
		t.expect((M.advice(r, false, cfg))).toBe("Fetch logs now")
	end)
end
