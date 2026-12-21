--!strict
--[[
	core/state: finite state machine with timed states.

	Pure Luau, no Roblox services: the caller drives time with :Update(dt).
	Listener errors are reported, never thrown into the machine.
]]

export type StateDef = {
	duration: number?,
	next: string?,
	enter: ((machine: any, ...any) -> ())?,
	exit: ((machine: any, nextState: string) -> ())?,
	--- If set, :Go from this state only accepts these targets.
	allow: { string }?,
	--- If set, the timer only runs while this returns true (e.g. enough players).
	canTick: ((machine: any) -> boolean)?,
}

export type Definition = {
	initial: string,
	states: { [string]: StateDef },
}

local StateMachine = {}
StateMachine.__index = StateMachine

export type Machine = typeof(setmetatable(
	{} :: {
		_def: Definition,
		_listeners: { (string, string?, ...any) -> () },
		state: string?,
		elapsed: number,
		running: boolean,
	},
	StateMachine
))

local function safe(fn: (...any) -> (), ...: any)
	local ok, err = pcall(fn, ...)
	if not ok then
		warn(`[core/state] {err}`)
	end
end

function StateMachine.new(def: Definition): Machine
	assert(def.states[def.initial], `core/state: Startzustand "{def.initial}" fehlt`)
	for name, state in def.states do
		if state.next and state.next ~= "" then
			assert(def.states[state.next], `core/state: "{name}".next = "{state.next}" fehlt`)
		end
		for _, target in state.allow or {} do
			assert(def.states[target], `core/state: "{name}".allow nennt unbekannten Zustand "{target}"`)
		end
	end
	return setmetatable({
		_def = def,
		_listeners = {},
		state = nil,
		elapsed = 0,
		running = false,
	}, StateMachine)
end

function StateMachine.OnChanged(self: Machine, fn: (string, string?, ...any) -> ()): () -> ()
	table.insert(self._listeners, fn)
	return function()
		local index = table.find(self._listeners, fn)
		if index then
			table.remove(self._listeners, index)
		end
	end
end

local function enter(self: Machine, name: string, ...: any)
	local previous = self.state
	if previous then
		local exit = self._def.states[previous].exit
		if exit then
			safe(exit, self, name)
		end
	end
	self.state = name
	self.elapsed = 0
	local def = self._def.states[name]
	if def.enter then
		safe(def.enter, self, ...)
	end
	-- enter() may already have moved on; only announce if we are still here.
	if self.state == name then
		for _, listener in table.clone(self._listeners) do
			safe(listener, name, previous, ...)
		end
	end
end

function StateMachine.Start(self: Machine, ...: any)
	assert(not self.running, "core/state: läuft schon")
	self.running = true
	enter(self, self._def.initial, ...)
end

--- Switches state. Returns false if the target is unknown or not allowed.
function StateMachine.Go(self: Machine, name: string, ...: any): boolean
	if not self.running or not self._def.states[name] then
		return false
	end
	local current = self.state and self._def.states[self.state]
	if current and current.allow and not table.find(current.allow, name) then
		return false
	end
	enter(self, name, ...)
	return true
end

function StateMachine.Update(self: Machine, dt: number)
	if not self.running or not self.state then
		return
	end
	local def = self._def.states[self.state]
	if def.canTick and not def.canTick(self) then
		return
	end
	self.elapsed += dt
	local duration = def.duration or 0
	if duration > 0 and self.elapsed >= duration and def.next and def.next ~= "" then
		-- Timed transitions ignore `allow`: the definition itself chose them.
		enter(self, def.next)
	end
end

function StateMachine.TimeLeft(self: Machine): number?
	if not self.state then
		return nil
	end
	local duration = self._def.states[self.state].duration or 0
	if duration <= 0 then
		return nil
	end
	return math.max(0, duration - self.elapsed)
end

function StateMachine.Stop(self: Machine)
	self.running = false
end

-- A series owns only the phase clock and the session reward. The adapter
-- replaces its gameplay state at every Intro and submits the current round id.
function StateMachine.series(seconds: number)
	assert(seconds >= 30 and seconds <= 7200 and seconds % 1 == 0, "Invalid round duration")
	local m = StateMachine.new({
		initial = "Intro",
		states = {
			Intro = { duration = 5, next = "Playing" },
			Playing = { duration = seconds, next = "Lost", allow = { "Won" } },
			Won = { duration = 3, next = "Reward" },
			Lost = { duration = 3, next = "Intermission" },
			Reward = { duration = 3, next = "Intermission" },
			Intermission = { duration = 5, next = "Intro" },
		},
	})
	local numberPlayed, stars = 0, 0
	local paused = false
	m:OnChanged(function(name)
		if name == "Intro" then
			numberPlayed += 1
		end
		if name == "Reward" then
			stars += 1
		end
	end)
	local function playable()
		return m.state == "Playing" and not paused
	end
	return {
		start = function(active: boolean)
			paused = not active
			m:Start()
		end,
		update = function(dt: number, active: boolean)
			local changed = paused == active
			paused = not active
			if active and dt > 0 and dt < math.huge then
				m:Update(dt)
			end
			return changed
		end,
		playable = playable,
		win = function(round: number)
			return round == numberPlayed and playable() and m:Go("Won")
		end,
		onPhase = function(callback: (string, string?, ...any) -> ())
			return m:OnChanged(callback)
		end,
		snapshot = function()
			return { phase = m.state, round = numberPlayed, stars = stars, paused = paused, left = math.ceil(
				m:TimeLeft() or 0
			) }
		end,
	}
end

return StateMachine
