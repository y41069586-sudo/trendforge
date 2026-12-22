--!strict
local TweenService = game:GetService("TweenService")
local S = {} :: any
local rings: { [any]: any } = {}
local doors: { [string]: any } = {}
local levers: { [string]: boolean } = {}
local last: { [Player]: number } = {}
local function goal(d: any): CFrame
	local part: BasePart = d.part
	local closed: CFrame = d.closed
	if S.cfg.motion == "slide" then
		local _, _, axis = S.rules.hinge(part.Size.X, part.Size.Z)
		local width = if axis == "x" then part.Size.X else part.Size.Z
		local along = if axis == "x" then closed.RightVector else closed.LookVector
		-- Slide towards the hinge side, into the wall.
		return closed - along * (width * 0.95)
	end
	local hx, hz = S.rules.hinge(part.Size.X, part.Size.Z)
	local pivot = closed * CFrame.new(hx, 0, hz)
	return pivot * CFrame.Angles(0, math.rad(95), 0) * pivot:Inverse() * closed
end
local function move(d: any, target: CFrame)
	if d.tween then
		d.tween:Cancel()
	end
	if S.cfg.motion == "instant" then
		d.part.CFrame = target
		return
	end
	d.tween = TweenService:Create(
		d.part,
		TweenInfo.new(S.cfg.seconds, Enum.EasingStyle.Quad, Enum.EasingDirection.Out),
		{ CFrame = target }
	)
	d.tween:Play()
end
function S:Give(p: Player, key: string)
	S.rules.ring(rings, p, S.cfg.teamKeys)[key] = true
end
function S:Lever(part: BasePart, name: string)
	S.zones:Prompt(part, "Activate", function()
		levers[name] = true
	end, S.cfg.range, 0)
end
function S:Try(p: Player, id: string, code: string): boolean
	local d = doors[id]
	if not d or not S.zones:Near(p, d.part, S.cfg.range) or os.clock() < (last[p] or 0) then
		return false
	end
	last[p] = os.clock() + S.cfg.cooldown
	if not S.rules.unlock(d, S.rules.ring(rings, p, S.cfg.teamKeys), levers, code) then
		S.Locked:Fire(id, p)
		return false
	end
	d.part.CanCollide = false
	d.part.CanQuery = false
	d.prompt.Enabled = false
	if S.cfg.motion == "instant" then
		d.part.Transparency = 1
	else
		move(d, goal(d))
	end
	S.Opened:Fire(id, p)
	return true
end
function S:Register(id: string, part: BasePart, lock: any)
	assert(not doors[id], "duplicate door")
	assert(part.Anchored, "anchor door")
	local d: any = table.clone(lock)
	d.part = part
	d.alpha = part.Transparency
	d.query = part.CanQuery
	d.closed = part.CFrame
	d.prompt = S.zones:Prompt(part, "Open", function(p)
		S:Try(p, id, "")
	end, S.cfg.range, 0)
	doors[id] = d
end
function S:Close(id: string)
	local d = doors[id]
	d.open = false
	d.part.Transparency = d.alpha
	move(d, d.closed)
	d.part.CanQuery = d.query
	d.part.CanCollide = true
	d.prompt.Enabled = true
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.zones = ctx.systems["world/triggers"]
	S.rules = ctx.shared["world/doors"]
	S.Locked = ctx.shared["core/signal"].new()
	S.Opened = ctx.shared["core/signal"].new()
	game:GetService("Players").PlayerRemoving:Connect(function(p)
		rings[p] = nil
		last[p] = nil
	end)
	ctx.systems["core/net"]:Bind(
		"unlock",
		{ id = { kind = "string", max = 60 }, code = { kind = "string", max = 16 } },
		function(p, data)
			return S:Try(p, data.id, data.code)
		end
	)
end
return S
