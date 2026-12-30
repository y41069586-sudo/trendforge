--!strict
local Players = game:GetService("Players")
local S = {} :: any
type Thing = { parts: { BasePart }, first: BasePart, piece: string, lamps: { any }, on: boolean }
-- Every place where this model stands, as all of its parts.
local function standing(model: string): { Thing }
	local out: { Thing } = {}
	for _, first in workspace:WaitForChild("Map"):GetDescendants() do
		if first:IsA("BasePart") and first:GetAttribute("What") == model then
			local piece = S.touching.piece(first.Name)
			if not piece then
				continue
			end
			local one: Thing = { parts = {}, first = first, piece = piece, lamps = {}, on = true }
			for _, part in (first.Parent :: Instance):GetChildren() do
				if part:IsA("BasePart") and part.Name:sub(1, #piece) == piece then
					table.insert(one.parts, part)
					if part.Material == Enum.Material.Neon then
						table.insert(one.lamps, { part = part, color = part.Color })
					end
					for _, light in part:GetChildren() do
						if light:IsA("PointLight") or light:IsA("SpotLight") then
							table.insert(one.lamps, { light = light })
						end
					end
				end
			end
			table.insert(out, one)
		end
	end
	return out
end
local function bounds(parts: { BasePart }): (Vector3, Vector3)
	local lo, hi = Vector3.one * math.huge, Vector3.one * -math.huge
	for _, part in parts do
		local c, h = part.CFrame, part.Size / 2
		local r, u, l = c.RightVector, c.UpVector, c.LookVector
		local reach = Vector3.new(
			math.abs(r.X) * h.X + math.abs(u.X) * h.Y + math.abs(l.X) * h.Z,
			math.abs(r.Y) * h.X + math.abs(u.Y) * h.Y + math.abs(l.Y) * h.Z,
			math.abs(r.Z) * h.X + math.abs(u.Z) * h.Y + math.abs(l.Z) * h.Z
		)
		lo, hi = lo:Min(c.Position - reach) :: Vector3, hi:Max(c.Position + reach) :: Vector3
	end
	return lo, hi
end
local function light(thing: Thing, on: boolean)
	thing.on = on
	for _, lamp in thing.lamps do
		if lamp.light then
			lamp.light.Enabled = on
		else
			lamp.part.Material = if on then Enum.Material.Neon else Enum.Material.SmoothPlastic
			lamp.part.Color = if on then lamp.color else lamp.color:Lerp(Color3.new(0, 0, 0), 0.7)
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/handles"]
	S.touching = ctx.shared["world/touch"]
	S.touch = ctx.systems["world/touch"]
	S.triggers = ctx.systems["world/triggers"]
	S.notify = ctx.systems["ui/notify"]
	S.feel = ctx.systems["fx/feel"]
	S.Answered = ctx.shared["core/signal"].new()
	S.state = S.rules.new()
	Players.PlayerRemoving:Connect(function(p)
		S.rules.gone(S.state, p)
	end)
end
function S:Start()
	local folder = Instance.new("Folder")
	folder.Name = "Handles"
	folder.Parent = workspace
	local count = 0
	for _, entry in S.cfg.things do
		for _, thing in standing(entry.model) do
			count += 1
			if count > S.rules.most then
				return
			end
			local lo, hi = bounds(thing.parts)
			local mark: BasePart = if entry.act == "sit" then Instance.new("Seat") else Instance.new("Part")
			mark.Name = "Handle_" .. entry.model
			mark.Anchored, mark.CanCollide, mark.CanQuery, mark.Transparency = true, false, false, 1
			mark.Size = Vector3.new(1, 0.4, 1)
			local middle = (lo + hi) / 2
			if entry.act == "sit" then
				-- Nobody gets caught by a chair in passing, one sits down on purpose.
				(mark :: Seat).CanTouch = false
				local turn = thing.first.CFrame.Rotation
				mark.CFrame = CFrame.new(middle.X, lo.Y + math.min(1.9, (hi.Y - lo.Y) * 0.5), middle.Z) * turn
			else
				-- Between two posts there is only air: the grip sits on what stands nearest.
				local at = Vector3.new(middle.X, S.rules.mark(lo.Y, hi.Y), middle.Z)
				-- The middle of something as large as a house is inside of it: there the
				-- grip sits on the side people come from.
				local large = math.min(hi.X - lo.X, hi.Z - lo.Z) > 8
				if large then
					local spawn = workspace:FindFirstChild("SpawnLocation")
					local from = if spawn and spawn:IsA("BasePart") then spawn.Position else Vector3.zero
					at = Vector3.new(from.X, at.Y, from.Z)
				end
				local best, least = at, math.huge
				for _, part in thing.parts do
					local own, half = part.CFrame:PointToObjectSpace(at), part.Size / 2
					local on = part.CFrame * Vector3.new(math.clamp(own.X, -half.X, half.X), math.clamp(own.Y, -half.Y, half.Y), math.clamp(own.Z, -half.Z, half.Z))
					-- Bulbs and flags high above are no handle.
					local far = (on - at).Magnitude + math.max(0, on.Y - at.Y) * 2
					if far < least then
						best, least = on, far
					end
				end
				mark.CFrame = CFrame.new(if large or least > 2.5 then best else at)
			end
			mark:SetAttribute("For", thing.piece)
			mark.Parent = folder
			local wide = math.max(hi.X - lo.X, hi.Z - lo.Z) / 2
			local prompt = S.triggers:Prompt(mark :: BasePart, entry.verb, function(p: Player)
				S:Answer(p, entry, thing, mark)
			end, math.min(12, S.cfg.range + wide), 0)
			-- Small things at the side never take the key from what the game needs now.
			prompt:SetAttribute("Aside", true)
		end
	end
end
function S:Answer(p: Player, entry: any, thing: Thing, mark: BasePart)
	local n = S.rules.next(S.state, p, thing.first, #entry.says, os.clock())
	if not n then
		return
	end
	if entry.act == "sit" then
		local h = p.Character and p.Character:FindFirstChildOfClass("Humanoid")
		if h and not (mark :: Seat).Occupant then
			(mark :: Seat):Sit(h)
		end
	elseif entry.act == "switch" then
		light(thing, not thing.on)
	end
	S.feel:Cue("all", S.rules.cue[entry.act], { at = mark.Position })
	if n > 0 then
		S.notify:Send(p, entry.says[n], "subtitle")
	end
	S.Answered:Fire(p, entry.model)
end
return S
