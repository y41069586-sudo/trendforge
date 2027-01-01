--!strict
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local player = Players.LocalPlayer
local S = {} :: any
local has: { [string]: boolean } = {}
local slots: { [string]: any } = {}
local air, airAt = 0, 0
local ready: { [string]: number } = {}
-- What moves the body now: {kind, move, from, way, at}
local now: any = nil
local jumps, left = 0, 0
local held = false
local window: any = nil
local function have(): number
	return S.rules.air(air, os.clock() - airAt, S.cfg.air, S.cfg.regain)
end
local function floating(human: Humanoid): boolean
	return human.FloorMaterial == Enum.Material.Air
end
local function first(kind: string): any
	for _, m in S.cfg.moves do
		if m.kind == kind and has[m.key] then
			return m
		end
	end
	return nil
end
local function look(): Vector3
	local camera = workspace.CurrentCamera
	local root = S.kit:Body()
	local way = if camera then camera.CFrame.LookVector elseif root then root.CFrame.LookVector else Vector3.zAxis
	local flat = Vector3.new(way.X, 0, way.Z)
	return if flat.Magnitude > 0.01 then flat.Unit else Vector3.zAxis
end
local function wall(root: BasePart): Vector3?
	local params = RaycastParams.new()
	params.FilterDescendantsInstances = { player.Character :: Instance }
	params.FilterType = Enum.RaycastFilterType.Exclude
	for i = 0, 7 do
		local a = i / 8 * math.pi * 2
		local hit = workspace:Raycast(root.Position, Vector3.new(math.cos(a), 0, math.sin(a)) * 3, params)
		if hit and hit.Instance.CanCollide and math.abs(hit.Normal.Y) < 0.4 then
			return hit.Normal
		end
	end
	return nil
end
--- Does a move as if its key was pressed. False when it is not ready or does not fit here.
function S:Try(key: string, to: Vector3?): boolean
	local root, human = S.kit:Body()
	local m: any = nil
	for _, one in S.cfg.moves do
		m = if one.key == key then one else m
	end
	if not m or not has[key] or not root or not human or now or human.Sit then
		return false
	end
	if os.clock() < (ready[key] or 0) or have() < m.cost then
		if slots[key] then
			S.style:Act("deny", slots[key].frame)
		end
		return false
	end
	local way = if human.MoveDirection.Magnitude > 0.1 then human.MoveDirection.Unit else look()
	local at = root.Position
	if m.kind == "double" then
		if not floating(human) or jumps >= m.times then
			return false
		end
		jumps += 1
		root.AssemblyLinearVelocity = Vector3.new(root.AssemblyLinearVelocity.X, m.power, root.AssemblyLinearVelocity.Z)
	elseif m.kind == "wall" then
		local normal = if floating(human) then wall(root) else nil
		if not normal then
			return false
		end
		jumps = 0
		root.AssemblyLinearVelocity = S.rules.wall(normal, m.power)
	elseif m.kind == "slam" then
		if not floating(human) then
			return false
		end
		now = { kind = "slam", move = m, from = os.clock(), last = 3 }
	elseif m.kind == "dash" or m.kind == "slide" then
		if m.kind == "slide" and floating(human) then
			return false
		end
		now = { kind = m.kind, move = m, from = os.clock(), way = way, last = m.seconds, hip = human.HipHeight }
		if m.kind == "slide" then
			human.HipHeight = math.max(0.2, human.HipHeight - 1.1)
		end
	elseif m.kind == "grapple" then
		local params = RaycastParams.new()
		params.FilterDescendantsInstances = { player.Character :: Instance }
		params.FilterType = Enum.RaycastFilterType.Exclude
		local from, aim = S.kit:Aim(m.power)
		local hit = if to then nil else workspace:Raycast(from, aim - from, params)
		local goal = to or (hit and hit.Position)
		if not goal or (goal - at).Magnitude > m.power then
			if slots[key] then
				S.style:Act("deny", slots[key].frame)
			end
			return false
		end
		at = goal
		now = { kind = "grapple", move = m, from = os.clock(), at = goal, last = 3 }
	else
		return false
	end
	air, airAt = have() - m.cost, os.clock()
	ready[key] = os.clock() + m.cooldown
	if slots[key] and m.cooldown > 0 then
		slots[key]:Cool(m.cooldown)
	end
	S.net:Request("move", { key = key, x = at.X, y = at.Y, z = at.Z })
	return true
end
local function stop()
	local _, human = S.kit:Body()
	if now and now.hip and human then
		human.HipHeight = now.hip
	end
	now = nil
