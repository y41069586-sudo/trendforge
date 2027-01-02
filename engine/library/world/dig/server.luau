--!strict
-- Ground made of cells. Only what has an open side exists, so a mine of millions
-- of cells costs as much as its walls.
local S = {} :: any
type Cell = { part: BasePart, what: any, left: number, field: any, x: number, y: number, z: number }
type Field = { cfg: any, cells: { [string]: Cell }, dug: { [string]: boolean }, origin: CFrame, seed: number, count: number, folder: Folder }
local fields: { Field } = {}
local byPart: { [BasePart]: Cell } = {}
local struck: { [Player]: number } = {}
local dice = Random.new()
local function inside(f: Field, x: number, y: number, z: number): boolean
	return x >= 1 and x <= f.cfg.wide and z >= 1 and z <= f.cfg.long and y >= 0 and y < f.cfg.deep
end
local function show(f: Field, x: number, y: number, z: number)
	local key = S.rules.key(x, y, z)
	if f.cells[key] or f.dug[key] or not inside(f, x, y, z) then
		return
	end
	local what = S.rules.what(S.cfg, y, x, z, f.seed, S.hash)
	local size = S.cfg.cell
	local part = S.kit:Part("Cell", Vector3.one * size, f.origin * CFrame.new((x - 0.5 - f.cfg.wide / 2) * size, -(y + 0.5) * size, (z - 0.5 - f.cfg.long / 2) * size), Color3.fromHex(what.color), f.folder)
	part.Material = (Enum.Material :: any)[what.material]
	part.CanCollide, part.CanQuery = true, true
	part:SetAttribute("Name", what.name)
	local cell: Cell = { part = part, what = what, left = what.hard, field = f, x = x, y = y, z = z }
	f.cells[key] = cell
	byPart[part] = cell
	f.count += 1
end
--- Takes a cell out and shows what was behind it.
function S:Open(cell: Cell)
	local f: Field = cell.field
	local key = S.rules.key(cell.x, cell.y, cell.z)
	f.cells[key], f.dug[key] = nil, true
	byPart[cell.part] = nil
	cell.part:Destroy()
	for _, d in S.rules.beside do
		show(f, cell.x + d[1], cell.y + d[2], cell.z + d[3])
	end
end
--- The whole field new, with other treasures. Who stands in it comes out on top.
function S:Reset(i: number)
	local f = fields[i]
	for _, cell in f.cells do
		byPart[cell.part] = nil
	end
	f.folder:ClearAllChildren()
	f.cells, f.dug, f.count, f.seed = {}, {}, 0, dice:NextInteger(1, 1000000)
	for x = 1, f.cfg.wide do
		for z = 1, f.cfg.long do
			show(f, x, 0, z)
		end
	end
	local size = S.cfg.cell
	for _, p in game:GetService("Players"):GetPlayers() do
		local root = S.kit:Body(p)
		local at = if root then f.origin:PointToObjectSpace(root.Position) else nil
		if at and math.abs(at.X) < f.cfg.wide * size / 2 and math.abs(at.Z) < f.cfg.long * size / 2 and at.Y < 2 and at.Y > -f.cfg.deep * size then
			(p.Character :: Model):PivotTo(f.origin * CFrame.new(at.X, 5, at.Z))
		end
	end
	S.Fresh:Fire(i)
end
--- Digs at a cell of the world with this much strength. True when it broke.
function S:Dig(p: Player, part: BasePart, power: number): boolean
	local cell = byPart[part]
	if not cell then
		return false
	end
	cell.left -= power
	part:SetAttribute("Left", math.max(0, cell.left / cell.what.hard))
	if cell.left > 0 then
		S.net:Send(p, "dug", { at = part.Position, part = part, left = cell.left / cell.what.hard, color = cell.what.color })
		return false
	end
	local at, what, depth = part.Position, cell.what, cell.y
	S:Open(cell)
	if #what.gives > 0 then
		S.prizes:Give(p, what.gives, false)
	end
	S.rewards:Count(p, "Dug", 1)
	p:SetAttribute("Depth", depth + 1)
	S.net:Send("all", "dug", { at = at, left = 0, color = what.color })
	S.Dug:Fire(p, what.key, depth + 1)
	return true
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/dig"]
	S.hash = ctx.shared["core/kit"].hash
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.effects = ctx.systems["core/effects"]
	S.prizes = ctx.systems["economy/prizes"]
	S.rewards = ctx.systems["economy/rewards"]
	S.motion = ctx.systems["player/motion"]
	S.Dug, S.Fresh = ctx.shared["core/signal"].new(), ctx.shared["core/signal"].new()
	local n = { kind = "number", min = -100000, max = 100000 }
	S.net:Bind("dig", { x = n, y = n, z = n }, function(p: Player, d: any)
		local root = S.kit:Body(p)
		local at = Vector3.new(d.x, d.y, d.z)
		local pick = S:Pick(p)
		if not root or not pick or os.clock() < (struck[p] or 0) - 0.04 or (at - root.Position).Magnitude > cfg.reach + cfg.cell then
			return false
		end
		-- The cell is looked up here, a device only says where it points.
		for _, f in fields do
			local o = f.origin:PointToObjectSpace(at)
			local cell = f.cells[S.rules.key(math.floor(o.X / cfg.cell + f.cfg.wide / 2) + 1, math.floor(-o.Y / cfg.cell), math.floor(o.Z / cfg.cell + f.cfg.long / 2) + 1)]
			if cell then
				struck[p] = os.clock() + pick.rest
				S.motion:Play(p, "smash")
				S:Dig(p, cell.part, pick.power * S.effects:Factor(p, "damage"))
				return true
			end
		end
		return false
	end, true)
	S.net:Bind("pick", {}, function(p: Player)
		local have = S.save:Get(p)
		local nextOne = have and cfg.picks[(have.pick or 1) + 1]
		local ok = nextOne ~= nil and S.money:Buy(p, "Coins", nextOne.price, function(draft: any): boolean
			draft.pick = (draft.pick or 1) + 1
			return true
		end)
		if ok then
			S.net:Send(p, "pick", { at = S.save:Get(p).pick })
		end
		return ok
	end)
	S.save.Ready:Connect(function(p: Player)
		S.net:Send(p, "pick", { at = S.save:Get(p).pick or 1 })
	end)
	game:GetService("Players").PlayerRemoving:Connect(function(p)
		struck[p] = nil
	end)
end
function S:Pick(p: Player): any
	local d = S.save:Get(p)
	return d and S.cfg.picks[math.min(d.pick or 1, #S.cfg.picks)]
end
function S:Start()
	for i, one in S.cfg.fields do
		local folder = Instance.new("Folder")
		folder.Name = "Ground" .. i
		folder.Parent = workspace
		fields[i] = { cfg = one, cells = {}, dug = {}, origin = S.kit:Spot(one.spot) * CFrame.new(0, one.top, 0), seed = 1, count = 0, folder = folder }
		folder:SetAttribute("Since", os.clock())
		S:Reset(i)
	end
	S.kit:Every(5, function()
		for i, f in fields do
			-- Too much is open, or it is time: everybody hears it before.
			local age = os.clock() - ((f.folder:GetAttribute("Since") :: number?) or 0)
			if (S.cfg.every > 0 and age > S.cfg.every) or f.count > S.cfg.most then
				S.kit:Say("all", S.cfg.soon)
				f.folder:SetAttribute("Since", os.clock() + 10)
				task.delay(5, function()
					S:Reset(i)
				end)
			end
		end
	end)
end
return S
