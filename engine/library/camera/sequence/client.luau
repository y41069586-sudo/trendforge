--!strict
--[[
	camera/sequence (client): plays cutscenes on the local camera.

	Camera points are BaseParts in Workspace.Trendforge.Cameras; a part's
	CFrame is the camera pose (looking along its front face). Missing points
	skip the cutscene with a warning instead of leaving the camera stuck.
]]

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")
local Workspace = game:GetService("Workspace")

local System = {}

local Timeline: any
local style: any
local cutscenes: { [string]: any } = {}
local skipText = "Skip"
local cueListeners: { (string) -> () } = {}
local playing = false
local ended = 0
local activeVote: RemoteEvent? = nil
local shakeUntil = 0
local shakeStrength = 0

local player = Players.LocalPlayer

local function cameraPoint(name: string): BasePart?
	local root = Workspace:FindFirstChild("Trendforge")
	local folder = root and root:FindFirstChild("Cameras")
	local part = folder and folder:FindFirstChild(name)
	if part and part:IsA("BasePart") then
		return part
	end
	return nil
end

local function setControls(enabled: boolean)
	local ok, err = pcall(function()
		local scripts = player:WaitForChild("PlayerScripts")
		local module = require(scripts:WaitForChild("PlayerModule") :: ModuleScript) :: any
		local controls = module:GetControls()
		if enabled then
			controls:Enable()
		else
			controls:Disable()
		end
	end)
	if not ok then
		warn(`[camera/sequence] Steuerung: {err}`)
	end
end

local function buildGui(cutscene: any): (ScreenGui, TextLabel, TextButton?, { Frame })
	local gui = Instance.new("ScreenGui")
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.Name = "TrendforgeCutscene"
	gui.IgnoreGuiInset = true
	gui.ResetOnSpawn = false
	gui.DisplayOrder = 50

	local bars = {}
	if cutscene.letterbox then
		for i, anchor in { 0, 1 } do
			local bar = Instance.new("Frame")
			bar.Name = if i == 1 then "Top" else "Bottom"
			bar.BackgroundColor3 = Color3.new(0, 0, 0)
			bar.BorderSizePixel = 0
			bar.AnchorPoint = Vector2.new(0, anchor)
			bar.Position = UDim2.fromScale(0, anchor)
			bar.Size = UDim2.fromScale(1, 0)
			bar.Parent = gui
			table.insert(bars, bar)
		end
	end

	local subtitle = Instance.new("TextLabel")
	subtitle.Name = "Subtitle"
	subtitle.AnchorPoint = Vector2.new(0.5, 1)
	subtitle.Position = UDim2.fromScale(0.5, 0.86)
	subtitle.Size = UDim2.new(0.8, 0, 0, 60)
	subtitle.BackgroundTransparency = 1
	style:Loose(subtitle)
	subtitle.TextSize = 24
	subtitle.TextWrapped = true
	subtitle.Text = ""
	subtitle.Visible = false
	subtitle.Parent = gui

	local skip: TextButton? = nil
	if cutscene.skippable then
		local button = Instance.new("TextButton")
		button.Name = "Skip"
		button.AnchorPoint = Vector2.new(1, 0)
		button.Position = UDim2.new(1, -24, 0, 24)
		button.Size = UDim2.fromOffset(110, 40)
		button.TextSize = 18
		button.Text = skipText
		button.Modal = true
		style:Button(button, false)
		button.Parent = gui
		skip = button
	end

	gui.Parent = player:WaitForChild("PlayerGui")
	return gui, subtitle, skip, bars
end

local function fireCue(name: string)
	for _, listener in table.clone(cueListeners) do
		task.spawn(listener, name)
	end
end

