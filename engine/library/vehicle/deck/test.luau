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
		-- A knock for a moment takes nobody from their work, lying on the side does.
		local tipped = table.clone(s)
		tipped.roll = 40
		t.expect(M.calm(tipped, list, 20000)).toBe(false)
		t.expect(M.calm(tipped, list, 20000, true)).toBe(true)
		table.insert(list, { name = "Dust Field", kind = "field", at = 4500, length = 1500, width = 120, stop = true })
		t.expect(M.calm(s, list, 20000)).toBe(true)
		s.fuel = 30
		t.expect(M.calm(s, list, 20000)).toBe(false)
		s.fuel, s.y = 90, 50
		t.expect(M.calm(s, list, 20000)).toBe(false)
	end)
	t.test("beside a place of the map it rolls to its berth and stands straight", function()
		for _, at in { 9150, 9700 } do
			local s, list = lifted()
			local rock: any = { name = "the rock", kind = "field", at = 9000, length = 2600, width = 140, visit = true, done = false, berth = 9910 }
			table.insert(list, 1, rock)
			s.x, s.y, s.vx, s.vy, s.side, s.heading = at, 0.4, 88, -3, 20, 1
			s.gear, s.gearWanted, s.throttle, s.roll, s.turn, s.pitch, s.top = 1, 1, 0, 0, 0, 2, 200
			run(s, list, 40, { x = 0, y = 0, pilot = true, assist = 0 })
			t.expect(s.phase).toBe("stopped")
			t.expect(math.abs(s.x - rock.berth) < 6).toBe(true)
			t.expect(rock.berth >= 9910).toBe(true)
			t.expect(math.abs(s.side) < 8 and math.abs(s.heading) < 2).toBe(true)
		end
	end)
	t.test("where somebody waits it comes down with a full tank too, once", function()
		local s, list = lifted()
		s.x, s.y, s.fuel, s.gearWanted = 2000, 200, 90, 0
		local rock: any = { name = "the rock", kind = "field", at = 9000, length = 2000, width = 200, stop = true, visit = true, done = false }
		table.insert(list, 1, rock)
		t.expect((M.pump(s, list) :: any).name).toBe("the rock")
		t.expect((M.advice(s, list, c))).toBe("On course")
		s.x, s.y = 7600, 100
		t.expect((M.advice(s, list, c))).toBe("Wheels down")
		t.expect(M.calm(s, list, 20000)).toBe(false)
		-- Flown past it lies ahead once more, not the end of the way.
		local last = list[#list].at
		t.expect(M.again(list, 11200, 3600)).toBe(true)
		t.expect(rock.at).toBe(14800)
		t.expect(list[#list].at).toBe(last)
		rock.done = true
		t.expect(M.pump(s, list)).toBe(nil)
	end)
	t.test("whoever never pulls up does not roll on forever", function()
		local s = M.new(2)
		local list: any = { { name = "home", kind = "runway", at = -200, length = 1500, width = 70 }, { name = "the end", kind = "runway", at = 20000, length = 1500, width = 70 } }
		s.engines[1].on, s.engines[2].on, s.throttle, s.brake = true, true, 1, false
		run(s, list, 60)
		t.expect(s.phase).toBe("crashed")
		t.expect(s.x > 1300 and s.x < 2400).toBe(true)
	end)
	t.test("it is heavy: the wing swings in and swings out", function()
		local s, list = lifted()
		run(s, list, 12)
		run(s, list, 0.2, { x = 1, y = 0, pilot = true, assist = 1 })
		local early = s.turn
		run(s, list, 0.8, { x = 1, y = 0, pilot = true, assist = 1 })
		t.expect(early > 5 and s.turn > early * 1.4).toBe(true)
		local roll = s.roll
		run(s, list, 0.15)
		t.expect(s.roll > roll).toBe(true)
		run(s, list, 8)
		t.expect(math.abs(s.roll) < 2).toBe(true)
	end)
	t.test("the autopilot goes to its height and speed and back to the way", function()
		local s, list = lifted()
		s.gearWanted, s.throttle = 0, 0.8
		run(s, list, 14)
		s.side = 180
		s.auto.on, s.auto.thrust, s.auto.height, s.auto.speed = true, true, 420, 150
		run(s, list, 90, { x = 0, y = 0, pilot = false, assist = 1 })
		t.expect(math.abs(s.y - 420) < 12).toBe(true)
		t.expect(math.abs(s.vx - 150) < 8).toBe(true)
		t.expect(math.abs(s.side) < 25).toBe(true)
		s.auto.route, s.auto.heading, s.auto.height = false, 12, 300
		run(s, list, 40, { x = 0, y = 0, pilot = false, assist = 1 })
		t.expect(math.abs(s.heading - 12) < 4).toBe(true)
		t.expect(math.abs(s.y - 300) < 12).toBe(true)
	end)
	t.test("it never climbs itself into a stall", function()
		local s, list = lifted()
		s.gearWanted, s.throttle = 0, 0.8
		run(s, list, 14)
		s.auto.on, s.auto.height = true, 690
		s.throttle = 0.1
		local fell = false
		for _ = 1, 20 * 40 do
			M.step(s, 0.05, { x = 0, y = 0, pilot = true, assist = 1 }, {}, list, c)
			fell = fell or s.stall
		end
		t.expect(fell).toBe(false)
	end)
	t.test("spoilers, brake and reverse make the way out shorter", function()
		local function out(plan: (any) -> ()): number
			local list = { { name = "Long", kind = "runway", at = 0, length = 9000, width = 100 } }
			local s = ready()
			s.x, s.y, s.vx, s.vy, s.ground, s.flown, s.phase, s.throttle = 100, 0.1, 95, -3, false, true, "flying", 0
			s.top = 400
			for _ = 1, 20 * 60 do
				if s.ground then
					plan(s)
				end
				M.step(s, 0.05, calm, {}, list, c)
			end
			t.expect(s.phase).toBe("stopped")
			return s.x
		end
		local brake = out(function(s)
			s.brake, s.spoilersWanted = true, 0
		end)
		local wings = out(function(s)
			s.brake = true
		end)
		local all = out(function(s)
			s.brake = true
			s.reverse = s.vx > 20
			s.throttle = if s.reverse then 0.8 else 0
		end)
		t.expect(wings < brake).toBe(true)
		t.expect(all < wings).toBe(true)
	end)
	t.test("the last studs above the ground carry", function()
		local function sink(height: number): number
			local s, list = ready(), strips()
			s.x, s.y, s.vx, s.vy, s.ground, s.flown, s.phase = 9100, height, 90, 0, false, true, "flying"
			s.pitch = 4
			M.step(s, 0.05, { x = 0, y = 0, pilot = false, assist = 0 }, {}, list, c)
			return s.vy
		end
		t.expect(sink(3) > sink(300)).toBe(true)
	end)
	t.test("still air moves a little and never throws anybody", function()
		for i = 1, 300 do
			local e = M.air(i / 5, 160)
			t.expect(math.abs(e.roll :: number) < 2.2 and math.abs(e.pitch :: number) < 0.6).toBe(true)
		end
	end)
	t.test("the autopilot says no with a reason and lets go when it gets rough", function()
		local s = ready()
		s.x, s.y, s.vx, s.ground, s.flown, s.phase = 3000, 300, 150, false, true, "flying"
		for _, e in s.engines do
			e.on = true
		end
		t.expect(M.refuse(s, c)).toBe(nil)
		t.expect(M.release(s)).toBe(nil)
		s.engines[1].on, s.engines[1].broken = false, true
		t.expect(M.refuse(s, c) ~= nil).toBe(true)
		t.expect(M.release(s) ~= nil).toBe(true)
		s.engines[1].on, s.engines[1].broken = true, false
		s.roll = 44
		t.expect(M.release(s) ~= nil).toBe(true)
		s.roll, s.y = 0, 20
		t.expect(M.refuse(s, c) ~= nil).toBe(true)
	end)
	t.test("a knob stops at what the plane can do", function()
		t.expect(M.told("height", 0, -1, c)).toBe(60)
		t.expect(M.told("height", 99999, 1, c)).toBe(c.ceiling)
		t.expect(M.told("heading", 38, 1, c)).toBe(38)
		t.expect(M.told("speed", 0, -1, c) > c.stall).toBe(true)
	end)
	t.test("a flight that begins in the air stays there by itself", function()
		local list, s = strips(), M.new(2)
		M.aloft(s, 20, 9000, c)
		t.expect(s.x).toBe(1800)
		local from = s.y
		for _ = 1, 400 do
			t.expect(M.step(s, 0.05, { x = 0, y = 0, pilot = false, assist = 0 }, M.air(1, s.vx), list, c)).toBe(nil)
		end
		t.expect(s.phase).toBe("flying")
		t.expect(math.abs(s.y - from) < 30 and math.abs(s.roll) < 8 and not s.stall).toBe(true)
		t.expect(M.release(s)).toBe(nil)
	end)
	t.test("says how long until a place comes in one short line", function()
		t.expect(M.when("the lighthouse rock", 28500, 150)).toBe("Lighthouse rock in 190 s")
		t.expect(M.when("Gull Island", 100, 10)).toBe("Gull Island in 10 s")
	end)
	t.test("a heavy wheel turns it less, lost lamps add up", function()
		local e = M.sum({ a = { grip = 0.3, dark = 0.4 }, b = { grip = 0.3, dark = 0.9 } })
		t.expect(math.abs(e.grip - 0.6) < 0.001 and e.dark == 1).toBe(true)
		local function rolled(grip: number): number
			local list, s = strips(), M.new(2)
			M.aloft(s, 20, 9000, c)
			for _ = 1, 20 do
				M.step(s, 0.05, { x = 1, y = 0, pilot = true, assist = 0 }, { grip = grip } :: any, list, c)
			end
			return s.roll
		end
		t.expect(rolled(0.6) < rolled(0) * 0.6).toBe(true)
	end)
end
