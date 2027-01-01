--!strict
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
local mine: any = { key = "", on = false, fuel = 0, own = {} }
local pull: LinearVelocity? = nil
local turn: AlignOrientation? = nil
local velocity = Vector3.zero
local slot: any = nil
local window: any = nil
local tapped = 0
local function kind(): any
	for _, k in S.cfg.kinds do
		if k.key == mine.key then
			return k
		end
	end
	return nil
end
local function land()
	if pull then
		pull:Destroy()
		pull = nil
	end
	if turn then
		turn:Destroy()
		turn = nil
	end
	local _, human = S.kit:Body()
	if human then
		human.PlatformStand = false
	end
end
local function lift()
	local root, human = S.kit:Body()
	if not root or not human or pull then
		return
	end
	local at = root:FindFirstChild("RootAttachment") or Instance.new("Attachment")
	at.Parent = root
	local v = Instance.new("LinearVelocity")
	v.Attachment0 = at :: Attachment
	v.MaxForce = root.AssemblyMass * 400
	v.RelativeTo = Enum.ActuatorRelativeTo.World
	v.VectorVelocity = Vector3.new(0, 14, 0)
	v.Parent = root
	local a = Instance.new("AlignOrientation")
	a.Mode = Enum.OrientationAlignmentMode.OneAttachment
	a.Attachment0 = at :: Attachment
	a.MaxTorque, a.Responsiveness = 1e6, 14
	a.CFrame = root.CFrame.Rotation
	a.Parent = root
	pull, turn, velocity = v, a, Vector3.new(0, 14, 0)
	human.PlatformStand = true
end
local function step(dt: number)
	local k = kind()
	local root, human = S.kit:Body()
	local v, a = pull, turn
	if not k or not root or not human or not v or not a then
		return
	end
	local camera = workspace.CurrentCamera
	local look = if camera then camera.CFrame.LookVector else root.CFrame.LookVector
	local rise = (if UserInputService:IsKeyDown(Enum.KeyCode.Space) or human.Jump then 1 else 0) - (if UserInputService:IsKeyDown(Enum.KeyCode.LeftControl) then 1 else 0)
	velocity = S.rules.steer(velocity, look, human.MoveDirection, rise, k.speed, dt)
	if root.Position.Y > S.cfg.ceiling and velocity.Y > 0 then
		velocity = Vector3.new(velocity.X, 0, velocity.Z)
	end
	-- Hovers a little when nobody steers, a body in the air never stands still.
	local hover = if S.style:Still() then 0 else math.sin(os.clock() * 2.2) * 0.9
	v.VectorVelocity = velocity + Vector3.new(0, hover, 0)
	local flat = Vector3.new(velocity.X, 0, velocity.Z)
	if flat.Magnitude > 2 then
		local lean = math.clamp(flat.Magnitude / k.speed, 0, 1) * math.rad(k.lean)
		a.CFrame = CFrame.lookAt(Vector3.zero, flat) * CFrame.Angles(-lean, 0, 0)
	end
end
function S:Flying(): boolean
	return mine.on
end
local function toggle()
	S.net:Request("fly", { on = not mine.on })
end
local function fill(body: ScrollingFrame)
	local dock, style = S.dock, S.style
	dock:List(body)
	for i, k in S.cfg.kinds do
		local low = ((player:GetAttribute("Level") :: number?) or 1) < k.level
		local own = k.price <= 0 or mine.own[k.key]
		local row = dock:Row(body, { order = i, title = k.name, about = if low then `{style:Words("Level")} {k.level}` else k.about, icon = k.icon, color = Color3.fromHex(k.color) })
		if low then
			continue
		end
		local b: TextButton
		b = dock:Act(row, if mine.key == k.key then style:Words("In use") elseif own then style:Words("Use") else S.short(k.price), own, function()
			S.net:Ask("flybuy", { key = k.key }, function(ok)
				style:Act(if ok then "buy" else "deny", b)
				if not ok then
					style:Shake(b)
				end
			end)
		end)
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/flight"]
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	S.bar = ctx.systems["ui/toolbar"]
	local hud = ctx.shared["ui/hud"]
	S.short = if hud and hud.short then hud.short else tostring
	S.net.Message:Connect(function(topic: string, d: any)
		if topic == "flight" then
			mine = d
			if d.on then
				lift()
			else
				land()
			end
			if d.key ~= "" and not slot then
				slot = S.bar:Slot({ id = "Fly", name = cfg.fly, icon = "rocket", order = 7, letter = "F", use = function(down: boolean)
					if down then
						toggle()
					end
				end })
			end
			if slot then
				slot:Light(d.on)
			end
			if window then
				window:Refresh()
			end
		end
	end)
end
function S:Start()
	local open = #S.cfg.kinds > 1
	for _, k in S.cfg.kinds do
		open = open or k.price > 0
	end
	if open then
		window = S.dock:Window({ id = "Flight", label = S.cfg.label, title = S.cfg.label, icon = "rocket", order = 7, high = 380, wallet = "Coins", fill = fill })
	end
	-- Twice the jump button quickly, like everybody knows it from building games.
	UserInputService.JumpRequest:Connect(function()
		local now = os.clock()
		if now - tapped < 0.35 and now - tapped > 0.08 and mine.key ~= "" then
			tapped = 0
			toggle()
		else
			tapped = now
		end
	end)
	RunService.PreSimulation:Connect(step)
	player:GetAttributeChangedSignal("FlightFuel"):Connect(function()
		if slot then
			slot:Count(`{math.floor(((player:GetAttribute("FlightFuel") :: number?) or 1) * 100)}%`)
		end
	end)
	S.net:Request("flylook", {})
end
return S
