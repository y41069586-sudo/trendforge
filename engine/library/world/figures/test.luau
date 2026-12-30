--!strict
local M = require("./shared")
local function bones(names: { string }): { any }
	local head = { bones = {}, meshes = {} }
	for i, name in names do
		local side = if name:sub(-1) == "L" and name ~= "Tail" then 1 elseif name:sub(-1) == "R" then -1 else 0
		table.insert(head.bones, { name, if i == 1 then 0 else 1, side, 1, 0 } :: any)
	end
	return M.read(buffer.create(1), head).bones
end
local walker = bones({ "Body", "Head", "ArmL", "ArmR", "LegL", "LegR", "Tail" })
local function at(act: string, since: number, more: any?): any
	local o = more or {}
	return M.pose(o.bones or walker, o.moves or {}, { act = act, t = o.t or since, since = since, step = o.step or 0, fast = o.fast or 0 })
end
return function(t: any)
	t.test("bytes come back as they were packed", function()
		local b = M.bytes("AP+AfwEC")
		t.expect(buffer.len(b)).toBe(6)
		t.expect({ buffer.readu8(b, 0), buffer.readu8(b, 1), buffer.readu8(b, 2), buffer.readu8(b, 3), buffer.readu8(b, 4), buffer.readu8(b, 5) }).toEqual({ 0, 255, 128, 127, 1, 2 })
		t.expect(buffer.len(M.bytes("AA=="))).toBe(1)
		t.expect(buffer.len(M.bytes("AAA="))).toBe(2)
	end)
	t.test("a mesh is read with its places, normals, colours and faces", function()
		-- One point in the middle of 0 to 2, upwards, red, and one face on it.
		local data = buffer.create(18)
		buffer.writeu16(data, 0, 65535)
		buffer.writeu16(data, 2, 0)
		buffer.writeu16(data, 4, 32768)
		buffer.writei8(data, 7, 127)
		buffer.writeu8(data, 9, 255)
		local f = M.read(data, { bones = { { "Body", 0, 0, 1, 0 } }, meshes = { { bone = 1, material = "Neon", low = { 0, 0, 0 }, high = { 2, 2, 2 }, points = 1, faces = 1 } } } :: any)
		local m = f.meshes[1]
		t.expect(m.at[1]).toBeCloseTo(2)
		t.expect(m.at[2]).toBeCloseTo(0)
		t.expect(m.at[3]).toBeCloseTo(1, 0.001)
		t.expect({ m.normal[1], m.normal[2], m.normal[3] }).toEqual({ 0, 1, 0 })
		t.expect({ m.color[1], m.color[2], m.color[3] }).toEqual({ 1, 0, 0 })
		t.expect(m.faces).toEqual({ 1, 1, 1 })
	end)
	t.test("names say what a bone is", function()
		t.expect((M.role("LegL"))).toBe("leg")
		t.expect((M.role("Tail"))).toBe("tail")
		t.expect((M.role("ClawR"))).toBe("arm")
		local role, back = M.role("LegBL")
		t.expect(role).toBe("leg")
		t.expect(back).toBe(true)
		t.expect((M.role("Lamp"))).toBe("part")
	end)
	t.test("everybody gets along the way it is built", function()
		t.expect(M.way(walker)).toBe("walk")
		t.expect(M.way(bones({ "Body", "WingL", "WingR" }))).toBe("fly")
		t.expect(M.way(bones({ "Body", "Tail" }))).toBe("swim")
		t.expect(M.way(bones({ "Body" }))).toBe("hop")
		t.expect((M.guess("walk", 0, 5))).toBe("idle")
		t.expect((M.guess("walk", 6, 5))).toBe("walk")
		t.expect((M.guess("walk", 25, 5))).toBe("run")
		t.expect((M.guess("fly", 0, 5))).toBe("fly")
	end)
	t.test("legs and arms of a walk go against each other", function()
		local p = at("walk", 0, { step = math.pi / 2 })
		t.expect(p.bones.LegL[4] * p.bones.LegR[4] < 0).toBe(true)
		t.expect(p.bones.LegL[4] * p.bones.ArmL[4] < 0).toBe(true)
		local run = at("run", 0, { step = math.pi / 2 })
		t.expect(math.abs(run.bones.LegL[4]) > math.abs(p.bones.LegL[4])).toBe(true)
	end)
	t.test("a foot that stands stays where it is", function()
		for _, one in { { "walk", 0.2 }, { "walk", 0.9 }, { "run", 0.8 } } do
			local act, fast = one[1], one[2]
			local person = bones({ "Body", "LegL", "LegR", "ShinL", "ShinR" })
			for _, b in person do
				b.at[2] = if b.role == "leg" then 2.3 else 1
			end
			local rate = M.rate(person, act, fast, 5)
			local _, duty = M.gait(act, fast)
			local low, high = math.huge, -math.huge
			for i = 1, 9 do
				local step = math.pi * 2 * duty * i / 10
				local p = M.pose(person, {}, { act = act, t = 0, since = 0, step = step, fast = fast })
				-- Where the sole of the left leg is on the ground.
				local sole = step / rate + 2.3 * math.sin(math.rad(p.bones.LegL[4]))
				low, high = math.min(low, sole), math.max(high, sole)
			end
			t.expect(high - low < 0.25).toBe(true)
		end
	end)
	t.test("a wheel turns by the way it went and not by the clock", function()
		local cart = bones({ "Body", "WheelL" })
		cart[2].at[2] = 1
		local function turned(gone: number, time: number): number
			return M.pose(cart, {}, { act = "idle", t = time, since = 0, step = 0, fast = 0, gone = gone }).bones.WheelL[4]
		end
		t.expect(turned(3, 1)).toBeCloseTo(turned(3, 9), 1e-6)
		t.expect(turned(math.pi, 0)).toBeCloseTo(180, 1e-4)
		t.expect(turned(0.5, 0) > 300).toBe(true)
	end)
	t.test("three of six legs always stand", function()
		local head = { bones = {}, meshes = {} }
		for i, name in { "Body", "LegFL", "LegFR", "LegML", "LegMR", "LegBL", "LegBR" } do
			head.bones[i] = { name, 0, if name:sub(-1) == "R" then 1 else -1, 1, 0 }
		end
		local figure = M.read(nil, head)
		local p = M.pose(figure.bones, {}, { act = "walk", t = 0, since = 0, step = 1, fast = 0.4 }).bones
		t.expect(p.LegFL[4]).toBeCloseTo(p.LegBL[4], 0.001)
		t.expect(p.LegFL[4]).toBeCloseTo(p.LegMR[4], 0.001)
		t.expect(p.LegFL[4] * p.LegML[4] < 0).toBe(true)
	end)
	t.test("four legs trot in diagonal pairs", function()
		local four = bones({ "Body", "LegFL", "LegFR", "LegBL", "LegBR" })
		local p = at("walk", 0, { bones = four, step = 1 })
		t.expect(p.bones.LegFL[4]).toBeCloseTo(p.bones.LegBR[4], 0.001)
		t.expect(p.bones.LegFL[4] * p.bones.LegBL[4] < 0).toBe(true)
	end)
	t.test("every act moves something and what happens once ends where it began", function()
		for act, long in M.once do
			local moved = 0
			for i = 1, 9 do
				local p = at(act, long * i / 10)
				moved += math.abs(p.root[2]) + math.abs(p.root[4]) + math.abs(p.root[5]) + math.abs(p.root[6]) + math.abs(p.bones.Head[4]) + math.abs(p.bones.Head[5])
			end
			t.expect(moved > 5).toBe(true)
			if act ~= "die" then
				local p = at(act, long)
				t.expect(math.abs(p.root[2]) < 0.05).toBe(true)
				t.expect(math.abs(p.root[7] - 1) < 0.1).toBe(true)
				t.expect(math.abs(p.root[5] % 360) < 1 or math.abs(p.root[5] % 360) > 359).toBe(true)
			end
		end
		for _, act in M.always do
			t.expect(at(act, 1).tall > 0.7).toBe(true)
		end
	end)
	t.test("an attack draws back before it hits", function()
		t.expect(at("attack", 0.18).root[3] > 0).toBe(true)
		t.expect(at("attack", 0.27).root[3] < -0.8).toBe(true)
	end)
	t.test("acts flow into each other, the short way round", function()
		local a, b = at("idle", 0), at("idle", 0)
		a.root[5], b.root[5] = 350, 10
		local half = M.mix(a, b, 0.5)
		t.expect(half.root[5] % 360).toBeCloseTo(0, 0.001)
		t.expect(M.mix(a, b, 1)).toBe(b)
		t.expect(M.mix(nil, b, 0)).toBe(b)
	end)
	t.test("arms that hold something stay where they were put", function()
		local free = { { name = "ArmL", parent = 0, at = { 0.6, 4, 0 }, side = 1, role = "arm", back = false } }
		local held = { { name = "ArmL", parent = 0, at = { 0.6, 4, 0 }, side = 1, role = "arm", back = false, posed = true } }
		local function arm(own: any, act: string)
			return M.pose(own, {}, { act = act, t = 0.68, since = 0.4, step = 1, fast = 0.5 }).bones.ArmL
		end
		t.expect(math.abs(arm(free, "idle")[6]) > 3).toBe(true)
		t.expect(arm(held, "idle")[6]).toBe(0)
		t.expect(math.abs(arm(held, "idle")[4]) < 1.3).toBe(true)
		-- Whoever walks swings them all the same.
		t.expect(arm(held, "walk")).toEqual(arm(free, "walk"))
	end)
	t.test("knees bend backwards and only when somebody goes or sits", function()
		local person = bones({ "Body", "LegL", "LegR", "ShinL", "ShinR" })
		t.expect(at("idle", 0, { bones = person }).bones.ShinL[4]).toBe(0)
		t.expect(at("sit", 0, { bones = person }).bones.ShinL[4] < -60).toBe(true)
		local most, least = -99, 99
		for i = 0, 20 do
			local f = at("walk", 0, { bones = person, step = i * 0.32, fast = 0.5 }).bones.ShinL[4]
			most, least = math.max(most, f), math.min(least, f)
		end
		t.expect(most < 0).toBe(true)
		t.expect(least < -30).toBe(true)
	end)
	t.test("whoever was sculpted sitting stays seated in a plane that flies", function()
		local seated = bones({ "Body", "Head", "LegL", "LegR" })
		for _, b in seated do
			b.posed = true
		end
		t.expect(M.way(seated)).toBe("rest")
		t.expect((M.guess("rest", 90, 5))).toBe("idle")
	end)
	t.test("each bone follows the part of the draft that lies in its middle", function()
		local list = { { "Body", 0, 0, 2.9, 0 }, { "Head", 1, 0, 4.7, 0 }, { "LegL", 0, 0.25, 2.8, 0 }, { "ShinL", 3, 0.25, 1.5, 0 } }
		local own = M.read(buffer.create(1), { bones = list, meshes = {} } :: any).bones
		local meshes = {
			{ bone = 1, low = { -0.6, -0.4, -0.4 }, high = { 0.6, 1.7, 0.4 } },
			{ bone = 2, low = { -0.4, 0, -0.4 }, high = { 0.4, 1, 0.4 } },
			{ bone = 3, low = { -0.2, -1.3, -0.2 }, high = { 0.2, 0, 0.2 } },
			{ bone = 4, low = { -0.2, -1.5, -0.4 }, high = { 0.2, 0, 0.2 } },
		}
		-- A draft with a head twice as large, its hat reaches 8 studs.
		local spots = { { 0.5, 2.25, 0 }, { 0.5, 1.1, 0 }, { 0, 4.4, 0 }, { 0, 7, 0 }, { 0, 8, 0 }, { 0.5, 0.28, -0.2 } }
		t.expect(M.leaders(own, meshes, spots)).toEqual({ 3, 4, 1, 2 })
	end)
	t.test("own habits come on top", function()
		local p = at("idle", 0, { moves = { { bone = "Tail", kind = "spin", axis = 3, speed = 90 } }, t = 1 })
		t.expect(p.bones.Tail[6]).toBeCloseTo(90, 0.001)
	end)
	t.test("finishes keep eyes dark and lights bright", function()
		t.expect({ M.coat("Golden", 0.05, 0.05, 0.05, 0) }).toEqual({ 0.05, 0.05, 0.05 })
		local r, _, b = M.coat("Golden", 0.2, 0.5, 0.9, 0.5)
		t.expect(r > b).toBe(true)
		t.expect({ M.coat(nil, 0.2, 0.5, 0.9, 0.5) }).toEqual({ 0.2, 0.5, 0.9 })
		t.expect(M.finish("Golden", "SmoothPlastic")).toBe("Metal")
		t.expect(M.finish("Golden", "Neon")).toBe("Neon")
	end)
	t.test("whoever waits looks at you, as far as a neck turns", function()
		local yaw, pitch = M.regard("idle", -5, 0, -5, 15)
		t.expect(yaw).toBeCloseTo(45, 0.001)
		t.expect(pitch).toBe(0)
		-- The same turn brings the front of the head to that side.
		t.expect(-math.sin(math.rad(yaw)) < 0).toBe(true)
		t.expect((M.regard("idle", 9, 0, 1, 15))).toBe(-62)
		-- Behind it, too far away or busy: nothing.
		t.expect((M.regard("idle", 1, 0, 9, 15))).toBe(0)
		t.expect((M.regard("idle", 0, 5, -20, 15))).toBe(0)
		t.expect((M.regard("die", -5, 0, -5, 15))).toBe(0)
	end)
	t.test("the head turns, and it nods when spoken to", function()
		local head = { { name = "Head", parent = 0, at = { 0, 4, 0 }, side = 0, role = "head", back = false } }
		local function turned(since: number, yaw: number)
			local p = M.pose(head, {}, { act = "idle", t = 1, since = 1, step = 0, fast = 0 })
			M.heed(p, head, yaw, 0, since)
			return p.bones.Head
		end
		t.expect(turned(9, 50)[5]).toBeCloseTo(50, 0.001)
		t.expect(turned(0.35, 50)[4] < -15).toBe(true)
		t.expect(turned(9, 50)[4]).toBeCloseTo(0, 0.001)
	end)
end
