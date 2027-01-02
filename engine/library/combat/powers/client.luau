--!strict
local player = game:GetService("Players").LocalPlayer
local UserInputService = game:GetService("UserInputService")
local S = {} :: any
local slots: { [string]: any } = {}
local powers: { [string]: any } = {}
local energy, at, costs = 0, 0, false
local why = { wait = "Not ready yet", energy = "Not enough energy", charge = "Hit enemies to charge it", silence = "You cannot do that now" } :: { [string]: string }
local function use(w: any)
	local screen: Vector2? = nil
	local last = UserInputService:GetLastInputType().Name
	if player.CameraMode ~= Enum.CameraMode.LockFirstPerson and not string.find(last, "Touch") and not string.find(last, "Gamepad") then
		screen = UserInputService:GetMouseLocation()
	end
	local to = S.kit:Aim(w.range + 40, screen)
	S.net:Ask("power", { key = w.key, x = to.X, y = to.Y, z = to.Z }, function(ok)
		if ok and slots[w.key] and w.cooldown > 0 then
			slots[w.key]:Cool(w.cooldown)
		end
	end)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.bar = ctx.systems["ui/toolbar"]
	S.style = ctx.systems["ui/style"]
	S.notify = ctx.systems["ui/notify"]
	S.looks = ctx.shared["fx/elements"].looks
	for _, w in cfg.powers do
		powers[w.key] = w
		costs = costs or w.cost > 0
	end
end
function S:Start()
	local gui = Instance.new("ScreenGui")
	gui.Name = "Energy"
	gui.ResetOnSpawn = false
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	local back = Instance.new("Frame")
	back.Name = "Back"
	back.AnchorPoint = Vector2.new(0.5, 1)
	back.Position = UDim2.new(0.5, 0, 1, -80)
	back.Size = UDim2.fromOffset(240, 8)
	back.Visible = false
	S.style:Panel(back, "main")
	local fill = Instance.new("Frame")
	fill.Name = "Fill"
	fill.BorderSizePixel = 0
	fill.BackgroundColor3 = S.style.colors.accent
	fill.Size = UDim2.fromScale(1, 1)
	fill.Parent = back
	back.Parent = gui
	gui.Parent = player:WaitForChild("PlayerGui")
	S.net.Message:Connect(function(topic, d)
		if topic == "powers" then
			energy, at = d.energy, os.clock()
			for i, w in S.cfg.powers do
				if d.has[w.key] and not slots[w.key] then
					slots[w.key] = S.bar:Slot({ id = "Power" .. w.key, name = w.name, icon = w.icon, color = S.looks[w.element].main, order = 3 + i / 100, letter = if w.letter ~= "" then w.letter else nil, use = function(down: boolean)
						if down then
							use(w)
						end
					end })
				elseif not d.has[w.key] and slots[w.key] then
					slots[w.key]:Remove()
					slots[w.key] = nil
				end
				if slots[w.key] and w.charge > 0 then
					local have = d.charge[w.key] or 0
					slots[w.key]:Count(if have >= w.charge then S.style:Words("Ready") else `{math.floor(have / w.charge * 100)}%`)
				end
			end
			back.Visible = costs and next(d.has) ~= nil
		elseif topic == "powerno" and why[d.why] and S.notify then
			S.notify:Show(why[d.why], "toast")
		end
	end)
	while true do
		task.wait(0.1)
		local now = math.min(S.cfg.energy, energy + (os.clock() - at) * S.cfg.regain)
		fill.Size = UDim2.fromScale(now / S.cfg.energy, 1)
	end
end
return S
