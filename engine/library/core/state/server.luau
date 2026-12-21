--!strict
--[[
	core/state (server): runs the optional round/chapter machine from the config
	and mirrors it as attributes on ReplicatedStorage.Trendforge:
	  RoundState     current state name
	  RoundTimeLeft  whole seconds left, -1 if the state has no time limit
]]

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local System = {}

--- The round machine, or nil if rounds are disabled. Other systems hook into
--- it with System.rounds:OnChanged(...) or drive it with :Go(name).
System.rounds = nil :: any

System.series = nil :: any
System.onPauseChanged = nil :: (() -> ())?
local minimum = 1
local config: { [string]: any } = {}
local StateMachine: any

function System:Init(cfg: { [string]: any }, ctx: any)
	config = cfg
	StateMachine = ctx.shared["core/state"]
	if (cfg.seriesSeconds or 0) > 0 then
		minimum = if ctx.multiplayer then ctx.multiplayer.min else 1
		System.series = StateMachine.series(cfg.seriesSeconds)
		return
	end
	local rounds = config.rounds
	if not rounds or not rounds.enabled or #rounds.states == 0 then
		return
	end
	local states = {}
	for _, state in rounds.states do
		local minPlayers = state.minPlayers or 0
		states[state.name] = {
			duration = state.duration,
			next = if state.next ~= "" then state.next else nil,
			canTick = if minPlayers > 0
				then function()
					return #Players:GetPlayers() >= minPlayers
				end
				else nil,
		}
	end
	System.rounds = StateMachine.new({ initial = rounds.initial, states = states })
end

function System:Start()
	local series = System.series
	if series then
		local root = ReplicatedStorage:WaitForChild("Trendforge")
		local shown = -1
		local function publish()
			local s = series.snapshot()
			root:SetAttribute("RoundState", s.phase)
			root:SetAttribute("RoundNumber", s.round)
			root:SetAttribute("TeamStars", s.stars)
			root:SetAttribute("RoundPaused", s.paused)
			root:SetAttribute("RoundTimeLeft", s.left)
			shown = s.left
		end
		series.onPhase(publish)
		series.start(#Players:GetPlayers() >= minimum)
		local elapsed = 0
		RunService.Heartbeat:Connect(function(dt: number)
			elapsed += dt
			if elapsed < 0.1 then
				return
			end
			local changed = series.update(elapsed, #Players:GetPlayers() >= minimum)
			elapsed = 0
			if changed and System.onPauseChanged then
				System.onPauseChanged()
			end
			if changed or shown ~= series.snapshot().left then
				publish()
			end
		end)
		return
	end
	local machine = System.rounds
	if not machine then
		return
	end
	local root = ReplicatedStorage:WaitForChild("Trendforge")
	local lastShown = -2
	local function publish()
		local left = machine:TimeLeft()
		local shown = if left then math.ceil(left) else -1
		if shown ~= lastShown then
			lastShown = shown
			root:SetAttribute("RoundTimeLeft", shown)
		end
	end
	machine:OnChanged(function(name: string)
		root:SetAttribute("RoundState", name)
		lastShown = -2
		publish()
	end)
	machine:Start()
	RunService.Heartbeat:Connect(function(dt: number)
		machine:Update(dt)
		publish()
	end)
end

return System
