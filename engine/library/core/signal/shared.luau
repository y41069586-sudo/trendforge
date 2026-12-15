--!strict
--[[
	core/signal: a small, dependency-free signal.

	Listeners run in their own thread (task.spawn), so a yielding or failing
	listener never blocks or breaks the code that fired the signal.
	Connections made or broken while firing take effect on the next Fire.
]]

export type Connection = {
	Connected: boolean,
	Disconnect: (self: Connection) -> (),
}

export type Signal<T...> = {
	Connect: (self: Signal<T...>, fn: (T...) -> ()) -> Connection,
	Once: (self: Signal<T...>, fn: (T...) -> ()) -> Connection,
	Fire: (self: Signal<T...>, T...) -> (),
	Wait: (self: Signal<T...>) -> T...,
	DisconnectAll: (self: Signal<T...>) -> (),
	ListenerCount: (self: Signal<T...>) -> number,
}

type Listener = { fn: (...any) -> (), once: boolean, connection: any }

local Signal = {}
Signal.__index = Signal

local function report(err: any)
	warn(`[core/signal] Listener-Fehler: {err}`)
end

local function run(fn: (...any) -> (), ...: any)
	xpcall(fn, function(err)
		report(debug.traceback(tostring(err)))
	end, ...)
end

function Signal.new<T...>(): Signal<T...>
	local self = setmetatable({ _listeners = {} :: { Listener } }, Signal)
	return (self :: any) :: Signal<T...>
end

local function add(self: any, fn: (...any) -> (), once: boolean): Connection
	local listener: Listener = { fn = fn, once = once, connection = nil }
	local connection = { Connected = true }
	function connection.Disconnect(conn: any)
		if not conn.Connected then
			return
		end
		conn.Connected = false
		local index = table.find(self._listeners, listener)
		if index then
			table.remove(self._listeners, index)
		end
	end
	listener.connection = connection
	table.insert(self._listeners, listener)
	return (connection :: any) :: Connection
end

function Signal:Connect(fn: (...any) -> ()): Connection
	return add(self, fn, false)
end

function Signal:Once(fn: (...any) -> ()): Connection
	return add(self, fn, true)
end

function Signal:Fire(...: any)
	-- Snapshot, so listeners that connect/disconnect during Fire are stable.
	local snapshot = table.clone(self._listeners)
	for _, listener in snapshot do
		if not listener.connection.Connected then
			continue
		end
		if listener.once then
			listener.connection:Disconnect()
		end
		task.spawn(run, listener.fn, ...)
	end
end

function Signal:Wait(): ...any
	local thread = coroutine.running()
	self:Once(function(...)
		task.spawn(thread, ...)
	end)
	return coroutine.yield()
end

function Signal:DisconnectAll()
	for _, listener in table.clone(self._listeners) do
		listener.connection:Disconnect()
	end
end

function Signal.ListenerCount(self: { _listeners: { Listener } }): number
	return #self._listeners
end

return Signal
