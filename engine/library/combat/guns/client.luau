--!strict
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local ContextActionService = game:GetService("ContextActionService")
local player = Players.LocalPlayer
local S = {} :: any
local guns: { [string]: any } = {}
local slots: { [string]: any } = {}
local hand: any = nil
local down, sent = false, 0
local ui: { [string]: any } = {}
local function touch(): boolean
	return UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled
end
local function aim(): Vector3
	local screen: Vector2? = nil
	if not touch() and player.CameraMode ~= Enum.CameraMode.LockFirstPerson and not string.find(UserInputService:GetLastInputType().Name, "Gamepad") then
		screen = UserInputService:GetMouseLocation()
	end
	return (S.kit:Aim(hand.range, screen))
end
local function send(now: boolean)
	local at = aim()
	sent = os.clock()
	S.net:Request("gunfire", { down = now, x = at.X, y = at.Y, z = at.Z })
end
local function trigger(now: boolean)
	if not hand or now == down then
		return
	end
	down = now
	send(now)
end
local function count(rounds: number)
	if hand then
		slots[hand.key]:Count(rounds)
		ui.rounds.Text = `{rounds} / {hand.mag}`
	end
end
local function fill()
	if hand then
		local gun = hand
		S.net:Ask("gunfill", {}, function(ok)
			if ok and hand == gun then
				ui.rounds.Text = S.style:Words("Reloading")
				slots[gun.key]:Cool(gun.reload)
				task.delay(gun.reload, function()
					if hand == gun then
						count(gun.mag)
					end
				end)
			end
		end)
	end
end
local function take(gun: any, on: boolean)
	if on then
		hand = gun
		S.net:Request("gunhand", { key = gun.key })
		count(gun.mag)
	elseif hand == gun then
		trigger(false)
		hand = nil
		S.net:Request("gunhand", { key = "" })
	end
	ui.gui.Enabled = hand ~= nil
	ui.fire.Visible, ui.fill.Visible = hand ~= nil and touch(), hand ~= nil and touch()
	if S.modes and S.cfg.view ~= "keep" then
		S.modes:Set(if hand then S.cfg.view else "default")
	end
end
local function build()
	local gui = Instance.new("ScreenGui")
	gui.Name = "Guns"
	gui.ResetOnSpawn = false
	gui.Enabled = false
	gui.IgnoreGuiInset = true
	for i = 1, 4 do
		local line = Instance.new("Frame")
		line.Name = "Cross" .. i
		line.AnchorPoint = Vector2.new(0.5, 0.5)
		line.BorderSizePixel = 0
		line.BackgroundColor3 = S.style.colors.ink
		local turn = math.rad(i * 90)
		line.Size = if i % 2 == 0 then UDim2.fromOffset(8, 2) else UDim2.fromOffset(2, 8)
		line.Position = UDim2.new(0.5, math.round(math.cos(turn) * 10), 0.5, math.round(math.sin(turn) * 10))
		line.Parent = gui
	end
	ui.rounds = Instance.new("TextLabel")
	ui.rounds.Name = "Rounds"
	ui.rounds.AnchorPoint = Vector2.new(0.5, 0)
	ui.rounds.Position = UDim2.new(0.5, 0, 0.5, 26)
	ui.rounds.Size = UDim2.fromOffset(140, 22)
	ui.rounds.BackgroundTransparency = 1
	S.style:Text(ui.rounds, "value")
	ui.rounds.TextSize = 16
	ui.rounds.Parent = gui
	local function thumb(name: string, text: string, at: UDim2, size: number): TextButton
		local b = Instance.new("TextButton")
		b.Name = name
		b.AnchorPoint = Vector2.new(1, 1)
		b.Position, b.Size = at, UDim2.fromOffset(size, size)
		b.Text = S.style:Words(text)
		b.TextSize = 16
		b.Visible = false
		S.style:Button(b, name == "Fire")
		b.Parent = gui
		return b
	end
	ui.fire = thumb("Fire", "Fire", UDim2.new(1, -24, 1, -150), 84)
	ui.fire.InputBegan:Connect(function()
		trigger(true)
	end)
	ui.fire.InputEnded:Connect(function()
		trigger(false)
	end)
	ui.fill = thumb("Fill", "Reload", UDim2.new(1, -120, 1, -150), 64)
	ui.fill.Activated:Connect(fill)
	gui.Parent = player:WaitForChild("PlayerGui")
	ui.gui = gui
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.bar = ctx.systems["ui/toolbar"]
	S.style = ctx.systems["ui/style"]
	S.show = ctx.systems["fx/elements"]
	S.modes = ctx.systems["camera/modes"]
	S.feel = ctx.systems["fx/feel"]
	for _, gun in cfg.guns do
		guns[gun.key] = gun
	end
end
function S:Start()
	build()
	S.net.Message:Connect(function(topic, d)
		if topic == "guns" then
			for key, gun in guns do
				if d.carry[key] and not slots[key] then
					slots[key] = S.bar:Slot({ id = "Gun" .. key, name = gun.name, icon = gun.icon, color = gun.color, order = 2, pick = true, use = function(on: boolean)
						take(gun, on)
					end })
				elseif not d.carry[key] and slots[key] then
					slots[key]:Remove()
					slots[key] = nil
				end
				if slots[key] then
					slots[key]:Count(d.carry[key])
				end
			end
			if d.hand == "" and hand then
				S.bar:Select(nil)
			end
		elseif topic == "shot" then
			local gun = guns[d.gun]
			local from: Vector3 = d.from
			for _, at: Vector3 in d.ends do
				if gun.speed > 0 then
					-- The shot itself is drawn where it is, its end is not known yet.
					local way = (at - from).Unit
					S.show:Beam(from, from + way * 8, gun.element, 0.3)
				else
					S.show:Beam(from, at, gun.element, 0.12)
				end
			end
			if d.who == player.UserId and hand == gun then
				count(d.rounds)
				if d.filled then
					ui.rounds.Text = S.style:Words("Reloading")
					slots[gun.key]:Cool(gun.reload)
				end
				if S.feel then
					S.feel:Widen(gun.kick)
				end
			end
		elseif topic == "shothit" then
			S.show:Burst(d.at, d.element, d.size)
		end
	end)
	UserInputService.InputBegan:Connect(function(input, taken)
		if not taken and not touch() and input.UserInputType == Enum.UserInputType.MouseButton1 then
			trigger(true)
		end
	end)
	UserInputService.InputEnded:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.MouseButton1 then
			trigger(false)
		end
	end)
	ContextActionService:BindAction("GunFire", function(_, state)
		if hand then
			trigger(state == Enum.UserInputState.Begin)
			return Enum.ContextActionResult.Sink
		end
		return Enum.ContextActionResult.Pass
	end, false, Enum.KeyCode.ButtonR2)
	ContextActionService:BindAction("GunFill", function(_, state)
		if hand and state == Enum.UserInputState.Begin then
			fill()
		end
		return Enum.ContextActionResult.Pass
	end, false, Enum.KeyCode.R, Enum.KeyCode.ButtonX)
	RunService.Heartbeat:Connect(function()
		if down and hand and os.clock() - sent > 0.15 then
			send(true)
		end
	end)
end
return S
