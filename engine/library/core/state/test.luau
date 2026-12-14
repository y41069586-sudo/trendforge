local StateMachine = require("./shared")

local function rounds()
	local log = {}
	local m = StateMachine.new({
		initial = "Lobby",
		states = {
			Lobby = {
				duration = 10,
				next = "Playing",
				exit = function(_, nextState)
					table.insert(log, "exit Lobby → " .. nextState)
				end,
			},
			Playing = {
				duration = 60,
				next = "Results",
				enter = function()
					table.insert(log, "enter Playing")
				end,
				allow = { "Results" },
			},
			Results = { duration = 5, next = "Lobby" },
		},
	})
	return m, log
end

return function(t)
	t.test("Start betritt den Startzustand und meldet ihn", function()
		local m = rounds()
		local seen = {}
		m:OnChanged(function(new, old)
			table.insert(seen, { new, old })
		end)
		m:Start()
		t.expect(m.state).toBe("Lobby")
		t.expect(seen).toEqual({ { "Lobby" } })
	end)

	t.test("Zeitablauf führt durch alle Zustände", function()
		local m, log = rounds()
		m:Start()
		m:Update(9.9)
		t.expect(m.state).toBe("Lobby")
		t.expect(m:TimeLeft()).toBeCloseTo(0.1, 1e-9)
		m:Update(0.2)
		t.expect(m.state).toBe("Playing")
		t.expect(log).toEqual({ "exit Lobby → Playing", "enter Playing" })
		m:Update(60)
		t.expect(m.state).toBe("Results")
		m:Update(5)
		t.expect(m.state).toBe("Lobby")
	end)

	t.test("allow begrenzt manuelle Wechsel", function()
		local m = rounds()
		m:Start()
		m:Go("Playing")
		t.expect(m:Go("Lobby")).toBe(false)
		t.expect(m.state).toBe("Playing")
		t.expect(m:Go("Results")).toBe(true)
		t.expect(m:Go("Gibtsnicht")).toBe(false)
	end)

	t.test("canTick hält die Zeit an (z. B. zu wenige Spieler)", function()
		local players = 0
		local m = StateMachine.new({
			initial = "Warten",
			states = {
				Warten = {
					duration = 5,
					next = "Los",
					canTick = function()
						return players >= 2
					end,
				},
				Los = {},
			},
		})
		m:Start()
		m:Update(100)
		t.expect(m.state).toBe("Warten")
		players = 2
		m:Update(5)
		t.expect(m.state).toBe("Los")
		t.expect(m:TimeLeft()).toBeNil()
	end)

	t.test("kaputte Definitionen fallen sofort auf", function()
		t.expect(function()
			StateMachine.new({ initial = "A", states = { B = {} } })
		end).toThrow("Startzustand")
		t.expect(function()
			StateMachine.new({ initial = "A", states = { A = { next = "X" } } })
		end).toThrow("fehlt")
	end)

	t.test("Fehler in enter bricht die Maschine nicht", function()
		local m = StateMachine.new({
			initial = "A",
			states = {
				A = { duration = 1, next = "B" },
				B = {
					enter = function()
						error("Absicht")
					end,
				},
			},
		})
		m:Start()
		m:Update(1)
		t.expect(m.state).toBe("B")
	end)
end
