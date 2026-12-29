--!strict
local M = require("./shared")

return function(t: any)
	local function kind(id: string, more: any?): any
		local k = { id = id, name = id, spots = { id .. "1", id .. "2" }, tool = "", way = "fix", hold = 2, grows = 10, from = 0, often = 1, lift = 0, drag = 0, roll = 0, pitch = 0, leak = 0, engine = false, jams = "", fades = 0, spreads = 0, tears = "" }
		for key, v in more or {} do
			(k :: any)[key] = v
		end
		return k
	end
	local function dice(list: { number }): () -> number
		local i = 0
		return function()
			i = i % #list + 1
			return list[i]
		end
	end
	t.test("the crew decides how much comes at once", function()
		t.expect(M.most(2, 1)).toBe(1)
		t.expect(M.most(2, 2)).toBe(2)
		t.expect(M.most(2, 4)).toBe(3)
		t.expect(M.most(1, 1)).toBe(1)
	end)
	t.test("it waits for peace, then for a free hand", function()
		local s, cfg = M.new(5), { level = 1, every = 8 }
		t.expect(M.next(s, 4, 2, 0, cfg)).toBe(false)
		t.expect(M.next(s, 1.1, 2, 0, cfg)).toBe(true)
		local a = M.open(s, kind("hole"), "hole1")
		t.expect(M.next(s, 20, 2, 0, cfg)).toBe(false)
		a.held = true
		t.expect(M.next(s, 0.1, 2, 0, cfg)).toBe(true)
	end)
	t.test("they come faster towards the end", function()
		local a, b, cfg = M.new(0), M.new(0), { level = 3, every = 10 }
		M.next(a, 0.1, 2, 0, cfg)
		M.next(b, 0.1, 2, 100, cfg)
		t.expect(b.wait < a.wait * 0.7).toBe(true)
	end)
	t.test("a flight that begins on the way skips what lies behind", function()
		local s = M.new(0)
		local script = { { at = 6, kind = "hole", flight = 0 }, { at = 48, kind = "fire", flight = 0 }, { at = 70, kind = "wing", flight = 0 } } :: any
		M.behind(s, script, 48)
		local now = M.due(s, script, 48.2, 1)
		t.expect(#now).toBe(1)
		t.expect(now[1].kind).toBe("fire")
	end)
	t.test("the same thing rarely comes twice and never on the same spot", function()
		local s = M.new(0)
		local kinds = { kind("hole"), kind("fire") }
		M.open(s, kinds[1], "hole1")
		local k, spot = M.choose(s, kinds, 50, dice({ 0.5, 0 }))
		t.expect((k :: any).id).toBe("fire")
		t.expect(spot).toBe("fire1")
		k, spot = M.choose(s, { kinds[1] }, 50, dice({ 0.5, 0 }))
		t.expect(spot).toBe("hole2")
		M.open(s, kinds[1], "hole2")
		t.expect(M.choose(s, { kinds[1] }, 50, dice({ 0.5 }))).toBeNil()
	end)
	t.test("some only come later on the way", function()
		local s = M.new(0)
		local late = { kind("wing", { from = 60 }) }
		t.expect(M.choose(s, late, 20, dice({ 0.5 }))).toBeNil()
		t.expect((M.choose(s, late, 61, dice({ 0.5 })) :: any).id).toBe("wing")
	end)
	t.test("it gets worse, then it spreads", function()
		local s = M.new(0)
		local a = M.open(s, kind("fire", { spreads = 5, lift = 0.4 }), "fire1")
		t.expect(M.bad(a)).toBeCloseTo(0.25)
		t.expect(#M.step(s, 5)).toBe(0)
		t.expect(M.bad(a)).toBeCloseTo(0.625)
		t.expect(M.step(s, 5.1)[1].what).toBe("worst")
		t.expect(M.effect(a, 1).lift).toBeCloseTo(0.4)
		t.expect(M.step(s, 5)[1].what).toBe("spreads")
	end)
	t.test("small things stop by themselves", function()
		local s = M.new(0)
		M.open(s, kind("rattle", { fades = 6, grows = 20 }), "rattle1")
		M.step(s, 5)
		t.expect(#s.open).toBe(1)
		t.expect(M.step(s, 1.5)[1].what).toBe("faded")
		t.expect(#s.open).toBe(0)
	end)
	t.test("weight on the spot takes it away as long as it stays", function()
		local s = M.new(0)
		local a = M.open(s, kind("wing", { way = "stand", roll = 12 }), "wing1")
		M.step(s, 10)
		t.expect(M.effect(a, -1).roll).toBeCloseTo(-12)
		a.held = true
		M.step(s, 1)
		t.expect(math.abs(M.effect(a, -1).roll)).toBe(0)
		a.held = false
		t.expect(M.effect(a, -1).roll < -8).toBe(true)
	end)
	t.test("the right tool is needed", function()
		local k = kind("fire", { tool = "foam" })
		t.expect(M.refuse(k, nil)).toBe("foam")
		t.expect(M.refuse(k, "tape")).toBe("foam")
		t.expect(M.refuse(k, "foam")).toBeNil()
		t.expect(M.refuse(kind("door"), "tape")).toBeNil()
	end)
	t.test("every fixed moment happens once and on its flight", function()
		local s = M.new(0)
		local script = { { at = 20, kind = "a", spot = "", flight = 0 }, { at = 30, kind = "b", spot = "", flight = 2 } }
		t.expect(#M.due(s, script, 10, 1)).toBe(0)
		t.expect(#M.due(s, script, 40, 1)).toBe(1)
		t.expect(#M.due(s, script, 40, 1)).toBe(0)
		t.expect(#M.due(M.new(0), script, 40, 2)).toBe(2)
	end)
	t.test("people are sent to what matters", function()
		local s = M.new(0)
		M.open(s, kind("rattle", { fades = 30 }), "rattle1")
		local fire = M.open(s, kind("fire", { tool = "foam" }), "fire1")
		local function far(spot: string): number
			return if spot == "rattle1" then 2 else 20
		end
		t.expect((M.best(s, "foam", far) :: any).id).toBe(fire.id)
		t.expect((M.fix(s, fire.id) :: any).id).toBe(fire.id)
		t.expect(s.mended).toBe(1)
		t.expect(M.fix(s, fire.id)).toBeNil()
	end)
	t.test("ignoring everything does not keep the next one away", function()
		local s = M.new(0)
		local slow = M.open(s, { grows = 10 } :: any, "a")
		local cfg = { level = 1, every = 5 }
		t.expect(M.next(s, 1, 2, 0, cfg)).toBe(false)
		slow.age = 10
		t.expect(M.next(s, 1, 2, 0, cfg)).toBe(true)
	end)
	t.test("easy leaves more time between two troubles than hard", function()
		local cfg = { level = 2, every = 20 }
		t.expect(M.hard(cfg, 1).every > M.hard(cfg, 2).every).toBe(true)
		t.expect(M.hard(cfg, 3).every < M.hard(cfg, 2).every).toBe(true)
		t.expect(M.hard(cfg, 1).level).toBe(1)
		t.expect(M.hard(cfg, 3).level).toBe(3)
	end)
	t.test("one who steers and one who runs are never bound", function()
		t.expect(M.spares(4, 2)).toBe(true)
		t.expect(M.spares(3, 1)).toBe(true)
		t.expect(M.spares(3, 2)).toBe(false)
		t.expect(M.spares(2, 1)).toBe(false)
	end)
end