end
local function step()
	local root, human = S.kit:Body()
	if not root or not human then
		now = nil
		return
	end
	if not floating(human) then
		jumps, left = 0, os.clock()
	end
	local glide = first("glide")
	local open = false
	if now then
		local past = os.clock() - now.from
		if past >= now.last then
			stop()
		elseif now.kind == "dash" or now.kind == "slide" then
			local v = now.way * S.rules.dash(now.move.power, past / now.last)
			root.AssemblyLinearVelocity = Vector3.new(v.X, if now.kind == "dash" then 0 else root.AssemblyLinearVelocity.Y, v.Z)
		elseif now.kind == "slam" then
			root.AssemblyLinearVelocity = Vector3.new(0, -now.move.power, 0)
			if past > 0.05 and not floating(human) then
				stop()
			end
		else
			local v = S.rules.reel(root.Position, now.at, now.move.power)
			if v.Magnitude < 1 then
				root.AssemblyLinearVelocity = Vector3.new(0, 40, 0)
				stop()
			else
				root.AssemblyLinearVelocity = v
			end
		end
	elseif glide and held and floating(human) and root.AssemblyLinearVelocity.Y < 0 and have() > 1 then
		open = true
		root.AssemblyLinearVelocity = S.rules.glide(root.AssemblyLinearVelocity, human.MoveDirection, glide.power, math.max(human.WalkSpeed, 24))
	end
	if open ~= (player:GetAttribute("Gliding") == true) then
		player:SetAttribute("Gliding", if open then true else nil)
		if open then
			S.net:Request("move", { key = glide.key, x = root.Position.X, y = root.Position.Y, z = root.Position.Z })
		end
	end
end
local function streak(p: Player, m: any, at: Vector3)
	local root = p.Character and p.Character.PrimaryPart
	if not root then
		return
	end
	if S.feel then
		S.feel:Cue(if m.kind == "slam" then "finish" else "step", root.Position)
	end
	if m.kind == "grapple" then
		local line = S.kit:Part("Line", Vector3.new(0.18, 0.18, 1), CFrame.new(), Color3.fromHex(m.color))
		local from = os.clock()
		while os.clock() - from < 1.2 and root.Parent and (root.Position - at).Magnitude > 5 do
			local way = at - root.Position
			line.Size = Vector3.new(0.18, 0.18, way.Magnitude)
			line.CFrame = CFrame.lookAt(root.Position + way / 2, at)
			RunService.Heartbeat:Wait()
		end
		line:Destroy()
		return
	end
	if S.style:Still() then
		return
	end
	-- A few fading copies of the way, that is how speed reads.
	for _ = 1, 4 do
		local ghost = S.kit:Part("Ghost", Vector3.new(1.6, 4, 0.8), root.CFrame, Color3.fromHex(m.color))
		ghost.Material = Enum.Material.Neon
		ghost.Transparency = 0.55
		game:GetService("TweenService"):Create(ghost, TweenInfo.new(0.3), { Transparency = 1 }):Play()
		game:GetService("Debris"):AddItem(ghost, 0.35)
		task.wait(0.05)
	end
end
local function fill(body: ScrollingFrame)
	local dock, style = S.dock, S.style
	dock:List(body)
	for i, m in S.cfg.moves do
		local low = ((player:GetAttribute("Level") :: number?) or 1) < m.level
		local row = dock:Row(body, { order = i, title = m.name, about = if not has[m.key] and m.found then S.cfg.found elseif not has[m.key] and low then `{style:Words("Level")} {m.level}` else m.about, icon = m.icon, color = Color3.fromHex(m.color) })
		if has[m.key] then
			dock:Label(row, "value", style:Words("Yours"), UDim2.fromOffset(126, 24), UDim2.new(1, -136, 0.5, -12), 18)
		elseif m.price > 0 and not low and not m.found then
			local b: TextButton
			b = dock:Act(row, S.short(m.price), false, function()
				S.net:Ask("movebuy", { key = m.key }, function(ok)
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
	air = cfg.air
	S.rules = ctx.shared["player/moves"]
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	S.bar = ctx.systems["ui/toolbar"]
	S.feel = ctx.systems["fx/feel"]
	local hud = ctx.shared["ui/hud"]
	S.short = if hud and hud.short then hud.short else tostring
	S.net.Message:Connect(function(topic: string, d: any)
		if topic == "moves" then
			has = d.has
			for i, m in cfg.moves do
				if has[m.key] and not slots[m.key] and table.find({ "dash", "slide", "slam", "grapple" }, m.kind) then
					slots[m.key] = S.bar:Slot({ id = "Move" .. m.key, name = m.name, icon = m.icon, color = m.color, order = 6 + i / 100, letter = if m.letter ~= "" then m.letter else nil, use = function(down: boolean)
						if down then
							S:Try(m.key)
						end
					end })
				end
			end
			if window then
				window:Refresh()
			end
		elseif topic == "moved" then
			for _, m in cfg.moves do
				local p = Players:GetPlayerByUserId(d.who)
				if m.key == d.key and p and m.kind ~= "glide" then
					task.spawn(streak, p, m, d.at)
				end
			end
		end
	end)
end
function S:Start()
	local open = false
	for _, m in S.cfg.moves do
		open = open or m.price > 0 or m.level > 1 or m.found
	end
	if open then
		window = S.dock:Window({ id = "Moves", label = S.cfg.label, title = S.cfg.label, icon = "shoe", order = 5, high = 420, wallet = "Coins", fill = fill })
	end
	UserInputService.JumpRequest:Connect(function()
		held = true
		-- The jump from the ground itself is not the second one.
		if os.clock() - left < 0.18 then
			return
		end
		local m = first("wall")
		if m and S:Try(m.key) then
			left = os.clock()
			return
		end
		m = first("double")
		if m and S:Try(m.key) then
			left = os.clock()
		end
	end)
	RunService.PreSimulation:Connect(function()
		local _, human = S.kit:Body()
		held = human ~= nil and (human.Jump or UserInputService:IsKeyDown(Enum.KeyCode.Space))
		step()
	end)
	S.net:Request("moves", {})
end
return S
