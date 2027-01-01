--!strict
local TweenService = game:GetService("TweenService")
local Debris = game:GetService("Debris")
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
local window: any = nil
local slot: any = nil
local mine: any = { own = {}, on = "" }
local holding = false
local function chips(at: Vector3, color: Color3, n: number, size: number)
	for _ = 1, if S.style:Still() then math.min(2, n) else n do
		local chip = S.kit:Part("Chip", Vector3.one * (0.25 + math.random() * 0.4) * size, CFrame.new(at) * CFrame.Angles(math.random() * 6, math.random() * 6, 0), color)
		chip.Anchored = false
		chip.CanCollide = true
		chip.CollisionGroup = "Default"
		chip.AssemblyLinearVelocity = Vector3.new(math.random() - 0.5, 0.6 + math.random() * 0.6, math.random() - 0.5) * 30
		TweenService:Create(chip, TweenInfo.new(0.5, Enum.EasingStyle.Quad, Enum.EasingDirection.In, 0, false, 0.8), { Size = Vector3.one * 0.05 }):Play()
		Debris:AddItem(chip, 1.4)
	end
end
local function colorOf(key: string): Color3
	for _, k in S.cfg.kinds do
		if k.key == key then
			return Color3.fromHex(k.color)
		end
	end
	return Color3.new(0.6, 0.6, 0.6)
end
local function shake(model: Model)
	local home = model:GetPivot()
	for i = 1, 5 do
		if not model.Parent then
			return
		end
		model:PivotTo(home * CFrame.Angles(0, 0, math.sin(i * 2.4) * 0.07 * (1 - i / 5)))
		task.wait(0.03)
	end
	model:PivotTo(home)
end
local function swing()
	local tool: any = nil
	for _, one in S.cfg.tools do
		tool = if one.key == mine.on then one else tool
	end
	while holding and tool and player:GetAttribute("ToolOut") do
		S.net:Request("swing", {})
		task.wait(tool.rest)
	end
end
local function fill(body: ScrollingFrame)
	local dock, style = S.dock, S.style
	dock:List(body)
	for i, tool in S.cfg.tools do
		local own = tool.price <= 0 or mine.own[tool.key]
		local row = dock:Row(body, { order = i, title = tool.name, about = tool.about, icon = tool.icon, color = Color3.fromHex(tool.color) })
		if mine.on == tool.key then
			dock:Label(row, "value", style:Words("In use"), UDim2.fromOffset(126, 24), UDim2.new(1, -136, 0.5, -12), 18)
		else
			local b: TextButton
			b = dock:Act(row, if own then style:Words("Use") else S.short(tool.price), own, function()
				S.net:Ask("tool", { key = tool.key }, function(ok)
					style:Act(if ok then "buy" else "deny", b)
					if not ok then
						style:Shake(b)
					end
				end)
			end)
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	S.bar = ctx.systems["ui/toolbar"]
	S.feel = ctx.systems["fx/feel"]
	local hud = ctx.shared["ui/hud"]
	S.short = if hud and hud.short then hud.short else tostring
	S.net.Message:Connect(function(topic: string, d: any)
		if topic == "tools" then
			mine = d
			if d.on ~= "" and not slot then
				slot = S.bar:Slot({ id = "Tool", name = cfg.label, icon = "pickaxe", order = 1, pick = true, use = function(on: boolean)
					S.net:Request("toolout", { on = on })
				end })
			end
			if window then
				window:Refresh()
			end
		elseif topic == "crack" then
			chips(d.at + Vector3.new(0, 2, 0), colorOf(d.key), 4, 1)
			if S.feel then
				S.feel:Cue("step", d.at)
			end
			if d.thing and d.thing.Parent and not S.style:Still() then
				task.spawn(shake, d.thing)
			end
		elseif topic == "broke" then
			chips(d.at + Vector3.new(0, d.size.Y / 2, 0), colorOf(d.key), 14, math.clamp(d.size.Magnitude / 8, 0.8, 2.5))
			if S.feel then
				S.feel:Cue("collect", d.at)
			end
		end
	end)
end
function S:Start()
	if #S.cfg.tools > 1 then
		window = S.dock:Window({ id = "Tools", label = S.cfg.label, title = S.cfg.label, icon = "pickaxe", order = 4, high = 420, wallet = "Coins", fill = fill })
	end
	game:GetService("ContextActionService"):BindAction("RisebrickSwing", function(_name: string, state: Enum.UserInputState)
		if not player:GetAttribute("ToolOut") then
			holding = false
			return Enum.ContextActionResult.Pass
		end
		local was = holding
		holding = state == Enum.UserInputState.Begin
		if holding and not was then
			task.spawn(swing)
		end
		return Enum.ContextActionResult.Pass
	end, false, Enum.UserInputType.MouseButton1, Enum.UserInputType.Touch, Enum.KeyCode.ButtonR2)
end
return S