--- Plays a cutscene and yields until it ends or is skipped.
function System:Play(name: string, token: number?, startAt: number?): boolean
	local cutscene = cutscenes[name]
	if not cutscene then
		warn(`[camera/sequence] unbekannte Cutscene {name}`)
		return false
	end
	if playing then
		return false
	end

	local poses = {}
	for i, shot in cutscene.shots do
		local from, to = cameraPoint(shot.from), cameraPoint(shot.to)
		if not from or not to then
			warn(`[camera/sequence] {name}: Kamera-Punkt fehlt in Einstellung {i} ({shot.from} → {shot.to})`)
			return false
		end
		poses[i] = { from = from.CFrame, to = to.CFrame }
	end

	local cues: { { at: number, kind: string, name: string?, text: string?, duration: number? } } = {}
	for _, subtitle in cutscene.subtitles do
		table.insert(
			cues,
			{
				at = subtitle.at,
				kind = "subtitle",
				text = Timeline.caption(subtitle, Players.LocalPlayer.LocaleId),
				duration = subtitle.duration,
			}
		)
	end
	for _, event in cutscene.events do
		table.insert(cues, { at = event.at, kind = "event", name = event.name })
	end
	local timeline = Timeline.new(cutscene.shots, cues)

	playing = true
	local camera = Workspace.CurrentCamera
	local previousType = camera.CameraType
	local previousFov = camera.FieldOfView
	local startFov = previousFov
	camera.CameraType = Enum.CameraType.Scriptable
	setControls(false)

	-- A scene has no meters and buttons on it. They come back afterwards.
	local hidden: { ScreenGui } = {}
	for _, other in player:WaitForChild("PlayerGui"):GetChildren() do
		if other:IsA("ScreenGui") and other.Enabled then
			other.Enabled = false
			table.insert(hidden, other)
		end
	end
	local gui, subtitleLabel, skip, bars = buildGui(cutscene)
	for _, bar in bars do
		TweenService:Create(bar, TweenInfo.new(0.4, Enum.EasingStyle.Quad), { Size = UDim2.fromScale(1, 0.11) }):Play()
	end

	local finished = Instance.new("BindableEvent")
	local skipped = false
	local connections: { RBXScriptConnection } = {}
	local voted = false
	local function requestSkip()
		if token and activeVote then
			if not voted then
				voted = true
				activeVote:FireServer(token)
				if skip then
					skip.Text = "✓"
				end
			end
		else
			skipped = true
		end
	end
	if skip then
		table.insert(connections, skip.Activated:Connect(requestSkip))
		table.insert(
			connections,
			UserInputService.InputBegan:Connect(function(input, processed)
				if
					not processed and (input.KeyCode == Enum.KeyCode.Return or input.KeyCode == Enum.KeyCode.ButtonB)
				then
					requestSkip()
				end
			end)
		)
	end

	local t = 0
	local lastT = -1
	local subtitleUntil = 0
	table.insert(
		connections,
		RunService.RenderStepped:Connect(function(dt: number)
			t = if startAt then math.max(0, Workspace:GetServerTimeNow() - startAt) else t + dt
			if token and ended >= token then
				skipped = true
			end
			local sample = timeline:Sample(t)
			local pose = poses[sample.shot]
			local shot = cutscene.shots[sample.shot]
			local shotStartFov = if sample.shot == 1 then startFov else cutscene.shots[sample.shot - 1].fov
			camera.CFrame = pose.from:Lerp(pose.to, sample.alpha)
			camera.FieldOfView = shotStartFov + (shot.fov - shotStartFov) * sample.alpha

			for _, cue in timeline:CuesBetween(lastT, t) do
				if cue.kind == "subtitle" then
					subtitleLabel.Text = cue.text or ""
					subtitleLabel.Visible = true
					subtitleUntil = cue.at + (cue.duration or 3)
				elseif cue.name then
					fireCue(cue.name)
				end
			end
			lastT = t
			if subtitleLabel.Visible and t >= subtitleUntil then
				subtitleLabel.Visible = false
			end

			if sample.done or skipped then
				finished:Fire()
			end
		end)
	)

	finished.Event:Wait()
	for _, connection in connections do
		connection:Disconnect()
	end
	finished:Destroy()
	gui:Destroy()
	for _, other in hidden do
		if other.Parent then
			other.Enabled = true
		end
	end
	camera.FieldOfView = previousFov
	camera.CameraType = if previousType == Enum.CameraType.Scriptable then Enum.CameraType.Custom else previousType
	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if humanoid then
		camera.CameraSubject = humanoid
	end
	setControls(true)
	playing = false
	return true
end

--- Shakes the camera, e.g. for a jumpscare. Strength in studs (0.2–2 is sensible).
function System:Shake(strength: number, seconds: number)
	shakeStrength = math.max(shakeStrength, strength)
	shakeUntil = math.max(shakeUntil, os.clock() + seconds)
end

--- Called with the event name whenever a cutscene reaches a named event.
function System:OnCue(fn: (string) -> ()): () -> ()
	table.insert(cueListeners, fn)
	return function()
		local index = table.find(cueListeners, fn)
		if index then
			table.remove(cueListeners, index)
		end
	end
end

function System:IsPlaying(): boolean
	return playing
end

function System:Init(cfg: { [string]: any }, ctx: any)
	Timeline = ctx.shared["camera/sequence"]
	style = ctx.systems["ui/style"]
	skipText = cfg.skipText
	for _, cutscene in cfg.cutscenes do
		cutscenes[cutscene.name] = cutscene
	end
end

function System:Start()
	local remote = ReplicatedStorage:WaitForChild("Trendforge"):WaitForChild("CutsceneRemote") :: RemoteEvent
	activeVote = remote
	local latest = 0
	remote.OnClientEvent:Connect(function(name: string, token: number?, startAt: number?)
		if token and name == "" then
			ended = math.max(ended, token)
			return
		end
		latest += 1
		local index = latest
		-- ui/menu sets RisebrickTitle while its title card is up; wait for Play.
		local me = Players.LocalPlayer
		while me:GetAttribute("RisebrickTitle") == true do
			me:GetAttributeChangedSignal("RisebrickTitle"):Wait()
		end
		while playing and latest == index do
			task.wait()
		end
		if latest == index and (not token or token > ended) then
			System:Play(name, token, startAt)
		end
	end)

	-- Shake runs after the camera scripts so it offsets whatever pose is set.
	RunService:BindToRenderStep("TrendforgeShake", Enum.RenderPriority.Camera.Value + 1, function()
		local left = shakeUntil - os.clock()
		if left <= 0 then
			shakeStrength = 0
			return
		end
		local now = os.clock()
		local fade = math.clamp(left / 0.3, 0, 1)
		local s = shakeStrength * fade
		local offset = Vector3.new(
			math.noise(now * 25, 0, 0) * s,
			math.noise(0, now * 25, 0) * s,
			math.noise(0, 0, now * 25) * s * 0.5
		)
		local camera = Workspace.CurrentCamera
		camera.CFrame *= CFrame.new(offset) * CFrame.Angles(0, 0, math.noise(now * 18, 7, 0) * s * 0.03)
	end)
end

return System
