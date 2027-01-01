--!strict
local Players = game:GetService("Players")
local System = {} :: any
-- Local, unpublished files use transient data. A published store failure never falls back to this mode.
local preview = game.GameId == 0 and game:GetService("RunService"):IsStudio()
local store: GlobalDataStore
local profiles: { [Player]: any } = {}
local migrations: { [number]: any } = {}
local cfg: any
local rules: any
local closing = false

local function persist(p: Player, s: any, mode: string, data: any): any
	if preview then
		if mode == "load" then
			return rules.claim(nil, s.owner, os.time(), cfg.interval * 3, cfg.version, migrations)
		end
		return rules.write(s.row, s.owner, os.time(), cfg.interval * 3, data, mode == "release")
	end
	for attempt = 1, cfg.retries do
		local ok, row = pcall(function()
			return store:UpdateAsync("u:" .. p.UserId, function(old)
				if mode == "load" then
					if s.leaving then
						return nil
					end
					return rules.claim(old, s.owner, os.time(), cfg.interval * 3, cfg.version, migrations)
				end
				return rules.write(old, s.owner, os.time(), cfg.interval * 3, data, mode == "release")
			end)
		end)
		if ok then
			return row
		end
		if attempt < cfg.retries then
			task.wait(2 ^ (attempt - 1))
		end
	end
	return nil
end

local function active(p: Player): any
	local s = profiles[p]
	return if s and not s.leaving and s.row and s.row.untilTime > os.time() then s else nil
end

function System:Migrate(v: number, fn: any)
	assert(not migrations[v], "duplicate migration")
	migrations[v] = fn
end

function System:Get(p: Player): any
	local s = active(p)
	return if s then rules.copy(s.row.data) else nil
end

local function update(p: Player, fn: any, flush: boolean): boolean
	local s = active(p)
	if not s or s.busy then
		return false
	end
	s.busy = true
	local ok, data = pcall(function()
		local draft = rules.copy(s.row.data)
		if fn(draft) == false then
			return nil
		end
		return rules.copy(draft)
	end)
	if not ok then
		-- A bug in the calling code would otherwise look like a refused purchase.
		warn("[core/save] change dropped: " .. tostring(data))
	end
	if not ok or not data then
		s.busy = false
		return false
	end
	if flush then
		-- An uncertain write invalidates the session. Never overwrite a possibly committed receipt.
		s.row = persist(p, s, "save", data)
	else
		s.row.data = data
	end
	s.busy = false
	if not s.row then
		System.Lost:Fire(p)
	end
	return s.row ~= nil
end

function System:Commit(p: Player, fn: any): boolean
	return not preview and update(p, fn, true)
end

function System:Update(p: Player, fn: any): boolean
	return update(p, fn, false)
end

local function join(p: Player)
	if profiles[p] or closing or p.Parent ~= Players then
		return
	end
	local s: any = { busy = true, owner = game:GetService("HttpService"):GenerateGUID(false) }
	profiles[p] = s
	s.row = persist(p, s, "load", nil)
	s.busy = false
	if s.leaving then
		return
	end
	if not s.row then
		System.Lost:Fire(p)
		return
	end
	System.Ready:Fire(p)
	while active(p) == s do
		task.wait(cfg.interval)
		while s.busy and active(p) == s do
			task.wait(0.2)
		end
		if active(p) == s then
			update(p, function()
				return true
			end, true)
		end
	end
end

local function leave(p: Player)
	local s = profiles[p]
	if not s or s.leaving then
		return
	end
	s.leaving = true
	while s.busy do
		task.wait(0.1)
	end
	if s.row and not persist(p, s, "release", s.row.data) then
		warn("[core/save] release unconfirmed")
	end
	profiles[p] = nil
end

function System:Init(config: any, ctx: any)
	cfg = config
	rules = ctx.shared["core/save"]
	System.Ready = ctx.shared["core/signal"].new()
	System.Lost = ctx.shared["core/signal"].new()
	if not preview then
		store = game:GetService("DataStoreService"):GetDataStore("RisebrickProfiles")
	end
end

function System:Start()
	Players.PlayerAdded:Connect(join)
	Players.PlayerRemoving:Connect(leave)
	game:BindToClose(function()
		closing = true
		for p in profiles do
			task.spawn(leave, p)
		end
		while next(profiles) do
			task.wait(0.1)
		end
	end)
	for _, p in Players:GetPlayers() do
		task.spawn(join, p)
	end
end
local function scores()
	return game:GetService("DataStoreService"):GetOrderedDataStore("RisebrickBest")
end

function System:Best(p: Player, score: number): boolean
	if preview or not active(p) or score < 0 or score % 1 ~= 0 or score > 9007199254740991 then
		return false
	end
	local ok = pcall(function()
		scores():UpdateAsync("u:" .. p.UserId, function(previous)
			return math.max(previous or 0, score), nil, nil
		end)
	end)
	return ok
end

function System:Ranks(count: number): {any}?
	if preview then
		return nil
	end
	local ok, rows = pcall(function()
		return scores():GetSortedAsync(false, count):GetCurrentPage()
	end)
	return if ok then rows else nil
end

-- What belongs to several players at once, like a club. It has its own store, so a
-- lost lease of one of them never touches it. Nobody who plays is named in it.
local together: { [string]: any } = {}
local function shared(): GlobalDataStore
	return game:GetService("DataStoreService"):GetDataStore("RisebrickShared")
end
--- Changes one shared record in one go, even when several servers want to. fn(draft) gets a copy of what
--- is there, {} at first, and returns false to leave it. Yields. Returns the new record, nil when refused or the store failed.
function System:Shared(key: string, fn: (any) -> any): any
	assert(#key > 0 and #key <= 40, "a key of 1 to 40 letters")
	local function change(old: any): any
		local draft = rules.copy(old or {})
		if fn(draft) == false then
			return nil
		end
		return rules.copy(draft)
	end
	if preview then
		local new = change(together[key])
		together[key] = new or together[key]
		return if new then rules.copy(new) else nil
	end
	local ok, row = pcall(function()
		return shared():UpdateAsync("s:" .. key, change)
	end)
	if not ok then
		warn("[core/save] shared record not written: " .. tostring(row))
	end
	return if ok and row then rules.copy(row) else nil
end
--- Reads a shared record, {} when there is none, nil when the store failed. Yields.
function System:Look(key: string): any
	if preview then
		return rules.copy(together[key] or {})
	end
	local ok, row = pcall(function()
		return shared():GetAsync("s:" .. key)
	end)
	return if ok then rules.copy(row or {}) else nil
end
--- Puts a shared record on a list of the best, by a whole number.
function System:Rank(list: string, key: string, score: number): boolean
	if preview or score < 0 or score % 1 ~= 0 then
		return false
	end
	return (pcall(function()
		game:GetService("DataStoreService"):GetOrderedDataStore("RisebrickTop_" .. list):SetAsync(key, score)
	end))
end
--- The best of such a list as {key, value}, nil when there is none.
function System:Top(list: string, count: number): { any }?
	if preview then
		return nil
	end
	local ok, rows = pcall(function()
		return game:GetService("DataStoreService"):GetOrderedDataStore("RisebrickTop_" .. list):GetSortedAsync(false, count):GetCurrentPage()
	end)
	return if ok then rows else nil
end

return System
