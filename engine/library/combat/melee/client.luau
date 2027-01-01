--!strict
local Players = game:GetService("Players")
local UserInputService = game:GetService("UserInputService")
local ContextActionService = game:GetService("ContextActionService")
local player = Players.LocalPlayer
local S = {} :: any
local weapons: { [string]: any } = {}
local slots: { [string]: any } = {}
local hand: any = nil
local ui: { [string]: any } = {}
local held, last = false, 0
local function touch(): boolean
	return UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled
end
local function swing()
	if hand and os.clock() - last >= hand.pace then
		last = os.clock()
		S.net:Request("bladeswing", {})
	end
end
local function guard(on: boolean)
	if hand and S.cfg.guard then
		S.net:Request("bladeguard", { on = on })
	end
end
local function take(w: any, on: boolean)
	hand = if on then w elseif hand == w then nil else hand
	S.net:Request("blade", { key = if hand then hand.key else "" })
	ui.hit.Visible = hand ~= nil and touch()
	ui.guard.Visible = hand ~= nil and touch() and S.cfg.guard
end
local function thumb(gui: ScreenGui, name: string, text: string, at: UDim2, size: number): TextButton
	local b = Instance.new("TextButton")
	b.Name = name
	b.AnchorPoint = Vector2.new(1, 1)
	b.Position, b.Size = at, UDim2.fromOffset(size, size)
	b.Text = S.style:Words(text)
	b.TextSize = 16
	b.Visible = false
	S.style:Button(b, name == "Hit")
	b.Parent = gui
	return b
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.net = ctx.systems["core/net"]
	S.bar = ctx.systems["ui/toolbar"]
	S.style = ctx.systems["ui/style"]
	S.show = ctx.systems["fx/elements"]
	S.feel = ctx.systems["fx/feel"]
	for _, w in cfg.weapons do
		weapons[w.key] = w
	end
end
function S:Start()
	local gui = Instance.new("ScreenGui")
	gui.Name = "Melee"
	gui.ResetOnSpawn = false
	gui.Parent = player:WaitForChild("PlayerGui")
	ui.hit = thumb(gui, "Hit", "Hit", UDim2.new(1, -24, 1, -150), 84)
	ui.guard = thumb(gui, "Guard", "Block", UDim2.new(1, -120, 1, -150), 64)
	ui.hit.Activated:Connect(swing)
	ui.guard.InputBegan:Connect(function()
		guard(true)
	end)
	ui.guard.InputEnded:Connect(function()
		guard(false)
	end)
	S.net.Message:Connect(function(topic, d)
		if topic == "blades" then
			if d.fresh then
				S.bar:Select(nil)
			end
			for key, w in weapons do
				if d.carry[key] and not slots[key] then
					slots[key] = S.bar:Slot({ id = "Blade" .. key, name = w.name, icon = w.icon, color = w.color, order = 1, pick = true, use = function(on: boolean)
						take(w, on)
					end })
				elseif not d.carry[key] and slots[key] then
					slots[key]:Remove()
					slots[key] = nil
				end
			end
		elseif topic == "swung" or topic == "parried" then
			local p = Players:GetPlayerByUserId(d.who)
			local root = p and p.Character and p.Character:FindFirstChild("HumanoidRootPart")
			if root and root:IsA("BasePart") then
				if topic == "parried" then
					S.show:Burst(root.Position + root.CFrame.LookVector * 2, "light", 4)
				elseif d.hits > 0 then
					local w = weapons[d.weapon]
					S.show:Burst(root.Position + root.CFrame.LookVector * math.min(5, w.reach * 0.7), w.element, if d.last then 5 else 2.5)
					if p == player and S.feel then
						S.feel:Widen(if d.last then 3 else 1)
					end
				end
			end
		end
	end)
	UserInputService.InputBegan:Connect(function(input, taken)
		if taken or touch() then
			return
		end
		if input.UserInputType == Enum.UserInputType.MouseButton1 then
			held = true
			swing()
		elseif input.UserInputType == Enum.UserInputType.MouseButton2 then
			guard(true)
		end
	end)
	UserInputService.InputEnded:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.MouseButton1 then
			held = false
		elseif input.UserInputType == Enum.UserInputType.MouseButton2 then
			guard(false)
		end
	end)
	ContextActionService:BindAction("BladeHit", function(_, state)
		if not hand then
			return Enum.ContextActionResult.Pass
		end
		if state == Enum.UserInputState.Begin then
			swing()
		end
		return Enum.ContextActionResult.Sink
	end, false, Enum.KeyCode.ButtonR2)
	ContextActionService:BindAction("BladeGuard", function(_, state)
		guard(state == Enum.UserInputState.Begin)
		return Enum.ContextActionResult.Pass
	end, false, Enum.KeyCode.F, Enum.KeyCode.ButtonL2)
	while true do
		task.wait(0.05)
		if held and hand then
			swing()
		end
	end
end
return S
