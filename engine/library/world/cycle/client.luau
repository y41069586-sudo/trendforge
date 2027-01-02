--!strict
-- What falls from the sky, a small sign with the time of day and the call before
-- the next phase. Under a roof it stays dry.
local Players = game:GetService("Players")
local Lighting = game:GetService("Lighting")
local TweenService = game:GetService("TweenService")
local player = Players.LocalPlayer
local S = {} :: any
type Fall = { rate: number, speed: number, size: number, long: boolean, color: Color3, spread: number, drift: number }
local falls: { [string]: Fall } = {
	rain = { rate = 260, speed = 74, size = 0.5, long = true, color = Color3.fromRGB(190, 212, 236), spread = 3, drift = 4 },
	storm = { rate = 480, speed = 92, size = 0.62, long = true, color = Color3.fromRGB(172, 194, 222), spread = 6, drift = 22 },
	snow = { rate = 170, speed = 9, size = 0.34, long = false, color = Color3.fromRGB(250, 252, 255), spread = 34, drift = 3 },
	ash = { rate = 80, speed = 6, size = 0.3, long = false, color = Color3.fromRGB(96, 90, 92), spread = 40, drift = 5 },
}
local reach = 46

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/cycle"]
	S.style = ctx.systems["ui/style"]
	S.feel = ctx.systems["fx/feel"]
	S.notify = ctx.systems["ui/notify"]
end
local function cloud(): (BasePart, ParticleEmitter)
	local holder = Instance.new("Part")
	holder.Name = "Weather"
	holder.Size = Vector3.new(reach * 2, 1, reach * 2)
	holder.Transparency = 1
	holder.Anchored = true
	holder.CanCollide, holder.CanQuery, holder.CanTouch = false, false, false
	local fall = Instance.new("ParticleEmitter")
	fall.EmissionDirection = Enum.NormalId.Bottom
	fall.Rate = 0
	fall.Parent = holder
	holder.Parent = workspace
	return holder, fall
end
local function covered(at: Vector3): boolean
	local rays = RaycastParams.new()
	rays.FilterType = Enum.RaycastFilterType.Exclude
	rays.FilterDescendantsInstances = if player.Character then { player.Character } else {}
	return workspace:Raycast(at, Vector3.new(0, 200, 0), rays) ~= nil
end
local function sign(): (TextLabel, Frame)
	local gui = Instance.new("ScreenGui")
	gui.Name = "Phase"
	gui.ResetOnSpawn = false
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui.Parent = player:WaitForChild("PlayerGui")
	local plate = Instance.new("Frame")
	plate.Name = "Time"
	plate.AnchorPoint = Vector2.new(1, 0)
	plate.Size = UDim2.fromOffset(150, 28)
	S.style:Panel(plate)
	plate.Parent = gui
	local text = Instance.new("TextLabel")
	text.Name = "Text"
	text.BackgroundTransparency = 1
	text.Position = UDim2.fromOffset(8, 3)
	text.Size = UDim2.new(1, -16, 1, -6)
	text.TextSize = 15
	S.style:Text(text, "body")
	text.Parent = plate
	return text, plate
end
function S:Start()
	local root = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge")
	local holder, fall = cloud()
	local text, plate = sign()
	local tint = Instance.new("ColorCorrectionEffect")
	tint.Name = "WeatherTint"
	tint.Parent = Lighting
	local kind = ""
	local said: any = nil
	local flash = os.clock() + 8
	local cold = false
	while true do
		local now = tostring(root:GetAttribute("PhaseWeather") or "none")
		if now ~= kind then
			kind = now
			local f = falls[kind]
			if f then
				fall.Color = ColorSequence.new(f.color)
				fall.Speed = NumberRange.new(f.speed * 0.85, f.speed)
				fall.Lifetime = NumberRange.new(math.min(8, 44 / f.speed))
				fall.SpreadAngle = Vector2.new(f.spread, f.spread)
				fall.Acceleration = Vector3.new(f.drift, 0, 0)
				-- Drops are streaks along their way, flakes tumble.
				fall.Orientation = if f.long then Enum.ParticleOrientation.VelocityParallel else Enum.ParticleOrientation.FacingCamera
				fall.Squash = NumberSequence.new(if f.long then 2.4 else 0)
				fall.Size = NumberSequence.new(f.size)
				fall.Transparency = NumberSequence.new(if f.long then 0.45 else 0.15)
				fall.RotSpeed = if f.long then NumberRange.new(0) else NumberRange.new(-60, 60)
			end
			local grey = if kind == "storm" then 0.72 elseif kind == "rain" or kind == "ash" then 0.86 else 1
			TweenService:Create(tint, TweenInfo.new(S.cfg.pass), { TintColor = Color3.new(grey, grey, math.min(1, grey * 1.05)) }):Play()
		end
		local camera = workspace.CurrentCamera
		if camera then
			local at = camera.CFrame.Position
			holder.CFrame = CFrame.new(at + Vector3.new(0, 26, 0))
			local f = falls[kind]
			local dry = not f or covered(at)
			-- Phones draw less of it.
			local small = camera.ViewportSize.Y < 500
			fall.Rate = if dry or not f then 0 else f.rate * (if small then 0.45 else 1)
			if kind == "storm" and os.clock() >= flash then
				-- Far lightning: one soft pulse, never a flicker, and none for those who
				-- asked Roblox for less motion.
				flash = os.clock() + 9 + math.random() * 14
				if not S.style:Still() then
					tint.Brightness = 0.16
					TweenService:Create(tint, TweenInfo.new(0.9), { Brightness = 0 }):Play()
				end
				if S.feel then
					S.feel:Cue("thunder", at + Vector3.new(120, 60, 0))
				end
			end
		end
		local left = (tonumber(root:GetAttribute("PhaseEnds")) or 0) - workspace:GetServerTimeNow()
		text.Text = `{root:GetAttribute("Phase") or ""}  {S.rules.clock(left)}`
		-- Below the clock of a round and the score, where a game has them.
		local taken = (if root:GetAttribute("RoundNumber") then 36 else 0) + (if root:GetAttribute("Score1") then 36 else 0)
		plate.Position = UDim2.new(1, -12, 0, 8 + taken)
		plate.Visible = S.style.presence ~= "none" and S.style:Quiet("Phase", root:GetAttribute("Phase"), left < S.cfg.warn)
		local says = root:GetAttribute("PhaseSays")
		if says ~= said then
			said = says
			if says and says ~= "" and S.notify then
				S.notify:Show(tostring(says), "info")
			end
		end
		local out = player:GetAttribute("Outside") == true
		if out ~= cold then
			cold = out
			if out and S.notify then
				S.notify:Show("Get under a roof!", "info")
			end
		end
		task.wait(0.1)
	end
end
return S
