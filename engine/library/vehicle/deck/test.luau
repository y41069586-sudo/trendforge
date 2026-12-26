--!strict
local M = require("./shared")

return function(t: any)
	local c = { stall = 70, cruise = 160, power = 14, ceiling = 700, burn = 0.35, strength = 1, gravity = 32 }
	local function strips()
		return {
			{ name = "Home", kind = "runway", at = -100, length = 1500, width = 60 },
			{ name = "Goal", kind = "runway", at = 9000, length = 1400, width = 60 },
		}
	end
	local function ready(): any
		local s = M.new(2)
		s.brake, s.throttle = false, 1
		s.engines[1].on, s.engines[2].on = true, true
		return s
	end
	local calm = { x = 0, y = 0, pilot = true, assist = 1 }
	local function run(s: any, list: any, seconds: number, input: any?, e: any?): { string }
		local events = {}
		for _ = 1, math.floor(seconds * 20) do
			local event = M.step(s, 0.05, input or calm, e or {}, list, c)
			if event then
				table.insert(events, event)
			end
		end
		return events
	end
	local function lifted(): (any, any)
		local s, list = ready(), strips()
		run(s, list, 9)
		run(s, list, 4, { x = 0, y = 1, pilot = true, assist = 1 })
		return s, list
	end
	t.test("it stands still with the brake on and rolls without", function()
		local s, list = ready(), strips()
		s.brake = true
		run(s, list, 4)
		t.expect(s.vx).toBe(0)
		s.brake = false
		run(s, list, 4)
		t.expect(s.vx > 10).toBe(true)
		t.expect(s.ground).toBe(true)
	end)
	t.test("a hop while taking off ends nothing", function()
		local s, list = ready(), strips()
		run(s, list, 9)
		while s.ground do
			run(s, list, 0.05, { x = 0, y = 1, pilot = true, assist = 1 })
		end
		local events = run(s, list, 3, { x = 0, y = -1, pilot = true, assist = 1 })
		t.expect(events[1]).toBe("hopped")
		t.expect(s.phase).toBe("rolling")
		t.expect(s.touch).toBe(nil)
	end)
	t.test("without engines nothing happens", function()
		local s, list = ready(), strips()
		s.engines[1].on, s.engines[2].on = false, false
		run(s, list, 10)
		t.expect(s.vx).toBe(0)
	end)
	t.test("it only leaves the ground with speed and a lifted nose", function()
		local s, list = ready(), strips()
		run(s, list, 2, { x = 0, y = 1, pilot = true, assist = 1 })
		t.expect(s.ground).toBe(true)
		s, list = lifted()
		t.expect(s.ground).toBe(false)
		t.expect(s.x < 1400).toBe(true)
		run(s, list, 10)
		t.expect(s.y > 60).toBe(true)
	end)
	t.test("with calm hands it levels off and keeps its height", function()
		local s, list = lifted()
		s.gearWanted, s.throttle = 0, 0.7
		run(s, list, 15)
		local before = s.y
		run(s, list, 15)
		t.expect(math.abs(s.y - before) < 60).toBe(true)
		t.expect(s.vx > 110 and s.vx < 190).toBe(true)
	end)
	t.test("wheels and flaps slow it down", function()
		local s, list = lifted()
		s.gearWanted, s.throttle = 0, 0.7
		run(s, list, 25)
		local fast = s.vx
		s.gearWanted, s.flapsWanted = 1, 1
		run(s, list, 20)
		t.expect(s.vx < fast - 25).toBe(true)
	end)
	t.test("a dead engine pulls to its side, a pilot can hold against it", function()
		local s, list = lifted()
		s.gearWanted = 0
		run(s, list, 12)
		s.engines[2].broken = true
		run(s, list, 5, { x = 0, y = 0, pilot = false, assist = 0 })
		t.expect(s.roll > 8).toBe(true)
		local height = s.y
		local steer = { x = 0, y = 0, pilot = true, assist = 1 }
		for _ = 1, 400 do
			steer.x = math.clamp(-s.roll / 12, -1, 1)
			M.step(s, 0.05, steer, {}, list, c)
		end
		t.expect(math.abs(s.roll) < 5).toBe(true)
		t.expect(s.y > height - 60).toBe(true)
	end)
	t.test("too slow means it falls", function()
		local s, list = lifted()
		run(s, list, 10)
		s.throttle = 0
		local fell = false
		for _ = 1, 600 do
			M.step(s, 0.05, { x = 0, y = 1, pilot = true, assist = 0 }, {}, list, c)
			fell = fell or s.stall
		end
		t.expect(fell).toBe(true)
	end)
	-- Somebody who follows the advice and pulls up a little at the end.
	local function approach(s: any, list: any, gear: number): { string }
		local events = {}
		local goal = list[#list]
		for _ = 1, 20 * 240 do
			local left = goal.at + 250 - s.x
			local want = math.clamp(left * 0.11, 0, 260)
			local climb = if s.y > 22 then math.clamp((want - s.y) * 0.25, -14, 12) else -3
			local pitch = if s.ground then 0 else math.clamp((climb - s.vy) * 0.2, -1, 1)
			if left < 2600 then
				s.gearWanted, s.flapsWanted = gear, 1
			else
				s.gearWanted = 0
			end
			s.throttle = if s.ground then 0 else math.clamp(0.5 + ((if left < 2600 then 92 else 150) - s.vx) * 0.04, 0, 1)
			s.brake = s.ground
			local event = M.step(s, 0.05, { x = 0, y = pitch, pilot = true, assist = 1 }, {}, list, c)
			if event then
				table.insert(events, event)
			end
		end
		return events
	end
	t.test("a careful approach ends softly on the runway", function()
		local s, list = lifted()
		approach(s, list, 1)
		t.expect(s.phase).toBe("stopped")
		t.expect(s.touch.name).toBe("Goal")
		t.expect(s.touch.grade).toBe("soft")
		t.expect(M.stars(s.touch, 1, true)).toBe(3)
	end)
	t.test("on its belly it is harder but survives", function()
		local s, list = lifted()
		approach(s, list, 0)
		t.expect(s.phase).toBe("stopped")
		local wheels, other = lifted()
		approach(wheels, other, 1)
		t.expect(s.hardest > wheels.hardest * 1.4).toBe(true)
	end)
	t.test("from high up without flying it ends badly", function()
		local s, list = lifted()
		run(s, list, 8)
		s.throttle = 0
		s.engines[1].on, s.engines[2].on = false, false
		run(s, list, 60, { x = 0, y = -1, pilot = true, assist = 0 })
		t.expect(s.phase).toBe("crashed")
		t.expect(M.stars(s.touch, 1, true)).toBe(0)
	end)
	t.test("water wants no wheels", function()
		local list = { { name = "River", kind = "river", at = 0, length = 9000, width = 200 } }
		local function drop(gear: number): number
			local s = M.new(2)
			s.x, s.y, s.vx, s.vy, s.ground, s.flown, s.phase = 100, 0.1, 90, -8, false, true, "flying"
			s.gear, s.gearWanted = gear, gear
			M.step(s, 0.05, calm, {}, list, c)
			return s.touch.jolt
		end
		t.expect(drop(1) > drop(0) * 1.5).toBe(true)
	end)
	t.test("somebody on the wing outweighs three inside", function()
		local inside = M.balance({ { 3 }, { 3 }, { 3 } }, 24, 14)
		local out = M.balance({ { 20 } }, 24, 14)
		t.expect((out.roll :: number) > (inside.roll :: number) * 3).toBe(true)
		t.expect((M.balance({ { -20 } }, 24, 14).roll :: number) < 0).toBe(true)
	end)
	t.test("effects add up and never take the whole wing", function()
		local sum = M.sum({ a = { lift = 0.5, roll = 4 }, b = { lift = 0.6, roll = -1, leak = 1 } })
		t.expect(sum.lift).toBe(0.75)
		t.expect(sum.roll).toBe(3)
		t.expect(sum.leak).toBe(1)
	end)
	t.test("leaks empty the tank and then it glides", function()
		local s, list = lifted()
		run(s, list, 25, nil, { leak = 5 })
		t.expect(s.fuel).toBe(0)
		run(s, list, 3)
		t.expect(s.engines[1].rpm < 0.2).toBe(true)
	end)
	t.test("whoever misses the last strip gets it again", function()
		local list = strips()
		t.expect(M.again(list, 10000, 3000)).toBe(false)
		t.expect(M.again(list, 10500, 3000)).toBe(true)
		t.expect(list[2].at).toBe(13500)
	end)
	t.test("the advice follows the flight", function()
		local s, list = M.new(2), strips()
		t.expect((M.advice(s, list, c))).toBe("Start the engines")
		s.engines[1].on = true
		t.expect((M.advice(s, list, c))).toBe("Release the brake")
		s = lifted()
		s.y = 100
		t.expect((M.advice(s, list, c))).toBe("Wheels up")
	end)
	t.test("bad air only blows on its stretch and to both sides", function()
		local list = { { from = 40, to = 60, strength = 20 } }
		t.expect(M.gust(list, 30, 3).roll).toBe(nil)
		local low, high = 0, 0
		for i = 1, 400 do
			local roll = M.gust(list, 50, i / 10).roll :: number
			low, high = math.min(low, roll), math.max(high, roll)
		end
		t.expect(low < -12 and high > 12).toBe(true)
		t.expect(low >= -20 and high <= 20).toBe(true)
	end)
	t.test("over the runway nobody is told to be too high", function()
		local s, list = M.new(2), strips()
		s.phase, s.ground, s.flown, s.x, s.y, s.vx, s.flapsWanted = "flying", false, true, 9010, 20, 90, 1
		t.expect((M.advice(s, list, c))).toBe("Bring it in")
	end)
	t.test("easy is calmer and hard is rougher than medium", function()
		t.expect(M.hard(1) < M.hard(2) and M.hard(2) < M.hard(3)).toBe(true)
		t.expect(M.hard(nil)).toBe(1)
		local list = { { from = 40, to = 60, strength = 20 } }
		local soft = M.gust(list, 50, 2, M.hard(1)).roll :: number
		local wild = M.gust(list, 50, 2, M.hard(3)).roll :: number
		t.expect(math.abs(soft) < math.abs(wild)).toBe(true)
	end)
	t.test("a pilot low on fuel is sent to the stop on the way, a full one is not", function()
		local s, list = lifted()
		s.x, s.y, s.gearWanted, s.flapsWanted = 2000, 200, 0, 0
		table.insert(list, 2, { name = "Dust Field", kind = "field", at = 7000, length = 1500, width = 120, stop = true })
		s.fuel = 90
		t.expect((M.advice(s, list, c))).toBe("On course")
		s.fuel = 30
		t.expect((M.advice(s, list, c))).toBe("Fuel is low")
		s.x, s.y = 6200, 100
		t.expect((M.advice(s, list, c))).toBe("Wheels down")
		-- Just above the ground nobody is sent up again while there is runway left.
		s.x, s.y, s.gearWanted, s.flapsWanted = 7900, 12, 1, 1
		t.expect((M.advice(s, list, c))).toBe("Set it down now")
		s.gearWanted, s.stuck = 0, true
		t.expect((M.advice(s, list, c))).toBe("The wheels are stuck")
		s.y = 200
		t.expect(M.pump(s, list)).toBe(nil)
		s.x = 8600
		t.expect((M.advice(s, list, c)) == "Fuel is low").toBe(false)
	end)
	t.test("alone on board the wheel may be left only high up and far from any ground to land on", function()
		local s, list = lifted()
		s.x, s.y, s.roll = 2000, 200, 0
		t.expect(M.calm(s, list, 20000)).toBe(true)
		t.expect(M.calm(s, list, 4000)).toBe(false)
		table.insert(list, { name = "Dust Field", kind = "field", at = 4500, length = 1500, width = 120, stop = true })
		t.expect(M.calm(s, list, 20000)).toBe(true)
		s.fuel = 30
		t.expect(M.calm(s, list, 20000)).toBe(false)
		s.fuel, s.y = 90, 50
		t.expect(M.calm(s, list, 20000)).toBe(false)
	end)
end
