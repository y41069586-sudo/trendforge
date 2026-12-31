--!strict
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")

type Kept = { cloud: any, model: Model, parts: { BasePart }, half: Vector3, middle: number, shown: number }
local S = { cfg = nil :: any, rules = nil :: any, models = nil :: any, site = nil :: any, all = {} :: { Kept }, depth = 0 }

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/clouds"]
	S.models = ctx.systems["world/models"]
	S.site = ctx.world and ctx.world.site
end

-- How deep the camera is in a cloud, 0 to 1.
function S:Inside(): number
	return S.depth
end

local function veil(k: Kept, much: number)
	if k.shown == much or math.abs(k.shown - much) < 0.04 and much > 0 and much < 1 then
		return
	end
	k.shown = much
	for _, part in k.parts do
		part.LocalTransparencyModifier = 1 - much
	end
end

function S:Start()
	local cfg, book = S.cfg, S.site and S.site.models or {}
	local drawn = {}
	for name in book do
		if string.find(string.lower(name), "cloud") then
			table.insert(drawn, name)
		end
	end
	table.sort(drawn)
	local names: { { string } }, many = {}, {}
	for i, bank in cfg.banks do
		names[i] = {}
		for _, name in if #bank.models > 0 then bank.models else drawn do
			if book[name] then
				table.insert(names[i], name)
			end
		end
		many[i] = #names[i]
	end
	-- A phone draws half of them, the banks stay as wide.
	local most = if UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled then cfg.most // 2 else cfg.most
	local folder = Instance.new("Folder")
	folder.Name = "Clouds"
	folder.Parent = workspace
	local home = workspace:FindFirstChildWhichIsA("SpawnLocation", true)
	local start = if home then home.Position else Vector3.zero

	local gui = Instance.new("ScreenGui")
	gui.Name = "Mist"
	gui.IgnoreGuiInset = true
	gui.ResetOnSpawn = false
	gui.DisplayOrder = -50
	local mist = Instance.new("Frame")
	mist.Name = "White"
	mist.Size = UDim2.fromScale(1, 1)
	mist.BorderSizePixel = 0
	mist.BackgroundColor3 = Color3.fromHex(cfg.mist)
	mist.BackgroundTransparency = 1
	mist.Visible = false
	mist.Active = false
	mist.Parent = gui
	gui.Parent = Players.LocalPlayer:WaitForChild("PlayerGui")

	for i, cloud in S.rules.fill(cfg.banks, most, cfg.seed, many) do
		if many[cloud.bank] == 0 then
			continue
		end
		local model = S.models:Make(names[cloud.bank][cloud.model], { scale = cloud.scale })
		local parts: { BasePart } = {}
		local low: any, high: any = Vector3.one * 1e6, Vector3.one * -1e6
		for _, part in model:GetDescendants() do
			if part:IsA("BasePart") then
				part.Anchored, part.CanCollide, part.CanTouch, part.CanQuery, part.CastShadow = true, false, false, false, false
				table.insert(parts, part)
				local reach = Vector3.one * part.Size.Magnitude * 0.35
				low, high = low:Min(part.Position - reach), high:Max(part.Position + reach)
			end
		end
		model.Name = `Cloud{i}`
		table.insert(S.all, {
			cloud = cloud,
			model = model,
			parts = parts,
			half = (high - low) / 2,
			middle = (low.Y + high.Y) / 2 - model:GetPivot().Y,
			shown = 1,
		})
		model.Parent = folder
	end

	local turn, since = 0, os.clock()
	local function settle(k: Kept, eye: Vector3, t: number)
		local c = k.cloud
		local bank = cfg.banks[c.bank]
		local x, z = S.rules.where(c, cfg.wind, t, eye.X, eye.Z)
		k.model:PivotTo(CFrame.new(x, c.y, z) * CFrame.Angles(0, math.rad(c.turn), 0))
		local away = math.sqrt((x - eye.X) ^ 2 + (z - eye.Z) ^ 2)
		local free = math.sqrt((x - start.X) ^ 2 + (z - start.Z) ^ 2) - math.max(k.half.X, k.half.Z)
		veil(k, S.rules.shown(bank, away, free))
	end
	local function eyes(): Vector3
		local camera = workspace.CurrentCamera
		return if camera then camera.CFrame.Position else start
	end
	for _, k in S.all do
		settle(k, eyes(), 0)
	end
	RunService.Heartbeat:Connect(function()
		if #S.all == 0 then
			return
		end
		local eye, t = eyes(), os.clock() - since
		-- Each one moves a few times a second, far away nobody sees the steps.
		for _ = 1, math.ceil(#S.all / 10) do
			turn = turn % #S.all + 1
			settle(S.all[turn], eye, t)
		end
		local deep = 0
		for _, k in S.all do
			if k.shown < 0.5 then
				continue
			end
			local at = k.model:GetPivot()
			if (at.Position - eye).Magnitude < k.half.Magnitude + 30 then
				local p = at:PointToObjectSpace(eye)
				local d = S.rules.depth(p.X, p.Y - k.middle, p.Z, k.half)
				deep = math.max(deep, d)
			end
		end
		S.depth += (deep - S.depth) * 0.12
		local much = math.min(0.82, S.depth * 0.95)
		mist.Visible = much > 0.02
		mist.BackgroundTransparency = 1 - much
	end)
end
return S
