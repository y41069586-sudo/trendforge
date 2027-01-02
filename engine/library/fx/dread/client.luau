--!strict
-- What danger feels like before one sees it: red edges on the side it comes from
-- and a heart that beats faster. Whoever hunts says every frame how close it is.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local player = Players.LocalPlayer
local S = {} :: any
local edges: { [string]: Frame } = {}
local at, amount, chased = Vector3.zero, 0, false
local level, nextBeat = 0, 0

-- The closest danger of this frame wins.
function S:Near(where: Vector3, dread: number, behind: boolean)
	if dread > amount then
		at, amount, chased = where, dread, behind
	end
end
local function build()
	-- Four red edges, the one the danger comes from is the strongest.
	local edge = Instance.new("ScreenGui")
	edge.Name = "Danger"
	edge.ResetOnSpawn = false
	edge.IgnoreGuiInset = true
	edge.DisplayOrder = 0
	local places: { [string]: { any } } = {
		Left = { UDim2.fromScale(0.2, 1), UDim2.fromScale(0, 0), 0 },
		Right = { UDim2.fromScale(0.2, 1), UDim2.fromScale(0.8, 0), 180 },
		Top = { UDim2.fromScale(1, 0.2), UDim2.fromScale(0, 0), 90 },
		Bottom = { UDim2.fromScale(1, 0.24), UDim2.fromScale(0, 0.76), 270 },
	}
	for name, e in places do
		local frame = Instance.new("Frame")
		frame.Name = name
		frame.Size, frame.Position = e[1], e[2]
		frame.BackgroundColor3 = Color3.fromRGB(214, 26, 26)
		frame.BorderSizePixel = 0
		frame.BackgroundTransparency = 1
		local gradient = Instance.new("UIGradient")
		gradient.Rotation = e[3]
		gradient.Transparency = NumberSequence.new(0, 1)
		gradient.Parent = frame
		frame.Parent = edge
		edges[name] = frame
	end
	edge.Parent = player:WaitForChild("PlayerGui")
end
local function pulse(now: number, step: number)
	local dread, where, behind = amount, at, chased
	amount = 0
	level += (dread - level) * math.min(1, step * 5)
	local own = S.systems["audio/scape"]
	local voiced = own and own:Danger(where, dread, behind)
	if dread > 0.12 and now >= nextBeat and not voiced then
		nextBeat = now + 1.15 - 0.7 * dread
		S.feel:Note(-26, 0.35 + 0.55 * dread)
		task.delay(0.16, function()
			S.feel:Note(-29, 0.25 + 0.45 * dread)
		end)
	end
	local camera = workspace.CurrentCamera
	local root = player.Character and player.Character.PrimaryPart
	if not camera or not root then
		return
	end
	local way = (where - root.Position) * Vector3.new(1, 0, 1)
	way = if way.Magnitude > 0.1 then way.Unit else Vector3.zero
	local side, ahead = way:Dot(camera.CFrame.RightVector), way:Dot(camera.CFrame.LookVector)
	local beat = 0.85 + 0.15 * math.sin(now * (4 + 8 * level))
	local from: { [string]: number } = { Left = -side, Right = side, Top = ahead * 0.7, Bottom = -ahead }
	for name, share in from do
		-- Only whoever is hunted sees red. A danger that walks by stays a hint.
		local full = if behind then 1 else 0.4
		local strong = if behind or level > 0.35 then level * beat * full * (0.18 + 0.62 * math.max(0, share)) else 0
		edges[name].BackgroundTransparency = 1 - math.clamp(strong, 0, 0.8)
	end
end
function S:Init(_: any, ctx: any)
	S.feel = ctx.systems["fx/feel"]
	S.systems = ctx.systems
end
function S:Start()
	build()
	local passed = 0
	RunService.Heartbeat:Connect(function(dt)
		passed += dt
		if passed < 1 / 40 then
			return
		end
		pulse(os.clock(), passed)
		passed = 0
	end)
end
return S
